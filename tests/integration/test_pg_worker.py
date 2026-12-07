"""Run with TEST_POSTGRES_URL pointing at a disposable PostgreSQL test database."""
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
import os
from threading import Barrier
from uuid import uuid4

import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session
from sqlalchemy.schema import CreateSchema, DropSchema

from backend.api.core import Base, User, Workspace
from backend.api.engine_models import Job, Notification, Obligation, ReminderPreference, now
from backend.api.main import app  # noqa: F401 - register every model referenced by the metadata
from backend.worker.main import dispatch_one


@pytest.mark.skipif(not os.getenv("TEST_POSTGRES_URL"), reason="requires a dedicated PostgreSQL test database")
def test_two_workers_claim_each_job_once():
    url = os.environ["TEST_POSTGRES_URL"]
    schema = "worker_test_" + uuid4().hex
    admin = create_engine(url)
    isolated = create_engine(url, connect_args={"options": f"-csearch_path={schema}"})
    try:
        with admin.begin() as connection:
            connection.execute(CreateSchema(schema))
        Base.metadata.create_all(isolated)
        with Session(isolated) as db:
            user = User(name="Worker fixture", email="worker@example.test", password_hash="unused")
            db.add(user)
            db.flush()
            workspace = Workspace(name="Worker test", owner_id=user.id, kind="personal")
            db.add(workspace)
            db.flush()
            db.add(ReminderPreference(user_id=user.id, quiet_start=0, quiet_end=0))
            due = now().date()
            for i in range(12):
                obligation = Obligation(
                    title=f"Synthetic obligation {i}", owner_id=user.id, workspace_id=workspace.id,
                    due_date=due, priority="normal", kind="expiry", category="Insurance",
                )
                db.add(obligation)
                db.flush()
                db.add(Job(obligation_id=obligation.id, deadline=due, days_before=0, run_at=now() - timedelta(minutes=1)))
            db.commit()

        start = Barrier(2, timeout=10)

        def process():
            start.wait()
            with Session(isolated) as db:
                while dispatch_one(db):
                    pass

        with ThreadPoolExecutor(max_workers=2) as workers:
            results = [workers.submit(process) for _ in range(2)]
            for result in results:
                result.result(timeout=30)

        with Session(isolated) as db:
            assert db.scalar(select(func.count(Notification.id))) == 12
            assert db.scalar(select(func.count(Job.id)).where(Job.status == "delivered")) == 12
            assert not dispatch_one(db)
    finally:
        isolated.dispose()
        with admin.begin() as connection:
            connection.execute(DropSchema(schema, if_exists=True, cascade=True))
        admin.dispose()
