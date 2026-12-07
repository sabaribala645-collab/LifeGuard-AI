# Acceptance criteria

| Requirement | User journey | Additional check |
|---|---|---|
| REQ-EXP-001 | Enter a dated expiry, complete one renewal, and retain the predecessor with a linked future cycle. | A second confirmation cannot create a second successor. |
| REQ-DOC-001 | Upload a private synthetic PDF, examine extracted fields, correct the dates, and confirm a version. | A different workspace cannot list or download the file. |
| REQ-FIN-001 | Record a bill and confirmed income, then simulate an additional EMI. | The simulation must leave stored obligations unchanged. |
| REQ-AST-001 | Add a bike and review suggested service and insurance responsibilities. | Suggestions stay inactive until a user accepts them. |
| REQ-WAR-001 | Link a warranty deadline and supporting invoice to an owned device. | Store claim progress separately from an assertion of eligibility. |
| REQ-SUB-001 | Track a recurring subscription, its renewal date and cancellation decision. | Cancelling local tracking must not cancel a provider contract. |
| REQ-REC-001 | Record a pending refund and confirm one partial receipt. | Only the outstanding balance contributes to pending recovery. |
| REQ-FAM-001 | Invite a member, share one authorized responsibility and revoke access. | Verify personal and private document records stay inaccessible. |
| REQ-OPP-001 | Capture an application deadline and its preparation checklist. | Require user-entered or documented deadline and completion. |
| REQ-HLT-001 | Save an appointment and follow-up responsibility for an authorized person. | Keep medical notes private and avoid treatment advice. |
| REQ-EMR-001 | Store contact and user-provided insurance information in an access-controlled card. | Verify grant, revocation and viewer restrictions before enabling sharing. |
| REQ-RDY-001 | Compare trip dates with the confirmed expiry of a linked vehicle document. | Renewing the policy through the activity end removes the expiry finding. |
| REQ-AUT-001 | Register, sign in, rotate or revoke sessions, and reject unauthorized changes. | Check expired sessions, CSRF mismatch and read-only membership. |
| REQ-NTF-001 | Schedule durable reminder jobs and produce one in-app message for an interval. | Retrying after processing must not duplicate the delivery. |
| REQ-AI-001 | Retrieve authorized supporting records and return evidence for an answer. | Unavailable model, ambiguous dates or missing context require an explicit fallback. |
