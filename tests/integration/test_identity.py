from decimal import Decimal
import secrets

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import Session, sessionmaker

from backend.api.core import Base, LoginSession, User, get_db
from backend.api.main import app


@pytest.fixture
def clients(tmp_path, monkeypatch):
    monkeypatch.delenv("REQUIRE_EMAIL_VERIFICATION", raising=False)
    engine = create_engine(f"sqlite:///{tmp_path}/identity.db", connect_args={"check_same_thread": False})
    event.listen(engine, "connect", lambda connection, _: connection.execute("PRAGMA foreign_keys=ON"))
    Base.metadata.create_all(engine)
    factory = sessionmaker(engine, expire_on_commit=False)

    def db():
        with factory() as session:
            yield session
    app.dependency_overrides[get_db] = db
    try:
        yield TestClient(app), TestClient(app), factory
    finally:
        app.dependency_overrides.pop(get_db)
        engine.dispose()


def register(client, name):
    password = secrets.token_urlsafe(18)
    response = client.post("/api/auth/register", json={"name": name, "email": f"{name}@example.org", "password": password})
    assert response.status_code == 201, response.text
    assert response.json() == {"verification_required": False}
    assert "set-cookie" not in response.headers
    assert client.get("/api/me").status_code == 401
    login = client.post("/api/auth/login", json={"email":f"{name}@example.org", "password":password})
    assert login.status_code == 200
    me = login.json()
    assert me["onboarding_complete"] is False
    client.headers["X-CSRF-Token"] = me["csrf_token"]
    return me, password


def test_identity_logout_login_and_deletion(clients):
    client, other, factory = clients
    assert client.get("/api/me").status_code == 401
    me, password = register(client, "owner")
    assert "HttpOnly" in client.post("/api/auth/login", json={"email": me["email"], "password": password}).headers["set-cookie"]
    # Login rotated the csrf token.
    assert client.post("/api/auth/logout").status_code == 403
    client.headers["X-CSRF-Token"] = client.get("/api/me").json()["csrf_token"]
    assert client.post("/api/auth/logout").status_code == 200
    assert client.get("/api/me").status_code == 401
    response = client.post("/api/auth/login", json={"email": me["email"], "password": password})
    assert response.status_code == 200
    client.headers["X-CSRF-Token"] = response.json()["csrf_token"]
    assert other.post("/api/workspaces/" + me["workspace_id"] + "/switch").status_code == 401
    exported = client.get("/api/account/export").json()
    assert exported["profile"]["id"] == me["id"]
    assert "password_hash" not in str(exported)
    assert client.request("DELETE", "/api/account", json={"password": "wrong"}).status_code == 403
    assert client.request("DELETE", "/api/account", json={"password": password}).status_code == 200
    assert client.get("/api/me").status_code == 401
    with factory() as db:
        assert not db.scalar(select(User))
        assert not db.scalar(select(LoginSession))


def test_workspace_consent_revocation_and_viewer_permission(clients):
    owner, member, _ = clients
    owner_me, _ = register(owner, "owner")
    member_me, _ = register(member, "member")
    family = owner.post("/api/workspaces", json={"name": "Household"}).json()
    family_id = family["workspace_id"]
    assert member.post(f"/api/workspaces/{family_id}/switch").status_code == 404
    invitation = owner.post("/api/family/invitations", json={"email": member_me["email"], "role": "viewer"})
    assert invitation.status_code == 201
    code = invitation.json()["token"]
    assert owner.post("/api/family/join", json={"token": code}).status_code == 404
    assert member.post("/api/family/join", json={"token": code}).json()["role"] == "viewer"
    assert member.post("/api/family/join", json={"token": code}).status_code == 404
    assert member.post("/api/obligations", json={"title": "Viewer edit"}).status_code == 403
    assert member.get("/api/family/invitations").status_code == 403
    assert member.delete(f"/api/family/members/{owner_me['id']}").status_code == 403
    assert owner.patch(f"/api/family/members/{member_me['id']}", json={"role": "admin"}).status_code == 200
    assert member.get("/api/me").json()["role"] == "admin"
    assert member.patch(f"/api/family/members/{owner_me['id']}", json={"role": "member"}).status_code == 403
    assert owner.delete(f"/api/family/members/{member_me['id']}").status_code == 200
    assert member.get("/api/me").json()["workspace_id"] == member_me["workspace_id"]
    assert member.post(f"/api/workspaces/{family_id}/switch").status_code == 404


