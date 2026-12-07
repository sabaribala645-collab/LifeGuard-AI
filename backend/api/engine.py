import calendar
import csv
import io
import json
from datetime import date, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, Header, HTTPException, Query, Response
from pydantic import ValidationError
from sqlalchemy import delete, func, inspect, or_, select, update
from sqlalchemy.orm import Session
from . import engine_links as links
from .core import Context, Member, audit, get_context, get_db, require_write
from .engine_notifications import (
    local_zone,
    prefs,
    reschedule_user as reschedule_user,
    schedule_at,
    router as preference_router,
)
from .engine_schema import (
    ActivityInput,
    AssetInput,
    CardInput,
    Complete,
    ObligationInput,
    Receive,
    Renewal,
    ReversePlan,
    Share,
    Simulate,
)
from .engine_models import (
    Activity,
    Asset,
    CardGrant,
    Emergency,
    History,
    Job,
    Notification,
    Obligation,
    Receipt,
    now,
)

router = APIRouter(tags=["Life administration"])
router.include_router(preference_router)
DB = Depends(get_db)
READ = Depends(get_context)
WRITE = Depends(require_write)
IST = ZoneInfo("Asia/Kolkata")
TERMINAL = {"completed", "renewed", "archived", "cancelled"}
INACTIVE = TERMINAL | {"draft", "pending_confirmation"}
EXPENSE = {"bill", "subscription", "maintenance", "warranty", "expiry", "health"}
ZERO = Decimal("0.00")


def today():
    return now().astimezone(IST).date()


def json_record(row):
    return {column.key: getattr(row, column.key) for column in inspect(row).mapper.column_attrs}


def visible(ctx, model):
    return select(model).where(
        model.workspace_id == ctx.workspace_id,
        or_(model.owner_id == ctx.user_id, model.visibility == "shared"),
    )


def list_visible(db, ctx, model):
    return list(db.scalars(visible(ctx, model)).all())


def lookup(db, ctx, model, key, write=False, lock=False):
    stmt = visible(ctx, model).where(model.id == key)
    if lock:
        stmt = stmt.with_for_update()
    row = db.scalar(stmt)
    if row is None:
        raise HTTPException(404, "Record unavailable")
    if write and (
        ctx.role == "viewer"
        or (
            row.owner_id != ctx.user_id
            and ctx.role not in {"owner", "administrator", "admin"}
            and getattr(row, "assignee_id", None) != ctx.user_id
        )
    ):
        raise HTTPException(
            403, "Only the owner, assigned member or workspace administrator may edit this record"
        )
    return row


def get_asset(db, ctx, asset_id):
    return lookup(db, ctx, Asset, asset_id)


def member(db, ctx, user_id):
    if not db.get(Member, (ctx.workspace_id, user_id)):
        raise HTTPException(422, "Choose a current workspace member")


def deadline(row):
    return row.due_date or row.expiry_date


def state(row, as_of=None):
    if row.status != "active":
        return row.status
    current = as_of or today()
    end = deadline(row)
    if end:
        days = (end - current).days
        if days < 0:
            return "overdue"
        if days == 0:
            return "due"
        if days <= 7:
            return "due_soon"
    if row.preparation_date and row.preparation_date <= current:
        return "preparation_required"
    return "active"


def present(row):
    return dict(json_record(row), lifecycle=state(row))


def add_history(db, ctx, row, action, detail):
    db.add(History(obligation_id=row.id, user_id=ctx.user_id, action=action, detail=detail))
    audit(db, ctx, "obligation." + action, row.id)


def validate_links(db, ctx, data):
    for field, model in (("asset_id", Asset), ("activity_id", Activity)):
        if data.get(field):
            ref = lookup(db, ctx, model, data[field])
            if data.get("visibility") == "shared" and ref.visibility != "shared":
                raise HTTPException(422, "A shared record can link only to shared assets and activities")
    if data.get("assignee_id"):
        member(db, ctx, data["assignee_id"])
        if data["assignee_id"] != ctx.user_id and data.get("visibility") != "shared":
            raise HTTPException(422, "Share the responsibility before assigning another member")
    for start, end in (("start_date", "end_date"), ("start_date", "expiry_date")):
        if data.get(start) and data.get(end) and data[end] < data[start]:
            raise HTTPException(422, "End date precedes start date")


def sync_jobs(db, row):
    end = deadline(row)
    zone = local_zone(db, row.owner_id)
    pref = prefs(db, row.owner_id)
    current = now().astimezone(zone).date()
    offsets = set(row.reminder_days or []) if end and row.status not in INACTIVE else set()
    if offsets:
        # Catch up the closest missed interval exactly once when registering a record late.
        passed = sorted(d for d in offsets if end - timedelta(days=d) < current)
        offsets.difference_update(passed[1:])
    existing = set()
    for job in db.scalars(select(Job).where(Job.obligation_id == row.id).with_for_update()):
        if job.deadline == end and job.days_before in offsets:
            existing.add(job.days_before)
            if job.status == "cancelled":
                job.status = "pending"
        elif job.status in {"pending", "failed"}:
            job.status = "cancelled"
    for days in offsets - existing:
        run_at = schedule_at(end, days, zone, pref)
        db.add(Job(obligation_id=row.id, deadline=end, days_before=days, run_at=run_at))
    stale = select(Job.id).where(Job.obligation_id == row.id, Job.deadline != end)
    if row.status in INACTIVE:
        db.execute(
            update(Notification).where(Notification.obligation_id == row.id).values(state="dismissed")
        )
    else:
        db.execute(
            update(Notification)
            .where(Notification.obligation_id == row.id, Notification.job_id.in_(stale))
            .values(state="dismissed")
        )


