"""Warranty case histories and consent-based dependent profiles."""
from datetime import date
from decimal import Decimal
from typing import Annotated, Literal
from uuid import NAMESPACE_URL, UUID, uuid5

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Date, ForeignKey, Numeric, String, Text, or_, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .core import Base, Context, Workspace, audit, get_context, get_db, now, require_write, uid
from .engine import add_history, insert_obligation, json_record, lookup, visible
from .engine_models import Obligation
from .engine_schema import ObligationInput
from .vault import get_document

router = APIRouter(tags=["Warranty and care"])
DB = Depends(get_db)
READ = Depends(get_context)
WRITE = Depends(require_write)


class ClaimCase(Base):
    __tablename__ = "trn_warranty_cases"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    obligation_id: Mapped[str] = mapped_column(ForeignKey("trn_obligations.id", ondelete="CASCADE"))
    document_id: Mapped[str | None] = mapped_column(ForeignKey("trn_documents.id", ondelete="SET NULL"))
    title: Mapped[str] = mapped_column(String(160))
    status: Mapped[str] = mapped_column(String(24), default="preparing")
    reference: Mapped[str] = mapped_column(String(120), default="")
    opened_on: Mapped[date] = mapped_column(Date)


class CaseEvent(Base):
    __tablename__ = "trn_warranty_case_events"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    case_id: Mapped[str] = mapped_column(ForeignKey("trn_warranty_cases.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(24))
    event_date: Mapped[date]
    note: Mapped[str] = mapped_column(Text)
    cost: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    expense_id: Mapped[str | None] = mapped_column(ForeignKey("trn_obligations.id", ondelete="SET NULL"))
    recorded_at: Mapped[int] = mapped_column(default=now)


class Dependent(Base):
    __tablename__ = "trn_family_profiles"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    relationship: Mapped[str] = mapped_column(String(80))
    shared: Mapped[bool] = mapped_column(default=False)


class ProfileTask(Base):
    __tablename__ = "trn_profile_responsibilities"
    profile_id: Mapped[str] = mapped_column(ForeignKey("trn_family_profiles.id", ondelete="CASCADE"), primary_key=True)
    obligation_id: Mapped[str] = mapped_column(ForeignKey("trn_obligations.id", ondelete="CASCADE"), primary_key=True)


class Body(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class NewCase(Body):
    obligation_id: str
    title: str = Field(min_length=1, max_length=160)
    reference: str = Field("", max_length=120)
    opened_on: date
    document_id: str | None = None


class NewEvent(Body):
    kind: Literal["submitted", "service_requested", "inspection", "repair", "replacement", "approved", "declined", "closed", "note"]
    event_date: date
    note: str = Field(min_length=1, max_length=3000)
    cost: Decimal | None = Field(None, gt=0, max_digits=14, decimal_places=2)


class ProfileInput(Body):
    name: str = Field(min_length=1, max_length=100)
    relationship: str = Field(min_length=1, max_length=80)
    shared: bool = False


class LinkTask(Body):
    obligation_id: str


RetryKey = Annotated[UUID | None, Header(alias="Idempotency-Key")]


def record_key(ctx, parent, scope, key):
    if key is None:
        return uid()
    return str(uuid5(NAMESPACE_URL, f"lifeguard/{scope}/{ctx.workspace_id}/{ctx.user_id}/{parent}/{key}"))


def claim_query(ctx):
    return select(ClaimCase).where(ClaimCase.workspace_id == ctx.workspace_id, ClaimCase.owner_id == ctx.user_id,
                                  ClaimCase.obligation_id.in_(visible(ctx, Obligation).with_only_columns(Obligation.id)))


@router.get("/warranty/cases")
def cases(ctx: Context = READ, db: Session = DB):
    rows = db.scalars(claim_query(ctx).order_by(ClaimCase.opened_on.desc(), ClaimCase.id)).all()
    events = {}
    if rows:
        history = db.scalars(select(CaseEvent).where(CaseEvent.case_id.in_([r.id for r in rows]))
                             .order_by(CaseEvent.event_date.desc(), CaseEvent.recorded_at.desc(), CaseEvent.id))
        for event in history:
            events.setdefault(event.case_id, []).append(json_record(event))
    return [dict(**json_record(row), events=events.get(row.id, [])) for row in rows]


@router.post("/warranty/cases", status_code=201)
def open_case(body: NewCase, key: RetryKey = None, ctx: Context = WRITE, db: Session = DB):
    warranty = lookup(db, ctx, Obligation, body.obligation_id, lock=True)
    case_id = record_key(ctx, warranty.id, "claim", key)
    existing = db.get(ClaimCase, case_id)
    if existing:
        return json_record(existing)
    if warranty.kind != "warranty":
        raise HTTPException(422, "Choose a warranty responsibility")
    if body.document_id:
        get_document(db, ctx, body.document_id)
    case = ClaimCase(id=case_id, workspace_id=ctx.workspace_id, owner_id=ctx.user_id, **body.model_dump())
    db.add(case)
    db.flush()
    audit(db, ctx, "warranty.case_opened", case.id)
    db.commit()
    return json_record(case)


@router.post("/warranty/cases/{case_id}/events", status_code=201)
def add_event(case_id: str, body: NewEvent, key: RetryKey = None, ctx: Context = WRITE, db: Session = DB):
    case = db.scalar(claim_query(ctx).where(ClaimCase.id == case_id).with_for_update())
    if not case:
        raise HTTPException(404, "Claim case unavailable")
    event_id = record_key(ctx, case.id, "case-event", key)
    existing = db.get(CaseEvent, event_id)
    if existing:
        return json_record(existing)
    if case.status == "closed" or body.event_date < case.opened_on:
        raise HTTPException(422, "Use an open case and a date on or after its opening date")
    if body.cost and body.kind not in {"service_requested", "inspection", "repair", "replacement"}:
        raise HTTPException(422, "Record costs on service, inspection, repair or replacement entries")
    expense_id = None
    if body.cost:
        from datetime import datetime, time
        from zoneinfo import ZoneInfo
        warranty = db.get(Obligation, case.obligation_id)
        values = ObligationInput(title=f"{body.kind.replace('_', ' ').title()} · {case.title}"[:160],
                                 category="Warranty service", kind="maintenance", asset_id=warranty.asset_id,
                                 due_date=body.event_date, amount=body.cost, reminder_days=[]).model_dump()
        expense = insert_obligation(db, ctx, dict(values, source="warranty case"))
        expense.status = "completed"
        expense.confirmed_amount = body.cost
        expense.completed_at = datetime.combine(body.event_date, time(12), ZoneInfo("Asia/Kolkata"))
        add_history(db, ctx, expense, "completed", "Confirmed service cost")
        expense_id = expense.id
    if body.kind in {"submitted", "approved", "declined", "closed", "service_requested"}:
        case.status = body.kind
    event = CaseEvent(id=event_id, case_id=case.id, expense_id=expense_id, **body.model_dump())
    db.add(event)
    audit(db, ctx, "warranty." + body.kind, case.id)
    db.commit()
    return json_record(event)


def family(db, ctx):
    if db.get(Workspace, ctx.workspace_id).kind != "family":
        raise HTTPException(403, "Switch to a family workspace")


def profile(db, ctx, key):
    family(db, ctx)
    row = db.scalar(select(Dependent).where(Dependent.id == key, Dependent.workspace_id == ctx.workspace_id,
                                           Dependent.owner_id == ctx.user_id))
    if not row:
        raise HTTPException(404, "Profile unavailable for editing")
    return row


@router.get("/family/profiles")
def profiles(ctx: Context = READ, db: Session = DB):
    family(db, ctx)
    rows = db.scalars(select(Dependent).where(Dependent.workspace_id == ctx.workspace_id,
                      or_(Dependent.owner_id == ctx.user_id, Dependent.shared.is_(True))).order_by(Dependent.name)).all()
    links = {}
    if rows:
        query = visible(ctx, Obligation).join(ProfileTask).with_only_columns(ProfileTask.profile_id, Obligation.id, Obligation.title)
        for pid, oid, title in db.execute(query.where(ProfileTask.profile_id.in_([r.id for r in rows]))):
            links.setdefault(pid, []).append(dict(id=oid, title=title))
    return [dict(**json_record(r), responsibilities=links.get(r.id, []), can_edit=r.owner_id == ctx.user_id and ctx.role != "viewer") for r in rows]


@router.post("/family/profiles", status_code=201)
def create_profile(body: ProfileInput, ctx: Context = WRITE, db: Session = DB):
    family(db, ctx)
    row = Dependent(workspace_id=ctx.workspace_id, owner_id=ctx.user_id, **body.model_dump())
    db.add(row)
    db.flush()
    audit(db, ctx, "profile.created", row.id)
    db.commit()
    return json_record(row)


@router.put("/family/profiles/{key}")
def edit_profile(key: str, body: ProfileInput, ctx: Context = WRITE, db: Session = DB):
    row = profile(db, ctx, key)
    for field, value in body.model_dump().items():
        setattr(row, field, value)
    audit(db, ctx, "profile.updated", row.id)
    db.commit()
    return json_record(row)


@router.post("/family/profiles/{key}/responsibilities")
def link(key: str, body: LinkTask, ctx: Context = WRITE, db: Session = DB):
    row = profile(db, ctx, key)
    task = lookup(db, ctx, Obligation, body.obligation_id, write=True)
    from sqlalchemy.dialects.postgresql import insert as pg_insert
    from sqlalchemy.dialects.sqlite import insert as sqlite_insert
    insert = pg_insert if db.bind.dialect.name == "postgresql" else sqlite_insert
    db.execute(insert(ProfileTask).values(profile_id=row.id, obligation_id=task.id).on_conflict_do_nothing())
    db.commit()
    return {"linked": True}


@router.delete("/family/profiles/{key}/responsibilities/{task_id}")
def unlink(key: str, task_id: str, ctx: Context = WRITE, db: Session = DB):
    row = profile(db, ctx, key)
    entry = db.get(ProfileTask, (row.id, task_id))
    if entry:
        db.delete(entry)
        db.commit()
    return {"unlinked": True}


@router.delete("/family/profiles/{key}")
def delete_profile(key: str, ctx: Context = WRITE, db: Session = DB):
    row = profile(db, ctx, key)
    audit(db, ctx, "profile.removed", row.id)
    db.delete(row)
    db.commit()
    return {"deleted": True}


class ApplicationEvent(Base):
    __tablename__ = "trn_application_events"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    obligation_id: Mapped[str] = mapped_column(ForeignKey("trn_obligations.id", ondelete="CASCADE"), index=True)
    followup_id: Mapped[str | None] = mapped_column(ForeignKey("trn_obligations.id", ondelete="SET NULL"))
    stage: Mapped[str] = mapped_column(String(80))
    event_date: Mapped[date]
    note: Mapped[str] = mapped_column(Text)


class ApplicationUpdate(Body):
    obligation_id: str
    stage: str = Field(min_length=1, max_length=80)
    event_date: date
    note: str = Field("", max_length=3000)
    follow_up: date | None = None


@router.get("/opportunities/history")
def opportunity_history(ctx: Context = READ, db: Session = DB):
    query = select(ApplicationEvent).where(ApplicationEvent.workspace_id == ctx.workspace_id, ApplicationEvent.owner_id == ctx.user_id,
                ApplicationEvent.obligation_id.in_(visible(ctx, Obligation).with_only_columns(Obligation.id)))
    return [json_record(row) for row in db.scalars(query.order_by(ApplicationEvent.event_date.desc(), ApplicationEvent.id))]


@router.post("/opportunities/history", status_code=201)
def add_application_update(body: ApplicationUpdate, key: RetryKey = None, ctx: Context = WRITE, db: Session = DB):
    obligation = lookup(db, ctx, Obligation, body.obligation_id, write=True, lock=True)
    stage_id = record_key(ctx, obligation.id, "application-event", key)
    existing = db.get(ApplicationEvent, stage_id)
    if existing:
        return json_record(existing)
    if obligation.kind != "opportunity":
        raise HTTPException(422, "Choose an opportunity responsibility")
    followup_id = None
    if body.follow_up:
        if body.follow_up < body.event_date:
            raise HTTPException(422, "Follow-up is earlier than the recorded event")
        values = ObligationInput(title=f"Follow up · {obligation.title}"[:160], kind="preparation", category="Application follow-up",
                                 due_date=body.follow_up).model_dump()
        followup_id = insert_obligation(db, ctx, dict(values, source="application history")).id
    row = ApplicationEvent(id=stage_id, owner_id=ctx.user_id, workspace_id=ctx.workspace_id, followup_id=followup_id,
                           **body.model_dump(exclude={"follow_up"}))
    db.add(row)
    db.flush()
    audit(db, ctx, "opportunity.stage_recorded", row.id)
    db.commit()
    return json_record(row)
