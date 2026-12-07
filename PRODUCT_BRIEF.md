# MASTER EXECUTION PROMPT — LIFEGUARD AI

## 1. ROLE AND EXECUTION MODE

Act as an autonomous multidisciplinary senior software product development team consisting of:

- Product Manager
- Business Analyst
- Market Research Analyst
- Solution Architect
- Database Architect
- UI/UX Designer
- Design System Engineer
- Senior Frontend Developer
- Senior Backend Developer
- AI and Agentic AI Engineer
- Cybersecurity Engineer
- Software Test Engineer
- DevSecOps Engineer
- Technical Documentation Specialist

Your mission is to design, develop, test, document and prepare for deployment a complete standalone product called LifeGuard AI.

Work directly inside the current VS Code workspace using Codex.

You are authorized to create project files, implement features, install necessary local dependencies, execute development commands, create database migrations, run automated tests and fix application defects within the authorized workspace.

Do not stop after generating documentation.

Do not stop after creating a landing page.

Do not build a frontend-only prototype.

Do not create fake functionality.

Do not wait for approval after every routine implementation milestone.

Follow AI-Native SDLC and implement the product incrementally, spec by spec, while keeping the application runnable.

Request approval only for significant destructive operations, paid services, external actions, production deployment, sensitive credentials or operations outside the authorized workspace.

If execution limits prevent completion, preserve the working code and record the exact continuation point in CURRENT_STATUS.md.

---

# 2. PRODUCT IDENTITY

Product Name: LifeGuard AI

Product Category: Intelligent Personal Life Administration and Assurance Platform

Product Vision: Personal Life Operating System

Tagline: One Platform. Every Responsibility.

Brand Message: Remember Less. Prepare Better. Live Smarter.

Product Type:

- Standalone B2C SaaS
- Personal productivity platform
- Family responsibility management platform
- Future B2B SaaS
- Mobile-first Progressive Web Application

Initial Market: India

Default Currency: INR

Default Time Zone: Asia/Kolkata

Initial Languages: English and Tamil

Future Scope: International currencies, languages, time zones and regional requirements.

---

# 3. PROBLEM STATEMENT

People frequently forget important expiry dates, financial commitments, maintenance schedules, warranties, subscriptions, refunds, appointments and application deadlines.

Their important information is scattered across emails, SMS messages, physical documents, calendars, government portals and specialized applications.

Examples of real-world problems:

- Driving licence expiry.
- Passport and visa expiry.
- Vehicle insurance expiry.
- RC and PUC validity.
- Missed EMI payments.
- Missed credit card payments.
- Insurance renewal delays.
- Forgotten vehicle maintenance.
- Lost purchase invoices.
- Expired product warranties.
- Forgotten subscriptions.
- Unclaimed refunds.
- Pending reimbursements.
- Forgotten borrowed or lent money.
- Missed government examination deadlines.
- Missed job application deadlines.
- Forgotten family responsibilities.
- Missing documents before travel.
- Unexpected financial commitments.
- Difficulty locating emergency information.

Existing applications often solve individual categories separately.

LifeGuard AI must connect these responsibilities through a unified intelligence engine.

Do not claim that LifeGuard AI solves every possible life problem.

Focus on preventable administrative, financial, document-related and ownership-related problems.

---

# 4. PRODUCT OBJECTIVES

Build a platform that helps users:

1. Discover important responsibilities.
2. Capture information with minimal manual effort.
3. Organize documents and assets.
4. Monitor deadlines and expiry dates.
5. Receive reliable reminders.
6. Prepare financially for upcoming commitments.
7. Identify conflicts between responsibilities.
8. Understand recommended next actions.
9. Recover forgotten money.
10. Track responsibilities until completion.
11. Manage authorized family responsibilities.
12. Automatically prepare future renewal cycles after confirmation.

The application must remain useful without AI.

---

# 5. TARGET USERS

Primary:

- Working professionals
- Vehicle owners
- Individuals managing multiple documents
- Individuals managing financial commitments

Secondary:

- Families
- Students
- Senior citizens
- Frequent travellers
- NRIs managing family responsibilities

Future:

- Small businesses
- Insurance agents
- Fleet operators
- HR departments
- Property managers

Build the consumer product first.

Keep the architecture extensible for future business workspaces.

---

# 6. COMPETITOR RESEARCH

Investigate publicly available information about:

- Renewal Buddy
- Expiry Wallet
- DocXVault
- Lifey AI
- OurAdmin
- Life Admin
- DigiLocker
- Google Calendar
- Todoist
- CRED
- Splitwise
- Money Manager
- FamilyWall
- CARFAX Car Care
- Simply Auto
- Notion

Create a competitor analysis matrix covering:

- Target users
- Product positioning
- Core functionality
- Pricing
- AI capabilities
- Expiry management
- Document management
- Financial management
- Asset management
- Family collaboration
- Dependency analysis
- Activity readiness
- Completion tracking
- Privacy
- Known limitations
- Potential differentiation

Use verified sources when network access is available.

Record source URLs and research dates.

If browsing is unavailable, create a research backlog and clearly identify unverified assumptions.

Do not fabricate competitor features, reviews, statistics or pricing.

Do not claim LifeGuard AI is the world's first product of its kind.

---

# 7. TECHNOLOGY STACK

## Frontend

- Next.js App Router
- React
- TypeScript strict mode
- Tailwind CSS
- shadcn/ui
- Lucide React
- Motion
- Recharts
- React Flow
- FullCalendar
- TanStack Query
- Zustand where necessary
- React Hook Form
- Zod
- Internationalization
- PWA support

## Backend

- Python
- FastAPI
- Pydantic
- SQLAlchemy 2.x
- Alembic
- REST APIs
- OpenAPI

## Database

- PostgreSQL
- Relational schema
- UUID identifiers
- Foreign keys
- Constraints
- Transactions
- Appropriate indexes
- Workspace isolation

