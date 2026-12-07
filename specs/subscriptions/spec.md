# Subscriptions

REQ-SUB-001 uses the shared obligation engine for recurring subscriptions and trials. Record the service name, price, category and next due date. Set one chosen interval and optional cancellation reminder lead times. A confirmed payment closes the current cycle and schedules the next cycle with the original month-end anchor.

The subscriptions endpoint groups active records by normalized service title to suggest duplicates. Users decide whether two records represent the same service. Forecasts count scheduled renewable occurrences in the selected month and calendar year at the recorded price. Completed expenses belong to the year of confirmation. A changed price appends a dated history entry. A confirmed cancellation stops future reminders and projected spend. The user handles provider cancellation and records its confirmation here.

Verify monthly, annual and free-trial due dates, exact decimal amounts, duplicate service names, changes in price, cancellation and prevention of cross-workspace visibility. The integration tests exercise the price history and duplicate/cancel flow in `tests/integration/test_engine.py`.
