# Risk register

| Risk | Consequence | Owner and response |
|---|---|---|
| Wrong date inferred | Missed renewal | Product · require manual date review and preserve source evidence. |
| Unauthorized family reads | Disclosure | Backend · run multi-user negative tests across metadata, downloads and reports. |
| Delayed jobs | Late reminder | Operations · measure age of oldest due pending job and restart worker safely. |
| Duplicate projected cost | Incorrect budget | Domain · separate expected and confirmed amounts and test transitions. |
| Destination pricing changes | Unexpected cost | Operations · obtain approval after sizing current provider plans. |
| Lost document/database alignment | Incomplete restore | Operations · restore both at a common recovery point and sample original hashes. |
