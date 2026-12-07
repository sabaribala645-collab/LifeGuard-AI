# Testing

Run python scripts/manage.py test. Run browser acceptance against an isolated workspace, followed by the production frontend build. For PostgreSQL, run alembic upgrade head then alembic check and test actual writes through the API. Keep disposable accounts and original fixtures separate from personal data. CURRENT_STATUS.md records actual results; the remaining documents describe validation procedures.

PostgreSQL-specific concurrency coverage runs when TEST_POSTGRES_URL points to a disposable database whose role may create schemas. The test creates and removes only its own uniquely named schema. Two worker sessions claim 12 due jobs and assert exactly one inbox message per job. The SMTP transport test delivers a synthetic reminder into an in-memory loopback inbox through a real socket and validates the recipient and message identity. It requires no external mail account.
