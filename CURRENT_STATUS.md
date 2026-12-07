# LifeGuard AI local release

Verified on 7 December 2026 with PostgreSQL 16, Python 3.12, Node 24 and Chromium. The web preview serves a production Next.js standalone build. The API, persistent reminder worker and private file store run alongside it.

## Delivered

- Account registration, session authentication, guided onboarding, family workspaces, invitations, private and shared records, account export and deletion.
- All twelve module areas are reachable from the workspace. They use one obligation lifecycle with private document evidence, related assets, activity checks, renewal cycles, decimal money calculations, current findings and persistent reminders.
- English and Tamil entry flows, responsive dashboard, calendar, action center, document review, dependency graph, cash-flow and travel simulations, CSV reporting and an installable PWA.
- Local PDF extraction and Tesseract OCR, structured model adapters and evidence-based responses. Core tracking works without a model or API key.
- Six ordered migrations ending at 0793910763bf. The API describes 74 paths and the relational model has 34 tables.
- Source, tests, lockfiles, synthetic fixtures, setup scripts, repository-local development skills, architecture and database diagrams, design and operations documentation, Compose configuration, Bitbucket pipeline and Railway service templates.

## Verification

| Check | Result |
|---|---|
| Python suite, including isolated PostgreSQL worker concurrency and loopback SMTP | 41 passed |
| React Testing Library and Vitest | 5 passed |
| Production Chromium acceptance suite | 12 passed |
| ESLint, strict TypeScript and Next production build | Passed |
| PostgreSQL upgrade and Alembic metadata drift check | At head, no new operations |
| Independent restore rehearsal | Restored relational metadata and the exact private PDF digest |
| Web accessibility | Automated axe and keyboard checks passed for landing, login and dashboard |

Browser tests exercised new-account persistence, Tamil mobile onboarding, asset discovery, calendar renewals, generation of trip preparation tasks, private policy upload and version replacement, and family emergency-card grant/revoke with two users. The acceptance suite ran against the production frontend and an isolated PostgreSQL schema. The local API integration suite also checked the complete bike-policy → trip conflict → financial commitment → replacement → resolved conflict scenario. Security tests covered unauthorized access, CSRF, member revocation, private uploads and constrained assistant retrieval.

Two integration defects found during acceptance were fixed. Newly added assets are preserved when an insurance suggestion is confirmed before the next workspace refresh. The mobile Tamil navigation fits a 360-pixel viewport. A repeated run against the shared preview reached the configured registration rate limit; acceptance now uses isolated test data without relaxing that protection.

## Release limits and next acceptance task

- The full Compose application image build remains unverified on this machine. Docker exhausted local disk space while unpacking a base layer. The database container, native API and worker, standalone web build, Compose configuration and migrations were verified independently.
- Ollama, Gemini, OpenAI and S3-compatible integrations have adapter tests. No live model credentials or S3 bucket were available. Email was tested through a real loopback SMTP connection. External inbox delivery and browser Web Push need configured credentials and authorized recipients.
- Tamil onboarding, selected workspace interfaces and Tamil queries have coverage. Some technical messages and detailed secondary screens still fall back to English. OCR quality depends on document language and image quality. Human review is required for dates.
- Competitor identities and pricing with insufficient evidence are marked unknown in the research matrix. Production load, full accessibility conformance, operational monitoring and Indian privacy review need deployment-specific verification.
- Next validation task: build the supplied Compose application images on a host with sufficient free disk, then repeat the synthetic renewal, worker and restore tests against that container stack. Run provider-specific acceptance only after configuring the intended services.

See README.md for installation, application commands, demo instructions and the links to detailed operational guidance.

The explicit-login feature changes registration to require a separate sign-in. Eight identity integration tests passed on SQLite, including the new unauthenticated registration assertions. Updated English and Tamil Playwright flows exercise login before onboarding and return to the workspace on later sign-ins.