def insert_obligation(db, ctx, values, owner_id=None):
    relations = links.extract_links(values)
    validate_links(db, ctx, values)
    row = Obligation(workspace_id=ctx.workspace_id, owner_id=owner_id or ctx.user_id, **values)
    db.add(row)
    db.flush()
    links.replace(db, ctx, row, {k: v for k, v in relations.items() if v})
    sync_jobs(db, row)
    add_history(db, ctx, row, "created", row.source)
    if row.kind == "subscription" and row.amount is not None:
        add_history(
            db, ctx, row, "price_changed", json.dumps({"previous": None, "amount": str(row.amount)})
        )
    return row


def next_date(value, rule, anchor=None):
    if rule == "weekly":
        return value + timedelta(days=7)
    month = value.month % 12 + 1 if rule == "monthly" else value.month
    year = value.year + int(rule == "annual" or month < value.month)
    return value.replace(
        year=year, month=month, day=min(anchor or value.day, calendar.monthrange(year, month)[1])
    )


def next_cycle(db, ctx, row, new_date=None, document_id=None, amount=None):
    old = deadline(row)
    values = links.mapped_values(row, ObligationInput)
    if new_date:
        lead = (row.expiry_date - row.due_date) if row.expiry_date and row.due_date else timedelta(0)
        values.update(due_date=new_date - lead, expiry_date=new_date)
    else:
        if not old:
            raise HTTPException(422, "A recurrence needs a deadline")
        first = row
        while first.previous_id:
            parent = db.get(Obligation, first.previous_id)
            if parent is None:
                break
            first = parent
        for key in ("due_date", "expiry_date"):
            value = values[key]
            if value:
                values[key] = next_date(value, row.recurrence, (getattr(first, key) or value).day)
    new_end = values["due_date"] or values["expiry_date"]
    for key in ("preparation_date", "start_date"):
        if values[key] and old:
            values[key] = new_end - (old - values[key])
    values.update(
        status="active",
        checklist=[dict(c, done=False) for c in row.checklist],
        previous_id=row.id,
        source="renewal",
        document_id=document_id,
        amount=amount if amount is not None else row.amount,
    )
    return insert_obligation(db, ctx, values, owner_id=row.owner_id)


def finalize(db, ctx, row, action, payload, document_supported=False):
    if row.status in INACTIVE:
        raise HTTPException(409, "Responsibility must be active")
    row.status = action
    row.completed_at = now()
    row.evidence = payload.evidence
    row.confirmed_amount = payload.confirmed_amount
    add_history(db, ctx, row, action, "Document-supported" if document_supported else "User-confirmed")
    sync_jobs(db, row)


def create_renewal(
    db, ctx, title, expiry_date, asset_id, document_id, estimated_amount=None, previous_id=None
):
    if previous_id:
        old = lookup(db, ctx, Obligation, previous_id, True, True)
        if old.kind not in {"warranty", "expiry"}:
            raise HTTPException(422, "Choose an expiry responsibility")
        if old.visibility != "private":
            raise HTTPException(422, "Document renewal requires a private responsibility")
        if old.owner_id != ctx.user_id:
            raise HTTPException(403, "Only the owner may renew with private evidence")
        if old.asset_id != asset_id:
            raise HTTPException(422, "Asset does not match previous renewal")
        if old.expiry_date and expiry_date <= old.expiry_date:
            raise HTTPException(422, "New expiry must be later")
        finalize(
            db,
            ctx,
            old,
            "renewed",
            Complete(evidence="Reviewed replacement document", confirmed_amount=estimated_amount),
            document_supported=True,
        )
        return next_cycle(db, ctx, old, expiry_date, document_id, estimated_amount)
    values = ObligationInput(
        title=title,
        kind="expiry",
        category="Document renewal",
        asset_id=asset_id,
        expiry_date=expiry_date,
        due_date=expiry_date,
        amount=estimated_amount,
    ).model_dump()
    return insert_obligation(db, ctx, dict(values, document_id=document_id, source="reviewed document"))


@router.get("/obligations")
def obligations(
    q: str = "",
    kind: str = "",
    status: str = "",
    category: str = "",
    asset_id: str = "",
    sort: str = "due_date",
    offset: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=500),
    db: Session = DB,
    ctx: Context = READ,
):
    stmt = visible(ctx, Obligation)
    if q:
        stmt = stmt.where(Obligation.title.ilike("%" + q + "%"))
    if kind:
        stmt = stmt.where(Obligation.kind == kind)
    if category:
        stmt = stmt.where(Obligation.category == category)
    if asset_id:
        stmt = stmt.where(Obligation.asset_id == asset_id)
    order = {
        "title": Obligation.title,
        "created_at": Obligation.created_at.desc(),
        "due_date": func.coalesce(Obligation.due_date, Obligation.expiry_date).asc().nulls_last(),
    }.get(sort)
    if order is None:
        raise HTTPException(422, "Unsupported sort")
    stmt = stmt.order_by(order, Obligation.id)
    if status:
        rows = [r for r in db.scalars(stmt) if state(r) == status or r.status == status][
            offset : offset + limit
        ]
    else:
        rows = list(db.scalars(stmt.offset(offset).limit(limit)))
    mapping = links.maps(db, ctx, rows)
    return [dict(present(r), **mapping[r.id]) for r in rows]


@router.post("/obligations", status_code=201)
def add_obligation(data: ObligationInput, db: Session = DB, ctx: Context = WRITE):
    row = insert_obligation(db, ctx, data.model_dump())
    db.commit()
    return present(row)


@router.get("/obligations/{key}")
def obligation(key: str, db: Session = DB, ctx: Context = READ):
    row = lookup(db, ctx, Obligation, key)
    return dict(present(row), **links.maps(db, ctx, [row])[key])


def merge(row, data, schema):
    try:
        return schema.model_validate({**links.mapped_values(row, schema), **data}).model_dump()
    except ValidationError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.patch("/obligations/{key}")
