# ADR 0001 · Shared obligation lifecycle

Status: accepted. A single due responsibility can contribute to a calendar, readiness finding and budget projection. Store one obligation with explicit category and links. Query it for each view. Renewal creates a successor after review and keeps completion history. Derived dashboards should never write dates back into the source record. The trade-off is a central model whose constraints and migration tests must cover several kinds of responsibility.
