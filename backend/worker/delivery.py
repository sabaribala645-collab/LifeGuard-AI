"""Opt-in external delivery outbox, with authorization rechecked immediately before sending."""

import json
import os
import smtplib
import ssl
from datetime import timedelta
from email.message import EmailMessage
from sqlalchemy import select
from pywebpush import WebPushException, webpush
from requests import Session as HttpSession
from backend.api.core import Member, User
from backend.api.engine import INACTIVE
from backend.api.engine_models import Delivery, Notification, Obligation, PushDevice, now
from backend.api.engine_notifications import after_quiet, allowed_endpoint, local_zone, prefs, push_ready


class NoRedirect(HttpSession):
    def request(self, *args, **kwargs):
        kwargs["allow_redirects"] = False
        return super().request(*args, **kwargs)


def queue_external(db, note):
    options = prefs(db, note.user_id)
    if options["email_enabled"] and os.getenv("SMTP_HOST"):
        db.add(Delivery(notification_id=note.id, channel="email", destination=note.user_id))
    if options["push_enabled"] and push_ready():
        for device_id in db.scalars(select(PushDevice.id).where(PushDevice.user_id == note.user_id)):
            db.add(Delivery(notification_id=note.id, channel="push", destination=device_id))


def send_mail(user, delivery):
    msg = EmailMessage()
    msg["Subject"] = "LifeGuard AI reminder"
    msg["From"] = os.getenv("MAIL_FROM", "lifeguard@localhost")
    msg["To"] = user.email
    msg["Message-ID"] = f"<{delivery.id}@lifeguard.invalid>"
    msg.set_content(
        "A responsibility needs your attention. Sign in to your LifeGuard AI workspace to review it."
    )
    with smtplib.SMTP(os.environ["SMTP_HOST"], int(os.getenv("SMTP_PORT", "587")), timeout=8) as smtp:
        if os.getenv("SMTP_STARTTLS", "true").lower() == "true":
            smtp.starttls(context=ssl.create_default_context())
        if os.getenv("SMTP_USER"):
            smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        smtp.send_message(msg)


def send_push(device):
    if not allowed_endpoint(device.endpoint):
        raise ValueError("Unsupported push host")
    with NoRedirect() as http:
        response = webpush(
            subscription_info={
                "endpoint": device.endpoint,
                "keys": {"p256dh": device.p256dh, "auth": device.auth},
            },
            data=json.dumps({"title": "LifeGuard AI", "body": "A responsibility needs your attention."}),
            vapid_private_key=os.environ["VAPID_PRIVATE_KEY"],
            vapid_claims={"sub": os.environ["VAPID_SUBJECT"]},
            timeout=8,
            ttl=3600,
            requests_session=http,
        )
        if not 200 <= response.status_code < 300:
            raise ValueError("Push request failed")


def dispatch_delivery(db):
    delivery = db.scalar(
        select(Delivery)
        .where(Delivery.state == "pending", Delivery.run_at <= now())
        .order_by(Delivery.run_at, Delivery.id)
        .limit(1)
        .with_for_update(skip_locked=True)
    )
    if not delivery:
        return False
    note = db.get(Notification, delivery.notification_id)
    row = db.get(Obligation, note.obligation_id)
    user = db.get(User, note.user_id)
    options = prefs(db, note.user_id)
    active = bool(
        row
        and row.status not in INACTIVE
        and note.state == "unread"
        and db.get(Member, (note.workspace_id, note.user_id))
    )
    if active and row.owner_id != note.user_id:
        active = (
            row.visibility == "shared"
            and row.assignee_id == note.user_id
            and options["receive_assignments"]
            and prefs(db, row.owner_id)["escalate_assignments"]
        )
    local = now().astimezone(local_zone(db, note.user_id))
    allowed = after_quiet(local, options["quiet_start"], options["quiet_end"])
    if active and allowed > local:
        delivery.run_at = allowed
        db.commit()
        return True
    try:
        if (
            delivery.channel == "email"
            and active
            and options["email_enabled"]
            and user.verified
            and os.getenv("SMTP_HOST")
        ):
            send_mail(user, delivery)
        elif delivery.channel == "push" and active and options["push_enabled"] and push_ready():
            device = db.get(PushDevice, delivery.destination)
            if device and device.user_id == note.user_id:
                send_push(device)
            else:
                active = False
        else:
            active = False
        delivery.state = "delivered" if active else "cancelled"
    except Exception as exc:
        delivery.attempts += 1
        delivery.last_error = type(exc).__name__
        gone = (
            isinstance(exc, WebPushException)
            and exc.response is not None
            and exc.response.status_code in {404, 410}
        )
        if gone and delivery.channel == "push":
            device = db.get(PushDevice, delivery.destination)
            if device:
                db.delete(device)
        delivery.state = "failed" if gone or delivery.attempts >= 6 else "pending"
        delivery.run_at = now() + timedelta(seconds=min(3600, 30 * 2**delivery.attempts))
    db.commit()
    return True