def edit_obligation(key: str, data: dict, db: Session = DB, ctx: Context = WRITE):
    row = lookup(db, ctx, Obligation, key, True, True)
    if row.status in TERMINAL:
        raise HTTPException(409, "Responsibility is closed")
    values = merge(row, data, ObligationInput)
    relations = links.extract_links(values)
    if values["visibility"] == "shared" and (
        row.document_id or links.maps(db, ctx, [row])[key]["document_ids"]
    ):
        raise HTTPException(422, "Unlink private documents before sharing")
    if row.kind == "recovery" and row.confirmed_amount:
        if (
            values["kind"] != "recovery"
            or values["amount"] is None
            or values["amount"] < row.confirmed_amount
        ):
            raise HTTPException(
                422, "Keep the expected recovery at or above the amount already received"
            )
        if values["amount"] == row.confirmed_amount and values["amount"] != row.amount:
            raise HTTPException(422, "Record the remaining receipt or archive this recovery")
    if row.owner_id != ctx.user_id and values["visibility"] != row.visibility:
        raise HTTPException(403, "Owner consent required")
    if row.status not in {"draft", "pending_confirmation"} and values["status"] in {
        "draft",
        "pending_confirmation",
    }:
        raise HTTPException(409, "Active responsibilities cannot return to discovery")
    validate_links(db, ctx, values)
    changed = [k for k, v in values.items() if v != getattr(row, k)]
    detail = ", ".join(changed)
    if "amount" in changed and row.kind == "subscription":
        add_history(
            db,
            ctx,
            row,
            "price_changed",
            json.dumps(
                {
                    "previous": str(row.amount) if row.amount is not None else None,
                    "amount": str(values["amount"]) if values["amount"] is not None else None,
                }
            ),
        )
    if "amount" in changed:
        detail += f" ({row.amount} → {values['amount']} INR)"
    for k, v in values.items():
        setattr(row, k, v)
    links.replace(db, ctx, row, {k: v for k, v in relations.items() if k in data})
    add_history(db, ctx, row, "updated", detail)
    sync_jobs(db, row)
    db.commit()
    return present(row)


@router.post("/obligations/{key}/complete")
def complete(key: str, data: Complete = Complete(), db: Session = DB, ctx: Context = WRITE):
    row = lookup(db, ctx, Obligation, key, True, True)
    if row.kind == "recovery":
        raise HTTPException(422, "Record the amount received")
    finalize(db, ctx, row, "completed", data)
    if row.recurrence != "none":
        next_cycle(db, ctx, row)
    db.commit()
    return present(row)


@router.post("/obligations/{key}/renew")
def renew(key: str, data: Renewal, db: Session = DB, ctx: Context = WRITE):
    row = lookup(db, ctx, Obligation, key, True, True)
    if (row.expiry_date or deadline(row)) and data.expiry_date <= (row.expiry_date or deadline(row)):
        raise HTTPException(422, "New expiry must be later")
    finalize(db, ctx, row, "renewed", Complete(evidence=data.evidence, confirmed_amount=data.amount))
    nxt = next_cycle(db, ctx, row, data.expiry_date, amount=data.amount)
    db.commit()
    return present(nxt)


@router.post("/obligations/{key}/archive")
@router.post("/obligations/{key}/cancel")
def archive(key: str, db: Session = DB, ctx: Context = WRITE):
    row = lookup(db, ctx, Obligation, key, True, True)
    if row.status in {"completed", "renewed"}:
        raise HTTPException(409, "Completion history is retained")
    row.status = "cancelled" if row.kind == "subscription" else "archived"
    add_history(db, ctx, row, row.status, "User-confirmed")
    sync_jobs(db, row)
    db.commit()
    return present(row)


@router.get("/obligations/{key}/history")
def history(key: str, db: Session = DB, ctx: Context = READ):
    lookup(db, ctx, Obligation, key)
    return [
        json_record(r)
        for r in db.scalars(
            select(History).where(History.obligation_id == key).order_by(History.created_at)
        )
    ]


@router.post("/obligations/{key}/receive")
def receive(
    key: str,
    data: Receive,
    db: Session = DB,
    ctx: Context = WRITE,
    request_key: str | None = Header(None, alias="Idempotency-Key", min_length=1, max_length=80),
):
    row = lookup(db, ctx, Obligation, key, True, True)
    if request_key:
        prior = db.scalar(
            select(Receipt).where(Receipt.obligation_id == key, Receipt.request_key == request_key)
        )
        if prior:
            if prior.amount != data.amount or (
                data.received_on and prior.received_on != data.received_on
            ):
                raise HTTPException(409, "Receipt key already used for a different payment")
            return present(row)
    if row.kind != "recovery" or row.status in INACTIVE or row.amount is None:
        raise HTTPException(409, "Active recovery with an expected amount required")
    total = (row.confirmed_amount or ZERO) + data.amount
    if total > row.amount:
        raise HTTPException(422, "Receipt exceeds outstanding amount")
    day = data.received_on or today()
    if day > today():
        raise HTTPException(422, "Received date must be today or earlier")
    db.add(Receipt(obligation_id=row.id, amount=data.amount, received_on=day, request_key=request_key))
    row.confirmed_amount = total
    add_history(db, ctx, row, "received", f"{data.amount} INR on {day}")
    if total == row.amount:
        finalize(db, ctx, row, "completed", Complete(confirmed_amount=total))
    db.commit()
    return present(row)


def save_owned(db, ctx, model, values):
    relations = links.extract_links(values)
    validate_links(db, ctx, values)
    row = model(workspace_id=ctx.workspace_id, owner_id=ctx.user_id, **values)
    db.add(row)
    db.flush()
    links.replace(db, ctx, row, {k: v for k, v in relations.items() if v})
    audit(db, ctx, model.__tablename__ + ".create", row.id)
    db.commit()
    return json_record(row)


