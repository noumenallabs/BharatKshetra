# GEMINI.md — brief for Gemini workers

Read `AGENTS.md` first: it holds the project rules, commands and architecture.
This file adds the rules for **data work**: adding or editing temples and
circuits in the seed files. The full rules and their reasons are in
`docs/data/pipeline.md`.

## The gate decides, not the reviewer

Every PR runs `pnpm data:check` in CI (step "Data gate"). A PR that fails it
cannot merge. Run it yourself before you push:

```bash
pnpm data:check -- --fetch --sample 50
```

`--fetch` loads the source page of 50 sampled quotes and checks each quote is
really on it, as CI does. Fix every error it reports; do not open the PR until
it passes.

## What a passing data PR looks like

1. **Small and scoped.** At most 1,000 new records per PR, one state (or a few
   districts) at a time.
2. **A source about that temple.** `source_url` is an OSM node/way/relation, a
   Wikidata item, a Wikipedia article whose title names the temple, or a page
   about that temple on an official site. Not a home page, not a town or
   district article, not "Religion in …" or a list. One URL backs at most 5
   records.
3. **Quotes, not prose.** `historical_claim` and opening hours each need an
   `evidence` entry: a verbatim quote of at least 20 characters, copied from a
   page you actually loaded, that contains the claim's dates, times, numbers
   and names. Write the claim from the quote, never the quote from the claim.
4. **Blank beats guessed.** If you have no quote, leave out `historical_claim`
   and opening hours. A pin with a name and a location source is a valid
   record. Do not put opening hours in `summary_en`.
5. **Hindu shrines in India only.** No churches, mosques, gurdwaras, Jain or
   Buddhist sites, no mutts, ashrams, schools or halls. Not towns, peaks,
   trees, festivals or events, and nothing in Pakistan, Nepal, Bangladesh or
   another country. Check the coordinates land in the right state.
6. **No duplicates.** Search the existing seeds for the same temple, under
   other spellings and other district slugs, before adding one.
7. **Circuits** (`src/data/routes.ts`) need `sources` (a page showing it is a
   recognised route), a valid `stateSlug`, and stops that name existing temple
   slugs exactly.

## Evidence entry

```json
{
  "field": "historical_claim",
  "quote": "The temple was built by the Kadamba kings around 1100 CE",
  "source_url": "https://en.wikipedia.org/wiki/Kaitabheshwara_Temple",
  "retrieved_at": "2026-12-20T09:00:00Z"
}
```

`field` is `historical_claim`, `opening_hours`, or `identity` (a quote that
calls the place a temple or shrine, needed when its name does not say so, e.g.
"Tungnath"). The quote must name the temple, or come from a page about it: a
sentence from a district "places of interest" page about some other site, or
from the Ayodhya Ram Mandir article for a Delhi Ram Mandir, fails. Cite pages
whose text is in the HTML: the check does not run scripts.

## Never

- Invent a quote, a source, a date or a timing. CI checks quotes against the
  live page.
- Weaken, skip or edit the gate (`src/lib/ingest/quality/`,
  `scripts/data-check.ts`, the CI step) in a data PR.
- Re-open a large batch as many PRs to stay under the limit without fixing what
  the gate reported.
