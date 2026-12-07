"""Database, identity and workspace authorization shared by application modules."""
import hashlib
import hmac
import os
import secrets
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Iterator
from uuid import uuid4

from fastapi import Depends, HTTPException, Request
from sqlalchemy import BigInteger, JSON, ForeignKey, String, UniqueConstraint, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker


def uid() -> str:
    return str(uuid4())


def now() -> int:
    return int(time.time())


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def token() -> str:
    return secrets.token_urlsafe(32)


class Base(DeclarativeBase):
    pass


def database_url() -> str:
    configured = os.environ.get("DATABASE_URL")
    if configured:
        for prefix in ("postgresql://", "postgres://"):
            if configured.startswith(prefix):
                return "postgresql+psycopg://" + configured[len(prefix):]
        return configured
    data = Path(os.getenv("DATA_DIR", "var"))
    data.mkdir(exist_ok=True, parents=True)
    return "sqlite:///" + str((data / "lifeguard.db").resolve())


url = database_url()
engine = create_engine(url, pool_pre_ping=True, connect_args={"check_same_thread": False, "timeout": 30} if url.startswith("sqlite") else {})
if url.startswith("sqlite"):
    @event.listens_for(engine, "connect")
    def sqlite_foreign_keys(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")


SessionLocal = sessionmaker(engine, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    with SessionLocal() as db:
        yield db


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    password_hash: Mapped[str] = mapped_column(String(256))
    verified: Mapped[bool] = mapped_column(default=False)
    demo: Mapped[bool] = mapped_column(default=False)
    created: Mapped[int] = mapped_column(BigInteger, default=now)


class Workspace(Base):
    __tablename__ = "workspaces"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    name: Mapped[str] = mapped_column(String(100))
    kind: Mapped[str] = mapped_column(String(16))
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)


class Member(Base):
    __tablename__ = "workspace_members"
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True, index=True)
    role: Mapped[str] = mapped_column(String(16))


class LoginSession(Base):
    __tablename__ = "login_sessions"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"))
    csrf: Mapped[str] = mapped_column(String(64))
    expires: Mapped[int] = mapped_column(BigInteger, index=True)


class Invitation(Base):
    __tablename__ = "invitations"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    email: Mapped[str] = mapped_column(String(254))
    role: Mapped[str] = mapped_column(String(16))
    expires: Mapped[int] = mapped_column(BigInteger)
    __table_args__ = (UniqueConstraint("workspace_id", "email"),)


class AccountToken(Base):
    __tablename__ = "account_tokens"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    purpose: Mapped[str] = mapped_column(String(20))
    expires: Mapped[int] = mapped_column(BigInteger)


class AuditEvent(Base):
    __tablename__ = "audit_events"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    action: Mapped[str] = mapped_column(String(120))
    target_id: Mapped[str] = mapped_column(String(160))
    created: Mapped[int] = mapped_column(BigInteger, default=now)


@dataclass(frozen=True)
class Context:
    user_id: str
    workspace_id: str
    role: str


def audit(db: Session, ctx: Context, action: str, target_id: str):
    db.add(AuditEvent(workspace_id=ctx.workspace_id, user_id=ctx.user_id, action=action, target_id=target_id))


def login_session(request: Request, db: Session = Depends(get_db)) -> LoginSession:
    record = db.get(LoginSession, digest(request.cookies.get("lifeguard_session", "")))
    if not record or record.expires <= now():
        raise HTTPException(401, "Sign in to continue")
    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        if not hmac.compare_digest(record.csrf, request.headers.get("X-CSRF-Token", "")):
            raise HTTPException(403, "Refresh the page and try again")
    return record


def get_context(record: LoginSession = Depends(login_session), db: Session = Depends(get_db)) -> Context:
    membership = db.get(Member, (record.workspace_id, record.user_id))
    if not membership:
        raise HTTPException(403, "Workspace access revoked")
    return Context(record.user_id, record.workspace_id, membership.role)


def require_write(ctx: Context = Depends(get_context)) -> Context:
    if ctx.role == "viewer":
        raise HTTPException(403, "This workspace grants view access only")
    return ctx


class RateBucket(Base):
    __tablename__ = "rate_buckets"
    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    hits: Mapped[int] = mapped_column(default=1)
    expires: Mapped[int] = mapped_column(BigInteger, index=True)


class Preference(Base):
    __tablename__ = "meta_user_preferences"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    language: Mapped[str] = mapped_column(String(5), default="en", server_default="en")
    theme: Mapped[str] = mapped_column(String(10), default="system", server_default="system")
    timezone: Mapped[str] = mapped_column(String(80), default="Asia/Kolkata", server_default="Asia/Kolkata")
    onboarding_topics: Mapped[list[str]] = mapped_column(JSON, default=list)
    onboarding_complete: Mapped[bool] = mapped_column(default=False)
