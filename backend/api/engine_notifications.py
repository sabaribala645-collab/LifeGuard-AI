"""Per-recipient consent, reminder timing and browser push subscriptions."""

import base64
import binascii
import os
from datetime import datetime, time, timedelta, timezone
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from .core import Context, Preference, User, audit, get_context, get_db
from .engine_models import Job, Obligation, PushDevice, ReminderPreference

router = APIRouter(tags=["Reminder preferences"])
HOUR = 9
QUIET_START = 21
QUIET_END = 8
PUSH_HOSTS = {
    "fcm.googleapis.com",
    "updates.push.services.mozilla.com",
    "web.push.apple.com",
    "push.services.mozilla.com",
}
PREFS = {
    "hour": HOUR,
    "quiet_start": QUIET_START,
    "quiet_end": QUIET_END,
    "email_enabled": False,
    "push_enabled": False,
    "receive_assignments": False,
    "escalate_assignments": False,
}


class Preferences(BaseModel):
    model_config = ConfigDict(extra="forbid")
    hour: int | None = Field(None, ge=0, le=23)
    quiet_start: int | None = Field(None, ge=0, le=23)
    quiet_end: int | None = Field(None, ge=0, le=23)
    email_enabled: bool | None = None
    push_enabled: bool | None = None
    receive_assignments: bool | None = None
    escalate_assignments: bool | None = None


class BrowserKeys(BaseModel):
    p256dh: str = Field(min_length=80, max_length=100)
    auth: str = Field(min_length=20, max_length=30)


class BrowserDevice(BaseModel):
    endpoint: str = Field(max_length=2048)
    keys: BrowserKeys
    expirationTime: int | None = None


def prefs(db, user_id):
    row = db.get(ReminderPreference, user_id)
    return {k: getattr(row, k, v) for k, v in PREFS.items()}


def local_zone(db, user_id):
    preference = db.get(Preference, user_id)
    return ZoneInfo(preference.timezone if preference else "Asia/Kolkata")


def after_quiet(value, start, end):
    """Use wall-clock boundaries, including quiet intervals crossing midnight."""
    if start == end:
        return value
    hour = value.hour
    if start < end:
        if hour < start or hour >= end:
            return value
    else:
        if end <= hour < start:
            return value
        if hour >= start:
            value = value + timedelta(days=1)
    return value.replace(hour=end, minute=0, second=0, microsecond=0)


def schedule_at(deadline, days, zone, pref):
    stamp = datetime.combine(deadline - timedelta(days=days), time(pref["hour"]), tzinfo=zone)
    return after_quiet(stamp, pref["quiet_start"], pref["quiet_end"]).astimezone(timezone.utc)


def reschedule_user(db, user_id):
    zone = local_zone(db, user_id)
    pref = prefs(db, user_id)
    jobs = db.scalars(
        select(Job)
        .join(Obligation, Obligation.id == Job.obligation_id)
        .where(Obligation.owner_id == user_id, Job.status == "pending")
        .with_for_update()
    )
    for job in jobs:
        job.run_at = schedule_at(job.deadline, job.days_before, zone, pref)


def push_ready():
    return all(os.getenv(k) for k in ("VAPID_PRIVATE_KEY", "VAPID_PUBLIC_KEY", "VAPID_SUBJECT"))


@router.get("/notification-preferences")
def read_preferences(ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    return dict(
        prefs(db, ctx.user_id),
        email_available=bool(os.getenv("SMTP_HOST")),
        push_available=push_ready(),
        push_public_key=os.getenv("VAPID_PUBLIC_KEY", ""),
    )


@router.put("/notification-preferences")
def update_preferences(
    data: Preferences, ctx: Context = Depends(get_context), db: Session = Depends(get_db)
):
    changes = data.model_dump(exclude_none=True)
    if changes.get("email_enabled"):
        if not os.getenv("SMTP_HOST"):
            raise HTTPException(503, "Email reminders are not configured")
        if not db.get(User, ctx.user_id).verified:
            raise HTTPException(422, "Verify your email before enabling reminders")
    if changes.get("push_enabled") and not push_ready():
        raise HTTPException(503, "Web Push credentials are not configured")
    row = db.get(ReminderPreference, ctx.user_id)
    if not row:
        row = ReminderPreference(user_id=ctx.user_id, **PREFS)
        db.add(row)
    for k, v in changes.items():
        setattr(row, k, v)
    db.flush()
    reschedule_user(db, ctx.user_id)
    audit(db, ctx, "reminders.preferences", ctx.user_id)
    db.commit()
    return read_preferences(ctx, db)


def allowed_endpoint(url):
    try:
        dest = urlsplit(url)
        return (
            dest.scheme == "https"
            and dest.hostname in PUSH_HOSTS
            and dest.port in {None, 443}
            and not dest.username
            and not dest.password
            and not dest.fragment
        )
    except ValueError:
        return False


@router.post("/push-devices", status_code=201)
def add_device(data: BrowserDevice, ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    if not push_ready():
        raise HTTPException(503, "Web Push credentials are not configured")
    if not allowed_endpoint(data.endpoint):
        raise HTTPException(422, "Unsupported browser push service")
    try:
        for key, size in ((data.keys.p256dh, 65), (data.keys.auth, 16)):
            raw = base64.b64decode(key + "=" * (-len(key) % 4), altchars=b"-_", validate=True)
            if len(raw) != size or (size == 65 and raw[0] != 4):
                raise ValueError()
    except (ValueError, binascii.Error):
        raise HTTPException(422, "Invalid browser subscription keys")
    row = db.scalar(select(PushDevice).where(PushDevice.endpoint == data.endpoint))
    if row and row.user_id != ctx.user_id:
        raise HTTPException(409, "Register a fresh browser subscription")
    if not row:
        if (
            len(
                list(
                    db.scalars(select(PushDevice.id).where(PushDevice.user_id == ctx.user_id).limit(10))
                )
            )
            >= 10
        ):
            raise HTTPException(409, "Remove an old device first")
        row = PushDevice(user_id=ctx.user_id, endpoint=data.endpoint)
        db.add(row)
    row.p256dh = data.keys.p256dh
    row.auth = data.keys.auth
    db.commit()
    return {"id": row.id}


@router.delete("/push-devices/{key}", status_code=204)
def remove_device(key: str, ctx: Context = Depends(get_context), db: Session = Depends(get_db)):
    row = db.scalar(select(PushDevice).where(PushDevice.id == key, PushDevice.user_id == ctx.user_id))
    if row:
        db.delete(row)
        db.commit()
    return Response(status_code=204)
