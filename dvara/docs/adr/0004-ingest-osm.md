# ADR 0004: Auto-Maintenance — OSM Overpass Connector (ODbL)

**Status:** Accepted — active
**Connector:** `osm` · Schedule weekly Mon 07:00 IST jitter 0–30m per district · 2 req/s · `background_jobs` watermark

**Decision:** Source Hindu place_of_worship from OpenStreetMap via Overpass (`amenity=place_of_worship + religion=hindu` within AP bbox 12.5–19.5N, 76.5–84.5E), licensed ODbL-1.0 only. Normalize `name`→`name_en`, `name:te`→`name_te`, `addr:*`→`address_line`, `lat/lon`→`location+geohash`, denomination→tradition. Tag `operator` kept as source note, not trust. Deduplicate via `geohash<500m + pg_trgm>0.6` against `temples`; matched draft updates `locality_en/address_line/point_accuracy` only if weaker (never downgrade `precise`). New drafts land `status='draft'` or `needs_sources` with `sources` type `osm` quality `C/D`, `audit_events.action='ingest:auto'` with raw snapshot.

**Alternative rejected:** Per-district geometry clipped to `boundary_versions` polygon (more precise but requires PostGIS `ST_Within` per tile — keep bbox for v1, geometry check via `ST_Contains` on upsert path).

**Evidence:** `src/lib/ingest/connectors/osm.ts`, `src/lib/ingest/jobs/import-process.ts`, `src/app/api/v1/admin/ingest/route.ts` health `status active`.
