# Deployment

1. Validate the source release with locked dependencies and a fresh database. In Bitbucket set secured CI_POSTGRES_PASSWORD to a randomly generated URL-safe value for the ephemeral PostgreSQL service. Check pipeline findings before release.
2. Create separate web, API and worker service configurations using the same repository root. Select infrastructure/railway-web.toml, railway-api.toml and railway-worker.toml respectively for their config paths. Set the backend database URL for API, pre-deploy migration and worker.
3. Configure a private object bucket and scoped service credentials, production origin, secure cookie and optional SMTP settings. Use the private API URL as API_ORIGIN at frontend **build time** and runtime. Next rewrites are compiled during the build. Supply Railway PORT for each HTTP service.
4. Deploy the API first. Its pre-deploy hook runs Alembic once. Check /api/v1/ready, then start the worker without sleeping or autosuspend. Deploy the frontend. Keep API and worker in private networking.
5. Verify register/login/logout, document retention, renewal, worker inbox delivery, private downloads and revoked membership using synthetic records. Validate SMTP and Web Push separately if enabled. Record the commit, migration head, image identity and smoke results.

The supplied configurations prepare a deployment. Provider provisioning and production roll-out require the owner’s explicit approval.
