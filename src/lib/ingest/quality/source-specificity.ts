// Source specificity: is this URL evidence about *this* temple?
//
// A source backs a record only when it identifies that temple: its
// OpenStreetMap feature, its Wikidata item, a Wikipedia article about the
// temple itself, or an official page deeper than a site's home page. A town
// article ("Aizawl"), a topic article ("Religion in Mizoram") or a portal's
// home page ("https://siaha.nic.in/") says nothing about the temple, however
// official the host. See docs/data/pipeline.md, rule P1.

import { normalizeTempleNameForMatch } from "../entity-matcher";

export type SourceKind =
  | "osm_feature"
  | "wikidata_item"
  | "wikipedia_article"
  | "commons"
  | "official_page"
  | "web_page";

export interface SourceSpecificity {
  kind: SourceKind | "invalid";
  specific: boolean;
  reason: string;
}

export interface SourceSubject {
  name_en: string;
  locality_en?: string | null;
  district_slug?: string | null;
  state_slug?: string | null;
}

const TOPIC_ARTICLE =
  /^(religion|hinduism|list|lists|culture|tourism|demographics|history|geography|economy|temples|hindu_temples|architecture)(_|$)/i;

/** Tokens that name a place, not a temple: a match on these alone is not identity. */
function placeTokens(subject: SourceSubject): Set<string> {
  const raw = [subject.locality_en, subject.district_slug, subject.state_slug]
    .filter((s): s is string => typeof s === "string" && s.length > 0)
    .join(" ");
  return new Set(
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 0),
  );
}

/** Distinctive name tokens: generic words ("sri", "temple") and place names removed. */
export function distinctiveNameTokens(subject: SourceSubject): string[] {
  const places = placeTokens(subject);
  return normalizeTempleNameForMatch(subject.name_en).filter(
    (t) => t.length >= 3 && !places.has(t),
  );
}

function titleTokens(title: string): Set<string> {
  let decoded = title;
  try {
    decoded = decodeURIComponent(title);
  } catch {
    // keep the raw title
  }
  return new Set(
    decoded
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 0),
  );
}

/**
 * Folds romanization variants of one Indic name to one key:
 * Kaitabheshwara / Kaitabheshvara, Sree / Shri, Murugan / Muruggan.
 */
export function foldTransliteration(token: string): string {
  return token
    .toLowerCase()
    .replace(/w/g, "v")
    .replace(/(sh|ss|z)/g, "s")
    .replace(/([kgcjtdpb])h/g, "$1")
    .replace(/ee|ii/g, "i")
    .replace(/oo|uu/g, "u")
    .replace(/aa/g, "a")
    .replace(/(.)\1+/g, "$1");
}

function sharesNameToken(title: string, subject: SourceSubject): boolean {
  const tokens = new Set([...titleTokens(title)].map(foldTransliteration));
  return distinctiveNameTokens(subject).some((t) =>
    tokens.has(foldTransliteration(t)),
  );
}

function isBarePath(pathname: string): boolean {
  const p = pathname.replace(/\/+$/, "");
  return p === "" || /^\/(index|home|default)(\.[a-z]+)?$/i.test(p);
}

export function isOfficialHost(host: string): boolean {
  return host.endsWith(".gov.in") || host.endsWith(".nic.in");
}

/**
 * Classifies a source URL against the record it is cited for.
 * Pure and offline: it judges the URL's shape, not the page's content.
 */
export function classifySource(
  url: string | null | undefined,
  subject: SourceSubject,
): SourceSpecificity {
  if (!url)
    return { kind: "invalid", specific: false, reason: "no source URL" };
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { kind: "invalid", specific: false, reason: "unparsable URL" };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { kind: "invalid", specific: false, reason: "not an http(s) URL" };
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const path = parsed.pathname;

  if (host === "openstreetmap.org" || host.endsWith(".openstreetmap.org")) {
    return /^\/(node|way|relation)\/\d+\/?$/.test(path)
      ? { kind: "osm_feature", specific: true, reason: "OpenStreetMap feature" }
      : {
          kind: "osm_feature",
          specific: false,
          reason: "OpenStreetMap link is not a node, way or relation",
        };
  }

  if (host === "wikidata.org" || host.endsWith(".wikidata.org")) {
    return /^\/(wiki|entity)\/Q\d+\/?$/.test(path)
      ? { kind: "wikidata_item", specific: true, reason: "Wikidata item" }
      : {
          kind: "wikidata_item",
          specific: false,
          reason: "Wikidata link is not an item (Q-id)",
        };
  }

  if (host.endsWith(".wikipedia.org")) {
    const m = /^\/wiki\/(.+)$/.exec(path);
    if (!m) {
      return {
        kind: "wikipedia_article",
        specific: false,
        reason: "Wikipedia link is not an article",
      };
    }
    const title = m[1];
    if (TOPIC_ARTICLE.test(title)) {
      return {
        kind: "wikipedia_article",
        specific: false,
        reason: `topic article "${title}", not about this temple`,
      };
    }
    // Non-Latin-script wikis (ta, te, ml…) use native titles; the token test
    // cannot read them, so they pass on shape alone.
    const latin = /^[\x20-\x7e%]+$/.test(title) && !/%E0%[AB]/i.test(title);
    if (latin && !sharesNameToken(title, subject)) {
      return {
        kind: "wikipedia_article",
        specific: false,
        reason: `article "${title}" does not name this temple (a town or topic article)`,
      };
    }
    return {
      kind: "wikipedia_article",
      specific: true,
      reason: "Wikipedia article",
    };
  }

  if (host === "commons.wikimedia.org") {
    return isBarePath(path)
      ? { kind: "commons", specific: false, reason: "Commons home page" }
      : { kind: "commons", specific: true, reason: "Commons page" };
  }

  if (isBarePath(path) && !parsed.search) {
    return {
      kind: isOfficialHost(host) ? "official_page" : "web_page",
      specific: false,
      reason: `home page of ${host}, not a page about this temple`,
    };
  }

  return {
    kind: isOfficialHost(host) ? "official_page" : "web_page",
    specific: true,
    reason: isOfficialHost(host) ? "official page" : "web page",
  };
}
