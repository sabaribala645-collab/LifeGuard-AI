# Boundary cases

| Input | Expected observation |
|---|---|
| Monthly recurrence from 31 January | Clamp to a valid February date. |
| Annual recurrence from 29 February | Produce a valid next-year date. |
| File with issue, expiry and unlabelled dates | Present evidence and ambiguity for review. |
| Missing expiry | Permit a document without manufacturing a date. |
| Job reprocessed after commit | Preserve one notification for the job. |
| Amount recovered in two parts | Balance reflects only confirmed receipts. |
| Viewer uses direct write API | Return denial with no changed row. |
| Trip ending on policy expiry date | Compare end-date validity consistently and show the supporting rule. |
