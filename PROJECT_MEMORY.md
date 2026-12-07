# Project memory

LifeGuard AI targets personal and family administration. India defaults are INR and Asia/Kolkata. Shared records must be opt-in. The browser uses a same-origin API proxy for cookie and CSRF handling. Authoritative lifecycle changes, projections, readiness checks and reminder scheduling belong in the backend. Semi-structured document interpretation always leads to human review. Demo sessions contain fictional data and are isolated.

The local developer entry point is scripts/manage.py. PostgreSQL is the intended multi-process deployment database. A portable SQLite mode supports local use and isolated tests. Keep references to current verification and incomplete items in CURRENT_STATUS.md. The supplied product brief defines the target scope. The presence of a specification or deployment file alone does not establish acceptance.

The December 2026 release was verified against PostgreSQL 16 at Alembic head 0793910763bf. Run repeated browser acceptance against isolated accounts and a fresh test database. The production frontend uses an API origin compiled into Next rewrites. Keep generated output directories, local secrets, private vault bytes and test traces out of source archives.

The GitHub repository keeps the Next.js app in frontend/, the Python API and worker in backend/, and schema migrations and database documentation in database/. Run scripts/manage.py and Alembic commands from the repository root.
