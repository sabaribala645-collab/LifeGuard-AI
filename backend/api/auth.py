"""Local identity, explicit workspace membership, and single-use email challenges."""
import os
import smtplib
import ssl
from decimal import Decimal
from email.message import EmailMessage
from typing import Literal

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy import delete, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .core import (
    AccountToken, AuditEvent, Base, Context, Invitation, LoginSession, Member, Preference, RateBucket,
    User, Workspace, audit, digest, get_context, get_db, login_session, now, token, uid,
)

router = APIRouter()
hasher = PasswordHasher()
dummy_hash = hasher.hash(token())
SESSION_TTL = 60 * 60 * 24 * 7


class Payload(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=False)


class EmailInput(Payload):
    email: EmailStr


class Credentials(EmailInput):
    password: str = Field(min_length=1, max_length=256)


class Registration(Credentials):
    name: str = Field(min_length=1, max_length=100, pattern=r"\S")
    password: str = Field(min_length=12, max_length=256)


class TokenInput(Payload):
    token: str = Field(min_length=20, max_length=128)


class ResetInput(TokenInput):
    password: str = Field(min_length=12, max_length=256)


class PasswordInput(Payload):
    password: str = Field(max_length=256)


class WorkspaceInput(Payload):
    name: str = Field(min_length=1, max_length=100, pattern=r"\S")


class RoleInput(Payload):
    role: Literal["admin", "member", "viewer"]


class InviteInput(RoleInput, EmailInput):
    pass


def limit(db: Session, request: Request, scope: str, limit_count: int = 20):
    # Trust only the direct peer, never arbitrary forwarded addresses.
    address = request.client.host if request.client else "local"
    window = now() // 900
    key = digest(f"{scope}/{address}/{window}")
    db.execute(delete(RateBucket).where(RateBucket.expires < now()))
    insert = pg_insert if db.bind.dialect.name == "postgresql" else sqlite_insert
    stmt = insert(RateBucket).values(key=key, hits=1, expires=(window + 1) * 900)
    stmt = stmt.on_conflict_do_update(index_elements=["key"], set_={"hits": RateBucket.hits + 1})
    hits = db.scalar(stmt.returning(RateBucket.hits))
    db.commit()
    if hits > limit_count:
        raise HTTPException(429, "Too many attempts. Try again in 15 minutes.", headers={"Retry-After": "900"})


def password_matches(encoded: str, password: str) -> bool:
    try:
        return hasher.verify(encoded, password)
    except (VerificationError, InvalidHashError):
        return False


def create_workspace(db: Session, owner: User, kind: str, name: str) -> Workspace:
    workspace = Workspace(id=uid(), name=name.strip(), kind=kind, owner_id=owner.id)
    db.add(workspace)
    db.flush()
    db.add(Member(workspace_id=workspace.id, user_id=owner.id, role="owner"))
    db.flush()
    return workspace


def identity(db: Session, session: LoginSession) -> dict:
    user = db.get(User, session.user_id)
    rows = db.execute(select(Workspace, Member.role).join(Member).where(Member.user_id == user.id).order_by(Workspace.kind.desc(), Workspace.name))
    workspaces = [dict(id=w.id, name=w.name, kind=w.kind, role=role) for w, role in rows]
    role = next((w["role"] for w in workspaces if w["id"] == session.workspace_id), None)
    preference = db.get(Preference, user.id)
    return dict(id=user.id, name=user.name, email=user.email, verified=user.verified, demo=user.demo,
                onboarding_complete=bool(preference and preference.onboarding_complete),
                workspace_id=session.workspace_id, role=role, workspaces=workspaces, csrf_token=session.csrf)


def start_session(db: Session, user: User, workspace_id: str, request: Request, response: Response):
    previous = request.cookies.get("lifeguard_session")
    if previous:
        db.execute(delete(LoginSession).where(LoginSession.id == digest(previous)))
    db.execute(delete(LoginSession).where(LoginSession.expires <= now()))
    secret = token()
    session = LoginSession(id=digest(secret), user_id=user.id, workspace_id=workspace_id, csrf=token(), expires=now() + SESSION_TTL)
    db.add(session)
    db.flush()
    result = identity(db, session)
    db.commit()
    response.set_cookie("lifeguard_session", secret, max_age=SESSION_TTL, httponly=True, samesite="lax",
                        secure=os.getenv("COOKIE_SECURE", "true" if os.getenv("APP_ENV") == "production" else "false").lower() == "true")
    return result