def update_owned(db, ctx, model, key, data, schema):
    row = lookup(db, ctx, model, key, True, True)
    values = merge(row, data, schema)
    relations = links.extract_links(values)
    if (
        model == Activity
        and values["visibility"] == "shared"
        and links.maps(db, ctx, [row])[key]["document_ids"]
    ):
        raise HTTPException(422, "Unlink private documents before sharing")
    if "visibility" in values and values["visibility"] != row.visibility:
        if row.owner_id != ctx.user_id:
            raise HTTPException(403, "Owner consent required")
        if values["visibility"] == "private":
            refs = select(Obligation.id).where(Obligation.visibility == "shared")
            link = Obligation.asset_id if model == Asset else Obligation.activity_id
            if db.scalar(refs.where(link == key).limit(1)) or (
                model == Asset
                and db.scalar(
                    select(Activity.id)
                    .where(Activity.asset_id == key, Activity.visibility == "shared")
                    .limit(1)
                )
            ):
                raise HTTPException(409, "Unlink shared records before making this record private")
    validate_links(db, ctx, values)
    for k, v in values.items():
        setattr(row, k, v)
    links.replace(db, ctx, row, {k: v for k, v in relations.items() if k in data})
    audit(db, ctx, model.__tablename__ + ".edit", row.id)
    db.commit()
    return json_record(row)


@router.get("/assets")
def assets(db: Session = DB, ctx: Context = READ):
    return [json_record(row) for row in list_visible(db, ctx, Asset)]


@router.post("/assets", status_code=201)
def new_asset(data: AssetInput, db: Session = DB, ctx: Context = WRITE):
    return save_owned(db, ctx, Asset, data.model_dump())


@router.patch("/assets/{key}")
def edit_asset(key: str, data: dict, db: Session = DB, ctx: Context = WRITE):
    return update_owned(db, ctx, Asset, key, data, AssetInput)


@router.delete("/assets/{key}", status_code=204)
def delete_asset(key: str, db: Session = DB, ctx: Context = WRITE):
    row = lookup(db, ctx, Asset, key, True, True)
    if db.scalar(select(Obligation.id).where(Obligation.asset_id == key).limit(1)) or db.scalar(
        select(Activity.id).where(Activity.asset_id == key).limit(1)
    ):
        raise HTTPException(409, "This asset still has connected records")
    audit(db, ctx, "asset.delete", key)
    db.delete(row)
    db.commit()
    return Response(status_code=204)


EVENTS = {
    "buying_vehicle": [
        ("Vehicle insurance", "expiry", "Insurance"),
        ("Registration certificate", "expiry", "Registration"),
        ("PUC certificate", "expiry", "PUC"),
        ("Scheduled service", "maintenance", "Service"),
        ("Vehicle warranty", "warranty", "Warranty"),
        ("Vehicle EMI", "bill", "EMI"),
    ],
    "buying_electronics": [
        ("Register warranty", "warranty", "Warranty"),
        ("Return deadline", "expiry", "Returns"),
        ("Service check", "maintenance", "Service"),
    ],
    "moving_house": [
        ("Rental agreement renewal", "expiry", "Lease"),
        ("Monthly rent", "bill", "Rent"),
        ("Rental deposit", "recovery", "Deposit"),
    ],
    "starting_job": [
        ("Joining documents", "opportunity", "Onboarding"),
        ("First salary", "income", "Salary"),
    ],
    "planning_travel": [
        ("Review passport validity", "expiry", "Passport"),
        ("Check visa conditions", "preparation", "Visa"),
        ("Travel budget", "bill", "Travel"),
    ],
    "starting_course": [
        ("Course registration", "opportunity", "Admission"),
        ("Tuition instalment", "bill", "Tuition"),
    ],
    "family": [("Household bills", "bill", "Household"), ("Family checkup", "health", "Appointment")],
}


def templates(event):
    return [dict(title=t, kind=k, category=c) for t, k, c in EVENTS[event]]


@router.get("/events/{event}/suggestions")
def event_suggestions(event: str, ctx: Context = READ):
    if event not in EVENTS:
        raise HTTPException(404, "Unknown event")
    return templates(event)


@router.get("/assets/{key}/suggestions")
def asset_suggestions(key: str, db: Session = DB, ctx: Context = READ):
    asset = get_asset(db, ctx, key)
    category = asset.category.lower()
    event = (
        "buying_vehicle"
        if category in {"bike", "car", "motorcycle", "vehicle", "scooter"}
        else "moving_house"
        if category in {"house", "property"}
        else "buying_electronics"
    )
    existing = {
        r.category.lower()
        for r in db.scalars(
            visible(ctx, Obligation).where(
                Obligation.asset_id == key, Obligation.status.not_in(TERMINAL)
            )
        )
    }
    return [
        dict(item, asset_id=key) for item in templates(event) if item["category"].lower() not in existing
    ]


@router.get("/activities")
def activities(db: Session = DB, ctx: Context = READ):
    rows = list(db.scalars(visible(ctx, Activity).order_by(Activity.start_date)))
    mapping = links.maps(db, ctx, rows)
    return [dict(json_record(row), document_ids=mapping[row.id]["document_ids"]) for row in rows]


@router.post("/activities", status_code=201)
def new_activity(data: ActivityInput, db: Session = DB, ctx: Context = WRITE):
    return save_owned(db, ctx, Activity, data.model_dump())


@router.patch("/activities/{key}")
def edit_activity(key: str, data: dict, db: Session = DB, ctx: Context = WRITE):
    return update_owned(db, ctx, Activity, key, data, ActivityInput)


