export interface TempleVisitInfo {
  morning?: string;
  evening?: string;
  bestWindow?: string;
  etiquette?: string;
  accessibility?: string;
  transport?: string;
}

export interface PopulatedVisitRow {
  label: string;
  value: string;
}

export function cleanVisitValue(
  value: string | null | undefined,
): string | null {
  return value && value.trim() ? value.trim() : null;
}

export function buildPopulatedVisitRows(
  visit: TempleVisitInfo | null | undefined,
): PopulatedVisitRow[] {
  const v = visit ?? {};
  const rows: Array<{ label: string; value: string | undefined }> = [
    { label: "Morning hours", value: v.morning },
    { label: "Evening hours", value: v.evening },
    { label: "Best window", value: v.bestWindow },
    { label: "Etiquette", value: v.etiquette },
    { label: "Accessibility", value: v.accessibility },
    { label: "Getting there", value: v.transport },
  ];
  return rows
    .map((row) => ({ label: row.label, value: cleanVisitValue(row.value) }))
    .filter((row): row is PopulatedVisitRow => row.value !== null);
}
