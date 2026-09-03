export type VerificationStatus = "verified" | "stale" | "disputed";
export type ScheduleSourceKind = "official_digital" | "official_offline" | "secondary";

export function scheduleExpiryForSource(kind: ScheduleSourceKind, verifiedAt: string): string {
  const base = new Date(verifiedAt).getTime();
  const days = kind === "official_digital" ? 90 : kind === "official_offline" ? 60 : 30;
  return new Date(base + days * 24 * 60 * 60 * 1000).toISOString();
}

export function isScheduleExpired(expiresAt: string | null, now = Date.now()): boolean {
  if (!expiresAt) return true;
  return new Date(expiresAt).getTime() <= now;
}

export function freshnessLabel(verifiedAt: string | null, expiresAt: string | null, status: VerificationStatus | null): string {
  if (!verifiedAt) return "Timings not yet verified";
  if (status === "disputed") return "Timings disputed — confirm locally";
  if (isScheduleExpired(expiresAt)) return `Timings stale — last verified ${new Date(verifiedAt).toLocaleDateString()}`;
  if (status === "stale") return `Timings stale — last verified ${new Date(verifiedAt).toLocaleDateString()}`;
  return `Verified ${new Date(verifiedAt).toLocaleDateString()}`;
}

export function isOpenNow(params: {
  verificationStatus: VerificationStatus;
  expiresAt: string;
  windows: Array<{ dayOfWeek: number; opensAt: string; closesAt: string }>;
  exceptions: Array<{ startsAt: string; endsAt: string; status: string }>;
  now?: Date;
}): boolean {
  const now = params.now ?? new Date();
  // Spec 11.6: Open only when verified, not expired, within window, no active closed exception
  if (params.verificationStatus !== "verified") return false;
  if (isScheduleExpired(params.expiresAt, now.getTime())) return false;

  // Check active exception that overrides (closed or festival_hours that is closed)
  for (const ex of params.exceptions) {
    const s = new Date(ex.startsAt).getTime();
    const e = new Date(ex.endsAt).getTime();
    if (now.getTime() >= s && now.getTime() <= e) {
      if (ex.status === "closed") return false;
      // modified/festival_hours would have windows — for now treat closed only
    }
  }

  const dow = now.getDay() === 0 ? 7 : now.getDay(); // 1=Mon ..7=Sun Asia/Kolkata already?
  const mins = now.getHours() * 60 + now.getMinutes();
  for (const w of params.windows) {
    if (w.dayOfWeek !== dow) continue;
    const [oh, om] = w.opensAt.split(":").map(Number);
    const [ch, cm] = w.closesAt.split(":").map(Number);
    const o = oh * 60 + om;
    const c = ch * 60 + cm;
    if (mins >= o && mins < c) return true;
  }
  return false;
}
