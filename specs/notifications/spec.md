# Notifications

Requirement REQ-NTF-001.

Schedule durable reminder jobs and produce one in-app message for an interval.

**Acceptance observation.** Retrying after processing must not duplicate the delivery.

Test the normal entry point with a new user and a separate workspace. Record relevant object IDs, actor, expected persisted change and actual outcome using synthetic data. See docs/requirements/requirements-traceability-matrix.md for implementation evidence.

Settings includes the account time zone, preferred delivery hour, quiet hours and separate consent controls for sharing reminders with assigned family members. Email requires a configured SMTP provider and a verified address. Browser push requires secure browser context, VAPID configuration, a service worker, permission and a registered subscription. The service worker displays a generic reminder and opens the authenticated notification center when activated. Provider-disabled states appear in the settings form. External delivery must be validated with a configured provider.
