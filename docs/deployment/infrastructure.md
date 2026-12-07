# Infrastructure

Run a web service, an internal API, PostgreSQL, an always-on worker and private blob storage. The local Compose stack uses named volumes. Its published ports bind to loopback. For Railway use a single public HTTPS frontend domain and private networking for the API and database. Retain volumes and backup both objects and SQL. Use a least-privilege database runtime role and separate migration privileges for production.

Railway advertises usage-based billing. Its accessed pricing page showed Hobby starting at $5 minimum usage and Pro at $20 minimum usage. CPU, RAM, volumes, egress, object storage and backup retention affect actual costs. Budget the always-running worker and database separately. Obtain a current estimate and explicit approval before creating paid resources. [Railway pricing, accessed 7 December 2026](https://railway.com/pricing)