@router.get("/me")
def me(record: LoginSession = Depends(login_session), db: Session = Depends(get_db)):
    return identity(db, record)


@router.post("/auth/register", status_code=201)
def register(body: Registration, request: Request, db: Session = Depends(get_db)):
    limit(db, request, "register", 15)
    user = User(id=uid(), name=body.name.strip(), email=str(body.email).casefold(), password_hash=hasher.hash(body.password))
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "This email is already registered")
    workspace = create_workspace(db, user, "personal", "Personal workspace")
    audit(db, Context(user.id, workspace.id, "owner"), "account.registered", user.id)
    verification_required = os.getenv("REQUIRE_EMAIL_VERIFICATION", "").lower() == "true"
    if verification_required:
        send_challenge(db, user, "verify")
    db.commit()
    return {"verification_required": verification_required}


@router.post("/auth/login")
def login(body: Credentials, request: Request, response: Response, db: Session = Depends(get_db)):
    limit(db, request, "login")
    user = db.scalar(select(User).where(User.email == str(body.email).casefold()))
    valid = password_matches(user.password_hash if user else dummy_hash, body.password)
    if not user or not valid or user.demo:
        raise HTTPException(401, "Email or password is incorrect")
    if os.getenv("REQUIRE_EMAIL_VERIFICATION", "").lower() == "true" and not user.verified:
        raise HTTPException(403, "Verify your email to sign in")
    workspace = db.scalar(select(Workspace.id).where(Workspace.owner_id == user.id, Workspace.kind == "personal"))
    return start_session(db, user, workspace, request, response)


@router.post("/auth/demo")
def create_demo(request: Request, response: Response, db: Session = Depends(get_db)):
    enabled = os.getenv("ENABLE_DEMO", "false" if os.getenv("APP_ENV") == "production" else "true")
    if enabled.lower() != "true":
        raise HTTPException(403, "Demo workspaces are disabled")
    limit(db, request, "demo", 30)
    user = User(id=uid(), name="Alex Morgan", email=f"demo-{uid()}@example.invalid", password_hash="disabled", demo=True)
    db.add(user)
    db.flush()
    workspace = create_workspace(db, user, "personal", "Demo workspace")
    from .engine_seed import seed_demo
    seed_demo(db, Context(user.id, workspace.id, "owner"))
    return start_session(db, user, workspace.id, request, response)


@router.post("/auth/logout")
def logout(response: Response, record: LoginSession = Depends(login_session), db: Session = Depends(get_db)):
    db.delete(record)
    db.commit()
    response.delete_cookie("lifeguard_session")
    return {"signed_out": True}


def send_challenge(db: Session, user: User, purpose: str):
    host = os.getenv("SMTP_HOST")
    if not host:
        raise HTTPException(503, "Account email delivery is not configured")
    raw = token()
    db.execute(delete(AccountToken).where(AccountToken.user_id == user.id, AccountToken.purpose == purpose))
    db.add(AccountToken(id=digest(raw), user_id=user.id, purpose=purpose, expires=now() + 1800))
    msg = EmailMessage()
    msg["Subject"] = "LifeGuard AI email verification" if purpose == "verify" else "LifeGuard AI password reset"
    msg["From"] = os.environ.get("MAIL_FROM", "lifeguard@localhost")
    msg["To"] = user.email
    msg.set_content(f"Enter this one-time code on the LifeGuard AI {purpose} screen within 30 minutes.\n\n{raw}")
    try:
        with smtplib.SMTP(host, int(os.getenv("SMTP_PORT", "587")), timeout=8) as smtp:
            if os.getenv("SMTP_STARTTLS", "true").lower() == "true":
                smtp.starttls(context=ssl.create_default_context())
            if os.getenv("SMTP_USER"):
                smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
            smtp.send_message(msg)
    except (OSError, smtplib.SMTPException) as exc:
        raise HTTPException(503, "Account email delivery is unavailable") from exc


def challenge(body, purpose, request, db):
    limit(db, request, purpose, 8)
    if not os.getenv("SMTP_HOST"):
        raise HTTPException(503, "Account email delivery is not configured")
    user = db.scalar(select(User).where(User.email == str(body.email).casefold(), User.demo.is_(False)))
    if user and (purpose != "verify" or not user.verified):
        send_challenge(db, user, purpose)
    db.commit()
    return {"message": "If your account is eligible, check your email for the code."}