@router.delete("/activities/{key}", status_code=204)
def delete_activity(key: str, db: Session = DB, ctx: Context = WRITE):
    row = lookup(db, ctx, Activity, key, True, True)
    if db.scalar(select(Obligation.id).where(Obligation.activity_id == key).limit(1)):
        raise HTTPException(409, "Unlink connected responsibilities before deletion")
    db.delete(row)
    audit(db, ctx, "activity.delete", key)
    db.commit()
    return Response(status_code=204)


def month_bounds(month):
    try:
        start = date.fromisoformat(month + "-01")
        return start, start.replace(day=calendar.monthrange(start.year, start.month)[1])
    except (ValueError, TypeError):
        raise HTTPException(422, "Use a month in YYYY-MM format")


def count_cycles(row, start, end):
    first = deadline(row)
    if not first or first > end:
        return 0
    if row.recurrence == "none":
        return int(start <= first <= end)
    if row.recurrence == "weekly":
        return max(0, (end - first).days // 7 - max(0, ((start - first).days + 6) // 7) + 1)
    offset = (start.year - first.year) * 12 + start.month - first.month
    if offset < 0:
        return 0
    return int(row.recurrence == "monthly" or offset % 12 == 0)


def financial_summary(db, ctx, month, additional=ZERO, opening=ZERO):
    start, end = month_bounds(month)
    rows = list_visible(db, ctx, Obligation)
    costs = confirmed = expected = outstanding = subs = paid = maintenance = ZERO
    details = []
    for row in rows:
        if row.status in {"draft", "pending_confirmation", "cancelled", "archived"}:
            continue
        active = row.status not in TERMINAL
        amount = row.amount or ZERO
        if active and row.kind == "recovery":
            outstanding += amount - (row.confirmed_amount or ZERO)
        if active:
            count = count_cycles(row, start, end)
            total = amount * count
            if not count:
                continue
            if row.kind in EXPENSE:
                costs += total
                if row.kind == "subscription":
                    subs += total
                if row.kind == "maintenance":
                    maintenance += total
            elif row.kind == "income":
                if row.income_confirmed:
                    confirmed += total
                else:
                    expected += total
            else:
                continue
            details.append(
                dict(id=row.id, title=row.title, kind=row.kind, amount=total, occurrences=count)
            )
        elif row.completed_at and start <= row.completed_at.date() <= end:
            # Payment history uses the user's confirmation, even if the original estimate differs.
            if row.kind in EXPENSE:
                paid += row.confirmed_amount if row.confirmed_amount is not None else amount
            if row.kind == "income":
                confirmed += row.confirmed_amount if row.confirmed_amount is not None else amount
    receipt_ids = visible(ctx, Obligation).with_only_columns(Obligation.id)
    received = (
        db.scalar(
            select(func.sum(Receipt.amount)).where(
                Receipt.obligation_id.in_(receipt_ids), Receipt.received_on.between(start, end)
            )
        )
        or ZERO
    )
    balance = opening + confirmed + received - costs - paid - additional
    return dict(
        month=month,
        currency="INR",
        commitments=costs,
        confirmed_income=confirmed,
        expected_income=expected,
        paid=paid,
        received=received,
        outstanding_recoveries=outstanding,
        subscription_spend=subs,
        maintenance_spend=maintenance,
        projected_balance=balance,
        shortfall=max(-balance, ZERO),
        opening_balance=opening,
        additional_expense=additional,
        items=details,
        assumptions=[
            "Opening balance is at the beginning of the selected month.",
            "Expected income and unpaid recoveries are excluded.",
            "Unconfirmed future cycles use the current recurring amount.",
        ],
    )


@router.get("/finance")
def finance(month: str = "", db: Session = DB, ctx: Context = READ):
    return financial_summary(db, ctx, month or today().strftime("%Y-%m"))


@router.post("/finance/simulate")
def simulate(data: Simulate, db: Session = DB, ctx: Context = READ):
    return financial_summary(db, ctx, data.month, data.additional_expense, data.opening_balance)


def findings(db, ctx):
    rows = list_visible(db, ctx, Obligation)
    open_rows = [r for r in rows if r.status not in INACTIVE]
    result = []

    def add(kind, severity, why, action, evidence, ob=None, act=None, unique=""):
        result.append(
            dict(
                id=":".join([kind, act.id if act else "", ob.id if ob else "", unique]),
                type=kind,
                severity=severity,
                explanation=why,
                action=action,
                suggested_action=action,
                evidence=evidence,
                activity_id=act.id if act else None,
                obligation_id=ob.id if ob else None,
                affected_records=[r.id for r in (act, ob) if r],
                resolution_status="open",
            )
        )

    from .vault import visible_docs

    docs = {d.id: d for d in db.scalars(visible_docs(ctx))}
    trips = list_visible(db, ctx, Activity)
    docmap = links.maps(db, ctx, trips)
    all_ids = {r.id: r for r in rows}
    dependencies = links.maps(db, ctx, rows)
    for item in open_rows:
        for ref in dependencies[item.id]["dependency_ids"]:
            required = all_ids.get(ref)
            if required and required.status not in {"completed", "renewed"}:
                add(
                    "pending_dependency",
                    "warning",
                    f"{item.title} depends on {required.title}.",
                    f"Review {required.title} before completing {item.title}.",
                    [f"Prerequisite status: {state(required)}", required.id],
                    item,
                    unique=ref,
                )
    for act in trips:
        if act.end_date < today():
            continue
        linked = [
            r
            for r in open_rows
            if r.activity_id == act.id or (act.asset_id and r.asset_id == act.asset_id)
        ]
        direct_docs = [docs[key] for key in docmap[act.id]["document_ids"] if key in docs]
        linked_doc_ids = {r.document_id for r in linked}
        for doc in direct_docs:
            if doc.id in linked_doc_ids:
                continue
            if not doc.expiry_date:
                add(
                    "missing_document_validity",
                    "info",
                    f"{doc.title} has no recorded expiry for {act.name}.",
                    "Confirm whether validity is required.",
                    ["User-linked document", doc.id],
                    act=act,
                    unique=doc.id,
                )
            elif doc.expiry_date < act.end_date:
                add(
                    "document_expiry_conflict",
                    "high",
                    f"{doc.title} expires before {act.name} ends.",
                    f"Review {doc.title} before departure.",
                    [str(doc.expiry_date), str(act.end_date), doc.id],
                    act=act,
                    unique=doc.id,
                )
        for row in linked:
            if row.kind in {"expiry", "warranty"}:
                if not row.expiry_date:
                    add(
                        "missing_expiry",
                        "warning",
                        f"{row.title} has no confirmed expiry for {act.name}.",
                        "Confirm the expiry date.",
                        ["No expiry recorded"],
                        row,
                        act,
                    )
                elif row.expiry_date < act.end_date:
                    timing = "before" if row.expiry_date < act.start_date else "during"
                    add(
                        "expiry_conflict",
                        "high",
                        f"{row.title} expires {timing} {act.name}.",
                        f"Renew {row.title} before departure.",
                        [f"Expiry {row.expiry_date}", f"Activity {act.start_date} to {act.end_date}"],
                        row,
                        act,
                    )
            if row.kind == "maintenance" and deadline(row) and deadline(row) <= act.start_date:
                add(
                    "maintenance_due",
                    "warning",
                    f"{row.title} is due before {act.name} starts.",
                    f"Complete {row.title}.",
                    [str(deadline(row))],
                    row,
                    act,
                )
        for requirement in act.requirements:
            candidates = [
                r
                for r in rows
                if (r.activity_id == act.id or (act.asset_id and r.asset_id == act.asset_id))
                and requirement.lower() in (r.title + " " + r.category).lower()
                and r.kind != "preparation"
            ]
            valid = [
                r
                for r in candidates
                if (r.status not in INACTIVE and (r.expiry_date and r.expiry_date >= act.end_date))
                or (r.status == "completed" and r.kind not in {"expiry", "warranty"})
            ]
            done = any(
                r.activity_id == act.id
                and r.kind == "preparation"
                and r.title == requirement
                and r.status == "completed"
                for r in rows
            )
            doc_valid = any(
                requirement.lower() in (d.title + " " + d.category).lower()
                and d.expiry_date
                and d.expiry_date >= act.end_date
                for d in direct_docs
            )
            if not valid and not done and not doc_valid:
                add(
                    "unconfirmed_requirement",
                    "warning",
                    f"{requirement} needs confirmation for {act.name}.",
                    requirement,
                    ["User-entered activity requirement"],
                    act=act,
                    unique=requirement,
                )
        if not act.requirements and not linked and not direct_docs:
            add(
                "missing_information",
                "info",
                f"No preparation records are linked to {act.name}.",
                "Add activity requirements.",
                ["No linked responsibilities"],
                act=act,
            )
        if act.estimated_expense:
            summary = financial_summary(db, ctx, act.start_date.strftime("%Y-%m"), act.estimated_expense)
            if summary["shortfall"] > 0:
                add(
                    "activity_budget",
                    "warning",
                    f"Recorded funds may be insufficient for {act.name}.",
                    "Review estimated trip expenses.",
                    [
                        f"Activity estimate INR {act.estimated_expense}",
                        f"Projected shortfall INR {summary['shortfall']}",
                    ],
                    act=act,
                )
    for row in open_rows:
        if deadline(row) and deadline(row) < today():
            add(
                "delayed_recovery" if row.kind == "recovery" else "overdue",
                "high",
                f"{row.title} was due on {deadline(row)}.",
                "Follow up and record progress.",
                [str(deadline(row))],
                row,
            )
        elif state(row) == "preparation_required":
            add(
                "preparation_due",
                "warning",
                f"Preparation for {row.title} should begin.",
                "Review the preparation checklist.",
                [str(row.preparation_date)],
                row,
            )
    month = today().strftime("%Y-%m")
    current = financial_summary(db, ctx, month)
    if current["shortfall"] > 0:
        add(
            "financial_shortfall",
            "warning",
            f"Recorded commitments exceed confirmed funds for {month}.",
            "Review upcoming commitments and confirm available funds.",
            [f"Shortfall INR {current['shortfall']}", *current["assumptions"]],
        )
    return result


@router.get("/readiness")
def readiness(db: Session = DB, ctx: Context = READ):
    return findings(db, ctx)


@router.post("/activities/{key}/prepare")
def prepare(key: str, db: Session = DB, ctx: Context = WRITE):
    activity = lookup(db, ctx, Activity, key, True, True)
    existing = {
        r.title
        for r in db.scalars(
            visible(ctx, Obligation).where(
                Obligation.activity_id == key,
                Obligation.kind == "preparation",
                Obligation.status != "archived",
            )
        )
    }
    tasks = []
    for item in findings(db, ctx):
        title = item["action"][:160]
        if item["activity_id"] != key or title in existing:
            continue
        values = ObligationInput(
            title=title,
            kind="preparation",
            category="Activity preparation",
            activity_id=key,
            asset_id=activity.asset_id,
            due_date=activity.start_date - timedelta(days=1),
            description=item["explanation"],
        ).model_dump()
        row = insert_obligation(db, ctx, dict(values, source="activity readiness"))
        existing.add(title)
        tasks.append(present(row))
    db.commit()
    return tasks


@router.get("/graph")
def graph(db: Session = DB, ctx: Context = READ):
    nodes = []
    edges = []
    for model, kind in ((Asset, "asset"), (Activity, "activity"), (Obligation, "obligation")):
        for row in list_visible(db, ctx, model):
            nodes.append(dict(id=row.id, label=getattr(row, "name", None) or row.title, type=kind))
            for prop, label in (
                ("asset_id", "belongs to"),
                ("activity_id", "prepares"),
                ("previous_id", "renews"),
                ("document_id", "supported by"),
            ):
                key = getattr(row, prop, None)
                if key:
                    edges.append(dict(source=row.id, target=key, label=label))
    from .vault import visible_docs

    for doc in db.scalars(visible_docs(ctx)):
        nodes.append(dict(id=doc.id, label=doc.title, type="document"))
        if doc.owner_id == ctx.user_id and doc.asset_id:
            edges.append(dict(source=doc.id, target=doc.asset_id, label="documents"))
    for model in (Activity, Obligation):
        records = list_visible(db, ctx, model)
        for source, related in links.maps(db, ctx, records).items():
            for target in related["dependency_ids"]:
                edges.append(dict(source=source, target=target, label="requires"))
            for target in related["document_ids"]:
                edges.append(dict(source=source, target=target, label="supported by"))
    known = {n["id"] for n in nodes}
    return dict(nodes=nodes, edges=[e for e in edges if e["target"] in known])


@router.post("/planning/reverse")
def reverse(data: ReversePlan, ctx: Context = READ):
    days = data.preparation_days + data.processing_days + data.dependency_days + data.buffer_days
    if days >= (data.deadline - date.min).days:
        raise HTTPException(422, "Planning horizon too long")
    return dict(
        start_date=data.deadline - timedelta(days=days),
        total_days=days,
        assumptions="User-provided duration estimates",
    )


@router.get("/reports.csv")
def reports(db: Session = DB, ctx: Context = READ):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Title",
            "Type",
            "Category",
            "Deadline",
            "Status",
            "Estimated INR",
            "Confirmed INR",
            "Asset ID",
            "Owner ID",
        ]
    )

    def cell(v):
        if isinstance(v, str) and v.lstrip().startswith(("=", "+", "-", "@")):
            return "'" + v
        return v

    for row in list_visible(db, ctx, Obligation):
        writer.writerow(
            [
                cell(v)
                for v in [
                    row.title,
                    row.kind,
                    row.category,
                    deadline(row),
                    state(row),
                    row.amount,
                    row.confirmed_amount,
                    row.asset_id,
                    row.owner_id,
                ]
            ]
        )
    return Response(
        output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="lifeguard-responsibilities.csv"'},
    )


