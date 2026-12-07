"""Bounded maintenance for expiring credentials and disposable demo workspaces."""
import os

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .core import AccountToken, Invitation, LoginSession, RateBucket, User, now


def purge_expired(db: Session):
    from .vault import purge_files
    current = now()
    for model in (AccountToken, Invitation, LoginSession, RateBucket):
        db.execute(delete(model).where(model.expires <= current))
    days = max(1, int(os.getenv("DEMO_RETENTION_DAYS", "7")))
    # A small batch bounds the cascade and lets concurrent workers skip locked users.
    demos = db.scalars(select(User).where(User.demo.is_(True), User.created <= current - days * 86400)
                       .order_by(User.created).limit(25).with_for_update(skip_locked=True)).all()
    for user in demos:
        purge_files(db, user.id)
        db.delete(user)
    db.commit()
    return len(demos)
