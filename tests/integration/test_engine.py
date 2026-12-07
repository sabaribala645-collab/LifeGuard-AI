from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker

from backend.api import engine as service
from backend.api.core import Base, Context, Member, User, get_db
from backend.api.engine_models import Job, Notification, Obligation, Receipt
from backend.api.main import app
from backend.worker.main import dispatch_one


@pytest.fixture
def family(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path}/test.db", connect_args={"check_same_thread": False})
    event.listen(engine, "connect", lambda connection, _: connection.execute("PRAGMA foreign_keys=ON"))
    Base.metadata.create_all(engine)
    factory = sessionmaker(engine, expire_on_commit=False)

    def sessions():
        with factory() as db:
            yield db

    app.dependency_overrides[get_db] = sessions
    try:
        client = TestClient(app)
        me = client.post("/api/auth/demo").json()
        client.headers["X-CSRF-Token"] = me["csrf_token"]
        yield client, factory, me
    finally:
        app.dependency_overrides.pop(get_db)
        engine.dispose()


def create(client, path, body):
    result = client.post("/api/" + path, json=body)
    assert result.status_code in {200, 201}, result.text
    return result.json()


def test_renewal_readiness_and_history(family):
    c, _, _ = family
    asset = create(c, "assets", {"name": "Test bike", "category": "Bike"})
    assert len(c.get(f"/api/assets/{asset['id']}/suggestions").json()) == 6
    d = service.today() + timedelta(days=6)
    old = create(
        c,
        "obligations",
        dict(
            title="Bike policy",
            category="Insurance",
            kind="expiry",
            asset_id=asset["id"],
            expiry_date=str(d),
            amount="123.75",
        ),
    )
    trip = create(
        c,
        "activities",
        dict(
            name="Visit Mysuru",
            category="Bike trip",
            start_date=str(d),
            end_date=str(d + timedelta(days=2)),
            asset_id=asset["id"],
            requirements=["Insurance"],
        ),
    )

    def issues():
        return [f for f in c.get("/api/readiness").json() if f["activity_id"] == trip["id"]]

    assert any(f["type"] == "expiry_conflict" and f["obligation_id"] == old["id"] for f in issues())
    tasks = create(c, "activities/" + trip["id"] + "/prepare", {})
    assert tasks and create(c, "activities/" + trip["id"] + "/prepare", {}) == []
    nxt = create(
        c,
        "obligations/" + old["id"] + "/renew",
        {"expiry_date": str(d + timedelta(days=365)), "amount": "135.20"},
    )
    assert nxt["previous_id"] == old["id"]
    assert not issues()
    assert c.get("/api/obligations/" + old["id"]).json()["status"] == "renewed"
    assert len(c.get("/api/obligations/" + old["id"] + "/history").json()) == 2
    assert c.delete("/api/assets/" + asset["id"]).status_code == 409
    assert any(
        e["target"] == asset["id"] and e["source"] == nxt["id"]
        for e in c.get("/api/graph").json()["edges"]
    )


def test_partial_recovery_and_simulation(family):
    c, factory, _ = family
    row = create(
        c,
        "obligations",
        {"title": "Deposit", "kind": "recovery", "amount": "100.99", "due_date": str(service.today())},
    )
    path = "obligations/" + row["id"] + "/receive"
    assert Decimal(str(create(c, path, {"amount": "30.01"})["confirmed_amount"])) == Decimal("30.01")
    assert c.post("/api/" + path, json={"amount": "71.01"}).status_code == 422
    assert create(c, path, {"amount": "70.98"})["status"] == "completed"
    assert c.post("/api/" + path, json={"amount": "0.01"}).status_code == 409
    summary = c.get("/api/finance").json()
    assert Decimal(str(summary["received"])) == Decimal("100.99")
    simulated = create(
        c,
        "finance/simulate",
        {"month": summary["month"], "additional_expense": "250", "opening_balance": "50"},
    )
    assert (
        Decimal(str(simulated["projected_balance"])) == Decimal(str(summary["projected_balance"])) - 200
    )
    with factory() as db:
        assert len(list(db.scalars(select(Receipt)))) == 2


def test_month_end_and_leap_year(family):
    c, factory, _ = family
    jan = create(
        c,
        "obligations",
        {
            "title": "Rent",
            "kind": "bill",
            "recurrence": "monthly",
            "due_date": "2028-01-31",
            "amount": "50.00",
        },
    )
    create(c, "obligations/" + jan["id"] + "/complete", {})
    with factory() as db:
        feb = db.scalar(select(Obligation).where(Obligation.previous_id == jan["id"]))
        assert feb.due_date == date(2028, 2, 29)
        feb_id = feb.id
    create(c, "obligations/" + feb_id + "/complete", {})
    with factory() as db:
        assert db.scalar(select(Obligation).where(Obligation.previous_id == feb_id)).due_date == date(
            2028, 3, 31
        )
    assert service.next_date(date(2028, 2, 29), "annual") == date(2029, 2, 28)