@router.get("/notifications")
def notifications(db: Session = DB, ctx: Context = READ):
    stmt = (
        select(Notification)
        .join(Obligation, Obligation.id == Notification.obligation_id)
        .where(
            Notification.workspace_id == ctx.workspace_id,
            Notification.user_id == ctx.user_id,
            or_(
                Obligation.owner_id == ctx.user_id,
                (Obligation.visibility == "shared") & (Obligation.assignee_id == ctx.user_id),
            ),
            Notification.state != "dismissed",
            or_(Notification.state != "snoozed", Notification.resume_at <= now()),
        )
        .order_by(Notification.created_at.desc())
    )
    return [dict(json_record(r), state="unread") for r in db.scalars(stmt)]


@router.post("/notifications/{key}/{action}")
def notify_action(key: str, action: str, db: Session = DB, ctx: Context = READ):
    if action not in {"dismiss", "snooze"}:
        raise HTTPException(404, "Unknown action")
    row = db.scalar(
        select(Notification).where(
            Notification.id == key,
            Notification.user_id == ctx.user_id,
            Notification.workspace_id == ctx.workspace_id,
        )
    )
    if not row:
        raise HTTPException(404, "Notification unavailable")
    linked = lookup(db, ctx, Obligation, row.obligation_id)
    if ctx.user_id not in {linked.owner_id, linked.assignee_id}:
        raise HTTPException(404, "Notification unavailable")
    row.state = "dismissed" if action == "dismiss" else "snoozed"
    row.resume_at = now() + timedelta(days=1) if action == "snooze" else None
    db.commit()
    return json_record(row)


