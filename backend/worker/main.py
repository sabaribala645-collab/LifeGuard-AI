"""Durable transactional reminder worker. Run with python -m backend.worker.main."""

import argparse
import logging
import os
import time
from datetime import timedelta
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from backend.api.core import Member, SessionLocal
from backend.api.engine import INACTIVE, deadline
from backend.api.engine_models import Job, Notification, Obligation, now

from backend.api.engine_notifications import after_quiet, local_zone, prefs
from .delivery import dispatch_delivery, queue_external

log = logging.getLogger("lifeguard.worker")


def dispatch_one(db):
    """Claim, insert and mark delivered inside one transaction. Crash rolls back all three."""
    job = db.scalar(
        select(Job)
        .where(Job.status == "pending", Job.run_at <= now())
        .order_by(Job.run_at, Job.id)
        .limit(1)
        .with_for_update(skip_locked=True)
    )
    if not job:
        return False
    try:
        with db.begin_nested():
            row = db.get(Obligation, job.obligation_id)
            if not row or row.status in INACTIVE or deadline(row) != job.deadline:
                job.status = "cancelled"
            else:
                options = prefs(db, row.owner_id)
                local = now().astimezone(local_zone(db, row.owner_id))
                allowed = after_quiet(local, options["quiet_start"], options["quiet_end"])
                if allowed > local:
                    job.run_at = allowed
                elif not db.scalar(select(Notification.id).where(Notification.job_id == job.id)):
                    recipients = [row.owner_id]
                    escalation = (
                        row.assignee_id
                        and row.assignee_id != row.owner_id
                        and row.visibility == "shared"
                        and options["escalate_assignments"]
                        and job.deadline <= local.date()
                        and db.get(Member, (row.workspace_id, row.assignee_id))
                        and prefs(db, row.assignee_id)["receive_assignments"]
                    )
                    if escalation:
                        recipients.append(row.assignee_id)
                    for user_id in recipients:
                        note = Notification(
                            job_id=job.id if user_id == row.owner_id else None,
                            obligation_id=row.id,
                            workspace_id=row.workspace_id,
                            user_id=user_id,
                            title=row.title,
                            body=f"{row.category} • due {job.deadline.isoformat()}",
                        )
                        db.add(note)
                        db.flush()
                        queue_external(db, note)
                    job.status = "delivered"
                else:
                    job.status = "delivered"
            db.flush()
    except SQLAlchemyError as exc:
        job.attempts += 1
        job.last_error = type(exc).__name__
        job.status = "failed" if job.attempts >= 6 else "pending"
        job.run_at = now() + timedelta(seconds=min(3600, 30 * 2**job.attempts))
    db.commit()
    return True


def run(once=False):
    from backend.api.vault import process_gc
    from backend.api.retention import purge_expired

    next_cleanup = 0.0
    while True:
        try:
            with SessionLocal() as db:
                for _ in range(100):
                    if not dispatch_one(db):
                        break
                for _ in range(100):
                    if not dispatch_delivery(db):
                        break
                process_gc(db)
                if time.monotonic() >= next_cleanup:
                    purge_expired(db)
                    db.commit()
                    next_cleanup = time.monotonic() + 3600
        except SQLAlchemyError as exc:
            log.warning("Worker database unavailable (%s)", type(exc).__name__)
            if once:
                raise
        if once:
            return
        time.sleep(max(1, int(os.getenv("WORKER_INTERVAL_SECONDS", "15"))))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--once", action="store_true", help="Drain one batch and exit")
    logging.basicConfig(level=logging.INFO)
    run(parser.parse_args().once)
