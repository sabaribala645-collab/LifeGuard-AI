---
name: security-review
description: Review application code and configuration defensively.
---

# Security Review

Review application code and configuration defensively.

## Context

Read Threat model, diff, data flows and origin/storage configuration.

## Execution

Trace trust boundaries. Inspect authentication, authorization, sensitive data exposure, validation, least privilege and cleanup. Run relevant defensive tests.

## Quality checks

Use synthetic data and record any unverified provider or deployment assumption.

## Deliverable and completion

Findings and regression tests linked to a release decision. Record the verification result in the relevant spec or status document before marking the change complete.
