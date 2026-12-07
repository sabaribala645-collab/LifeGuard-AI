---
name: database-migration
description: Evolve data without losing existing records.
---

# Database Migration

Evolve data without losing existing records.

## Context

Read Migration head, model delta and restored test snapshot.

## Execution

Generate and review a frozen revision. Upgrade a fresh PostgreSQL database and a populated predecessor snapshot. Run alembic check.

## Quality checks

Inspect constraints and cyclic references on PostgreSQL; record a rollback strategy.

## Deliverable and completion

Versioned migration, upgraded samples and a clean metadata check. Record the verification result in the relevant spec or status document before marking the change complete.
