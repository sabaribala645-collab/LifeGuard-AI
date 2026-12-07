# Opportunities

Requirement REQ-OPP-001.

Capture an application deadline and its preparation checklist.

**Acceptance observation.** Require user-entered or documented deadline and completion.

Test the normal entry point with a new user and a separate workspace. Record relevant object IDs, actor, expected persisted change and actual outcome using synthetic data. See docs/requirements/requirements-traceability-matrix.md for implementation evidence.

An application history records a user-entered stage, event date and notes. A selected follow-up date atomically creates a preparation responsibility with the standard reminder schedule. The follow-up date must be on or after the event. Querying history enforces workspace and record access.
