"""Persistent records for responsibilities and their dependent workflows."""

from datetime import date, datetime, timezone
from decimal import Decimal
from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    JSON,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column
from .core import Base, uid


def now():
    return datetime.now(timezone.utc)


class Owned:
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    workspace_id: Mapped[str] = mapped_column(
        ForeignKey("workspaces.id", ondelete="CASCADE"), index=True
    )
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    visibility: Mapped[str] = mapped_column(String(10), default="private")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Asset(Owned, Base):
    __tablename__ = "trn_assets"
    name: Mapped[str] = mapped_column(String(160))
    category: Mapped[str] = mapped_column(String(80))
    manufacturer: Mapped[str] = mapped_column(String(120), default="")
    model: Mapped[str] = mapped_column(String(120), default="")
    purchase_date: Mapped[date | None]
    purchase_price: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))


class Activity(Owned, Base):
    __tablename__ = "trn_activities"
    name: Mapped[str] = mapped_column(String(160))
    category: Mapped[str] = mapped_column(String(80))
    start_date: Mapped[date]
    end_date: Mapped[date]
    asset_id: Mapped[str | None] = mapped_column(
        ForeignKey("trn_assets.id", ondelete="SET NULL"), index=True
    )
    requirements: Mapped[list] = mapped_column(JSON, default=list)
    estimated_expense: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))


class Obligation(Owned, Base):
    __tablename__ = "trn_obligations"
    __table_args__ = (Index("ix_obligation_agenda", "workspace_id", "due_date"),)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text, default="")
    kind: Mapped[str] = mapped_column(String(32))
    category: Mapped[str] = mapped_column(String(80))
    priority: Mapped[str] = mapped_column(String(10))
    risk: Mapped[str] = mapped_column(String(12), default="normal")
    status: Mapped[str] = mapped_column(String(32), default="active")
    recurrence: Mapped[str] = mapped_column(String(12), default="none")
    start_date: Mapped[date | None]
    due_date: Mapped[date | None]
    expiry_date: Mapped[date | None]
    preparation_date: Mapped[date | None]
    amount: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    confirmed_amount: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    income_confirmed: Mapped[bool] = mapped_column(Boolean, default=False)
    asset_id: Mapped[str | None] = mapped_column(
        ForeignKey("trn_assets.id", ondelete="SET NULL"), index=True
    )
    activity_id: Mapped[str | None] = mapped_column(
        ForeignKey("trn_activities.id", ondelete="SET NULL"), index=True
    )
    document_id: Mapped[str | None] = mapped_column(
        ForeignKey(
            "trn_documents.id", name="fk_obligation_document", ondelete="SET NULL", use_alter=True
        )
    )
    previous_id: Mapped[str | None] = mapped_column(
        ForeignKey("trn_obligations.id", ondelete="SET NULL"), unique=True
    )
    assignee_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    source: Mapped[str] = mapped_column(String(120), default="manual")
    checklist: Mapped[list] = mapped_column(JSON, default=list)
    reminder_days: Mapped[list] = mapped_column(JSON, default=lambda: [7, 1, 0])
    evidence: Mapped[str] = mapped_column(Text, default="")
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class History(Base):
    __tablename__ = "trn_obligation_history"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    obligation_id: Mapped[str] = mapped_column(
        ForeignKey("trn_obligations.id", ondelete="CASCADE"), index=True
    )
    action: Mapped[str] = mapped_column(String(40))
    detail: Mapped[str] = mapped_column(Text)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Receipt(Base):
    __tablename__ = "trn_recovery_payments"
    __table_args__ = (UniqueConstraint("obligation_id", "request_key", name="uq_recovery_request"),)
    request_key: Mapped[str | None] = mapped_column(String(80))
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    obligation_id: Mapped[str] = mapped_column(
        ForeignKey("trn_obligations.id", ondelete="CASCADE"), index=True
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2))
    received_on: Mapped[date]


