# Decisions

| Decision | Reason and consequence |
|---|---|
| One modular API and one worker | A document confirmation may change expiry, future reminders and readiness together. Common storage simplifies transaction boundaries. |
| Shared obligation model | A recurring bill or maintenance item can reuse date arithmetic, permission checks and history without keeping duplicate deadlines. |
| Same-origin browser proxy | HttpOnly session cookies and a separate CSRF token work across the frontend's normal entry points. Keep the API origin server-side. |
| PostgreSQL in deployment, SQLite for quick local use | Portable demos work without an external service. Concurrency claims require separate PostgreSQL validation. |
| Paid AI disabled by default | Extraction and responsibility tracking remain usable with deterministic parsing and manual review. |
| Always-on worker | Durable queued reminders survive restarts. A sleeping web request handler cannot provide predictable reminders. |

Registration creates the account and personal workspace. Explicit credential login issues the session cookie and returns persisted onboarding status. Email verification, when enabled, must finish before login.
