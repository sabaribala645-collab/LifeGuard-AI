# Warranty and claims

Requirement REQ-WAR-001.

Link a warranty deadline and supporting invoice to an owned device.

**Acceptance observation.** Store claim progress separately from an assertion of eligibility.

Test the normal entry point with a new user and a separate workspace. Record relevant object IDs, actor, expected persisted change and actual outcome using synthetic data. See docs/requirements/requirements-traceability-matrix.md for implementation evidence.

The warranty collection opens a private claim case attached to an accessible warranty and optional vault evidence. Users enter their provider reference, opening date and observed service, inspection, repair, replacement or claim outcome. A paid service entry with an amount creates one completed maintenance expense in the same transaction. Closing the case prevents further entries. API tests in tests/integration/test_identity.py check cross-account denial and recorded expense.
