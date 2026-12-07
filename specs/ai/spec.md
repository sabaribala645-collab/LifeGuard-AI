# Assistant and extraction

Requirement REQ-AI-001.

Retrieve authorized supporting records and return evidence for an answer.

**Acceptance observation.** Unavailable model, ambiguous dates or missing context require an explicit fallback.

Test the normal entry point with a new user and a separate workspace. Record relevant object IDs, actor, expected persisted change and actual outcome using synthetic data. See docs/requirements/requirements-traceability-matrix.md for implementation evidence.

English and Tamil questions map to a limited set of read-only intents. A configured model can classify the question. Financial answers reuse the financial engine's totals and recurrence assumptions, and readiness answers use the activity's persisted evidence. Only the question is sent for intent classification. Workspace records stay on the application side. Document extraction sends at most ten short candidate date labels only with explicit opt-in. The model can select a candidate index, and a user must still confirm it. The provider receives neither the original file nor a SQL or mutation tool.

Configure `AI_PROVIDER` as `disabled`, `ollama`, `openai` or `gemini`. Hosted services additionally require `AI_ALLOW_HOSTED=true` and the appropriate operator-supplied API key. `AI_DAILY_REQUEST_LIMIT` defaults to 20 per user and UTC day. Per-provider environment variables select the model. LangChain orchestrates the bounded classification and schema validation with tracing disabled. The daily usage table retains counts and timestamps. User questions, prompts and model output are excluded from usage logs.

Choose a suggested question or enter one in Personal assistant. The client submits the selected language and the provider opt-in per question. Answers display the returned records, provider identity, assumptions and missing details. The default keeps provider consent off. The assistant screen sends no mutation requests on the user’s behalf.

The component suite in `frontend/features/SupportFeature.test.tsx` checks the default provider-consent payload, source rendering, read-only document controls, date correction, fetch-error recovery and emergency-card controls in Tamil.
