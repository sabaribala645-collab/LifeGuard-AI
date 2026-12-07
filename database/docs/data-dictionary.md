# Physical data dictionary

Generated from the registered SQLAlchemy models. Identity keys are opaque. Nullability is indicated explicitly; references show the target column. Database migrations define the deployed schema.

## account_tokens

Time-limited digest for verification and password reset.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(64) | no | PK |
| user_id | VARCHAR(36) | no | users.id |
| purpose | VARCHAR(20) | no |  |
| expires | BIGINT | no |  |

Indexes: ix_account_tokens_user_id.

## audit_events

Actor, workspace, action and target identifiers.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| user_id | VARCHAR(36) | no | users.id |
| action | VARCHAR(120) | no |  |
| target_id | VARCHAR(160) | no |  |
| created | BIGINT | no |  |

Indexes: ix_audit_events_user_id, ix_audit_events_workspace_id.

## invitations

Email-bound time-limited invitation and role.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(64) | no | PK |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| email | VARCHAR(254) | no |  |
| role | VARCHAR(16) | no |  |
| expires | BIGINT | no |  |

Indexes: ix_invitations_workspace_id.

## login_sessions

Digest-indexed session, selected workspace, CSRF binding and expiry.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(64) | no | PK |
| user_id | VARCHAR(36) | no | users.id |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| csrf | VARCHAR(64) | no |  |
| expires | BIGINT | no |  |

Indexes: ix_login_sessions_expires, ix_login_sessions_user_id.

## meta_reminder_preferences

Meta reminder preferences.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| user_id | VARCHAR(36) | no | PK, users.id |
| hour | INTEGER | no |  |
| quiet_start | INTEGER | no |  |
| quiet_end | INTEGER | no |  |
| email_enabled | BOOLEAN | no |  |
| push_enabled | BOOLEAN | no |  |
| receive_assignments | BOOLEAN | no |  |
| escalate_assignments | BOOLEAN | no |  |

## meta_user_preferences

Meta user preferences.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| user_id | VARCHAR(36) | no | PK, users.id |
| language | VARCHAR(5) | no |  |
| theme | VARCHAR(10) | no |  |
| timezone | VARCHAR(80) | no |  |
| onboarding_topics | JSON | no |  |
| onboarding_complete | BOOLEAN | no |  |

## rate_buckets

Rate buckets.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| key | VARCHAR(64) | no | PK |
| hits | INTEGER | no |  |
| expires | BIGINT | no |  |

Indexes: ix_rate_buckets_expires.

## trn_activities

User-provided activity dates, assets, forecast cost and readiness requirements.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| name | VARCHAR(160) | no |  |
| category | VARCHAR(80) | no |  |
| start_date | DATE | no |  |
| end_date | DATE | no |  |
| asset_id | VARCHAR(36) | yes | trn_assets.id |
| requirements | JSON | no |  |
| estimated_expense | NUMERIC(14, 2) | yes |  |
| id | VARCHAR(36) | no | PK |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| owner_id | VARCHAR(36) | no | users.id |
| visibility | VARCHAR(10) | no |  |
| created_at | DATETIME | no |  |

Indexes: ix_trn_activities_asset_id, ix_trn_activities_owner_id, ix_trn_activities_workspace_id.

## trn_activity_documents

Many-to-many activity-to-document link.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| activity_id | VARCHAR(36) | no | PK, trn_activities.id |
| document_id | VARCHAR(36) | no | PK, trn_documents.id |

## trn_ai_daily_usage

Ai daily usage.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| user_id | VARCHAR(36) | no | PK, users.id |
| day | VARCHAR(10) | no | PK |
| calls | INTEGER | no |  |
| last_used | BIGINT | no |  |

## trn_application_events

Application events.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| owner_id | VARCHAR(36) | no | users.id |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| obligation_id | VARCHAR(36) | no | trn_obligations.id |
| followup_id | VARCHAR(36) | yes | trn_obligations.id |
| stage | VARCHAR(80) | no |  |
| event_date | DATE | no |  |
| note | TEXT | no |  |

Indexes: ix_trn_application_events_obligation_id, ix_trn_application_events_owner_id, ix_trn_application_events_workspace_id.

## trn_assets

Owned equipment, property and other maintained items.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| name | VARCHAR(160) | no |  |
| category | VARCHAR(80) | no |  |
| manufacturer | VARCHAR(120) | no |  |
| model | VARCHAR(120) | no |  |
| purchase_date | DATE | yes |  |
| purchase_price | NUMERIC(14, 2) | yes |  |
| id | VARCHAR(36) | no | PK |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| owner_id | VARCHAR(36) | no | users.id |
| visibility | VARCHAR(10) | no |  |
| created_at | DATETIME | no |  |

Indexes: ix_trn_assets_owner_id, ix_trn_assets_workspace_id.

## trn_blob_deletions

Pending removal of external bytes after metadata deletion.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| blob_key | VARCHAR(36) | no | PK |
| backend | VARCHAR(8) | no |  |

## trn_document_grants

