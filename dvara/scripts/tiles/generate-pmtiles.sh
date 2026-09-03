#!/usr/bin/env bash
set -euo pipefail
# Offline PMTiles generation — districts + temples (not live DB)
# Requires: tippecanoe (brew install tippecanoe) and PostgreSQL DATABASE_URL

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
OUT_DIR="$ROOT_DIR/public/tiles"

mkdir -p "$OUT_DIR"

echo "→ Dumping india-districts.geojson from boundary_versions..."
psql "$DATABASE_URL" -c "COPY (SELECT jsonb_build_object('type','FeatureCollection','features', jsonb_agg(ST_AsGeoJSON(t.*)::jsonb)) FROM (SELECT b.checksum, b.effective_date, s.slug as id, s.name_en, s.code, ST_Simplify(b.geometry, 0.001) as geometry FROM boundary_versions b JOIN states s ON s.boundary_version_id = b.id WHERE b.entity_type='state') t) TO '$OUT_DIR/india-districts.geojson';"

echo "→ Tippecanoe districts → india-districts.pmtiles (z6-10, detect shared borders)"
tippecanoe -zg -o "$OUT_DIR/india-districts.pmtiles" -l districts --coalesce-smallest-as-needed --detect-shared-borders -x name --extend-zooms-if-still-dropping --force "$OUT_DIR/india-districts.geojson"

echo "→ Dumping india-temples.geojson (published only)..."
psql "$DATABASE_URL" -c "COPY (SELECT jsonb_build_object('type','FeatureCollection','features', jsonb_agg(ST_AsGeoJSON(ST_SetSRID(ST_MakePoint(longitude, latitude),4326))::jsonb || jsonb_build_object('properties', jsonb_build_object('id', id, 'slug', canonical_slug, 'name_en', name_en, 'setting', (SELECT slug FROM settings WHERE id = (SELECT setting_id FROM temple_settings WHERE temple_id = temples.id LIMIT 1)), 'prominence', prominence)))) FROM temples WHERE status='published') TO '$OUT_DIR/india-temples.geojson';"

echo "→ Tippecanoe temples → india-temples.pmtiles (z8-14, cluster densest)"
tippecanoe -zg -o "$OUT_DIR/india-temples.pmtiles" -l temples --cluster-densest-as-needed --extend-zooms-if-still-dropping --force "$OUT_DIR/india-temples.geojson"

echo "→ Upload (example R2/S3):"
echo "  aws s3 sync $OUT_DIR s3://dvara-pmtiles/ --content-type application/octet-stream --cache-control public,max-age=86400 --endpoint-url https://<r2-endpoint>"
echo "  # Ensure CORS: Allow-Origin *, Accept-Ranges: bytes, and CloudFront AllViewer for 206 Partial Content"

echo "✓ PMTiles ready in $OUT_DIR"