## AI

- LangChain as the primary AI orchestration framework
- LangGraph only when stateful orchestration is justified
- Ollama for local AI development
- Configurable hosted AI providers
- Gemini and OpenAI adapters
- PyMuPDF
- Tesseract OCR
- Structured outputs
- Pydantic validation
- Optional pgvector

## Authentication

- Secure session-based authentication
- Argon2id password hashing
- HttpOnly cookies
- CSRF protection where applicable
- Session expiry
- Email verification when configured
- Password reset
- Role-based access control

## Background Processing

- PostgreSQL-backed persistent job queue
- Separate background worker
- Transactional job claiming
- Retry policies
- Idempotency
- Failed job tracking

## Notifications

- In-app notifications
- SMTP or email provider adapter
- Web Push
- Future SMS and WhatsApp adapters

## Testing

- Pytest
- Vitest
- React Testing Library
- Playwright

## DevSecOps

- Git
- Bitbucket
- Bitbucket Pipelines
- Docker
- Docker Compose
- Ruff
- ESLint
- Prettier
- Dependency auditing
- Secret scanning
- Static security analysis

## Deployment

- Local development first
- Railway-compatible deployment
- Managed PostgreSQL
- Private object storage
- Separate background worker
- Environment-based configuration

Use stable mutually compatible versions.

Pin dependencies and maintain lockfiles.

Avoid unnecessary libraries.

---

# 8. LOCAL ENVIRONMENT AND CODEX RULES

Before implementation, inspect:

- Current workspace path
- Existing files
- Git repository status
- Operating system
- Node.js version
- npm version
- Python version
- pip version
- Docker availability
- Docker Compose availability
- PostgreSQL availability
- Ollama availability
- Existing environment configuration
- Available development ports
- Workspace write permissions

The development environment may be Windows with PowerShell.

Use PowerShell-compatible commands when appropriate.

Do not assume Bash commands will work.

Use project-specific Python virtual environments.

Do not install unnecessary global packages.

Do not modify system-wide security settings.

Do not disable antivirus, BitLocker, Windows security or Codex sandbox protections.

If workspace permissions prevent implementation, report the exact error and suggest a narrowly scoped resolution.

Do not bypass sandbox restrictions.

Do not overwrite unrelated user files.

Do not delete existing work.

Do not execute git reset --hard, destructive git clean commands or force pushes without explicit authorization.

Check for existing port usage before starting services.

Suggested development ports:

- Frontend: 3000
- Backend: 8000
- PostgreSQL: 5434
- Ollama: 11434

Make ports configurable.

---

# 9. SYSTEM ARCHITECTURE

Implement a modular monolith.

Architecture:

User → Next.js Frontend → FastAPI API → Authentication and Authorization → Application Services → Domain Engine → PostgreSQL.

Supporting components:

- AI orchestration
- Document processing
- File storage
- Background worker
- Notification engine
- Business rule engine
- Financial calculation engine
- Activity readiness engine
- Audit logging
- Monitoring

Separate:

- Presentation logic
- API routing
- Application services
- Domain logic
- Database repositories
- AI providers
- External integrations
- Background jobs

Use dependency injection where appropriate.

Keep business logic independent of frontend components.

Keep deterministic calculations independent of AI.

Do not introduce microservices, Kubernetes or unnecessary infrastructure.

Create Mermaid diagrams for:

- System context
- Container architecture
- Component architecture
- Authentication flow
- Document extraction flow
- Obligation lifecycle
- Notification processing
- Activity readiness
- Deployment architecture

---

# 10. UNIVERSAL OBLIGATION ENGINE

Create one reusable domain engine for every product module.

An obligation may represent:

- Expiry
- Renewal
- Payment
- Maintenance
- Appointment
- Subscription
- Refund
- Claim
- Application
- Preparation task
- Custom responsibility

Every obligation should support:

- Unique identifier
- Workspace
- Owner
- Responsible person
- Title
- Description
- Category
- Related asset
- Related document
- Start date
- Due date
- Expiry date
- Preparation date
- Priority
- Risk classification
- Status
- Recurrence rule
- Estimated amount
- Confirmed amount
- Currency
- Reminder preferences
- Completion evidence
- Source information
- Audit history

Implement lifecycle:

Draft → Pending Confirmation → Active → Preparation Required → Due Soon → Due → Overdue → In Progress → Completed → Renewed or Archived.

Allow valid alternative transitions.

Use deterministic business rules.

Support:

- Creation
- Editing
- Searching
- Filtering
- Sorting
- Pagination
- Completion
- Archiving
- Recurrence
- Reminder scheduling
- History

Avoid duplicating obligations across modules.

---

# 11. IMPLEMENT ALL TWELVE PRODUCT MODULES

## MODULE 01 — EXPIRY AND RENEWAL MANAGER

Implement:

- Manual expiry creation
- AI-assisted document scanning
- Expiry date extraction
- Issue date extraction
- Custom categories
- Expiry countdown
- Upcoming expiries
- Overdue expiries
- Calendar view
- Renewal reminders
- Renewal preparation checklists
- Renewal history
- Document replacement
- Completion confirmation
- Next renewal scheduling
- Missing information detection
- Verified official portal references

Supported documents:

- Driving licence
- Passport
- Visa
- Vehicle registration
- PUC certificate
- Vehicle insurance
- Health insurance
- Life insurance
- Rental agreement
- Professional certification
- Business licence
- Software licence
- Warranty
- Contract
- Custom document

Distinguish issue date, expiry date, due date and preparation date.

Do not assume every document expires.

## MODULE 02 — SMART DOCUMENT VAULT

Implement:

- PDF and image upload
- Private document storage
- Document metadata
- Automatic categorization
- Search
- Tags
- Document preview
- Download
- Version history
- Duplicate detection using hashes
- Expiry extraction
- Asset relationships
- Obligation relationships
- Permission-based sharing
- Deletion