@router.post("/auth/forgot")
def forgot(body: EmailInput, request: Request, db: Session = Depends(get_db)):
    return challenge(body, "reset", request, db)


@router.post("/auth/resend")
def resend(body: EmailInput, request: Request, db: Session = Depends(get_db)):
    return challenge(body, "verify", request, db)


def consume(db, raw, purpose):
    user_id = db.scalar(delete(AccountToken).where(AccountToken.id == digest(raw), AccountToken.purpose == purpose,
                                                   AccountToken.expires > now()).returning(AccountToken.user_id))
    if not user_id:
        raise HTTPException(400, "Code is invalid or expired")
    return db.get(User, user_id)


@router.post("/auth/reset")
def reset(body: ResetInput, request: Request, db: Session = Depends(get_db)):
    limit(db, request, "redeem")
    user = consume(db, body.token, "reset")
    user.password_hash = hasher.hash(body.password)
    db.execute(delete(LoginSession).where(LoginSession.user_id == user.id))
    db.commit()
    return {"message": "Password changed. Sign in with your new password."}


@router.post("/auth/verify")
def verify(body: TokenInput, request: Request, db: Session = Depends(get_db)):
    limit(db, request, "redeem")
    consume(db, body.token, "verify").verified = True
    db.commit()
    return {"message": "Email verified. Sign in to continue."}


def manager(db, ctx, role=None):
    workspace = db.get(Workspace, ctx.workspace_id)
    if workspace.kind != "family" or ctx.role not in {"owner", "admin"}:
        raise HTTPException(403, "Family administration permission required")
    if role == "owner" or (ctx.role == "admin" and role == "admin"):
        raise HTTPException(403, "Only the owner can manage administrators")


@router.post("/workspaces", status_code=201)
def family_create(body: WorkspaceInput, session: LoginSession = Depends(login_session), db: Session = Depends(get_db)):
    user = db.get(User, session.user_id)
    workspace = create_workspace(db, user, "family", body.name)
    session.workspace_id = workspace.id
    audit(db, Context(user.id, workspace.id, "owner"), "family.created", workspace.id)
    db.commit()
    return identity(db, session)


@router.post("/workspaces/{workspace_id}/switch")
def switch(workspace_id: str, session: LoginSession = Depends(login_session), db: Session = Depends(get_db)):
    if not db.get(Member, (workspace_id, session.user_id)):
        raise HTTPException(404, "Workspace unavailable")
    session.workspace_id = workspace_id
    db.commit()
    return identity(db, session)