def test_cross_site_csrf_and_small_password(clients):
    client, _, _ = clients
    assert client.post("/api/auth/register", json={"name": "Test", "email": "a@example.org", "password": "short"}).status_code == 422
    me, _ = register(client, "test")
    assert me["role"] == "owner"
    assert client.post("/api/workspaces", json={"name": "x"}, headers={"Origin": "https://outside.invalid"}).status_code == 403
    assert client.post("/api/workspaces", json={"name": "x"}, headers={"X-CSRF-Token": ""}).status_code == 403


def test_password_reset_revokes_active_session(clients, monkeypatch):
    client, other, _ = clients
    inbox = []
    class Mailbox:
        def __init__(self, *args, **kwargs):
            pass
        def __enter__(self):
            return self
        def __exit__(self, *args):
            pass
        def send_message(self, msg):
            inbox.append(msg)
        def starttls(self, **kwargs):
            pass
    monkeypatch.setenv("SMTP_HOST", "local-test")
    monkeypatch.setattr("backend.api.auth.smtplib.SMTP", Mailbox)
    me, old = register(client, "recovery")
    assert other.post("/api/auth/forgot", json={"email": me["email"]}).status_code == 200
    raw = inbox[-1].get_content().strip().splitlines()[-1]
    password = secrets.token_urlsafe(16)
    assert other.post("/api/auth/reset", json={"token": raw, "password": password}).status_code == 200
    assert other.post("/api/auth/reset", json={"token": raw, "password": password}).status_code == 400
    assert client.get("/api/me").status_code == 401
    assert other.post("/api/auth/login", json={"email": me["email"], "password": old}).status_code == 401
    assert other.post("/api/auth/login", json={"email": me["email"], "password": password}).status_code == 200


def test_case_history_connects_paid_repair_and_followup(clients):
    client, outsider, _ = clients
    register(client, "warranty")
    register(outsider, "outsider")
    warranty = client.post("/api/obligations", json={"title":"Laptop cover","kind":"warranty"}).json()
    claim = client.post("/api/warranty/cases", json={"obligation_id":warranty["id"],"opened_on":"2026-11-01","title":"Display failure"}).json()
    update = {"kind":"repair","event_date":"2026-11-07","note":"Panel replaced","cost":"1250.50"}
    assert outsider.post(f"/api/warranty/cases/{claim['id']}/events",json=update).status_code == 404
    from uuid import uuid4
    retry = {"Idempotency-Key":str(uuid4())}
    event = client.post(f"/api/warranty/cases/{claim['id']}/events",json=update, headers=retry)
    replay = client.post(f"/api/warranty/cases/{claim['id']}/events",json=update, headers=retry)
    assert replay.json()["id"] == event.json()["id"]
    assert event.status_code == 201, event.text
    expense = client.get("/api/obligations/"+event.json()["expense_id"]).json()
    assert expense["kind"] == "maintenance"
    assert expense["status"] == "completed"
    assert Decimal(str(expense["confirmed_amount"])) == Decimal("1250.50")
    assert len(client.get("/api/warranty/cases").json()[0]["events"]) == 1
    opening = client.post("/api/obligations", json={"title":"Fellowship","kind":"opportunity"}).json()
    stage = {"stage":"Interview","event_date":"2026-11-02","follow_up":"2026-11-10","obligation_id":opening["id"]}
    application = client.post("/api/opportunities/history", json=stage)
    assert application.status_code == 201, application.text
    task = client.get("/api/obligations/"+application.json()["followup_id"]).json()
    assert task["due_date"] == "2026-11-10"
    assert outsider.get("/api/opportunities/history").json() == []