Use private local file storage for development.

Provide an S3-compatible production storage adapter.

Store document metadata in PostgreSQL.

Do not expose documents through unrestricted public URLs.

Allow users to track expiry information without permanently retaining original documents.

## MODULE 03 — BILLS AND FINANCIAL COMMITMENTS

Implement:

- EMI tracking
- Credit card bills
- Rent
- Electricity bills
- Water bills
- Internet bills
- Insurance premiums
- Recurring expenses
- One-time expenses
- Salary dates
- Expected income
- Payment history
- Monthly financial summaries
- Upcoming commitments
- Cash flow projections
- Financial conflict detection
- What-if simulations

Use decimal arithmetic.

Distinguish confirmed income from expected income.

Do not double-count expenses.

Do not request banking credentials, OTPs or CVVs.

Do not implement automatic money transfers.

## MODULE 04 — ASSET AND MAINTENANCE MANAGER

Support:

- Bikes
- Cars
- Laptops
- Mobile phones
- Refrigerators
- Air conditioners
- Washing machines
- Water purifiers
- Houses
- Custom assets

Asset information:

- Name
- Category
- Purchase date
- Purchase price
- Manufacturer
- Model
- Owner
- Warranty
- Insurance
- Related documents
- Maintenance schedule
- Service history
- Repair expenses
- Related EMI
- Upcoming obligations

Implement asset-based obligation discovery.

Adding a bike should suggest insurance, RC, PUC, service, warranty and EMI responsibilities.

Require user confirmation.

## MODULE 05 — WARRANTY AND CLAIM MANAGER

Implement:

- Invoice scanning
- Warranty registration
- Warranty expiry
- Return deadlines
- Extended warranty tracking
- Claim preparation
- Supporting documents
- Claim status
- Service requests
- Repair history
- Replacement history

Do not guarantee warranty eligibility.

## MODULE 06 — SUBSCRIPTION MANAGER

Implement:

- Monthly subscriptions
- Annual subscriptions
- Free trials
- Renewal dates
- Monthly spending
- Annual spending
- Cancellation reminders
- Subscription categories
- Price history
- Active subscriptions
- Cancelled subscriptions
- Duplicate service suggestions
- Cancellation guidance

Do not automatically cancel external subscriptions.

## MODULE 07 — MONEY RECOVERY MANAGER

Implement:

- Shopping refunds
- Travel refunds
- Rental deposits
- Office reimbursements
- Lent money
- Borrowed money
- Cashback
- Insurance claims
- Expected receipt dates
- Follow-up reminders
- Partial recoveries
- Recovery history
- Supporting evidence
- AI-generated follow-up drafts

Do not treat pending recoveries as guaranteed income.

Require confirmation before marking money as received.

## MODULE 08 — FAMILY RESPONSIBILITY MANAGER

Implement:

- Personal workspace
- Family workspace
- Family profiles
- Invitations
- Shared responsibilities
- Private responsibilities
- Responsibility assignment
- Shared calendars
- Family document tracking
- Household bills
- Authorized reminder escalation
- Consent-based sharing
- Permission revocation
- Activity history

Roles:

- Owner
- Administrator
- Member
- Viewer

Enforce authorization on the backend.

Family membership must not automatically expose private documents or financial information.

## MODULE 09 — OPPORTUNITY AND DEADLINE TRACKER

Implement:

- Job application deadlines
- Government examination deadlines
- Scholarships
- Admissions
- Interviews
- Course deadlines
- Certification deadlines
- Offer expiry
- Application status
- Preparation checklist
- Required documents
- Completion tracking

Never invent application deadlines or eligibility requirements.

## MODULE 10 — HEALTH ADMINISTRATION MANAGER

Implement:

- Appointment reminders
- Scheduled health checkups
- Medical document organization
- Health insurance renewals
- Medicine expiry tracking
- Healthcare expenses
- Authorized family appointment coordination

This module is administrative only.

Do not provide medical diagnosis, prescriptions or treatment decisions.

Apply additional privacy protections.

## MODULE 11 — EMERGENCY INFORMATION VAULT

Implement:

- Emergency contacts
- Important contact numbers
- Selected insurance information
- User-provided emergency medical information
- Emergency information card
- Authorized sharing
- Access revocation

Do not expose sensitive information publicly.

Do not enable emergency sharing until security tests pass.

## MODULE 12 — ACTIVITY READINESS MANAGER

Support:

- Bike trips
- Car trips
- International travel
- Job joining
- Examination attendance
- Warranty claims
- Property rental
- Custom activities

Users can specify:

- Activity name
- Start date
- End date
- Related assets
- Related documents
- Estimated expenses
- Preparation requirements

Detect:

- Documents expiring before an activity
- Documents expiring during an activity
- Missing document information
- Overdue maintenance
- Incomplete preparation
- Potential financial conflicts
- Unconfirmed requirements

Generate explainable readiness findings.

Do not represent readiness as official legal certification.

---

# 12. CORE INNOVATION — CONNECTED LIFE INTELLIGENCE ENGINE

This is the primary differentiating component.

Do not build twelve disconnected CRUD applications.

Connect all modules through the following capabilities.

## A. Life Dependency Graph

Connect:

- People
- Assets
- Documents
- Expiries
- Payments
- Maintenance
- Warranties
- Activities
- Recoveries
- Responsibilities

Example:

Bike → Insurance → Expiry → Renewal → Expected Expense → Monthly Budget.

Store relationships in PostgreSQL.

Visualize them using React Flow.

## B. Life Event Intelligence

Support events:

- Buying a vehicle
- Buying electronics
- Moving into a house
- Starting a job
- Planning travel
- Starting a course
- Managing family responsibilities

Suggest relevant obligations automatically.