def test_worker_retry_dedup_and_reschedule(family):
    c, factory, _ = family
    assert (
        c.put("/api/notification-preferences", json={"quiet_start": 0, "quiet_end": 0}).status_code
        == 200
    )
    row = create(
        c,
        "obligations",
        {"title": "Deadline", "due_date": str(service.today()), "reminder_days": [0, 0]},
    )
    with factory() as db:
        job = db.scalar(select(Job).where(Job.obligation_id == row["id"]))
        job.run_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        db.commit()
        while dispatch_one(db):
            pass
    with factory() as db:
        assert not dispatch_one(db)
        notifications = list(
            db.scalars(select(Notification).where(Notification.obligation_id == row["id"]))
        )
        assert len(notifications) == 1
        n = notifications[0].id
    assert c.post("/api/notifications/" + n + "/snooze").json()["state"] == "snoozed"
    assert n not in {r["id"] for r in c.get("/api/notifications").json()}
    assert (
        c.patch(
            "/api/obligations/" + row["id"], json={"due_date": str(service.today() + timedelta(days=8))}
        ).status_code
        == 200
    )
    create(c, "obligations/" + row["id"] + "/complete", {})
    with factory() as db:
        assert not list(
            db.scalars(select(Job).where(Job.obligation_id == row["id"], Job.status == "pending"))
        )


def test_private_records_and_emergency_revocation(family):
    c, factory, me = family
    with factory() as db:
        u = User(email="second@example.invalid", name="Second", password_hash="disabled")
        db.add(u)
        db.flush()
        db.add(Member(workspace_id=me["workspace_id"], user_id=u.id, role="viewer"))
        db.commit()
        other = Context(u.id, me["workspace_id"], "viewer")
    card = create(
        c,
        "emergency",
        {"name": "Private contact", "phone": "000", "medical_info": "Private demo information"},
    )
    with factory() as db:
        assert not service.emergency(db, other)
        assert not service.list_visible(db, other, Obligation)
    create(c, "emergency/" + card["id"] + "/share", {"user_id": other.user_id})
    with factory() as db:
        assert service.emergency(db, other)[0]["id"] == card["id"]
    assert c.delete("/api/emergency/" + card["id"] + "/share/" + other.user_id).status_code == 204
    with factory() as db:
        assert not service.emergency(db, other)


def test_cross_workspace_and_csv_export(family):
    c, _, _ = family
    row = create(c, "obligations", {"title": "=formula"})
    other = TestClient(app)
    me = other.post("/api/auth/demo").json()
    other.headers["X-CSRF-Token"] = me["csrf_token"]
    assert other.get("/api/obligations/" + row["id"]).status_code == 404
    assert other.patch("/api/obligations/" + row["id"], json={"title": "edited"}).status_code == 404
    assert "'=formula" in c.get("/api/reports.csv").text


def test_dependency_validation_cycle_and_partial_links(family):
    c, _, _ = family
    first = create(c, "obligations", {"title": "Collect invoice"})
    claim = create(
        c, "obligations", {"title": "Submit claim", "kind": "warranty", "dependency_ids": [first["id"]]}
    )
    assert c.get("/api/obligations/" + claim["id"]).json()["dependency_ids"] == [first["id"]]
    bad = c.patch("/api/obligations/" + first["id"], json={"dependency_ids": [claim["id"]]})
    assert bad.status_code == 422
    assert c.get("/api/obligations/" + first["id"]).json()["dependency_ids"] == []
    assert any(
        f["type"] == "pending_dependency" and f["obligation_id"] == claim["id"]
        for f in c.get("/api/readiness").json()
    )
    create(c, "obligations/" + first["id"] + "/complete", {})
    assert not any(
        f["type"] == "pending_dependency" and f["obligation_id"] == claim["id"]
        for f in c.get("/api/readiness").json()
    )


