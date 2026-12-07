# Principal relationships

```mermaid
erDiagram
    USERS ||--o{ WORKSPACE_MEMBERS : joins
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : contains
    WORKSPACES ||--o{ ASSETS : owns
    WORKSPACES ||--o{ DOCUMENTS : scopes
    DOCUMENTS ||--o{ DOCUMENT_VERSIONS : versions
    DOCUMENTS ||--o{ DOCUMENT_GRANTS : shares
    DOCUMENTS |o--o| OBLIGATIONS : active_renewal
    ASSETS |o--o{ OBLIGATIONS : requires
    ASSETS |o--o{ ACTIVITIES : used_in
    ACTIVITIES ||--o{ ACTIVITY_DOCUMENTS : requires
    DOCUMENTS ||--o{ ACTIVITY_DOCUMENTS : supplies
    OBLIGATIONS ||--o{ OBLIGATION_HISTORY : records
    OBLIGATIONS ||--o{ RECOVERY_PAYMENTS : receives
    OBLIGATIONS ||--o{ REMINDER_JOBS : schedules
    REMINDER_JOBS ||--o{ NOTIFICATIONS : produces
    NOTIFICATIONS ||--o{ DELIVERIES : dispatches
```

Names denote logical entities. Use data-dictionary.md for physical table names, columns and keys. Ownership in SQL scopes records to a workspace. Private visibility and document/emergency grants are additional controls evaluated by the API.
