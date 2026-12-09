// Straight-line (great-circle) distance helpers for the Explore sheet.
// Straight-line only: we have no routing, so never present these as drive times.

export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_KM = 6371.0088;

/** Great-circle distance between two points on Earth, in kilometres. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Integer with Indian digit grouping (1,24,000 style) for values of 1,000 and above. */
function groupIndian(n: number): string {
  const digits = String(Math.round(n));
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${grouped},${last3}`;
}

/**
 * Human distance label: "350 m", "4.2 km", "38 km", "1,240 km".
 * Metres below 1 km (rounded to 10 m), one decimal below 10 km, whole km below 1,000 km.
 */
export function formatDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) return "";
  if (km < 1) {
    const metres = Math.max(0, Math.round((km * 1000) / 10) * 10);
    return `${metres} m`;
  }
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${groupIndian(km)} km`;
}

/** Google Maps directions to a destination. Label is accepted for call-site clarity but not sent. */
export function directionsUrl({ lat, lng }: LatLng & { label?: string }): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
