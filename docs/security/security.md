# Security boundaries

Requests resolve an opaque session token to a user and active workspace. Authorization combines current membership, role, ownership, record visibility and specific grants. Recheck these boundaries for relationship edges, CSV, assistant retrieval, versioned downloads and queued deliveries. Passwords use Argon2id. The backend validates CSRF on authenticated writes. HTTPS deployments require secure cookies and a canonical origin. Health and emergency entries require special attention because merely revealing their presence may disclose personal information.

Uploaded files are size-bounded, privately stored under generated identifiers, and rendered through a controlled preview path. Hashes support duplicate checks. Retention of originals is optional. S3 configuration must restrict public access and grant the API and worker only necessary object permissions. The application does not substitute for storage encryption, production monitoring, provider assurance or a deployment-specific privacy review.

See [threat model](threat-model.md), [governance](data-governance.md) and [security tests](../testing/security-test-plan.md).
