---
name: deployment-preparation
description: Prepare a candidate for operator-approved deployment.
---

# Deployment Preparation

Prepare a candidate for operator-approved deployment.

## Context

Read CI results, image definitions, migration head and storage configuration.

## Execution

Rehearse migrations, restore and synthetic smoke on a separate database. Verify build-time API origin and always-on worker settings.

## Quality checks

Review rollback path, disk budget, external transport checks and unverified infrastructure costs.

## Deliverable and completion

Release record with image/revision identities, commands and outstanding operator actions. Record the verification result in the relevant spec or status document before marking the change complete.
