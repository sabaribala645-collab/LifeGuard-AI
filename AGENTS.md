# LifeGuard AI

Develop a personal and consent-based family administration app for India. The core acceptance journey links vehicle insurance, trip readiness, a confirmed renewal, its expense and the next deadline. Treat user-supplied dates and amounts as the source of truth.

## Working agreements

- Read PROJECT_MEMORY.md, CURRENT_STATUS.md and the relevant module spec before editing. Record a changed invariant in DECISIONS.md.
- The Next.js App Router client calls a same-origin REST API. FastAPI and SQLAlchemy own authorization, transactions and business rules. PostgreSQL and the worker share persistence. Keep currency math in Decimal and dates in the user's calendar zone.
- Reuse the obligation lifecycle. Represent each renewal cycle with its own record and preserve the preceding cycle. Confirm extracted dates before activating a reminder.
- Scope reads and writes by current session, active workspace and private-record grants. Family membership alone conveys no access to sensitive information. Keep secrets and private document bytes out of Git, prompts, error responses and logs.
- Keep durable migrations under database/migrations/versions. For schema changes, review foreign keys, rollback effects, existing records, deployment order and indexes. Exercise upgrade on an empty database and a copy at the previous revision.
- Use typed request models, narrow adapter interfaces and semantic UI controls. Prefer accessible forms with explicit status feedback. Require human confirmation before changing records from assistant suggestions.
- Test API writes, authorization denial, concurrent processing and user-visible results. Record actual commands, failures and evidence. Update traceability and CURRENT_STATUS.md.
- A feature is done when it works through the UI and API, persists after restart, has appropriate authorization and validation, passes relevant tests, and is reflected in documentation.
- Preserve existing databases, containers, objects, unrelated files and edits. Require explicit authorization for data destruction, remote pushes, paid services or public deployment.
- frontend houses the frontend, backend/api the modular backend, backend/worker the scheduler, tests the cross-module suites, infrastructure the images and Railway configuration, and docs the specifications and runbooks.