class Job(Base):
    __tablename__ = "trn_reminder_jobs"
    __table_args__ = (UniqueConstraint("obligation_id", "deadline", "days_before"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    obligation_id: Mapped[str] = mapped_column(
        ForeignKey("trn_obligations.id", ondelete="CASCADE"), index=True
    )
    deadline: Mapped[date]
    days_before: Mapped[int]
    run_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    status: Mapped[str] = mapped_column(String(12), default="pending")
    attempts: Mapped[int] = mapped_column(default=0)
    last_error: Mapped[str] = mapped_column(String(240), default="")


class Notification(Base):
    __tablename__ = "trn_notifications"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    job_id: Mapped[str | None] = mapped_column(
        ForeignKey("trn_reminder_jobs.id", ondelete="CASCADE"), unique=True
    )
    obligation_id: Mapped[str] = mapped_column(
        ForeignKey("trn_obligations.id", ondelete="CASCADE"), index=True
    )
    workspace_id: Mapped[str] = mapped_column(
        ForeignKey("workspaces.id", ondelete="CASCADE"), index=True
    )
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(160))
    body: Mapped[str] = mapped_column(Text)
    state: Mapped[str] = mapped_column(String(12), default="unread")
    resume_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Emergency(Owned, Base):
    __tablename__ = "trn_emergency_cards"
    name: Mapped[str] = mapped_column(String(160))
    phone: Mapped[str] = mapped_column(String(80))
    relationship: Mapped[str] = mapped_column(String(120), default="")
    notes: Mapped[str] = mapped_column(Text, default="")
    medical_info: Mapped[str] = mapped_column(Text, default="")
    insurance_info: Mapped[str] = mapped_column(Text, default="")


class CardGrant(Base):
    __tablename__ = "trn_emergency_grants"
    card_id: Mapped[str] = mapped_column(
        ForeignKey("trn_emergency_cards.id", ondelete="CASCADE"), primary_key=True
    )
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)


class ReminderPreference(Base):
    __tablename__ = "meta_reminder_preferences"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    hour: Mapped[int] = mapped_column(default=9)
    quiet_start: Mapped[int] = mapped_column(default=21)
    quiet_end: Mapped[int] = mapped_column(default=8)
    email_enabled: Mapped[bool] = mapped_column(default=False)
    push_enabled: Mapped[bool] = mapped_column(default=False)
    receive_assignments: Mapped[bool] = mapped_column(default=False)
    escalate_assignments: Mapped[bool] = mapped_column(default=False)


class PushDevice(Base):
    __tablename__ = "trn_push_devices"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    endpoint: Mapped[str] = mapped_column(Text, unique=True)
    p256dh: Mapped[str] = mapped_column(String(128))
    auth: Mapped[str] = mapped_column(String(64))


class Delivery(Base):
    __tablename__ = "trn_notification_delivery"
    __table_args__ = (UniqueConstraint("notification_id", "channel", "destination"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)
    notification_id: Mapped[str] = mapped_column(
        ForeignKey("trn_notifications.id", ondelete="CASCADE"), index=True
    )
    channel: Mapped[str] = mapped_column(String(12))
    destination: Mapped[str] = mapped_column(String(36))
    state: Mapped[str] = mapped_column(String(12), default="pending", index=True)
    run_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, index=True)
    attempts: Mapped[int] = mapped_column(default=0)
    last_error: Mapped[str] = mapped_column(String(120), default="")


class Dependency(Base):
    __tablename__ = "trn_obligation_dependencies"
    obligation_id: Mapped[str] = mapped_column(
        ForeignKey("trn_obligations.id", ondelete="CASCADE"), primary_key=True
    )
    prerequisite_id: Mapped[str] = mapped_column(
        ForeignKey("trn_obligations.id", ondelete="CASCADE"), primary_key=True
    )


class ObligationDocument(Base):
    __tablename__ = "trn_obligation_documents"
    obligation_id: Mapped[str] = mapped_column(
        ForeignKey("trn_obligations.id", ondelete="CASCADE"), primary_key=True
    )
    document_id: Mapped[str] = mapped_column(
        ForeignKey("trn_documents.id", ondelete="CASCADE"), primary_key=True
    )


class ActivityDocument(Base):
    __tablename__ = "trn_activity_documents"
    activity_id: Mapped[str] = mapped_column(
        ForeignKey("trn_activities.id", ondelete="CASCADE"), primary_key=True
    )
    document_id: Mapped[str] = mapped_column(
        ForeignKey("trn_documents.id", ondelete="CASCADE"), primary_key=True
    )
