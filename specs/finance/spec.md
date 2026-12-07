# Financial commitments and recoveries

REQ-FIN-001 projects a selected month in INR using SQL NUMERIC and Python Decimal. The model counts active scheduled occurrences of bills, health costs, expiry, warranty, maintenance and subscriptions. A completed obligation contributes its confirmed expense when the completion falls in the reporting period. A next-cycle record represents only the new cycle. Recorded paid amounts take priority over estimates.

Confirmed income, explicitly received recovery payments and the opening balance fund the projection. Expected income and the outstanding balance of a refund remain separate. A simulation changes the opening balance and proposed expense only in the response. Annual reports include completed expense totals and monthly scheduled commitments.

REQ-REC-001 records explicitly confirmed partial receipts. Reject an amount above the outstanding balance and a future receipt date. Full recovery closes the obligation. The optional Idempotency-Key header identifies a retried receipt and prevents counting it twice. Attempts to reuse a key for a different amount or date fail. The receipts endpoint shows individual amounts and dates.

Use two workspaces to test isolation, a bill near month-end to test recurrence, and a partial reimbursement to test forecast treatment. Compare the results with hand-calculated decimal amounts. Verify bank authentication fields and automatic payment actions are absent.
