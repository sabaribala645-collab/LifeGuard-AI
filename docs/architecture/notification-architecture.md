# Reminder scheduling and delivery

Confirmed responsibilities schedule persistent jobs in the same database transaction as their deadline. A unique constraint covers responsibility, deadline and lead interval. When a responsibility arrives after several requested intervals, the scheduler retains the nearest missed interval and future ones. Edits cancel obsolete jobs. Completion cancels pending reminders and dismisses related inbox entries.

The worker locks the next due job using PostgreSQL `FOR UPDATE SKIP LOCKED`. It creates the inbox entry, queues any authorized external deliveries and marks the job delivered in one transaction. The unique inbox job reference makes an ordinary retry idempotent. A crash before commit rolls back the claim and its changes. Run one worker on SQLite for local development. Use PostgreSQL for concurrent workers.

Users choose a delivery hour and quiet interval in their IANA timezone. Defaults are 09:00 and 21:00–08:00 in Asia/Kolkata. Equal start and end suppress quiet hours. Changes move pending jobs. The worker checks quiet hours again when catching up after downtime. Snooze hides an inbox entry for one day. Dismiss hides the entry immediately.

Family escalation requires a shared responsibility, a current assigned member, a reached deadline, owner opt-in and recipient opt-in. Revoking membership, private visibility or reassignment prevents the previous assignee from reading the reminder. The worker rechecks consent, membership and responsibility state immediately before external delivery.

## External channels

SMTP reminders require a verified email address and explicit opt-in. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_STARTTLS` and `MAIL_FROM`. Supply `SMTP_USER` and `SMTP_PASSWORD` when the server requires them. For local development the Compose mail testing service captures messages. Use synthetic addresses.

Browser delivery requires `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY` and `VAPID_SUBJECT` on the API and worker. Use the matching URL-safe public key and keep the private key secret. Enable notifications in browser settings. Google, Mozilla and Apple push endpoints are supported. The server validates the endpoint and subscription keys and suppresses HTTP redirects. Lock-screen and email messages contain a generic prompt to open the workspace. Document contents, medical information, monetary amounts and contact details stay out of messages.

The external outbox retains its attempt count and the exception class. Transient errors back off exponentially. Six failures stop automated attempts. HTTP 404/410 push responses retire the browser subscription. SMTP messages include a stable Message-ID. A process crash after a provider accepts a message but before the database commits may cause a repeat. Inbox delivery and external acceptance have separate persisted states.

## Operations

Run `python -m backend.worker.main --once` to drain a bounded batch. Run without `--once` as an always-on service. `WORKER_INTERVAL_SECONDS` defaults to 15. The same loop also drains private file deletion and runs bounded retention cleanup hourly.

Inspect the live queue through an operator connection. Query only aggregate counts when diagnosing a backlog.

```sql
SELECT status, count(*), min(run_at) FROM trn_reminder_jobs GROUP BY status;
SELECT channel, state, count(*), min(run_at)
FROM trn_notification_delivery GROUP BY channel, state;
```

The integration suite injects a failing SMTP transport, exercises retry and consent revocation, and captures push sends with a local test double. Delivery to a real external mailbox or device needs configured credentials, authorized recipients and a separate verification run.