def my_card(db, ctx, key):
    row = db.scalar(
        select(Emergency).where(
            Emergency.id == key,
            Emergency.owner_id == ctx.user_id,
            Emergency.workspace_id == ctx.workspace_id,
        )
    )
    if not row:
        raise HTTPException(404, "Private emergency card unavailable")
    return row


@router.get("/emergency")
def emergency(db: Session = DB, ctx: Context = READ):
    grants = select(CardGrant.card_id).where(CardGrant.user_id == ctx.user_id)
    stmt = select(Emergency).where(
        Emergency.workspace_id == ctx.workspace_id,
        or_(Emergency.owner_id == ctx.user_id, Emergency.id.in_(grants)),
    )
    return [json_record(r) for r in db.scalars(stmt)]


@router.post("/emergency", status_code=201)
def add_card(data: CardInput, db: Session = DB, ctx: Context = WRITE):
    return save_owned(db, ctx, Emergency, data.model_dump())


@router.patch("/emergency/{key}")
def edit_card(key: str, data: dict, db: Session = DB, ctx: Context = WRITE):
    row = my_card(db, ctx, key)
    for k, v in merge(row, data, CardInput).items():
        setattr(row, k, v)
    audit(db, ctx, "emergency.edit", key)
    db.commit()
    return json_record(row)


@router.delete("/emergency/{key}", status_code=204)
def remove_card(key: str, db: Session = DB, ctx: Context = WRITE):
    db.delete(my_card(db, ctx, key))
    audit(db, ctx, "emergency.delete", key)
    db.commit()
    return Response(status_code=204)