def test_subscription_price_history_and_duplicates(family):
    c, _, _ = family
    body = {
        "title": "Studio Plus",
        "kind": "subscription",
        "recurrence": "monthly",
        "due_date": str(service.today()),
        "amount": "19.99",
    }
    row = create(c, "obligations", body)
    other = create(c, "obligations", {**body, "title": "Studio  Plus"})
    assert c.patch("/api/obligations/" + row["id"], json={"amount": "24.99"}).status_code == 200
    prices = c.get(f"/api/subscriptions/{row['id']}/prices").json()
    assert [p["amount"] for p in prices] == ["19.99", "24.99"]
    summary = c.get("/api/subscriptions").json()
    assert any(set(group) == {row["id"], other["id"]} for group in summary["possible_duplicates"])
    create(c, "obligations/" + row["id"] + "/cancel", {})
    assert row["id"] in {r["id"] for r in c.get("/api/subscriptions").json()["cancelled"]}


def test_dst_quiet_hours_and_preference_reschedule(family):
    from backend.api.engine_notifications import after_quiet, schedule_at
    from zoneinfo import ZoneInfo

    zone = ZoneInfo("America/New_York")
    assert (
        schedule_at(date(2028, 3, 12), 0, zone, {"hour": 9, "quiet_start": 21, "quiet_end": 8}).hour
        == 13
    )
    assert after_quiet(datetime(2028, 3, 12, 22, tzinfo=zone), 21, 8) == datetime(
        2028, 3, 13, 8, tzinfo=zone
    )
    c, factory, me = family
    due = service.today() + timedelta(days=5)
    row = create(
        c, "obligations", {"title": "At a fixed local hour", "due_date": str(due), "reminder_days": [0]}
    )
    assert c.patch("/api/preferences", json={"timezone": "Europe/London"}).status_code == 200
    assert (
        c.put(
            "/api/notification-preferences", json={"hour": 22, "quiet_start": 21, "quiet_end": 8}
        ).status_code
        == 200
    )
    with factory() as db:
        actual = db.scalar(select(Job.run_at).where(Job.obligation_id == row["id"]))
        expected = schedule_at(
            due, 0, ZoneInfo("Europe/London"), {"hour": 22, "quiet_start": 21, "quiet_end": 8}
        )
        assert actual.replace(tzinfo=timezone.utc) == expected


def test_delivery_provider_failures_retry_and_disabled_channel(family, monkeypatch):
    import smtplib
    from backend.api.engine_models import Delivery
    from backend.worker import delivery

    c, factory, me = family
    monkeypatch.setenv("SMTP_HOST", "synthetic.invalid")
    assert c.put("/api/notification-preferences", json={"email_enabled": True}).status_code == 422
    with factory() as db:
        db.get(User, me["id"]).verified = True
        db.commit()
    assert (
        c.put(
            "/api/notification-preferences",
            json={"email_enabled": True, "quiet_start": 0, "quiet_end": 0},
        ).status_code
        == 200
    )
    row = create(
        c,
        "obligations",
        {"title": "Finance reminder", "due_date": str(service.today()), "reminder_days": [0]},
    )
    with factory() as db:
        db.scalar(select(Job).where(Job.obligation_id == row["id"])).run_at = datetime.now(
            timezone.utc
        ) - timedelta(days=1)
        db.commit()
        while dispatch_one(db):
            pass
        owned = db.scalar(select(Notification.id).where(Notification.obligation_id == row["id"]))
        out = db.scalar(select(Delivery).where(Delivery.notification_id == owned))
        assert out
        out_id = out.id

    def fail(*args):
        raise smtplib.SMTPException("Synthetic test failure")

    monkeypatch.setattr(delivery, "send_mail", fail)
    with factory() as db:
        while delivery.dispatch_delivery(db):
            pass
        out = db.get(Delivery, out_id)
        assert out.state == "pending" and out.attempts == 1 and out.last_error == "SMTPException"
        out.run_at = datetime.now(timezone.utc) - timedelta(seconds=2)
        db.commit()
    assert c.put("/api/notification-preferences", json={"email_enabled": False}).status_code == 200
    with factory() as db:
        assert delivery.dispatch_delivery(db)
        assert db.get(Delivery, out_id).state == "cancelled"


def test_incomplete_document_dates_explicit_readiness(family):
    c, factory, me = family
    from backend.api.vault import Document

    with factory() as db:
        doc = Document(
            owner_id=me["id"],
            workspace_id=me["workspace_id"],
            title="Travel insurance",
            category="Insurance",
        )
        db.add(doc)
        db.commit()
        key = doc.id
    start = service.today() + timedelta(days=7)
    trip = create(
        c,
        "activities",
        {
            "name": "Travel",
            "start_date": str(start),
            "end_date": str(start + timedelta(days=2)),
            "document_ids": [key],
        },
    )

    def findings():
        return [f["type"] for f in c.get("/api/readiness").json() if f["activity_id"] == trip["id"]]

    assert findings() == ["missing_document_validity"]
    assert c.patch("/api/activities/" + trip["id"], json={"visibility": "shared"}).status_code == 422
    with factory() as db:
        db.get(Document, key).expiry_date = start + timedelta(days=1)
        db.commit()
    assert findings() == ["document_expiry_conflict"]


