"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import { useLanguage } from "@/context/LanguageContext";
import {
  SEARCH_GROUPS,
  groupHits,
  normaliseKind,
  searchResultHref,
  type SearchKind,
} from "@/lib/search/result-href";
import styles from "./site.module.css";

export interface OmniboxHit {
  id: string;
  kind: SearchKind;
  slug: string;
  title: string;
  titleTe: string | null;
  subtitle: string;
  stateSlug: string | null;
  districtSlug: string | null;
  href: string;
}

export interface OmniboxProps {
  /** On the atlas: fly the map to a temple instead of opening its page (Alt+Enter, or "Show on map"). */
  onShowOnMap?: (hit: OmniboxHit) => void;
  /** On the atlas: frame a district in place when it belongs to the state on screen. Return false to navigate instead. */
  onFrameDistrict?: (hit: OmniboxHit) => boolean;
  /** Rendered inside the field's right edge (the Filters control on the atlas). */
  trailing?: ReactNode;
}

const KIND_GLYPH: Record<SearchKind, GlyphName> = {
  temple: "temple",
  district: "map",
  circuit: "route",
  state: "map",
};

const DEBOUNCE_MS = 200;
const PER_GROUP = 5;

function toHit(raw: Record<string, unknown>): OmniboxHit | null {
  const kind = normaliseKind(raw.kind ?? raw.type);
  const slug = String(raw.slug ?? "");
  const stateSlug =
    typeof raw.stateSlug === "string" && raw.stateSlug ? raw.stateSlug : null;
  const districtSlug =
    typeof raw.districtSlug === "string" && raw.districtSlug
      ? raw.districtSlug
      : null;
  const href = searchResultHref({ kind, slug, stateSlug, districtSlug });
  if (!href) return null;
  return {
    id: `${kind}:${String(raw.id ?? slug)}`,
    kind,
    slug,
    title: String(raw.title ?? raw.name ?? slug),
    titleTe:
      typeof raw.titleTe === "string" && raw.titleTe ? raw.titleTe : null,
    subtitle: String(raw.subtitle ?? ""),
    stateSlug,
    districtSlug,
    href,
  };
}

/**
 * Search under the field as you type, grouped (spec 8.7): Temples, Towns and districts, Circuits,
 * States. Five per group, keyboard navigable. A temple result opens its temple page.
 */
