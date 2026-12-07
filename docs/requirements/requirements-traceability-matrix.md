# Requirement traceability

Each row maps a target behavior to source and a representative test or manual acceptance step. “Manual” means a separate observation is needed. Test names identify executable checks and do not on their own certify a complete module. See CURRENT_STATUS.md for the signed-off command results and outstanding functionality.

| ID | Feature and source | Evidence path |
|---|---|---|
| REQ-AUT-001 | Registration, sessions, CSRF and role changes · backend/api/auth.py and core.py | tests/integration/test_identity.py · test_identity_logout_login_and_deletion, test_cross_site_csrf_and_small_password, test_password_reset_revokes_active_session |
| REQ-EXP-001 | Lifecycle, date recurrence, renewal history · backend/api/engine.py | tests/integration/test_engine.py · test_month_end_and_leap_year, test_renewal_readiness_and_history |
| REQ-DOC-001 | Private files, versioning, review · backend/api/vault.py and document_reader.py | tests/integration/test_vault_assistant.py · test_bike_trip_document_renewal_closes_conflict, test_sharing_revocation_without_retaining_original |
| REQ-FIN-001 | Month projections, costs, simulation · backend/api/engine.py | tests/integration/test_engine.py · test_partial_recovery_and_simulation |
| REQ-AST-001 | Assets, suggested obligations, service dates · backend/api/engine.py | Connected bike renewal integration test; manually confirm suggestions remain inactive until selected. |
| REQ-WAR-001 | Warranty expiry, claims, service and replacement history · backend/api | tests/integration/test_identity.py · test_case_history_connects_paid_repair_and_followup; verify supporting documents remain private. |
| REQ-SUB-001 | Recurring commitments, local cancellation · obligation engine | tests/integration/test_engine.py · test_subscription_price_history_and_duplicates; verify monthly/annual sums. |
| REQ-REC-001 | Partial receipt and remaining balance · backend/api/engine.py | tests/integration/test_engine.py · test_partial_recovery_and_simulation |
| REQ-FAM-001 | Membership, grants and revocation · backend/api/auth.py and vault.py | tests/integration/test_identity.py · test_workspace_consent_revocation_and_viewer_permission |
| REQ-OPP-001 | Opportunity deadlines and checklist · obligation engine | Manual · create a synthetic application, set deadline and complete its checklist. |
| REQ-HLT-001 | Appointment and health records · obligation engine and vault | Manual · record a private appointment and verify its visibility on the shared agenda. |
| REQ-EMR-001 | Private emergency card and recipient grants · backend/api/engine.py | tests/integration/test_vault_assistant.py · test_emergency_consent_revocation_and_membership_removal |
| REQ-RDY-001 | Linked coverage through trip end · backend/api/engine.py | tests/integration/test_vault_assistant.py · test_bike_trip_document_renewal_closes_conflict |
| REQ-NTF-001 | Durable reminder, retry and outbox · backend/worker | tests/integration/test_engine.py · test_worker_retry_dedup_and_reschedule and test_delivery_provider_failures_retry_and_disabled_channel; tests/integration/test_pg_worker.py covers two simultaneous workers. Verify real transports in staging. |
| REQ-AI-001 | Scoped answers, bounded providers, OCR review · backend/api/assistant.py, ai_providers.py and vault.py | tests/integration/test_vault_assistant.py · test_provider_consent_limit_validation_and_fallback, test_model_date_evidence_and_pdf_human_correction |
| NFR-DUR-001 | Migrations and data recovery · migrations | PostgreSQL 16 upgrade and data-drift check; pg_dump/pg_restore and stored file digest verified on a separate database. |
| NFR-A11Y-001 | Accessible mobile and desktop workflows · frontend | Browser acceptance suite and manual screen-reader review. Full WCAG audit remains an independent gate. |
| NFR-OPS-001 | Local and hosted configuration · docker-compose.yml and infrastructure | Local PostgreSQL and Compose config validation. Railway and production service monitors require staging. |
| NFR-CST-001 | Offline core paths · deterministic domain and document engine | Synthetic renewal path runs without paid keys. |
| NFR-I18N-001 | Localized interface and retrieval · frontend and backend/api/assistant.py | tests/integration/test_vault_assistant.py · test_tamil_assistant_uses_authorized_monthly_records; manually review Tamil copy and layouts. |
