# Environment guide

| Setting | Meaning |
|---|---|
| DATABASE_URL | API, worker and Alembic must point at the same PostgreSQL database. Host helper derives a local PostgreSQL URL from POSTGRES_PASSWORD and DB_PORT. Explicit LIFEGUARD_DB_MODE=sqlite with no DATABASE_URL selects portable mode. |
| DATA_DIR, VAULT_DIR | Persistent local application data and optional private originals directory. |
| VAULT_STORAGE, S3_BUCKET, S3_ENDPOINT_URL, AWS_REGION | Select s3 for private compatible object storage. Supply boto3 credentials via a deployment identity or protected secret store. |
| APP_ENV, APP_ORIGIN, COOKIE_SECURE | Use production, the canonical HTTPS frontend origin, and true for public deployments. |
| API_ORIGIN | Server-side frontend proxy destination, fixed during Next build. |
| ENABLE_DEMO | Demo enabled locally; explicitly enable only for isolated deployment demos. |
| REQUIRE_EMAIL_VERIFICATION | Requires a tested, functioning SMTP route. |
| SMTP_HOST/PORT/USER/PASSWORD, MAIL_FROM, SMTP_STARTTLS | Authentication mail transport configuration. Development Mailpit requires port 1025 and STARTTLS false. |
| AI_PROVIDER, AI_ALLOW_HOSTED, AI_DAILY_REQUEST_LIMIT | Default disabled; hosted requests require permission, credentials and user consent. |
| OLLAMA_BASE_URL, OLLAMA_MODEL | Use an installed local model. Never download a model during ordinary startup. |

APP_ORIGIN is the browser-facing origin. API_ORIGIN is where the Next server reaches FastAPI. Containers use service DNS names. The Compose helper generates an ignored local .env with a random URL-safe password. Python helper commands load it without overriding environment variables supplied by the caller.