def test_external_delivery_routes_content_and_push_consent(family, monkeypatch):
    import base64
    from backend.worker import delivery
    from backend.api.engine_models import Delivery

    c, factory, me = family
    monkeypatch.setenv("VAPID_SUBJECT", "mailto:test@example.invalid")
    monkeypatch.setenv("VAPID_PUBLIC_KEY", "test public")
    monkeypatch.setenv("VAPID_PRIVATE_KEY", "test private")
    keys = {
        k: base64.urlsafe_b64encode(v).decode().rstrip("=")
        for k, v in (("auth", b"z" * 16), ("p256dh", b"\x04" + b"z" * 64))
    }
    assert (
        c.post(
            "/api/push-devices", json={"endpoint": "https://example.invalid/push", "keys": keys}
        ).status_code
        == 422
    )
    registered = create(
        c, "push-devices", {"endpoint": "https://fcm.googleapis.com/fcm/send/synthetic", "keys": keys}
    )
    assert (
        c.put(
            "/api/notification-preferences",
            json={"push_enabled": True, "quiet_start": 0, "quiet_end": 0},
        ).status_code
        == 200
    )
    sent = []
    monkeypatch.setattr(delivery, "send_push", lambda device: sent.append(device.id))
    with factory() as db:
        job = db.scalar(select(Job).where(Job.status == "pending").limit(1))
        job.run_at = datetime.now(timezone.utc) - timedelta(hours=1)
        db.commit()
        while dispatch_one(db):
            pass
        while delivery.dispatch_delivery(db):
            pass
        assert registered["id"] in sent
        assert db.scalar(
            select(Delivery).where(Delivery.channel == "push", Delivery.state == "delivered")
        )
    assert c.delete("/api/push-devices/" + registered["id"]).status_code == 204


def test_recovery_idempotency_and_amount_integrity(family):
    c, _, _ = family
    row = create(c, "obligations", {"title": "Claims refund", "kind": "recovery", "amount": "30.00"})
    url = "/api/obligations/" + row["id"] + "/receive"
    headers = {"Idempotency-Key": "test-receipt-one"}
    for _ in range(2):
        res = c.post(url, json={"amount": "20.00"}, headers=headers)
        assert res.status_code == 200, res.text
        assert Decimal(str(res.json()["confirmed_amount"])) == 20
    assert c.post(url, json={"amount": "12.00"}, headers=headers).status_code == 409
    assert c.patch("/api/obligations/" + row["id"], json={"amount": "10.00"}).status_code == 422
    assert c.patch("/api/obligations/" + row["id"], json={"kind": "bill"}).status_code == 422
    items = c.get("/api/obligations/" + row["id"] + "/receipts").json()
    assert len(items) == 1 and items[0]["amount"] == 20


def test_escalation_requires_both_consents_and_current_assignment(family):
    from backend.api.engine_models import ReminderPreference

    c, factory, me = family
    with factory() as db:
        other = User(name="Partner", email="partner@example.invalid", password_hash="disabled")
        db.add(other)
        db.flush()
        db.add(Member(user_id=other.id, workspace_id=me["workspace_id"], role="member"))
        db.add(
            ReminderPreference(user_id=other.id, receive_assignments=True, quiet_start=0, quiet_end=0)
        )
        db.commit()
        recipient = Context(other.id, me["workspace_id"], "member")
    assert (
        c.put(
            "/api/notification-preferences",
            json={"escalate_assignments": True, "quiet_start": 0, "quiet_end": 0},
        ).status_code
        == 200
    )
    row = create(
        c,
        "obligations",
        {
            "title": "Household payment",
            "visibility": "shared",
            "assignee_id": recipient.user_id,
            "due_date": str(service.today()),
            "reminder_days": [0],
        },
    )
    with factory() as db:
        db.scalar(select(Job).where(Job.obligation_id == row["id"])).run_at = datetime.now(
            timezone.utc
        ) - timedelta(minutes=1)
        db.commit()
        while dispatch_one(db):
            pass
        assert any(n["obligation_id"] == row["id"] for n in service.notifications(db, recipient))
    assert c.patch("/api/obligations/" + row["id"], json={"assignee_id": None}).status_code == 200
    with factory() as db:
        assert not service.notifications(db, recipient)
