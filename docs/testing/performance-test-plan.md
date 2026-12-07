# Performance evaluation

A PostgreSQL 16 smoke run on 7 December 2026 measured 60 sequential, authenticated GET /api/v1/obligations requests through FastAPI TestClient with a single visible record. Median 3.6 ms; nearest-rank p95 5.0 ms. This excludes network, browser and real-world concurrency.

For capacity planning, seed realistic obligation and document counts across multiple workspaces. Benchmark cold/warm agenda, graph, search and report queries at p50/p95/p99, then increase concurrency while collecting SQL plans and worker lag. Repeat with concurrent document parsing and delivery backlog. Agree on service objectives before using results as a release gate.
