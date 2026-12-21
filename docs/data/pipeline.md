# Data pipeline: how temples and circuits get into the atlas

Status: step 1 (the data gate) is in force. Steps 2 and 3 are planned.

## Why this exists

We collect temple data at large scale, mostly with automated agents. At that
scale nobody can review records one by one, and the failure we have actually
seen is not a typo. It is **invented detail written with confidence**.

PR 70 (December 2026) proposed 24,548 new temples. A typical record was a
small shrine in a Mizoram village with exact opening hours ("6:30 AM–11:00 AM
and 5:00 PM–7:00 PM") and a founding story. Its "source" was the district
government's home page, which says nothing about the temple. Across the batch:

- 94% of new summaries quoted exact opening hours;
- 13.7% cited a site's bare home page, and 785 URLs each backed more than five
  temples (`daman.nic.in` alone backed 136);
- 4,783 shared a name with another record in the same district;
- states gained implausibly: Mizoram +259 Hindu temples on a base of 3.

PR 71 added 100 pilgrimage circuits with no sources, and the seed script would
have filed all of them under Andhra Pradesh.

The answer is not more reviewers. It is a pipeline in which **a fact cannot
enter without evidence**, and whose **error rate we measure** instead of trust.

## Principles

1. **Agents collect evidence; they do not write facts.** Every factual field is
   a quotation from a page that was fetched and stored, never a model's prose.
2. **Evidence must match the claim.** A pin needs only proof the temple exists
   at that spot. History needs a source that states it. Blank beats a guess.
3. **Confidence comes from independent sources agreeing**, not from how
   official one source looks.
4. **Measure, then admit.** Precision per field is measured against a gold set;
   every batch is sampled; the thresholds are numbers in this document.
5. **Data moves in batches that can be rolled back**, not in giant JSON diffs.

## What a record may claim, and on what evidence

Not every temple has a Wikipedia article; most village and neighbourhood
temples have none. They still belong on the map, with no more than their
evidence supports.

| The record claims                 | Enough evidence                                                                                                                                                              | Tier                         |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| A temple exists here (pin + name) | One of: its OpenStreetMap feature; its Wikidata item; an entry in an official temple register (AP Endowments, TN HR&CE); a community submission with coordinates and a photo | community pin                |
| Deity, tradition, setting         | A register or OSM tag stating it, or a quote from a specific source                                                                                                          | corroborated                 |
| Opening hours, festivals          | A temple-board or official page, a photo of the signboard, or a recent community report, **quoted**                                                                          | corroborated                 |
| History, founding, patronage      | A source that states it (inscription, scholarship, official record), **quoted**, and classified by evidence type                                                             | governed / source-attributed |

Tiers are the existing ones (`src/lib/ingest/evidence-tier.ts`): a record rises
only when better evidence arrives. A community pin publishes name and location
only.

## The pipeline

```
 scrape ──► capture ──► extract ──► ground ──► verify ──► resolve ──► scope ──► tier ──► batch QA ──► publish
            snapshot    with quotes  (code)    (model,    (entity    (faith,   (evidence  (sample,
            + licence                          sampled)   clusters)  shrine)   tier)      warning signs)
```

1. **Capture.** Every scraper is a connector in the ingest registry
   (`src/lib/ingest/registry.ts`). Each fetch stores the raw page, its URL,
   fetch time, content hash and licence in `place_candidates` (`payload`,
   `checksum`, `fetched_at`, `source_license`).
2. **Extract with quotes.** A model turns the stored page into fields. Each
   field carries the exact span it came from (`suggested_claims`, or the
   `evidence` array in seed files; format below).
3. **Ground (code, no model).** `src/lib/ingest/quality/grounding.ts`:
   - `quoteInSource`: the span occurs in the stored page (letters and digits
     compared, footnote markers ignored);
   - `claimSupported`: every number, year and clock time in the claim, and at
     least 60% of its proper names, occur in the span.

   A field that fails is dropped. This is what removes invented hours and
   histories, at any volume, for almost no cost.

4. **Verify (model, separate from the extractor).** A second model sees only
   the stored page and one claim and answers supported or not. It runs on a
   sample of every batch and on every history claim and flagship temple.
5. **Resolve.** Candidates from OSM, Wikidata, registers, Wikipedia and Commons
   are clustered into one temple (`entity-matcher.ts`, Indic phonetic
   matching, `entity_clusters`). Agreement between independent sources on name
   and location (within 150 m) is the main confidence signal.
6. **Scope.** `faith-scope.ts` and `shrine-scope.ts` drop churches, mosques,
   gurdwaras, monasteries, puja committees and facilities.
7. **Tier.** `evidence-tier.ts` and the auto-admission worker publish what the
   evidence supports, per the table above. Nothing is "verified" by default.
8. **Batch QA.** The data gate (below) and acceptance sampling decide whether a
   batch goes in at all.

## The data gate (step 1, in CI)

`pnpm data:check` runs on every PR (`.github/workflows/ci.yml`, step "Data
gate") and writes its report to the job summary. It compares the seed data at
the PR's base with the PR, and judges **only what the PR adds or edits**:
existing records are not re-judged until someone changes them.

Code: `src/lib/ingest/quality/` and `scripts/data-check.ts`.

### Errors (block merge)

| Rule   | Check                                                                                                                                                                                                                                                                                                                                                                                                       | Code                                       |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| **P1** | Every new record, and every record whose `source_url` changes, cites a source about **that** temple: an OSM node/way/relation, a Wikidata item, a Wikipedia article whose title names the temple, or a page below a site's home page. Town articles, "Religion in …" articles and home pages fail, however official the host.                                                                               | `GENERIC_SOURCE`                           |
| **P2** | One URL backs at most **5** new records.                                                                                                                                                                                                                                                                                                                                                                    | `SOURCE_CONCENTRATION`                     |
| **P5** | At most **1,000** new records per PR. Split large work by state.                                                                                                                                                                                                                                                                                                                                            | `BATCH_TOO_LARGE`                          |
| **G1** | A new or changed `historical_claim` has an `evidence` entry for that field.                                                                                                                                                                                                                                                                                                                                 | `UNGROUNDED_CLAIM`                         |
| **G2** | New or changed opening hours (`opening_hours`, or clock times inside `summary_en`) have an `evidence` entry for `opening_hours`.                                                                                                                                                                                                                                                                            | `UNGROUNDED_CLAIM`                         |
| **G3** | Each such entry has a quote of at least 20 characters, from a source that passes P1, that contains the claim's numbers, times, years and most of its names.                                                                                                                                                                                                                                                 | `UNGROUNDED_CLAIM`                         |
| **G5** | Each evidence entry a PR adds names its temple: the quote does, or the page does (a Wikipedia article titled after it, or a URL path naming it). A district "places of interest" page quoted about some other site fails.                                                                                                                                                                                   | `EVIDENCE_OFF_TOPIC`                       |
| **G6** | One page's quote does not back temples more than 1 km apart with different names. Wikipedia boilerplate repeated on each temple's own article is fine; the same records filed twice are not counted.                                                                                                                                                                                                        | `SHARED_QUOTE`                             |
| **S1** | The name does not read as a non-Hindu site or a non-shrine (`faith-scope.ts`, `shrine-scope.ts`).                                                                                                                                                                                                                                                                                                           | `NOT_A_HINDU_SHRINE`                       |
| **S2** | A new record is a shrine. Its name or its Wikipedia source is not an event (riots, massacre, festival, mela), its name is not a place or landform ("Bilaspur, Haryana", "Karoh Peak") or abroad ("…, Nepal"). A name that does not itself say shrine (no temple, mandir, satra, than, dol, -kovil, -amman, or a deity) needs an evidence quote that calls it a temple or shrine; use `"field": "identity"`. | `NOT_A_HINDU_SHRINE`, `SHRINE_UNCONFIRMED` |
| **L1** | New or moved records lie in India (Survey of India polygon, `geo-scope.ts`). Off the simplified polygon, points near the coast count as inside, and points within 6 km of the land border are left to the reviewer (warning).                                                                                                                                                                               | `OUTSIDE_INDIA`                            |
| **D1** | No new record has the same distinctive name as a record within 500 m, whatever district it is filed under or however it is spelled ("Ranakdevi's" = "Ranak Devi's"). Numbered siblings ("Patalesvara II", "III") are distinct.                                                                                                                                                                              | `DUPLICATE`                                |
| **C1** | A new circuit cites at least one source page (not a home page) showing it is a recognised route.                                                                                                                                                                                                                                                                                                            | `ROUTE_UNSOURCED`                          |
| **C2** | A new circuit has a valid `stateSlug`.                                                                                                                                                                                                                                                                                                                                                                      | `ROUTE_NO_STATE`                           |
| **C3** | Every stop of a new circuit names a temple slug that exists in the seed data, exactly.                                                                                                                                                                                                                                                                                                                      | `ROUTE_UNKNOWN_STOP`                       |

### Warnings (shown to the reviewer)

| Rule   | Check                                                                                                              | Code                 |
| ------ | ------------------------------------------------------------------------------------------------------------------ | -------------------- |
| **L2** | Within 6 km of the international border, or more than 0.5° outside the extent of the state's existing records.     | `OUTSIDE_STATE`      |
| **D2** | Same name as a record in the same district, 500 m–2 km away.                                                       | `POSSIBLE_DUPLICATE` |
| **W1** | A state gains more than 50 records and more than it already had. Compare with an independent count before merging. | `STATE_SURGE`        |
| **W3** | More than 20 new summaries share one sentence pattern with only names and numbers swapped: generated boilerplate.  | `TEMPLATED_TEXT`     |

### Online grounding (G4, in CI)

The Data gate step runs

```bash
pnpm data:check -- --fetch --sample 50
```

It loads the source page of 50 sampled evidence quotes from the records the PR
adds or edits, and checks each quote is really on its page. This catches a
model that invents a claim and a matching quote: the offline rules above
cannot tell an invented quote from a real one.

- The sample is seeded by the evidence itself. Re-pushing the same data
  re-checks the same quotes; pushing again does not draw a luckier sample.
- A quote missing from a page that loaded is an error (`UNGROUNDED_CLAIM`).
- **G7:** a Wikipedia page whose own coordinates are more than 30 km from the
  temple it backs is about another place (`EVIDENCE_ELSEWHERE`): the Ayodhya
  Ram Mandir article cannot ground a Delhi Ram Mandir. It also catches records
  whose own coordinates are wrong (a Vrindavan temple placed near
  Muzaffarnagar): fix the coordinates, with a source for them.
- A page that cannot be loaded (after one retry) leaves its quote unverified:
  a warning (`SOURCE_UNREACHABLE`), or an error when over a fifth of the
  sample is unreachable.
- The page is read as served, without running scripts. Cite pages whose text
  is in the HTML, or the check cannot find the quote.

A PR that adds no evidence makes no requests.

### Evidence format in seed files

```json
{
  "slug": "kaitabheshwara-temple-kubatur",
  "name_en": "Kaitabheshwara Temple, Kubatur",
  "source_url": "https://en.wikipedia.org/wiki/Kaitabheshwara_Temple",
  "historical_claim": "Built by the Kadamba kings around 1100 CE.",
  "evidence": [
    {
      "field": "historical_claim",
      "quote": "The temple was built by the Kadamba kings around 1100 CE",
      "source_url": "https://en.wikipedia.org/wiki/Kaitabheshwara_Temple",
      "retrieved_at": "2026-12-20T09:00:00Z",
      "snapshot_sha256": "…"
    }
  ]
}
```

`historical_claim` is optional. Leave it out rather than write one without a
quote. Opening hours belong in `opening_hours`, each with its own quote (the
seed loader does not publish that field yet; it is kept for the record).

## Measuring quality (step 2, planned)

- **Gold set.** About 500 temples verified by hand, stratified by state,
  prominence and source type. Every change to a scraper, prompt or threshold
  is scored against it, and precision is reported per field (location,
  deity, hours, history).
- **Targets.** Location ≥ 98%, deity ≥ 95%, hours and history ≥ 95% of what is
  shown. Admission thresholds are set to whatever meets them.
- **Acceptance sampling.** Every batch: review a random 50–80 records against
  their stored pages (a person, or the verifier model with the page side by
  side). Accept the batch only if the 95% Wilson upper bound of the error rate
  is under the target. The cost is the same for 500 records or 50,000.
- **Warning signs** (above) run on every batch and route anomalies to a person.
- **Human attention goes where it matters:** disagreements between sources,
  flagship temples, low-confidence clusters, and user corrections, which
  already delist an auto-admitted record until an admin reviews it.

## Storage and shipping (step 3, planned)

- Scraped data goes into staging tables (`place_candidates`,
  `suggested_claims`) under a batch id, not into git. A bad batch is rolled
  back with one statement.
- Pull requests change code: connectors, prompts, thresholds. Each data batch
  ships with a report (counts, precision on the sample, warning signs) instead
  of a JSON diff nobody can read.
- The seed files shrink to a small, stable fixture for CI and local work.
- New connectors for official temple registers (AP Endowments, TN HR&CE, and
  others) cover the many temples that have no Wikipedia page.

## Licensing and politeness

- Keep the per-source licence (`bk_source_license`: ODbL for OSM, CC0 for
  Wikidata, CC BY-SA for Wikipedia; facts only, no copied text, elsewhere).
- Respect `robots.txt` and rate limits; identify the crawler.
- Do not scrape Google Maps or other sources whose terms forbid reuse.
  Their data cannot be republished, whatever it says.
