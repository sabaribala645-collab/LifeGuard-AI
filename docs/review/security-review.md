# Security review

The design includes server-side session checks, CSRF on authenticated writes, scoped memberships and private file access. Verify grant/revoke, deletion, request limits, extraction isolation and transport configuration with the tests and source. Production sign-off requires a separate deployment review of TLS, secret handling, backups, network exposure, object ACLs, dependency advisories and legal obligations. See docs/security/threat-model.md.
