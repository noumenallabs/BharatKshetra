import { Protocol } from "pmtiles";

let protocolAdded = false;

// P0 bundle: maplibre-gl is dynamically imported so it stays out of the initial JS bundle (bundle-dynamic-imports)
export async function registerPMTilesProtocol(maplibreInstance?: any): Promise<void> {
  if (protocolAdded) return;
  try {
    const maplibregl = maplibreInstance ?? (await import("maplibre-gl")).default ?? (await import("maplibre-gl") as any);
    const protocol = new Protocol();
    try {
      maplibregl.addProtocol("pmtiles", protocol.tile);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (!msg.toLowerCase().includes("already") && !msg.toLowerCase().includes("exists")) {
        throw e;
      }
    }
    protocolAdded = true;
  } catch (err) {
    console.warn("[pmtiles] protocol registration failed, falling back to GeoJSON:", err);
  }
}

export function isPMTilesEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_PMTILES_BASE);
}

export function getPMTilesUrl(path: string): string {
  const sanitized = String(path || "").replace(/^\/+/, "").trim();
  if (!sanitized) throw new Error("getPMTilesUrl: path required");
  if (sanitized.includes("..") || sanitized.includes("://")) {
    throw new Error("getPMTilesUrl: invalid path");
  }
  const base = (process.env.NEXT_PUBLIC_PMTILES_BASE || "https://dvara-pmtiles.r2.dev").replace(/\/+$/, "");
  return `pmtiles://${base}/${sanitized}`;
}