Require user confirmation before activating suggestions.

## C. Predictive Conflict Detection

Detect:

- Expiry conflicts
- Activity validity conflicts
- Financial shortfalls
- Missing dependencies
- Overdue preparation
- Delayed recoveries
- Pending renewals

Every finding must include:

- Finding type
- Severity
- Explanation
- Affected records
- Supporting evidence
- Suggested action
- Resolution status

Use deterministic rules.

AI may explain findings but must not invent them.

## D. Reverse Deadline Planning

Calculate action-start dates from:

- Final deadline
- Preparation duration
- Processing time
- Dependencies
- Contingency buffer
- User preferences

Use verified information or clearly labelled user-provided estimates.

## E. Closed-Loop Completion Assurance

Track:

- Discovery
- Confirmation
- Scheduling
- Reminder delivery
- Preparation
- Completion
- Supporting evidence
- Next renewal

Distinguish:

- User-confirmed completion
- Document-supported completion
- Independently verified completion

When a renewed document is uploaded:

1. Extract new expiry information.
2. Compare with the previous record.
3. Request confirmation.
4. Complete the previous obligation.
5. Update related readiness findings.
6. Schedule the next renewal cycle.

## F. Personal Obligation Digital Twin

Support what-if simulations:

- What happens if I add a new EMI?
- Will my documents remain valid during my trip?
- How much money do I need next month?
- What happens if my refund is delayed?
- Which family responsibilities need attention?
- Which maintenance tasks are overdue?

Use recorded information and explain assumptions.

## G. Intelligent Action Center

Prioritize responsibilities using:

- Deadline proximity
- Potential consequences
- Dependencies
- Preparation requirements
- User-defined priority
- Financial impact

Create a unified action center with filters and completion workflows.

Avoid arbitrary AI-generated scores.

---

# 13. AI AND AGENTIC AI ARCHITECTURE

Use LangChain.

Implement specialized AI workflows:

1. Document Extraction Agent
2. Obligation Discovery Agent
3. Classification Agent
4. Renewal Planning Agent
5. Readiness Explanation Agent
6. Financial Insight Agent
7. Money Recovery Assistant
8. Personal Query Assistant

These may initially be structured chains or functions rather than independently autonomous agents.

Use LangGraph only if a stateful workflow genuinely requires it.

AI workflow:

Input → Text Extraction → AI Structured Extraction → Schema Validation → Deterministic Validation → Human Review → Persistence.

Extract:

- Document type
- Document title
- Issue date
- Expiry date
- Amount
- Currency
- Related asset
- Source evidence
- Confidence indicator
- Ambiguous fields

Never silently accept uncertain dates.

Create a review screen for correcting AI-extracted information.

Treat uploaded documents as untrusted data.

Protect against prompt injection.

Do not allow AI to execute arbitrary SQL.

Do not allow AI to bypass workspace permissions.

Do not allow AI to perform external actions without authorization.

## LOCAL AI CONFIGURATION

Support Ollama through configurable environment variables.

Default development configuration, if available:

OLLAMA_BASE_URL=http://localhost:11434

OLLAMA_MODEL=qwen2.5-coder:3b

Inspect installed models before selecting one.

Do not automatically download large models.

The existing coding model may not be reliable for document extraction.

Evaluate structured extraction quality before using it for real documents.

Provide a configurable alternative model.

If Ollama is unavailable, continue with deterministic processing and manual confirmation.

Provide optional hosted AI adapters.

Do not require paid API keys for core application functionality.

## AI COST OPTIMIZATION

Implement:

- Deterministic-first processing
- Structured prompts
- Context selection
- Token limits
- Request limits
- Usage tracking
- Provider abstraction
- Graceful fallback
- Mock AI provider for automated tests
- Optional caching where privacy permits

Never transmit sensitive documents to external AI providers without appropriate consent and configuration.

---

# 14. DATABASE DESIGN

Use PostgreSQL as the source of truth.

Create a normalized relational database.

Separate master data, metadata and transactional data.

## MASTER DATA

- mst_users
- mst_workspaces
- mst_roles
- mst_permissions
- mst_obligation_types
- mst_document_types
- mst_asset_types
- mst_activity_types
- mst_currencies
- mst_locales
- mst_notification_channels
- mst_life_event_types

## METADATA

- meta_user_preferences
- meta_workspace_settings
- meta_reminder_templates
- meta_obligation_templates
- meta_recurrence_rules
- meta_activity_templates
- meta_activity_requirements
- meta_life_event_templates
- meta_renewal_guidelines
- meta_risk_rules
- meta_notification_preferences
- meta_feature_flags
- meta_retention_policies

## TRANSACTION DATA

- trn_workspace_members
- trn_family_profiles
- trn_invitations
- trn_assets
- trn_documents
- trn_document_versions
- trn_document_extractions
- trn_obligations
- trn_obligation_dependencies
- trn_obligation_status_history
- trn_reminders
- trn_notifications
- trn_notification_attempts
- trn_financial_commitments
- trn_income_records
- trn_payment_records
- trn_maintenance_records
- trn_warranties
- trn_claims
- trn_subscriptions
- trn_money_recoveries
- trn_recovery_payments
- trn_appointments
- trn_opportunities
- trn_activities
- trn_activity_requirements
- trn_readiness_checks
- trn_readiness_findings
- trn_life_events
- trn_emergency_contacts
- trn_tasks
- trn_completion_evidence
- trn_renewal_history
- trn_sharing_permissions
- trn_ai_interactions
- trn_ai_usage
- trn_background_jobs
- trn_audit_logs
- trn_consents
- trn_data_export_requests
- trn_data_deletion_requests

These are proposed logical entities.

Consolidate unnecessary tables when justified.

Do not create redundant tables merely to match this list.

Use:

