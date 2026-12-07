# AI evaluation

Use synthetic files containing explicit expiry, two competing date labels, issue-only, OCR noise and instruction-like content. Compare each parsed field against the printed fixture. Count correct, incorrect and appropriately abstained fields separately. The release gate is a reviewable ambiguity or fallback whenever evidence is insufficient. Compare provider responses only after receiving consent for that provider. Track latency, provider failure, retained prompts and per-user caps. External model accuracy is unverified until run against a specified model version and representative corpus.

## Executed fixture checks

On 7 December 2026 all fourteen tests in `tests/integration/test_vault_assistant.py` passed locally. The evaluation used the English Tesseract language pack to read the two labelled dates in `synthetic-driving-licence.png`. A reviewer changed the expiry year and the test checked the new reminder date against the unchanged extraction evidence. PDF tests exercised unambiguous dates, numeric day/month ambiguity, conflicting expiry dates, an invoice without expiry and a synthetic policy replacement. The opt-in mock model selected a candidate from the submitted evidence. An out-of-schema model response fell back to deterministic classification.

The Tamil query about next month's costs returned the authorized monthly total and the originating obligation identifier. A separate user's cost was absent. Emergency data remained outside assistant retrieval. The UI and API preserve a manual path when OCR or model selection cannot determine a field.

The adapter suite also checked request and response schemas for all three providers using an in-process mock HTTP transport and exercised private object writes, reads and deletion with the boto3 stub. It rejected a password-protected PDF and enforced a saturated decoder pool.

No live Ollama model was available on the development machine. OpenAI, Gemini and S3 integrations require operator configurations. Their production performance, cost and availability have not been measured.