@router.post("/emergency/{key}/share")
def share_card(key: str, data: Share, db: Session = DB, ctx: Context = WRITE):
    my_card(db, ctx, key)
    member(db, ctx, data.user_id)
    if not db.get(CardGrant, (key, data.user_id)):
        db.add(CardGrant(card_id=key, user_id=data.user_id))
        audit(db, ctx, "emergency.share", key)
    db.commit()
    return {"user_id": data.user_id}


@router.get("/emergency/{key}/shares")
def card_shares(key: str, db: Session = DB, ctx: Context = READ):
    my_card(db, ctx, key)
    return [
        dict(user_id=r.user_id) for r in db.scalars(select(CardGrant).where(CardGrant.card_id == key))
    ]


@router.delete("/emergency/{key}/share/{user_id}", status_code=204)
def revoke_card(key: str, user_id: str, db: Session = DB, ctx: Context = WRITE):
    my_card(db, ctx, key)
    db.execute(delete(CardGrant).where(CardGrant.card_id == key, CardGrant.user_id == user_id))
    audit(db, ctx, "emergency.revoke", key)
    db.commit()
    return Response(status_code=204)


@router.get("/obligations/{key}/receipts")
def receipts(key: str, db: Session = DB, ctx: Context = READ):
    lookup(db, ctx, Obligation, key)
    return [
        json_record(r)
        for r in db.scalars(
            select(Receipt).where(Receipt.obligation_id == key).order_by(Receipt.received_on, Receipt.id)
        )
    ]


@router.get("/subscriptions")
def subscriptions(month: str = "", db: Session = DB, ctx: Context = READ):
    month = month or today().strftime("%Y-%m")
    start, end = month_bounds(month)
    active = [
        r
        for r in db.scalars(
            visible(ctx, Obligation).where(
                Obligation.kind == "subscription", Obligation.status.not_in(INACTIVE)
            )
        )
    ]
    groups = {}
    for row in active:
        label = " ".join(row.title.casefold().split())
        groups.setdefault(label, []).append(row.id)
    monthly = sum(((r.amount or ZERO) * count_cycles(r, start, end) for r in active), ZERO)
    year = int(month[:4])
    annual = ZERO
    for number in range(1, 13):
        left, right = month_bounds(f"{year:04}-{number:02}")
        annual += sum(((r.amount or ZERO) * count_cycles(r, left, right) for r in active), ZERO)
    closed = [
        r
        for r in db.scalars(
            visible(ctx, Obligation).where(
                Obligation.kind == "subscription", Obligation.status == "cancelled"
            )
        )
    ]
    return dict(
        active=[present(r) for r in active],
        cancelled=[present(r) for r in closed],
        monthly_forecast=monthly,
        annual_forecast=annual,
        currency="INR",
        month=month,
        year=year,
        possible_duplicates=[ids for ids in groups.values() if len(ids) > 1],
        cancellation_guidance="Check your provider's renewal and cancellation terms. Save the provider's confirmation, then record the cancellation here.",
        assumptions=[
            "Forecasts include scheduled future renewals for the selected period, using the current amount."
        ],
    )


@router.get("/subscriptions/{key}/prices")
def subscription_prices(key: str, db: Session = DB, ctx: Context = READ):
    row = lookup(db, ctx, Obligation, key)
    if row.kind != "subscription":
        raise HTTPException(404, "Subscription unavailable")
    result = []
    while row:
        for event in db.scalars(
            select(History)
            .where(History.obligation_id == row.id, History.action == "price_changed")
            .order_by(History.created_at)
        ):
            result.append(dict(id=event.id, created_at=event.created_at, **json.loads(event.detail)))
        row = (
            db.scalar(visible(ctx, Obligation).where(Obligation.id == row.previous_id))
            if row.previous_id
            else None
        )
    return sorted(result, key=lambda e: e["created_at"])


@router.get("/reports/summary")
def report_summary(
    year: int = Query(default_factory=lambda: today().year, ge=1, le=9999),
    db: Session = DB,
    ctx: Context = READ,
):
    rows = list_visible(db, ctx, Obligation)
    current = today()
    by_owner = {}
    annual_renewals = maintenance = subscriptions_total = ZERO
    for row in rows:
        if row.status not in INACTIVE:
            group = by_owner.setdefault(row.assignee_id or row.owner_id, dict(open=0, overdue=0))
            group["open"] += 1
            group["overdue"] += int(bool(deadline(row) and deadline(row) < current))
        if row.completed_at and row.completed_at.year == year:
            amount = row.confirmed_amount if row.confirmed_amount is not None else row.amount or ZERO
            if row.kind in {"expiry", "warranty"}:
                annual_renewals += amount
            if row.kind == "maintenance":
                maintenance += amount
            if row.kind == "subscription":
                subscriptions_total += amount
    return dict(
        year=year,
        currency="INR",
        upcoming_expiries=[
            r.id
            for r in rows
            if r.status not in INACTIVE
            and r.expiry_date
            and current <= r.expiry_date <= current + timedelta(days=30)
        ],
        overdue=[
            r.id for r in rows if r.status not in INACTIVE and deadline(r) and deadline(r) < current
        ],
        completed=[
            r.id
            for r in rows
            if r.status in {"renewed", "completed"} and r.completed_at and r.completed_at.year == year
        ],
        annual_renewal_expenses=annual_renewals,
        annual_maintenance_expenses=maintenance,
        annual_subscription_payments=subscriptions_total,
        pending_recoveries=sum(
            (
                r.amount - (r.confirmed_amount or ZERO)
                for r in rows
                if r.kind == "recovery" and r.status not in INACTIVE and r.amount is not None
            ),
            ZERO,
        ),
        monthly_commitments=[
            dict(month=s["month"], commitments=s["commitments"], paid=s["paid"])
            for s in (financial_summary(db, ctx, f"{year:04}-{m:02}") for m in range(1, 13))
        ],
        readiness_findings=findings(db, ctx),
        family_responsibilities=by_owner,
    )