@router.get("/family/members")
def members(ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    rows = db.execute(select(User, Member.role).join(Member).where(Member.workspace_id == ctx.workspace_id).order_by(User.name))
    return [dict(id=u.id, name=u.name, email=u.email, role=role) for u, role in rows]


@router.post("/family/invitations", status_code=201)
def invite(body: InviteInput, request: Request, ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    manager(db, ctx, body.role)
    limit(db, request, "invite", 40)
    email = str(body.email).casefold()
    if db.scalar(select(Member.user_id).join(User).where(Member.workspace_id == ctx.workspace_id, User.email == email)):
        raise HTTPException(409, "Already a member")
    existing = db.scalar(select(Invitation).where(Invitation.workspace_id == ctx.workspace_id, Invitation.email == email))
    if existing:
        manager(db, ctx, existing.role)
        db.delete(existing)
        db.flush()
    raw = token()
    invitation = Invitation(id=digest(raw), workspace_id=ctx.workspace_id, email=email, role=body.role, expires=now()+86400)
    db.add(invitation)
    audit(db, ctx, "family.invited", invitation.id[:12])
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Invitation changed. Refresh and try again.")
    return dict(token=raw, email=email, role=body.role, expires=invitation.expires, id=invitation.id)


@router.get("/family/invitations")
def active_invites(ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    manager(db, ctx)
    items = db.scalars(select(Invitation).where(Invitation.workspace_id == ctx.workspace_id, Invitation.expires > now()))
    return [dict(id=i.id, email=i.email, role=i.role, expires=i.expires) for i in items]


@router.delete("/family/invitations/{invitation_id}")
def revoke_invite(invitation_id: str, ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    manager(db, ctx)
    item = db.get(Invitation, invitation_id)
    if not item or item.workspace_id != ctx.workspace_id:
        raise HTTPException(404, "Invitation unavailable")
    manager(db, ctx, item.role)
    db.delete(item)
    audit(db, ctx, "family.invitation_revoked", item.id[:12])
    db.commit()
    return {"revoked": True}


@router.post("/family/join")
def join(body: TokenInput, session: LoginSession = Depends(login_session), db: Session = Depends(get_db)):
    user = db.get(User, session.user_id)
    stmt = delete(Invitation).where(Invitation.id == digest(body.token), Invitation.expires > now(),
                                    Invitation.email == user.email).returning(Invitation.workspace_id, Invitation.role)
    row = db.execute(stmt).first()
    if not row:
        raise HTTPException(404, "Invitation unavailable for this account")
    workspace_id, role = row
    if db.get(Member, (workspace_id, user.id)):
        raise HTTPException(409, "Already a member")
    db.add(Member(workspace_id=workspace_id, user_id=user.id, role=role))
    session.workspace_id = workspace_id
    audit(db, Context(user.id, workspace_id, role), "family.joined", user.id)
    db.commit()
    return identity(db, session)


def managed_member(db, ctx, user_id):
    manager(db, ctx)
    member = db.get(Member, (ctx.workspace_id, user_id))
    if not member:
        raise HTTPException(404, "Member unavailable")
    manager(db, ctx, member.role)
    return member


@router.patch("/family/members/{user_id}")
def change_role(user_id: str, body: RoleInput, ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    member = managed_member(db, ctx, user_id)
    manager(db, ctx, body.role)
    member.role = body.role
    audit(db, ctx, "family.role_changed", user_id)
    db.commit()
    return {"role": body.role}


def remove_membership(db, member):
    from sqlalchemy import update
    personal = db.scalar(select(Workspace.id).where(Workspace.owner_id == member.user_id, Workspace.kind == "personal"))
    db.execute(update(LoginSession).where(LoginSession.user_id == member.user_id, LoginSession.workspace_id == member.workspace_id).values(workspace_id=personal))
    # Vault grants are removed by the composite membership foreign key.
    from .engine_models import CardGrant, Emergency, Obligation
    db.execute(delete(CardGrant).where(CardGrant.user_id == member.user_id,
               CardGrant.card_id.in_(select(Emergency.id).where(Emergency.workspace_id == member.workspace_id))))
    db.execute(update(Obligation).where(Obligation.workspace_id == member.workspace_id,
               Obligation.assignee_id == member.user_id).values(assignee_id=None))
    db.delete(member)


@router.delete("/family/members/{user_id}")
def remove(user_id: str, ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    if user_id == ctx.user_id and ctx.role != "owner":
        member = db.get(Member, (ctx.workspace_id, user_id))
    else:
        member = managed_member(db, ctx, user_id)
    remove_membership(db, member)
    audit(db, ctx, "family.removed", user_id)
    db.commit()
    return {"revoked": True}


@router.get("/family/history")
def history(ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    rows = db.scalars(select(AuditEvent).where(AuditEvent.workspace_id == ctx.workspace_id,
                    or_(AuditEvent.user_id == ctx.user_id, AuditEvent.action.like("family.%")))
                    .order_by(AuditEvent.created.desc(), AuditEvent.id).limit(200))
    return [dict(id=e.id, user_id=e.user_id, action=e.action, target_id=e.target_id, created=e.created) for e in rows]


@router.get("/account/export")
def export_account(record: LoginSession = Depends(login_session), db: Session = Depends(get_db)):
    user = db.get(User, record.user_id)
    result = {"schema_version": 1, "profile": {"id": user.id, "name": user.name, "email": user.email}, "records": {}}
    from .care import ClaimCase, Dependent
    from .engine_models import Activity, Obligation
    from .vault import Document
    # Limit the export to current workspaces and user-owned records. Child rows
    # inherit this scope through the same parent foreign keys as their API.
    active = select(Member.workspace_id).where(Member.user_id == user.id)
    def owned_ids(model):
        return select(model.id).where(model.owner_id == user.id, model.workspace_id.in_(active))
    subject_ids = {
        "obligation_id": owned_ids(Obligation), "prerequisite_id": owned_ids(Obligation),
        "activity_id": owned_ids(Activity), "document_id": owned_ids(Document),
        "case_id": owned_ids(ClaimCase), "profile_id": owned_ids(Dependent),
    }
    children = {
        "trn_obligation_history": ["obligation_id"], "trn_recovery_payments": ["obligation_id"],
        "trn_obligation_dependencies": ["obligation_id", "prerequisite_id"],
        "trn_obligation_documents": ["obligation_id", "document_id"],
        "trn_activity_documents": ["activity_id", "document_id"],
        "trn_profile_responsibilities": ["profile_id", "obligation_id"],
        "trn_warranty_case_events": ["case_id"],
    }
    excluded = {"users", "login_sessions", "account_tokens", "invitations", "rate_buckets", "trn_push_devices"}
    hidden = {"storage_key", "storage_path", "blob_key", "file_path", "path", "secret", "token", "endpoint", "p256dh", "auth"}
    for table in Base.metadata.sorted_tables:
        if table.name in excluded:
            continue
        query = select(table)
        if table.name in children:
            for column in children[table.name]:
                query = query.where(table.c[column].in_(subject_ids[column]))
        elif "owner_id" in table.c:
            query = query.where(table.c.owner_id == user.id)
        elif "user_id" in table.c:
            query = query.where(table.c.user_id == user.id)
        else:
            continue
        if "workspace_id" in table.c:
            query = query.where(table.c.workspace_id.in_(active))
        # Another person's reminder content is exported only while assignment
        # and the explicit shared visibility are both still in effect.
        if table.name == "trn_notifications":
            authorized = select(Obligation.id).where(Obligation.workspace_id.in_(active),
                          or_(Obligation.owner_id == user.id,
                              (Obligation.assignee_id == user.id) & (Obligation.visibility == "shared")))
            query = query.where(table.c.obligation_id.in_(authorized))
        result["records"][table.name] = [{k: v for k, v in row.items() if k not in hidden}
                                         for row in db.execute(query).mappings()]
    return jsonable_encoder(result, custom_encoder={Decimal: str})


@router.delete("/account")
def delete_account(body: PasswordInput, response: Response, record: LoginSession = Depends(login_session), db: Session = Depends(get_db)):
    user = db.get(User, record.user_id)
    if not user.demo and not password_matches(user.password_hash, body.password):
        raise HTTPException(403, "Password is incorrect")
    from .vault import purge_files, process_gc
    purge_files(db, user.id)
    db.delete(user)
    db.commit()
    response.delete_cookie("lifeguard_session")
    process_gc(db)
    return {"deleted": True}


class PreferencePatch(Payload):
    language: Literal["en", "ta"] | None = None
    theme: Literal["system", "light", "dark"] | None = None
    timezone: str | None = Field(None, min_length=1, max_length=80)
    onboarding_complete: bool | None = None
    onboarding_topics: list[str] | None = Field(None, max_length=16)


@router.get("/preferences")
def preferences(record: LoginSession = Depends(login_session), db: Session = Depends(get_db)):
    from .core import Preference
    row = db.get(Preference, record.user_id)
    keys = ("language", "theme", "timezone", "onboarding_topics", "onboarding_complete")
    defaults = ("en", "system", "Asia/Kolkata", [], False)
    return {k: getattr(row, k, v) for k, v in zip(keys, defaults)}


@router.patch("/preferences")
def edit_preferences(body: PreferencePatch, record: LoginSession = Depends(login_session), db: Session = Depends(get_db)):
    from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
    from .core import Preference
    changes = body.model_dump(exclude_none=True)
    if "timezone" in changes:
        try:
            ZoneInfo(changes["timezone"])
        except (ZoneInfoNotFoundError, ValueError):
            raise HTTPException(422, "Enter a valid IANA time zone")
    if any(not (0 < len(t) <= 80) for t in changes.get("onboarding_topics", [])):
        raise HTTPException(422, "Each topic must contain 1 to 80 characters")
    if changes:
        insert = pg_insert if db.bind.dialect.name == "postgresql" else sqlite_insert
        stmt = insert(Preference).values(user_id=record.user_id, **changes)
        db.execute(stmt.on_conflict_do_update(index_elements=["user_id"], set_=changes))
        if "timezone" in changes:
            from .engine_notifications import reschedule_user
            reschedule_user(db, record.user_id)
        db.commit()
    return preferences(record, db)
