# Authentication

Requirement REQ-AUT-001.

Register, sign in, rotate or revoke sessions, and reject unauthorized changes.

**Acceptance observation.** Check expired sessions, CSRF mismatch and read-only membership.

Test the normal entry point with a new user and a separate workspace. Record relevant object IDs, actor, expected persisted change and actual outcome using synthetic data. See docs/requirements/requirements-traceability-matrix.md for implementation evidence.