Explicit recipient access to a private document.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| document_id | VARCHAR(36) | no | PK, trn_documents.id |
| user_id | VARCHAR(36) | no | PK, workspace_members.user_id |
| workspace_id | VARCHAR(36) | no | workspace_members.workspace_id |

## trn_document_versions

File version metadata, extraction evidence, reviewed values and private object locator.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| document_id | VARCHAR(36) | no | trn_documents.id |
| owner_id | VARCHAR(36) | no | users.id |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| number | INTEGER | no |  |
| filename | VARCHAR(160) | no |  |
| mime | VARCHAR(40) | no |  |
| size | INTEGER | no |  |
| digest | VARCHAR(64) | no |  |
| backend | VARCHAR(8) | no |  |
| blob_key | VARCHAR(36) | yes |  |
| extraction | JSON | no |  |
| confirmed | BOOLEAN | no |  |
| reviewed_data | JSON | yes |  |
| created_at | BIGINT | no |  |

Indexes: ix_trn_document_versions_document_id.

## trn_documents

Document metadata, currently confirmed dates and active renewal reference.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| owner_id | VARCHAR(36) | no | users.id |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| title | VARCHAR(160) | no |  |
| category | VARCHAR(80) | no |  |
| tags | JSON | no |  |
| asset_id | VARCHAR(36) | yes | trn_assets.id |
| obligation_id | VARCHAR(36) | yes | trn_obligations.id |
| issue_date | DATE | yes |  |
| expiry_date | DATE | yes |  |
| revision | INTEGER | no |  |
| created_at | BIGINT | no |  |

Indexes: ix_trn_documents_owner_id, ix_trn_documents_workspace_id.

## trn_emergency_cards

Owner-controlled emergency contact and optional personal emergency information.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| name | VARCHAR(160) | no |  |
| phone | VARCHAR(80) | no |  |
| relationship | VARCHAR(120) | no |  |
| notes | TEXT | no |  |
| medical_info | TEXT | no |  |
| insurance_info | TEXT | no |  |
| id | VARCHAR(36) | no | PK |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| owner_id | VARCHAR(36) | no | users.id |
| visibility | VARCHAR(10) | no |  |
| created_at | DATETIME | no |  |

Indexes: ix_trn_emergency_cards_owner_id, ix_trn_emergency_cards_workspace_id.

## trn_emergency_grants

Explicit recipient access to an emergency card.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| card_id | VARCHAR(36) | no | PK, trn_emergency_cards.id |
| user_id | VARCHAR(36) | no | PK, users.id |

## trn_family_profiles

Family profiles.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| owner_id | VARCHAR(36) | no | users.id |
| name | VARCHAR(100) | no |  |
| relationship | VARCHAR(80) | no |  |
| shared | BOOLEAN | no |  |

Indexes: ix_trn_family_profiles_owner_id, ix_trn_family_profiles_workspace_id.

## trn_notification_delivery

Notification delivery.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| notification_id | VARCHAR(36) | no | trn_notifications.id |
| channel | VARCHAR(12) | no |  |
| destination | VARCHAR(36) | no |  |
| state | VARCHAR(12) | no |  |
| run_at | DATETIME | no |  |
| attempts | INTEGER | no |  |
| last_error | VARCHAR(120) | no |  |

Indexes: ix_trn_notification_delivery_notification_id, ix_trn_notification_delivery_run_at, ix_trn_notification_delivery_state.

## trn_notifications

User inbox state and its associated responsibility.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| job_id | VARCHAR(36) | yes | trn_reminder_jobs.id |
| obligation_id | VARCHAR(36) | no | trn_obligations.id |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| user_id | VARCHAR(36) | no | users.id |
| title | VARCHAR(160) | no |  |
| body | TEXT | no |  |
| state | VARCHAR(12) | no |  |
| resume_at | DATETIME | yes |  |
| created_at | DATETIME | no |  |

Indexes: ix_trn_notifications_obligation_id, ix_trn_notifications_user_id, ix_trn_notifications_workspace_id.

## trn_obligation_dependencies

Directed prerequisite relationship between obligations.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| obligation_id | VARCHAR(36) | no | PK, trn_obligations.id |
| prerequisite_id | VARCHAR(36) | no | PK, trn_obligations.id |

## trn_obligation_documents

Supporting evidence link independent of a renewal source.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| obligation_id | VARCHAR(36) | no | PK, trn_obligations.id |
| document_id | VARCHAR(36) | no | PK, trn_documents.id |

## trn_obligation_history

Immutable-style application history of transitions and recorded actions.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| obligation_id | VARCHAR(36) | no | trn_obligations.id |
| action | VARCHAR(40) | no |  |
| detail | TEXT | no |  |
| user_id | VARCHAR(36) | yes | users.id |
| created_at | DATETIME | no |  |

Indexes: ix_trn_obligation_history_obligation_id.

## trn_obligations