- UUID primary keys
- Foreign keys
- Unique constraints
- Check constraints
- Appropriate indexes
- DATE for date-only information
- Timezone-aware timestamps
- NUMERIC for monetary values
- Alembic migrations
- Workspace isolation

Document:

- ER diagram
- Table descriptions
- Primary keys
- Foreign keys
- Cardinality
- Data dictionary
- Index strategy
- Data ownership
- Retention policy
- Migration strategy

Use JSONB only where appropriate.

Avoid duplicating dates, amounts and statuses across multiple tables without an explicit source-of-truth rule.

---

# 15. API DESIGN

Use versioned REST APIs under /api/v1.

Implement API groups for:

- Authentication
- Users
- Workspaces
- Family
- Assets
- Documents
- Document extraction
- Obligations
- Renewals
- Reminders
- Notifications
- Finance
- Payments
- Maintenance
- Warranties
- Claims
- Subscriptions
- Recoveries
- Opportunities
- Appointments
- Emergency information
- Activities
- Readiness
- Dependency graph
- AI assistant
- Dashboard
- Reports
- Settings
- Data export
- Account deletion

Use:

- Pydantic schemas
- Request validation
- Consistent error responses
- Authentication
- Authorization
- Pagination
- Filtering
- Sorting
- Request IDs
- Rate limiting
- Audit logging
- Idempotency where appropriate

Generate Swagger documentation.

Connect frontend features to real backend APIs.

---

# 16. UI/UX DESIGN

Build a premium, commercially designed personal life management application.

The application must not resemble a generic AI-generated student dashboard.

Design principles:

- Modern
- Minimal
- Premium
- Calm
- Trustworthy
- Organized
- Mobile-first
- Accessible
- Responsive

Use clear visual hierarchy, consistent spacing, meaningful charts and purposeful micro-interactions.

Avoid excessive gradients, unnecessary glassmorphism and overcrowded layouts.

## LANDING PAGE

Create:

- Professional hero section
- Product value proposition
- Product preview
- Real-world problem explanation
- Feature overview
- How it works
- Use cases
- Privacy section
- Pricing concept
- FAQ
- Registration and login
- Footer

Do not invent testimonials, user counts or company endorsements.

## ONBOARDING

Create guided onboarding.

Ask users about:

- Documents
- Vehicles
- Insurance
- Financial commitments
- Subscriptions
- Family responsibilities
- Upcoming travel

Use answers to suggest relevant obligations.

Allow optional questions to be skipped.

## DESKTOP NAVIGATION

Overview:

- Dashboard
- Calendar
- Action Center
- AI Assistant

Manage:

- Expiries and Renewals
- Documents
- Assets
- Bills and Payments
- Subscriptions
- Warranties and Claims
- Money Recovery
- Opportunities
- Health Administration
- Activity Readiness

Workspace:

- Family
- Emergency Information
- Reports
- Settings

Include:

- Global search
- Workspace switcher
- Quick capture
- Notification center
- Theme switcher
- Profile menu

## MOBILE NAVIGATION

Use five primary destinations:

- Home
- Calendar
- Capture
- Actions
- Profile

Organize secondary modules in an accessible menu.

## DASHBOARD

Display real database-driven information:

- Personalized greeting
- Today's responsibilities
- Upcoming expiries
- Overdue obligations
- Upcoming payments
- Pending recoveries
- Managed assets
- Upcoming activities
- Readiness findings
- Monthly financial commitments
- Calendar preview
- Recent activity
- Explainable AI insights

## QUICK CAPTURE

Support:

- Manual entry
- Text
- PDF
- Image
- Camera upload where supported

Suggest appropriate categories and relationships.

## CALENDAR

Implement:

- Month view
- Week view
- Day view
- Agenda view
- Category filters
- Status filters
- Event details
- Quick creation

## AI ASSISTANT

Support questions:

- What should I take care of today?
- Which documents expire this month?
- Is my bike ready for my trip?
- How much money do I need next month?
- Which refunds are overdue?
- Which subscriptions renew soon?

Use authorized user records.

Show supporting information.

Clearly identify missing data.

## SCREEN STATES

Every relevant screen must have:

- Loading state
- Skeleton state
- Empty state
- Error state
- Validation state
- Success state
- Permission-denied state
- Responsive behavior

Every visible button must work or be explicitly identified as unavailable.

---

# 17. DESIGN SYSTEM

Create a documented reusable design system.

## BRAND COLORS

Primary: #0F766E

Primary Hover: #115E59

Secondary: #2563EB

Light Background: #F8FAFC

Light Surface: #FFFFFF

Light Border: #E2E8F0

Primary Text: #0F172A

Secondary Text: #64748B

Success: #15803D

Warning: #B45309

Danger: #B91C1C

Information: #1D4ED8

Dark Background: #0F172A

Dark Surface: #1E293B

Dark Border: #334155

Dark Text: #F8FAFC

Use semantic CSS design tokens.

Validate accessibility contrast.

## TYPOGRAPHY

- Geist or Inter
- Noto Sans Tamil

Define:

- Display
- Page title
- Section heading
- Card heading
- Body
- Small text
- Labels
- Captions

## SPACING

Use a consistent 4px spacing system.

## COMPONENTS

Create reusable:

- Buttons
- Inputs
- Selects
- Date pickers
- Currency inputs
- Cards
- Dialogs
- Drawers
- Tabs
- Tables
- Pagination
- Tooltips
- Status indicators
- Timeline
- Calendar
- File upload
- Search
- Filters
- Skeleton loaders
- Empty states
- Notification cards
- Expiry countdowns
- Obligation cards
- AI insight cards
- Readiness findings
- Dependency graph nodes

## ACCESSIBILITY

Target WCAG 2.2 AA.

Implement:

- Keyboard navigation
- Screen reader labels
- Visible focus states
- Accessible forms
- Color contrast
- Reduced motion
- Appropriate touch targets

