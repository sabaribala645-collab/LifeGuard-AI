# Monitoring

Monitor HTTP 5xx count, readiness, database pool saturation, object-store errors, total due jobs, oldest due job delay, delivery failures and failed extraction rate. Establish thresholds from actual workload. Send synthetic maintenance notices to an isolated test account. An HTTP 200 on /api/v1/health confirms the process responds; /api/v1/ready also compares the database revision with the application’s migration head. Neither proves delivery to an external mailbox or device.
