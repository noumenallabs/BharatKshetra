# PMTiles — How to regenerate without touching map code

Offline generation, not live DB. Map reads `pmtiles://` vector tiles; generation does not affect `src/components/atlas/*`.

```
# 1. Generate (requires tippecanoe + DATABASE_URL)
./scripts/tiles/generate-pmtiles.sh

# 2. Sync to R2/S3 (byte-range 206)
aws s3 sync public/tiles s3://dvara-pmtiles/ --endpoint-url https://<r2> --cache-control public,max-age=86400

# 3. Verify
curl -I https://dvara-pmtiles.r2.dev/india-districts.pmtiles  # 206, Accept-Ranges: bytes, CORS *
```

Env: `NEXT_PUBLIC_PMTILES_BASE=https://dvara-pmtiles.r2.dev` (default), `NEXT_PUBLIC_BASEMAP_STYLE=https://tiles.openfreemap.org/styles/liberty` (v1 public, no key).

Boundaries only: temple pins are live PostGIS vector tiles from `/api/v1/tiles/{z}/{x}/{y}`, not a PMTiles snapshot. `boundary_versions` is the authority for boundaries; PMTiles is a derived cache.