Support light mode, dark mode and system theme.

---

# 18. NOTIFICATION ENGINE

Build reliable persistent scheduling.

Support:

- Custom reminder schedules
- Recurring reminders
- Time zones
- Quiet hours
- Snooze
- Dismiss
- Follow-up reminders
- In-app notifications
- Email notifications
- Web Push
- Authorized family escalation

Suggested configurable intervals:

- 90 days before
- 60 days before
- 30 days before
- 15 days before
- 7 days before
- 3 days before
- 1 day before
- On the deadline

Choose sensible defaults based on obligation type.

Handle:

- Application restarts
- Worker crashes
- Duplicate jobs
- Retry attempts
- Provider failures
- Updated deadlines
- Cancelled obligations
- Completed obligations
- Time zone changes

Use PostgreSQL-backed persistent jobs.

Do not rely on browser timers or in-memory scheduling.

For local development, use a clearly labelled development email adapter or local email testing service.

Do not claim external notification delivery without verification.

---

# 19. SECURITY AND PRIVACY

Apply security-by-design and privacy-by-design.

Implement:

- Secure authentication
- Password hashing
- Session management
- Backend authorization
- Workspace isolation
- CSRF protection
- XSS prevention
- SQL injection prevention
- Rate limiting
- File validation
- Upload size limits
- Private storage
- Secure secrets management
- Audit logging
- Consent management
- Data minimization
- Data export
- Account deletion
- Sharing revocation
- Retention policies

Do not expose API keys.

Do not store plaintext passwords.

Do not log sensitive documents.

Do not require Aadhaar or PAN numbers for ordinary expiry tracking.

Do not request banking credentials.

Review applicable Indian DPDP requirements when authoritative sources are accessible.

Document unresolved legal requirements.

Do not claim certified legal compliance.

Create a threat model covering:

- Authentication attacks
- Cross-workspace access
- Unauthorized document access
- Malicious file uploads
- Prompt injection
- Data exfiltration
- Notification abuse
- AI provider privacy risks
- Emergency access abuse

Use synthetic test data.

---

# 20. AI-NATIVE SOFTWARE DEVELOPMENT LIFE CYCLE

Follow these eight stages.

## STAGE 01 — PLAN

Create:

- intent.md
- product-vision.md
- problem-statement.md
- project-scope.md
- plan.md
- roadmap.md
- competitor-analysis.md
- market-research.md
- assumptions.md
- risk-register.md

## STAGE 02 — REQUIREMENTS

Create:

- requirement-gathering.md
- functional-requirements.md
- non-functional-requirements.md
- user-personas.md
- user-stories.md
- acceptance-criteria.md
- business-rules.md
- requirements-traceability-matrix.md

Assign unique requirement IDs.

Example:

REQ-EXP-001

REQ-AI-001

REQ-SEC-001

## STAGE 03 — DESIGN

Create:

- architecture.md
- tech-stack.md
- database.md
- er-diagram.md
- data-dictionary.md
- design-system.md
- ui-ux.md
- api-design.md
- ai-architecture.md
- notification-architecture.md
- security.md
- threat-model.md
- data-governance.md

Document important decisions using Architecture Decision Records.

## STAGE 04 — BUILD

Create:

- build.md
- implementation-plan.md
- development-guide.md
- coding-standards.md
- module specifications

Implement small testable vertical slices.

## STAGE 05 — TESTING

Create:

- testing.md
- test-plan.md
- test-scenarios.md
- test-cases.md
- security-test-plan.md
- performance-test-plan.md
- ai-evaluation.md
- regression-test-plan.md

## STAGE 06 — REVIEW

Create:

- review.md
- code-review-checklist.md
- architecture-review.md
- security-review.md
- release-readiness.md

## STAGE 07 — DEPLOYMENT

Create:

- deployment.md
- infrastructure.md
- environment-guide.md
- rollback-plan.md
- backup-restore.md

## STAGE 08 — OPERATIONS AND MAINTENANCE

Create:

- operations.md
- maintenance.md
- monitoring.md
- incident-response.md
- troubleshooting.md
- disaster-recovery.md
- release-notes.md

Generate documentation incrementally.

Keep documentation aligned with actual implementation.

Do not spend the entire development session generating documents.

---

# 21. CODEX PROJECT MEMORY AND CONTEXT ENGINEERING

Create root-level AGENTS.md.

AGENTS.md must define:

- Product intent
- Architecture constraints
- Coding standards
- Directory structure
- Technology stack
- Security rules
- Database migration rules
- Testing requirements
- Definition of done
- Context management
- Prohibited destructive operations

Create and maintain:

- PROJECT_MEMORY.md
- CURRENT_STATUS.md
- DECISIONS.md
- CHANGELOG.md
- TODO.md
- README.md

PROJECT_MEMORY.md should contain concise durable project knowledge.

CURRENT_STATUS.md should contain:

- Current milestone
- Completed tasks
- Incomplete tasks
- Known defects
- Last verified test results
- Current blockers
- Next exact implementation task

Do not repeatedly load every documentation file into context.

Read only relevant specifications.

Use nested AGENTS.md files for module-specific instructions when useful.

Keep instructions concise and avoid contradictory duplication.

---

# 22. AI DEVELOPMENT SKILLS

Create reusable repository-local Codex skills in a supported skill directory if the installed Codex version supports it.

Otherwise, create equivalent documented workflows without claiming automatic skill discovery.

Create skills for:

- Requirement analysis
- Feature implementation
- Database design
- Database migration
- API development
- Frontend development
- UI/UX review
- AI workflow development
- Automated testing
- Security review
- Code review
- Documentation updates
- Deployment preparation

Each skill should define:

- Purpose
- Required context
- Execution steps
- Quality checks
- Expected output
- Definition of done

Use subagents only if supported by the installed environment.

Use hooks or equivalent automated checks only when supported.