Lifecycle source for due responsibilities, linked evidence, dates, status, recurrence and monetary estimates.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| title | VARCHAR(160) | no |  |
| description | TEXT | no |  |
| kind | VARCHAR(32) | no |  |
| category | VARCHAR(80) | no |  |
| priority | VARCHAR(10) | no |  |
| risk | VARCHAR(12) | no |  |
| status | VARCHAR(32) | no |  |
| recurrence | VARCHAR(12) | no |  |
| start_date | DATE | yes |  |
| due_date | DATE | yes |  |
| expiry_date | DATE | yes |  |
| preparation_date | DATE | yes |  |
| amount | NUMERIC(14, 2) | yes |  |
| confirmed_amount | NUMERIC(14, 2) | yes |  |
| currency | VARCHAR(3) | no |  |
| income_confirmed | BOOLEAN | no |  |
| asset_id | VARCHAR(36) | yes | trn_assets.id |
| activity_id | VARCHAR(36) | yes | trn_activities.id |
| document_id | VARCHAR(36) | yes | trn_documents.id |
| previous_id | VARCHAR(36) | yes | trn_obligations.id |
| assignee_id | VARCHAR(36) | yes | users.id |
| source | VARCHAR(120) | no |  |
| checklist | JSON | no |  |
| reminder_days | JSON | no |  |
| evidence | TEXT | no |  |
| completed_at | DATETIME | yes |  |
| id | VARCHAR(36) | no | PK |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| owner_id | VARCHAR(36) | no | users.id |
| visibility | VARCHAR(10) | no |  |
| created_at | DATETIME | no |  |

Indexes: ix_obligation_agenda, ix_trn_obligations_activity_id, ix_trn_obligations_asset_id, ix_trn_obligations_owner_id, ix_trn_obligations_workspace_id.

## trn_profile_responsibilities

Profile responsibilities.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| profile_id | VARCHAR(36) | no | PK, trn_family_profiles.id |
| obligation_id | VARCHAR(36) | no | PK, trn_obligations.id |

## trn_push_devices

Push devices.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| user_id | VARCHAR(36) | no | users.id |
| endpoint | TEXT | no |  |
| p256dh | VARCHAR(128) | no |  |
| auth | VARCHAR(64) | no |  |

Indexes: ix_trn_push_devices_user_id.

## trn_recovery_payments

User-confirmed partial or full receipt, date and amount.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| obligation_id | VARCHAR(36) | no | trn_obligations.id |
| amount | NUMERIC(14, 2) | no |  |
| received_on | DATE | no |  |

Indexes: ix_trn_recovery_payments_obligation_id.

## trn_reminder_jobs

Durable scheduled reminder and retry state.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| obligation_id | VARCHAR(36) | no | trn_obligations.id |
| deadline | DATE | no |  |
| days_before | INTEGER | no |  |
| run_at | DATETIME | no |  |
| status | VARCHAR(12) | no |  |
| attempts | INTEGER | no |  |
| last_error | VARCHAR(240) | no |  |

Indexes: ix_trn_reminder_jobs_obligation_id, ix_trn_reminder_jobs_run_at.

## trn_warranty_case_events

Warranty case events.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| case_id | VARCHAR(36) | no | trn_warranty_cases.id |
| kind | VARCHAR(24) | no |  |
| event_date | DATE | no |  |
| note | TEXT | no |  |
| cost | NUMERIC(14, 2) | yes |  |
| expense_id | VARCHAR(36) | yes | trn_obligations.id |
| recorded_at | INTEGER | no |  |

Indexes: ix_trn_warranty_case_events_case_id.

## trn_warranty_cases

Warranty cases.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| workspace_id | VARCHAR(36) | no | workspaces.id |
| owner_id | VARCHAR(36) | no | users.id |
| obligation_id | VARCHAR(36) | no | trn_obligations.id |
| document_id | VARCHAR(36) | yes | trn_documents.id |
| title | VARCHAR(160) | no |  |
| status | VARCHAR(24) | no |  |
| reference | VARCHAR(120) | no |  |
| opened_on | DATE | no |  |

Indexes: ix_trn_warranty_cases_owner_id, ix_trn_warranty_cases_workspace_id.

## users

Account profile, verification and password hash. Never export hash material.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| email | VARCHAR(254) | no |  |
| name | VARCHAR(100) | no |  |
| password_hash | VARCHAR(256) | no |  |
| verified | BOOLEAN | no |  |
| demo | BOOLEAN | no |  |
| created | BIGINT | no |  |

## workspace_members

Current membership and authorization role.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| workspace_id | VARCHAR(36) | no | PK, workspaces.id |
| user_id | VARCHAR(36) | no | PK, users.id |
| role | VARCHAR(16) | no |  |

Indexes: ix_workspace_members_user_id.

## workspaces

Personal or family container with an owner.

| Column | Type | Nullable | Key and reference |
|---|---|---|---|
| id | VARCHAR(36) | no | PK |
| name | VARCHAR(100) | no |  |
| kind | VARCHAR(16) | no |  |
| owner_id | VARCHAR(36) | no | users.id |

Indexes: ix_workspaces_owner_id.
