# ADR 0007 — Public projections and database roles

Accepted for the local architecture candidate.

Use the public connection for catalog reads. It assumes `bk_public` and queries public place, dossier, geography, redirect and version projections. Give its login only membership in that role. Use a separate login for admin operations and a restricted worker login. Schema installation needs a migration principal able to install PostGIS and create the group roles. Never grant the runtime logins migration ownership.

Changing an active place refreshes the pin projection and catalog version in its transaction. Withdrawal removes the projection and any public dossier. Republishing requires a fresh editorial decision. A draft save advances the optimistic concurrency token. Review and publish lock the row and require the expected revision. Publication validates evidence and review, appends an immutable revision, copies its snapshot to the public projection, records an audit event and queues invalidation. Unpublication removes the public copy while retaining revision history.

Use dynamic PostGIS MVT with catalog version keys. Bound cache lifetime because the database holds the current projection. A separate CDN consumer needs configuration before relying on external purges. Delayed delivery must never make working tables a read fallback.

Verify roles with real Postgres connections or SET ROLE. A denied draft read, a failed transaction and a conflicting revision must leave the previous public view intact. Test list, search, detail, tile, canonical HTML and sitemap together.
