# Threat model

| Boundary | Undesired outcome | Control and acceptance observation |
|---|---|---|
| Public login | Guessing or replayed credentials | Verify rate limits, Argon2id verification, server-side expiry and logout invalidation. |
| Browser write | Cross-origin mutation | Check CSRF, cookie policy and expected origin on state changes. |
| Workspace switch | Access to another person's private records | Recheck membership and per-record visibility at the server on every request. Test lists, graphs, CSV and individual IDs. |
| File metadata and bytes | Direct access after sharing revoked | Validate membership and document grants on each read. Keep storage outside public web paths. |
| File import | Resource exhaustion or active embedded content | Bound size and parsing, validate file signature, apply process-level limits; review safe preview headers. |
| Assistant | Uploaded text influences instructions or leaks unrelated records | Treat document text as data, scope retrieval first, limit prompts and require explicit external processing consent. |
| Background jobs | Repeated notices or stale delivery | Enforce unique job and notification identity. Test edit, completion, restart and retries. |
| Emergency access | Broad disclosure of medical details | Default private, grant scoped access, check revocation on every read; no public bearer link. |
| Operations | Backups reveal secrets or personal documents | Encrypt storage, restrict identity access, rotate secrets and audit restore requests. |
