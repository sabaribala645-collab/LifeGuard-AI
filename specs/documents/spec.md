# Document vault

Requirement REQ-DOC-001.

Upload a private synthetic PDF, examine extracted fields, correct the dates, and confirm a version.

**Acceptance observation.** A different workspace cannot list or download the file.

Test the normal entry point with a new user and a separate workspace. Record relevant object IDs, actor, expected persisted change and actual outcome using synthetic data. See docs/requirements/requirements-traceability-matrix.md for implementation evidence.

The reviewer can enter a corrected title, category, issue date, expiry date, asset and estimated cost. Confirmation creates a renewal only when requested. Uploading a replacement preserves history, and a later confirmed expiry closes the earlier cycle. Downloads require record authorization on every request. A preview renders a single page as PNG. The service reads PDF text from the first six pages, attempts OCR on at most two scanned pages, rejects encrypted or over-150-page PDFs and caps uploads at 10 MiB. PNG and JPEG inputs have a 16-megapixel limit. A metadata-only upload retains review fields, a content hash and limited evidence. The original is discarded.

The UI offers official starting points when the document category matches a verified service. Each linked service responded successfully on 7 December 2026. These links identify a portal and do not attest to a user's eligibility, fee or renewal time.

- [Driving licence services](https://sarathi.parivahan.gov.in/sarathiservice/stateSelection.do)
- [Vehicle registration services](https://parivahan.gov.in/)
- [Pollution certificate services](https://puc.parivahan.gov.in/puc/)

In Document vault, upload a PDF, JPEG, or PNG of at most 10 MiB. The uploader chooses whether to keep the original and whether to involve the configured AI provider. Review the evidence, uncertainty, issue date, expiry date, asset and renewal cost. A document without an expiry can be reviewed with renewal scheduling unchecked. Each confirmed version displays its historical dates.

Use **Add version** on the same document for a renewal. Compare the new date with the previous confirmed expiry before confirming. Only the latest pending version can create a cycle. The private download returns original bytes. The preview renders a bounded image. Use Sharing to grant or revoke view access for selected current members.

The browser journey in `frontend/e2e/vault-family.spec.ts` uses both synthetic policy PDFs. It verifies the prior cycle closes, the new obligation ID differs and both document versions survive a reload.
