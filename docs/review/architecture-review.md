# Architecture review

Sharing SQLAlchemy sessions and the obligation engine supports atomic cross-module updates. Maintaining both SQLite and PostgreSQL adds a dialect verification cost, demonstrated by the circular foreign-key issue. File bytes live outside SQL transactions, so blob deletion and recovery must handle partial failures. Review tenant-scoped query plans, worker backlog and storage reconciliation before operating at scale.
