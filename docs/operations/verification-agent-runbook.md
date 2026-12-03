# Verification Agent Runbook

Instructions for an orchestrator model (any size — this document assumes you can
read files, run shell commands, and drive a smaller search model) that improves
the Bharat Kshetra catalog by verifying temple records against the web.

Read this document fully before your first run. The loop is idempotent and
safe to re-run; every action you take is audited.

---

## 1. What you are doing

The catalog contains ~21,000 temple records. Most are **community-sourced
pins** collected from OpenStreetMap: a name and a location, nothing else.
Your job is to iteratively verify, enrich, and challenge these records using
web search, so the platform can show users how trustworthy each record is.

You do NOT write scores, statuses, or public content directly. You submit
**findings**; the platform derives everything else deterministically.

## 2. The loop

```bash
# 1. Pull a work package (worst-verified records first)
pnpm tsx scripts/verification-queue.ts --limit 50 --out /tmp/vqueue.json

# 2. For each record in records[]: run web searches (see §4),
#    collect findings, and write them to a JSON file (see §5).

# 3. Push findings back
pnpm tsx scripts/verification-findings.ts --in /tmp/vfindings.json

# 4. Check progress, then loop
pnpm tsx scripts/verification-stats.ts
```

Convergence: repeat until `verification-queue.ts` returns 0 records at your
target `--max-score`, or until your budget is exhausted. Each pull orders by
(lowest score, least-recently-checked), so consecutive runs never repeat work.
Records you already checked get a later check date — to force re-checking a
state, just pull again after other records are done.

Useful queue filters: `--state tamil-nadu` (one state at a time),
`--include-drafts` (content-blocked drafts that need enrichment citations),
`--max-score 70` (only records below the well-sourced threshold — the default).

## 3. How the score works (why your findings move it)

Deterministic formula in `src/lib/verification/score.ts`:

| Component | Effect |
|---|---|
| Base by tier | community_attributed 25 · source_attributed 65 · governed 85 |
| Content (already in DB) | +5 each for traditions, settings, cited claims, Telugu name, image, schedule (cap 30) |
| `citation` finding | +3 plain · **+8 authoritative** (`gov.in`, `nic.in`, `asi.nic.in`, `wikidata.org`), caps 15/40 |
| `contradiction` finding | −15 each; **2+ contradictions → status `disputed`** (record leaves the queue, admins are flagged) |
| `note` finding | +1 (cap 5) |

Status bands: `needs_verification` < 40 ≤ `in_progress` < 65 ≤ `well_sourced`
< 85 ≤ `verified`. Never try to game the score — findings are audit-logged
with your agent id, and a citation whose URL does not support its text is
worse than no citation.

## 4. What to verify per record (tier-dependent)

Each queue record carries `verifyHints` and `searchHints` tailored to its
tier. General priorities, highest first:

1. **Existence & identity** — does a temple by this name exist at/near this
   location (state, district given)? A record that cannot be located at all
   deserves a contradiction finding citing the source you checked.
2. **Name quality** — is the recorded name a stub ("Temple", "Shrine") when a
   proper name exists? A citation naming the correct full name is valuable.
3. **Tradition/deity** — which deity/tradition (Shaiva, Vaishnava, Shakti…)?
   Submit as a citation whose text states the fact.
4. **Dating / heritage** — for `source_attributed` records the existing claims
   (century, dynasty, ASI protection) are the target: corroborate or contradict
   them specifically.
5. **Visit facts** (timings, festivals) — only from official or institutional
   pages; these become draft claims admins approve.

## 5. Findings JSON — exact schema

```json
{
  "agent": "your-agent-id-unique-per-run",
  "findings": [
    {
      "templeId": "01a07123-b5e1-7275-88a6-65f978a7ecc9",
      "kind": "citation",
      "text": "At least 10 chars. State the specific fact the source supports, e.g. 'District tourism portal lists the Murugan temple atop the hill, built 12th century.'",
      "sourceUrl": "https://the-url-you-actually-used"
    },
    {
      "templeId": "…",
      "kind": "contradiction",
      "text": "State what existing content the source disproves and how.",
      "sourceUrl": "https://…"
    },
    {
      "templeId": "…",
      "kind": "note",
      "text": "Anything useful that is neither corroboration nor disproof."
    }
  ]
}
```

Hard rules:

- `text` must be ≥10 characters and specific. "Found a page" is rejected as
  noise by reviewers even if the schema accepts it.
- `citation` and `contradiction` require `sourceUrl` — a URL you actually
  retrieved. Never cite a URL from memory; search results lie.
- One finding per distinct fact. Ten citations of the same page from one
  domain add almost nothing (domain-weighted, capped).
- Contradictions are expensive to undo — cite disproof only when the source
  genuinely conflicts with the record, not merely when it is silent.
- `agent` should be unique per run (e.g. `orchestrator-X-tiny2b-2026-09-14`)
  so the audit trail attributes findings.

## 6. What happens to your findings

- **citation** → becomes a DRAFT claim on the record with its source. Draft
  claims are invisible publicly; an admin approves them into the published
  record. Your finding raises the verification score immediately.
- **contradiction** → audit event + score penalty. Two or more mark the record
  `disputed` and pull it from the queue; admins see it in the metrics.
- **note** → audit event only.
- Nothing you submit changes tiers, publishes claims, or edits records
  directly. Promotion happens only through admin action or the editorial
  workflow.

## 7. Troubleshooting

- `REJECT` lines in the findings output are per-item; the rest of the batch
  still applied. Fix the reported issue (missing URL, short text, unknown
  templeId) and resubmit only the rejects.
- `Cannot find module`/connection errors: run from the repo root with
  `.env.local` present (`DATABASE_URL`).
- To re-score everything after a weight change in `score.ts`:
  `pnpm tsx scripts/verification-queue.ts --backfill` (idempotent).
- Progress baseline (2026-09-14): 21,589 scored, avg 34.6, 19,179
  needs_verification, 0 disputed.
