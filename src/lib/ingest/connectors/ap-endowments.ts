import type { Connector } from "../connector";

// AP Endowments open dataset: no dedicated temple dataset with explicit open
// license found via data.gov.in / ap.data.gov.in discovery (2026-09-01).
// Re-checked 2026-09-05: the only lead ("Districtwide list of Monuments" on
// data.gov.in) requires a registered API key (human signup + terms acceptance,
// no keyless machine access verified) and covers monuments, not the Endowments
// temple register. Still no URL + license text this connector can lawfully use.
// This connector stays rejected until an allowlisted open dataset URL +
// license text is provided and ADR 0005 allowlists it. It yields nothing and
// watches nothing — the rejection is reported explicitly via health() so the
// gap stays visible instead of silently absent.
export const apEndowmentsConnector: Connector = {
  id: "ap-endowments",
  schedule: { cron: "0 6 * * 1", jitterMs: 10*60*1000 },
  sourceQuality: "B",
  licenseAllowlist: [], // intentionally empty — rejected until ADR 0005 allowlists a real open dataset
  async *fetch() {
    // Rejected: yield nothing, status reported as rejected
    return;
  },
  normalize(raw) { return { externalId: raw.externalId, nameEn: String(raw.payload) }; },
  externalId(raw) { return raw.externalId; },
};
