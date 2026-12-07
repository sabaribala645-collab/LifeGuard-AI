# Backup and restore

Use encrypted off-host managed database backups with point-in-time recovery plus versioned private object storage. Choose retention and recovery objectives with the operator. A SQL dump alone cannot recover original files. Record the migration head, backup timestamp, storage snapshot/version IDs and a checksum inventory under restricted access.

For a local rehearsal on a maintenance copy, start an isolated PostgreSQL instance and run the following from a POSIX shell at the repository root. In Windows use cmd redirection or a binary-safe subprocess to preserve the dump bytes. Keep the named source database intact.

```sh
mkdir -p var/backups
docker compose exec -T db pg_dump -U lifeguard -Fc lifeguard > var/backups/lifeguard.dump
docker compose exec -T db createdb -U lifeguard restore_rehearsal
docker compose exec -T db pg_restore --exit-on-error --no-owner -U lifeguard -d restore_rehearsal < var/backups/lifeguard.dump
```

Use a fresh database name on every rehearsal. Attach a private copy of the matching object snapshot to a separate API instance. Verify migration revision, row counts, a real private file digest, negative workspace access, job uniqueness and a renewal transition. Document elapsed recovery time and any records after the recovery point. Keep the production worker disconnected during the exercise.

## Rehearsal evidence

On 7 December 2026, an isolated PostgreSQL 16 database at revision bb9f41d84169 received a synthetic private insurance PDF via the normal API. The owner downloaded the exact file; anonymous access was denied. A custom-format dump was restored into a separate empty database with pg_restore --exit-on-error, and the vault was copied into a separate private directory. The restored document digest from PostgreSQL matched the SHA-256 of the recovered PDF.
