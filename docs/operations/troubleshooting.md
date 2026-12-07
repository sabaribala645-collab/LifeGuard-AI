# Troubleshooting

| Symptom | First checks |
|---|---|
| Login cookie disappears | Match COOKIE_SECURE to local HTTP or deployed HTTPS; verify APP_ORIGIN and browser cookie policy. |
| Browser API requests return 502 | Check API_ORIGIN compiled at frontend build and backend port. |
| Readiness endpoint returns 503 | Confirm database connectivity and alembic upgrade head on the same URL. |
| Reminder absent | Inspect deadline, completion state, quiet hours, due run_at, last error and worker process. |
| Original unavailable | Check whether the uploader chose to retain it, the grant still exists and the configured bucket or local volume matches its stored backend. |
| Missing extracted expiry | Compare the rendered page and labelled evidence. Enter a reviewed date manually where evidence is ambiguous. |
| Local cookie rejected after switching ports | Use the same browser origin and clear expired sessions through normal login. |
