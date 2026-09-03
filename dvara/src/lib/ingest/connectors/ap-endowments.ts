import type { Connector } from "../connector";

// AP Endowments open dataset: no dedicated temple dataset with explicit open license found via data.gov.in / ap.data.gov.in discovery (see browser.search 2026-09-01).
// This connector stays rejected until an allowlisted open dataset URL + license text is provided.
// It still participates in health reporting and boundary checksum watching.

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