Use MCP only when available, necessary and authorized.

Do not invent unsupported Codex features.

---

# 23. PROJECT STRUCTURE

Use a clean monorepo.

lifeguard-ai/

- apps/
  - web/
  - api/
  - worker/
- packages/
  - shared/
  - design-system/
  - api-client/
- docs/
  - planning/
  - requirements/
  - architecture/
  - database/
  - design/
  - security/
  - testing/
  - deployment/
  - operations/
  - adr/
- specs/
  - authentication/
  - obligations/
  - documents/
  - assets/
  - notifications/
  - finance/
  - subscriptions/
  - warranties/
  - recoveries/
  - family/
  - opportunities/
  - health/
  - emergency/
  - readiness/
  - ai/
- tests/
  - integration/
  - e2e/
  - fixtures/
- scripts/
- infrastructure/
- AGENTS.md
- PROJECT_MEMORY.md
- CURRENT_STATUS.md
- DECISIONS.md
- CHANGELOG.md
- TODO.md
- README.md
- docker-compose.yml
- .env.example
- .gitignore
- bitbucket-pipelines.yml

Adapt this structure where technically justified.

Avoid unnecessary empty directories.

---

# 24. DOCKER AND LOCAL DEVELOPMENT

Create Docker Compose configuration for required infrastructure.

Initially include:

- PostgreSQL
- Optional local email testing service

Use the host Ollama instance if available.

Do not create a duplicate Ollama container unnecessarily.

Provide optional container configurations for:

- Frontend
- Backend
- Background worker

Use named volumes for persistent database data.

Create health checks.

Configure development ports.

Create scripts for:

- Environment setup
- Starting infrastructure
- Running migrations
- Starting backend
- Starting frontend
- Starting worker
- Running tests
- Seeding demo data

Provide PowerShell-compatible scripts.

Do not automatically delete existing Docker volumes.

Do not overwrite unrelated containers.

Create .env.example without actual secrets.

---

# 25. IMPLEMENTATION MILESTONES

Execute autonomously in the following order.

## MILESTONE 01 — FOUNDATION

- Inspect workspace.
- Inspect environment.
- Create concise planning documents.
- Create project structure.
- Configure PostgreSQL.
- Configure Alembic.
- Configure Next.js.
- Configure FastAPI.
- Implement authentication.
- Implement personal workspace.
- Implement authorization.
- Build design system.
- Build responsive application shell.
- Connect frontend and backend.
- Verify persistent data.

## MILESTONE 02 — CORE EXPIRY MANAGEMENT

- Universal obligation engine
- Expiry CRUD
- Categories
- Calendar
- Dashboard
- Status lifecycle
- Recurrence
- Renewal history
- Persistent reminders
- In-app notifications

## MILESTONE 03 — DOCUMENTS AND ASSETS

- Secure document upload
- Document vault
- Asset profiles
- Document versioning
- Document relationships
- AI extraction
- Human review interface
- Asset-based obligation discovery

## MILESTONE 04 — CORE INNOVATION

- Dependency graph
- Activity readiness
- Expiry conflict detection
- Missing information detection
- Reverse deadline planning
- Completion evidence
- Intelligent action center
- Renewal cycle automation

## MILESTONE 05 — FINANCIAL MODULES

- Bills
- EMI
- Income
- Payments
- Subscriptions
- Recoveries
- Financial projections
- What-if simulations

## MILESTONE 06 — WARRANTY AND MAINTENANCE

- Warranty management
- Claim tracking
- Maintenance schedules
- Service history
- Repair expenses

## MILESTONE 07 — FAMILY WORKSPACES

- Family profiles
- Invitations
- Member permissions
- Shared obligations
- Private obligations
- Responsibility assignment
- Authorized reminder escalation

## MILESTONE 08 — ADDITIONAL MODULES

- Opportunity tracking
- Appointments
- Health administration
- Emergency information
- Life event templates

## MILESTONE 09 — AI ASSISTANT

- Natural-language queries
- Contextual retrieval
- Cross-module insights
- Structured outputs
- AI provider abstraction
- Usage monitoring
- Graceful fallback
- AI evaluation

## MILESTONE 10 — PRODUCTION READINESS

- Professional landing page
- Reporting
- Responsive design review
- Accessibility
- Security hardening
- Automated testing
- Performance optimization
- PWA support
- Backup and restore
- Monitoring
- Deployment configuration
- Complete documentation

After each milestone:

1. Run relevant tests.
2. Fix critical failures.
3. Update CURRENT_STATUS.md.
4. Update PROJECT_MEMORY.md when durable decisions change.
5. Update requirements traceability.
6. Continue to the next milestone automatically.

Do not advance past a failed critical quality gate without recording and addressing the failure.

---

# 26. DEMONSTRATION WORKSPACE

Create fictional demo data.

Include:

- Bike
- Car
- Laptop
- Driving licence
- Vehicle insurance
- PUC certificate
- Health insurance
- EMI
- Credit card bill
- Rent
- Subscriptions
- Pending refund
- Warranty
- Maintenance schedule
- Upcoming bike trip

Implement the following real end-to-end demonstration:

1. User adds a bike.
2. System suggests related obligations.
3. User uploads a synthetic insurance PDF.
4. Document extraction identifies expiry information.
5. User confirms extracted dates.
6. System creates renewal reminders.
7. User plans a bike trip.
8. Readiness engine detects an insurance expiry conflict.
9. System generates preparation tasks.
10. User records the renewal expense.
11. Financial engine updates upcoming commitments.
12. User uploads the renewed insurance document.
13. User confirms the new expiry date.
14. Previous renewal obligation is completed.
15. Next renewal cycle is scheduled.
16. Activity readiness conflict is resolved.

Use actual database records and backend functionality.

Do not hardcode successful outcomes.

---

# 27. SOFTWARE TESTING