export function Omnibox({
  onShowOnMap,
  onFrameDistrict,
  trailing,
}: OmniboxProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const te = language === "te";
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<OmniboxHit[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
    "idle",
  );
  const [active, setActive] = useState(0);

  // Fetch as the reader types. Stale responses are dropped by the abort.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setHits([]);
      setStatus("idle");
      return;
    }
    const ctrl = new AbortController();
    setStatus("loading");
    const timer = setTimeout(() => {
      fetch(
        `/api/v1/search?q=${encodeURIComponent(q)}&limit=20&locale=${language}`,
        {
          signal: ctrl.signal,
          headers: { accept: "application/json" },
        },
      )
        .then((r) =>
          r.ok ? r.json() : Promise.reject(new Error(String(r.status))),
        )
        .then((j: { results?: unknown[]; data?: { results?: unknown[] } }) => {
          const raw = (j.results ?? j.data?.results ?? []) as Record<
            string,
            unknown
          >[];
          const seen = new Set<string>();
          const mapped: OmniboxHit[] = [];
          for (const item of raw) {
            const hit = toHit(item);
            if (!hit || seen.has(hit.id)) continue;
            seen.add(hit.id);
            mapped.push(hit);
          }
          setHits(mapped);
          setActive(0);
          setStatus("done");
        })
        .catch((e: { name?: string }) => {
          if (e?.name === "AbortError") return;
          setHits([]);
          setStatus("error");
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, language]);

  // Close when focus or a click leaves the box.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // "/" focuses search from anywhere outside a text field.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      )
        return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const groups = useMemo(() => groupHits(hits, PER_GROUP), [hits]);
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  const reset = useCallback(() => {
    setOpen(false);
    setQuery("");
    setHits([]);
    setStatus("idle");
  }, []);

  const choose = useCallback(
    (hit: OmniboxHit, mode: "open" | "map") => {
      if (mode === "map" && hit.kind === "temple" && onShowOnMap) {
        onShowOnMap(hit);
        reset();
        inputRef.current?.blur();
        return;
      }
      if (hit.kind === "district" && onFrameDistrict && onFrameDistrict(hit)) {
        reset();
        inputRef.current?.blur();
        return;
      }
      reset();
      router.push(hit.href);
    },
    [onFrameDistrict, onShowOnMap, reset, router],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (open) {
        setOpen(false);
      } else {
        setQuery("");
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      if (flat.length) setActive((i) => (i + 1) % flat.length);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flat.length) setActive((i) => (i - 1 + flat.length) % flat.length);
      return;
    }
    if (e.key === "Enter") {
      const q = query.trim();
      if (!q) return;
      e.preventDefault();
      const hit = flat[active];
      if (open && hit) {
        choose(hit, e.altKey ? "map" : "open");
      } else {
        reset();
        router.push(`/search?q=${encodeURIComponent(q)}`);
      }
    }
  };

  const showPanel = open && query.trim().length > 0;
  const activeId =
    showPanel && flat[active] ? `${listboxId}-${active}` : undefined;

  // Position and toggle the native top-layer popover directly beneath the field.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const syncPosition = () => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      panel.style.top = `${Math.round(rect.bottom + 6)}px`;
      panel.style.left = `${Math.round(rect.left)}px`;
      panel.style.width = `${Math.round(rect.width)}px`;
    };

    if (showPanel) {
      syncPosition();
      if (
        typeof panel.showPopover === "function" &&
        !panel.matches(":popover-open")
      ) {
        panel.showPopover();
      }
      window.addEventListener("resize", syncPosition);
      window.addEventListener("scroll", syncPosition, true);
      return () => {
        window.removeEventListener("resize", syncPosition);
        window.removeEventListener("scroll", syncPosition, true);
      };
    }

    if (
      typeof panel.hidePopover === "function" &&
      panel.matches(":popover-open")
    ) {
      panel.hidePopover();
    }
  }, [showPanel]);
  // Each group's first position in the flat option list, for ids and the active row.
  const groupStart = groups.reduce<number[]>(
    (starts, g, n) => [
      ...starts,
      n === 0 ? 0 : starts[n - 1] + groups[n - 1].items.length,
    ],
    [],
  );

  return (
    <div className={styles.omnibox} ref={wrapRef}>
      <div className={styles.field}>
        <Glyph name="search" size={18} />
        <input
          ref={inputRef}
          className={styles.input}
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listboxId}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          aria-label={
            te
              ? "ఆలయం, పట్టణం, యాత్ర లేదా రాష్ట్రం వెతకండి"
              : "Search temples, towns, circuits and states"
          }
          placeholder={
            te ? "ఆలయం, పట్టణం లేదా యాత్ర" : "Search temples, towns, circuits"
          }
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        {query && (
          <button
            type="button"
            className={styles.clearButton}
            aria-label={te ? "శోధన తుడిచివేయండి" : "Clear search"}
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
          >
            <Glyph name="close" size={16} />
          </button>
        )}
        {trailing ? <div className={styles.trailing}>{trailing}</div> : null}
      </div>

      <div ref={panelRef} popover="manual" className={styles.panel}>
        {showPanel && (
          <>
            <div
              id={listboxId}
              role="listbox"
              aria-label={te ? "శోధన ఫలితాలు" : "Search results"}
            >
              {groups.map((group, groupIndex) => {
                const label = SEARCH_GROUPS.find((g) => g.kind === group.kind);
                const labelId = `${listboxId}-${group.kind}`;
                return (
                  <div
                    key={group.kind}
                    role="group"
                    aria-labelledby={labelId}
                    className={styles.group}
                  >
                    <p id={labelId} className={styles.groupLabel}>
                      {te ? label?.te : label?.en}
                    </p>
                    {group.items.map((hit, itemIndex) => {
                      const i = groupStart[groupIndex] + itemIndex;
                      return (
                        <div
                          key={hit.id}
                          id={`${listboxId}-${i}`}
                          role="option"
                          aria-selected={i === active}
                          className={styles.option}
                          onMouseEnter={() => setActive(i)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) =>
                            choose(hit, e.altKey ? "map" : "open")
                          }
                        >
                          <span className={styles.optionIcon}>
                            <Glyph name={KIND_GLYPH[hit.kind]} size={18} />
                          </span>
                          <span className={styles.optionText}>
                            <span className={styles.optionTitle}>
                              {hit.title}
                              {!te && hit.titleTe ? (
                                <span lang="te" className={styles.optionLocal}>
                                  {hit.titleTe}
                                </span>
                              ) : null}
                            </span>
                            {hit.subtitle ? (
                              <span className={styles.optionMeta}>
                                {hit.subtitle}
                              </span>
                            ) : null}
                          </span>
                          {hit.kind === "temple" && onShowOnMap ? (
                            <button
                              type="button"
                              tabIndex={-1}
                              className={styles.showOnMap}
                              onClick={(e) => {
                                e.stopPropagation();
                                choose(hit, "map");
                              }}
                            >
                              {te ? "పటంలో చూపు" : "Show on map"}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            {status === "loading" && flat.length === 0 ? (
              <p className={styles.status} role="status">
                {te ? "వెతుకుతోంది…" : "Searching…"}
              </p>
            ) : null}
            {status === "done" && flat.length === 0 ? (
              <p className={styles.status} role="status">
                {te
                  ? "ఏమీ దొరకలేదు. మరో పేరు ప్రయత్నించండి."
                  : "Nothing found. Try another name or spelling."}
              </p>
            ) : null}
            {status === "error" ? (
              <p className={styles.status} role="status">
                {te
                  ? "శోధన ఇప్పుడు అందుబాటులో లేదు."
                  : "Search is unavailable right now. Try again shortly."}
              </p>
            ) : null}
            <a
              className={styles.allResults}
              href={`/search?q=${encodeURIComponent(query.trim())}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.preventDefault();
                const q = query.trim();
                reset();
                router.push(`/search?q=${encodeURIComponent(q)}`);
              }}
            >
              {te ? "అన్ని ఫలితాలు" : "All results"}
            </a>
          </>
        )}
      </div>
    </div>
  );
}
