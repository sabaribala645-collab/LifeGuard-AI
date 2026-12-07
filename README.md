# LifeGuard AI

A personal and family life-administration application for linking responsibilities, documents, assets, expenses and upcoming activities. Open a fictional household using **Explore demo**, or register for an empty private workspace. The demo uses real database records. See [current status](CURRENT_STATUS.md) for verified coverage and limitations.

## Run on your computer

Install Python 3.12, Node.js 22 or later with npm, and Docker with Compose v2. For local OCR of scanned images install the Tesseract executable with the English and required language packs. The API container includes English and Tamil Tesseract data.

Run these commands from the repository root:

```sh
python scripts/manage.py setup
python scripts/manage.py infra
python scripts/manage.py migrate
```

Then run these in **three separate terminals** and leave them running:

```sh
python scripts/manage.py api
python scripts/manage.py worker
python scripts/manage.py web
```

Open [http://localhost:3000](http://localhost:3000). Registration is at /register, login at /login and the dashboard at /workspace. The FastAPI schema is available through the web server at /api/openapi.json and the interactive reference at /api/docs. The Python helper creates the project virtual environment and a private .env. Its PostgreSQL connection uses the local database password and port in that file. A user-supplied DATABASE_URL takes precedence. Defaults are web 3000, API 8100 and PostgreSQL 5434.

In PowerShell, use `py -3 scripts/manage.py setup` or `.\scripts\manage.ps1 setup`. The same actions work for infra, migrate, api, worker, web, demo and test. To run without Docker, set LIFEGUARD_DB_MODE=sqlite in .env after setup, leave DATABASE_URL unset, skip infra and run migrate. Use PostgreSQL in multi-user deployments.

### Container stack

Run `python scripts/manage.py init-env` and `python scripts/manage.py compose` to build and start PostgreSQL, migration job, API, worker and frontend. For local email testing, start `docker compose --profile mail up -d mail`, set SMTP_HOST=mail and SMTP_PORT=1025 in .env and recreate API and worker with the app profile. Host-based API/worker processes use localhost as SMTP_HOST. Mailpit's inbox is at http://localhost:8025. Use the default loopback ports for local development. Set APP_ORIGIN and API_ORIGIN before a custom frontend build.

### Tests

Run `python scripts/manage.py test` for Python tests, frontend lint, type checking and unit tests. From frontend run `npm run build` for production assets and `npx playwright install chromium` then `npm run e2e` against running local services for browser acceptance. Keep fixtures and test workspaces synthetic. See [the test plan](docs/testing/test-plan.md) and [the operations guide](docs/operations/operations.md).

## Explore the connected workflow

1. In an isolated workspace, add a bike, then review its suggested responsibilities.
2. Upload tests/fixtures/documents/bike-policy-initial.pdf to the vault and link it to the bike. Review and confirm the expiry. The fixture contains fictional information.
3. Create a bike trip spanning the policy expiry. Inspect the readiness finding, supporting record and recommended preparation work.
4. Add the renewed policy as a new version using tests/fixtures/documents/bike-policy-renewed.pdf. Review its new expiry and premium before confirming the renewal.
5. Inspect the earlier cycle, successor, finance report and updated readiness. Refer to tests/integration/test_vault_assistant.py for the complete reproducible data and assertions.

## Project guide

| Location | Contents |
|---|---|
| frontend | Next.js UI, local fonts, PWA and browser tests |
| backend/api, backend/worker | Authentication, domain records, vault, model adapters and notification processing |
| database/ | Alembic migrations, database design, ER diagram and data dictionary |
| tests | Integration tests and fictional document fixtures |
| docs and specs | Requirements, design, research, decisions, validation and operational runbooks |
| infrastructure and docker-compose.yml | Local and Railway service configuration |
| scripts and .agents/skills | Development commands and repository-local development workflows |

[Architecture](docs/architecture/architecture.md) · [Requirements traceability](docs/requirements/requirements-traceability-matrix.md) · [Privacy and governance](docs/security/data-governance.md) · [Deployment](docs/deployment/deployment.md) · [Backup and restore](docs/deployment/backup-restore.md)

### VS Code tasks

Open the repository root in VS Code and select **Terminal → Run Task**. On a fresh checkout run **LifeGuard setup**, **LifeGuard infra** and **LifeGuard migrate** in order. Start **LifeGuard api**, **LifeGuard worker** and **LifeGuard web** in separate task terminals. Run **LifeGuard test** for backend tests and frontend checks. The setup task generates a private local .env. Supply provider credentials through that file locally and the platform's secret settings in hosted environments.