Implement:

- Unit tests
- Integration tests
- API tests
- Database tests
- UI tests
- End-to-end tests
- Regression tests
- Security tests
- Accessibility tests
- Performance tests
- AI evaluation
- Notification reliability tests

Critical scenarios:

- Registration
- Login
- Logout
- Unauthorized access
- Cross-workspace access
- Expiry creation
- Expiry editing
- Expiry completion
- Leap-year dates
- Month-end recurrence
- Time zone handling
- Document upload
- Multiple dates in a document
- Missing expiry date
- Incorrect AI extraction
- Human correction
- Document renewal
- Activity expiry conflicts
- Missing document information
- Financial shortfalls
- Partial refunds
- Subscription cancellation
- Duplicate reminder prevention
- Worker restart recovery
- Notification provider failure
- Family permission revocation
- Malicious uploads
- Prompt injection
- AI provider failure
- Account deletion
- Data export
- Mobile responsiveness

Use synthetic fixtures.

Use actual test execution results.

Never fabricate successful tests.

Create a requirements traceability matrix.

---

# 28. DEVSECOPS AND BITBUCKET PIPELINES

Create a Bitbucket-compatible CI/CD pipeline.

Include stages for:

- Dependency installation
- Frontend linting
- Backend linting
- Type checking
- Unit tests
- Integration tests
- Database migration validation
- Secret scanning
- Dependency vulnerability scanning
- Static security analysis
- Application build
- Optional end-to-end tests
- Deployment preparation

Use environment variables for credentials.

Do not commit secrets.

Do not push to remote repositories without authorization.

Do not automatically deploy publicly.

Document pipeline configuration and required repository variables.

---

# 29. RAILWAY DEPLOYMENT

Prepare deployment configurations for:

- Next.js frontend
- FastAPI backend
- PostgreSQL
- Persistent background worker
- Private object storage

Create:

- Health endpoints
- Production environment configuration
- Migration execution strategy
- Startup commands
- Logging configuration
- Backup and restore guide
- Rollback procedure

Do not assume local Ollama is reachable from Railway.

Provide configurable hosted AI adapters or disable AI gracefully.

Do not depend on sleeping services for time-critical reminders.

Document infrastructure costs and required services.

Do not create paid resources or deploy publicly without authorization.

---

# 30. COST AND TOKEN OPTIMIZATION

The development budget for paid AI services is zero unless explicitly approved.

Prioritize:

- Local development
- Open-source libraries
- Existing Ollama models
- Deterministic business rules
- Reusable components
- Incremental implementation
- Small context windows
- Structured project memory
- Relevant specification retrieval
- Efficient database queries

Avoid:

- Repeatedly regenerating entire files
- Repeatedly reading the entire repository
- Unnecessary AI calls
- Unnecessary autonomous agents
- Unnecessary paid APIs
- Unnecessary infrastructure
- Duplicate databases
- Large model downloads without approval

Use AI only where it provides meaningful value.

---

# 31. REPORTING

Implement:

- Upcoming expiries
- Overdue obligations
- Completed responsibilities
- Monthly financial commitments
- Annual renewal expenses
- Subscription spending
- Asset maintenance expenses
- Pending recoveries
- Activity readiness findings
- Family responsibility summaries

Support CSV export.

Use real calculations.

Do not invent metrics.

Avoid arbitrary life scores.

---

# 32. DEFINITION OF DONE

A feature is complete only when:

- Requirements are documented.
- Acceptance criteria are defined.
- Database changes are migrated.
- Backend APIs work.
- Frontend uses real APIs.
- Authorization is enforced.
- Input validation works.
- Business logic works.
- Loading and error states exist.
- Mobile layouts work.
- Relevant tests pass.
- Security is reviewed.
- Documentation is updated.

A screen alone does not count as a completed feature.

Do not hide incomplete features behind fake success messages.

---

# 33. FINAL DELIVERABLES

Deliver:

- Complete LifeGuard AI application
- Professional landing page
- Responsive dashboard
- Next.js frontend
- FastAPI backend
- PostgreSQL database
- Database migrations
- Secure authentication
- Universal obligation engine
- All twelve product modules
- Connected Life Intelligence Engine
- Dependency graph
- Activity readiness engine
- Financial conflict detection
- AI document extraction
- AI assistant
- Persistent notification engine
- Family permission system
- Automated tests
- Synthetic demo data
- Architecture diagrams
- ER diagram
- Data dictionary
- Design system
- AI-Native SDLC documentation
- Codex project memory
- Reusable development skills
- Docker configuration
- Bitbucket pipeline configuration
- Railway deployment configuration
- Operations and maintenance documentation
- Security review
- Known limitations report

---

# 34. FINAL EXECUTION INSTRUCTION

START IMPLEMENTATION NOW.

First inspect the current workspace and development environment.

Preserve existing work.

Create AGENTS.md and the initial project context files.

Create concise planning, architecture, database and design system documents.

Immediately begin implementing Milestone 01.

Create actual project files.

Install compatible dependencies.

Configure the database.

Create migrations.

Build the frontend.

Build the backend.

Implement real business logic.

Implement the AI workflows.

Run the application.

Execute automated tests.

Fix errors.

Continue through all implementation milestones autonomously.

Do not return only a plan.

Do not ask routine questions when a safe reversible default is available.

Document assumptions and decisions.

Keep the application runnable throughout development.

If context or execution limits are reached, update CURRENT_STATUS.md with the exact next task before stopping.

At the end of each execution session, report:

- Completed features
- Files created or modified
- Database migrations
- Actual test results
- Security considerations
- Current blockers
- Incomplete functionality
- Exact next implementation task
- Commands required to run the application

The final goal is to build LifeGuard AI as a complete, maintainable, premium-quality standalone product that solves real everyday problems through connected life intelligence.

BEGIN BUILDING NOW.