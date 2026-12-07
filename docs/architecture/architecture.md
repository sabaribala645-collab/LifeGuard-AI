# System architecture

The modular API makes authorization, business rules and persistence available to both the browser and the background worker. The following diagrams describe the intended topology and transaction boundaries. Covered paths and deployment evidence are tracked in CURRENT_STATUS.md.

## System context

```mermaid
flowchart LR
  Person[Account holder] --> App[LifeGuard AI]
  Family[Authorized family member] --> App
  App --> Mail[Configured email transport]
  App --> Model[Optional model provider]
```

## Containers

```mermaid
flowchart LR
  Browser --> Web[Next.js]
  Web --> API[FastAPI]
  API --> DB[(PostgreSQL)]
  API --> Storage[(Private files or object storage)]
  Worker --> DB
```

## Components

```mermaid
flowchart TD
  API --> Context[Session and workspace context]
  Context --> Vault
  Context --> Domain[Obligation engine]
  Context --> Queries[Read-only assistant]
  Vault --> Reader[Text parser and OCR]
  Vault --> Domain
  Domain --> Jobs[Persistent reminder jobs]
  Domain --> Readiness
  Domain --> Finance
```

## Authentication

```mermaid
sequenceDiagram
  actor User
  User->>API: Submit credentials
  API->>Database: Verify password hash and create session
  API-->>User: HttpOnly cookie and CSRF token
  User->>API: Write with cookie and CSRF header
  API->>Database: Recheck membership and role
  API-->>User: Authorized result or denial
```

## Document extraction

```mermaid
flowchart LR
  Upload --> Validate[Check file and size]
  Validate --> Parse[Extract text or OCR]
  Parse --> Review[Show candidates and evidence]
  Review --> Confirm[Explicit confirmation]
  Confirm --> Version[Store reviewed version]
  Confirm --> Cycle[Create or renew obligation]
```

## Obligation lifecycle

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> PendingConfirmation
  PendingConfirmation --> Active
  Active --> InProgress
  Active --> Completed
  InProgress --> Completed
  Completed --> Successor: Confirm renewal
  Active --> Archived
  Completed --> Archived
```

Due, overdue and preparation indicators should be recomputed from dates and user state. The prior cycle remains available in history.

## Notification processing

```mermaid
flowchart LR
  Edit[Confirmed deadline] --> Jobs[(Reminder jobs)]
  Jobs --> Claim[Claim due jobs]
  Claim --> Check[Check deadline and active status]
  Check --> Inbox[Insert in-app notification]
  Inbox --> Done[Commit delivery and job status]
  Check --> Retry[Retry or retain failure]
```

## Activity readiness

```mermaid
flowchart LR
  Dates[Activity dates and requirements] --> Compare
  Asset[Asset] --> Linked[Linked validities and maintenance]
  Linked --> Compare
  Compare --> Finding[Explain finding and supporting records]
  Finding --> Prep[User prepares or renews]
  Prep --> Compare
```

## Deployment

```mermaid
flowchart TD
  Internet --> HTTPS[Public HTTPS frontend]
  HTTPS --> PrivateAPI[Private API service]
  PrivateAPI --> Database[(Managed PostgreSQL)]
  PrivateAPI --> Bucket[(Private object bucket)]
  Background[Always-on worker] --> Database
  Migrate[One release migration] --> Database
```
