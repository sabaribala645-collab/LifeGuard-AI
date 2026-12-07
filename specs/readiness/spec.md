# Activity readiness

REQ-RDY-001 connects a dated activity to an optional asset, explicitly linked private documents, related responsibilities, estimated cost and a user-defined requirement checklist.

Recompute findings from authorized current records. Check whether an expiry falls before departure or during the activity, whether maintenance is due, whether document validity is unknown and whether a requirement has evidence. An expiry equal to the last activity day is valid through that day. A cost finding compares recorded funds with projected costs and the activity estimate. The result describes recorded information and estimated risks. Local law and eligibility need separate confirmation.

A finding includes its type, severity, affected IDs, explanation, evidence, action and current resolution status. The preparation command creates private responsibilities from outstanding findings in a transaction and deduplicates by activity and task title. Confirming an updated policy closes its old cycle, plans the new one and causes the earlier conflict to disappear. Historical obligation events retain that renewal decision.

Preparation dependencies form a directed acyclic graph. When users change edges, the API validates workspace ownership and visibility and rejects cycles. Shared obligations can depend only on shared prerequisites. Links to vault documents require a private parent and the document owner's authority.

Verify the insurance renewal, preparation, finding resolution, direct document validity and cyclic dependency cases in the engine and vault integration tests.