def test_dependent_profile_privacy_and_link_permissions(clients):
    owner, relative, _ = clients
    register(owner, "caregiver")
    me, _ = register(relative, "relative")
    owner.post("/api/workspaces", json={"name":"Family"})
    token = owner.post("/api/family/invitations", json={"email":me["email"],"role":"member"}).json()["token"]
    relative.post("/api/family/join", json={"token":token})
    person = {"name":"Alex","relationship":"Parent","shared":False}
    profile = owner.post("/api/family/profiles", json=person)
    assert profile.status_code == 201
    key = profile.json()["id"]
    task = owner.post("/api/obligations", json={"title":"Appointment","kind":"health","visibility":"private"}).json()
    assert owner.post(f"/api/family/profiles/{key}/responsibilities",json={"obligation_id":task["id"]}).status_code == 200
    assert relative.get("/api/family/profiles").json() == []
    assert relative.delete("/api/family/profiles/"+key).status_code == 404
    assert owner.put("/api/family/profiles/"+key, json={**person, "shared":True}).status_code == 200
    shared = relative.get("/api/family/profiles").json()[0]
    assert not shared["can_edit"] and shared["responsibilities"] == []
    assert owner.get("/api/family/profiles").json()[0]["responsibilities"][0]["id"] == task["id"]
    owner.put("/api/family/profiles/"+key, json=person)
    assert relative.get("/api/family/profiles").json() == []


def test_verification_gate_preferences_and_login_throttle(clients, monkeypatch):
    client, other, factory = clients
    mailbox = []
    def send(db,user,purpose):
        from backend.api.core import AccountToken, digest, now, token
        raw = token()
        db.add(AccountToken(id=digest(raw), user_id=user.id, purpose=purpose, expires=now()+600))
        mailbox.append(raw)
    monkeypatch.setenv("REQUIRE_EMAIL_VERIFICATION","true")
    monkeypatch.setattr("backend.api.auth.send_challenge",send)
    password = secrets.token_urlsafe(18)
    body = {"name":"Veronica","email":"v@example.org","password":password}
    assert client.post("/api/auth/register", json=body).json() == {"verification_required":True}
    credentials = {"email":body["email"],"password":password}
    assert client.post("/api/auth/login",json=credentials).status_code == 403
    assert client.post("/api/auth/verify",json={"token":mailbox[0]}).status_code == 200
    result = client.post("/api/auth/login",json=credentials)
    assert result.status_code == 200
    client.headers["X-CSRF-Token"] = result.json()["csrf_token"]
    assert client.get("/api/preferences").json()["timezone"] == "Asia/Kolkata"
    assert client.patch("/api/preferences",json={"theme":"dark","timezone":"Pacific/Auckland"}).json()["theme"] == "dark"
    assert client.patch("/api/preferences",json={"timezone":"made/up"}).status_code == 422
    assert client.get("/api/preferences").json()["timezone"] == "Pacific/Auckland"
    from backend.api.auth import digest
    from backend.api.core import RateBucket, now
    with factory() as db:
        row = db.get(RateBucket, digest(f"login/testclient/{now() // 900}"))
        row.hits = 20
        db.commit()
    assert other.post("/api/auth/login",json=credentials).status_code == 429


def test_demo_retention_and_scoped_export(clients, monkeypatch):
    from backend.api.core import now
    from backend.api.retention import purge_expired
    client, guest, factory = clients
    monkeypatch.setenv("ENABLE_DEMO", "true")
    me = client.post("/api/auth/demo").json()
    client.headers["X-CSRF-Token"] = me["csrf_token"]
    visitor, _ = register(guest, "visitor")
    assert client.get("/api/account/export").json()["records"]["trn_obligations"]
    assert guest.get("/api/account/export").json()["records"]["trn_obligations"] == []
    with factory() as db:
        db.get(User, me["id"]).created = now() - 8 * 86400
        db.commit()
        assert purge_expired(db) == 1
        assert db.get(User, visitor["id"])
    assert client.get("/api/me").status_code == 401
    assert guest.get("/api/me").status_code == 200
