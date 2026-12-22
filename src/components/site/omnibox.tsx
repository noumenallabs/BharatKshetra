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
  type RefObject,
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
import {
  QUICK_DISCOVERY_SHORTCUTS,
  buildDiscoveryHref,
  type DiscoveryShortcut,
} from "@/lib/atlas/filter-options";
import {
  RECENT_SEARCHES_EVENT,
  clearRecentSearches,
  loadRecentSearches,
  removeRecentSearch,
  saveRecentSearch,
  type RecentSearchItem,
} from "@/lib/search/recent-searches";
import styles from "./site.module.css";

export interface OmniboxHit {
  id: string;
  kind: SearchKind;
  slug: string;
  title: string;
  titleTe: string | null;
  titleLocalLang: string | null;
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
  /** Optional ref to the search input element (used by mobile header search toggle to focus). */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Called when Escape is pressed inside the search input. */
  onEscape?: () => void;
  /** Called after choosing a result or navigating to all results. */
  onNavigate?: () => void;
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
  const titleLocal =
    typeof raw.titleLocal === "string" && raw.titleLocal
      ? raw.titleLocal
      : typeof raw.titleTe === "string" && raw.titleTe
        ? raw.titleTe
        : null;
  const titleLocalLang =
    typeof raw.titleLocalLang === "string" && raw.titleLocalLang
      ? raw.titleLocalLang
      : titleLocal && typeof raw.titleTe === "string" && raw.titleTe
        ? "te"
        : null;
  return {
    id: `${kind}:${String(raw.id ?? slug)}`,
    kind,
    slug,
    title: String(raw.title ?? raw.name ?? slug),
    titleTe: titleLocal,
    titleLocalLang,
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
  inputRef: externalInputRef,
  onEscape,
  onNavigate,
}: OmniboxProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const te = language === "te";
  const listboxId = useId();
  const internalInputRef = useRef<HTMLInputElement>(null);
  const inputRef = externalInputRef ?? internalInputRef;
  const wrapRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<OmniboxHit[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
    "idle",
  );
  const [active, setActive] = useState(0);
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>([]);

  useEffect(() => {
    const syncRecents = () => setRecentSearches(loadRecentSearches());
    syncRecents();
    window.addEventListener(RECENT_SEARCHES_EVENT, syncRecents);
    window.addEventListener("storage", syncRecents);
    return () => {
      window.removeEventListener(RECENT_SEARCHES_EVENT, syncRecents);
      window.removeEventListener("storage", syncRecents);
    };
  }, []);

  // Fetch as the reader types. Stale responses are dropped by the abort.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setStatus("loading");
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

  const trimmedQuery = query.trim();
  const effectiveHits = useMemo(
    () => (trimmedQuery ? hits : []),
    [trimmedQuery, hits],
  );
  const effectiveStatus = trimmedQuery ? status : "idle";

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

  const groups = useMemo(
    () => groupHits(effectiveHits, PER_GROUP),
    [effectiveHits],
  );
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  type ZeroQueryOption =
    | { kind: "recent"; id: string; recent: RecentSearchItem }
    | {
        kind: "suggestion";
        id: string;
        shortcut: DiscoveryShortcut;
        href: string;
      };

  const zeroQueryOptions = useMemo<ZeroQueryOption[]>(() => {
    const items: ZeroQueryOption[] = recentSearches.map((recent) => ({
      kind: "recent",
      id: `recent:${recent.id}`,
      recent,
    }));
    for (const shortcut of QUICK_DISCOVERY_SHORTCUTS) {
      items.push({
        kind: "suggestion",
        id: `suggestion:${shortcut.id}`,
        shortcut,
        href: buildDiscoveryHref(shortcut),
      });
    }
    return items;
  }, [recentSearches]);

  const isZeroQuery = query.trim().length === 0;
  const activeCount = isZeroQuery ? zeroQueryOptions.length : flat.length;
  const safeActive = activeCount === 0 ? 0 : Math.min(active, activeCount - 1);

  const reset = useCallback(() => {
    setOpen(false);
    setQuery("");
    setHits([]);
    setStatus("idle");
  }, []);

  const choose = useCallback(
    (hit: OmniboxHit, mode: "open" | "map") => {
      setRecentSearches(
        saveRecentSearch({
          id: hit.id,
          kind: hit.kind,
          label: hit.title,
          labelTe: hit.titleTe,
          subtitle: hit.subtitle,
          href: hit.href,
        }),
      );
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
      onNavigate?.();
      router.push(hit.href);
    },
    [inputRef, onFrameDistrict, onNavigate, onShowOnMap, reset, router],
  );

  const chooseZeroQuery = useCallback(
    (option: ZeroQueryOption) => {
      if (option.kind === "recent") {
        const { recent } = option;
        setRecentSearches(
          saveRecentSearch({
            id: recent.id,
            kind: recent.kind,
            label: recent.label,
            labelTe: recent.labelTe,
            subtitle: recent.subtitle,
            query: recent.query,
            href: recent.href,
          }),
        );
        reset();
        onNavigate?.();
        if (recent.kind === "query" && recent.query) {
          router.push(`/search?q=${encodeURIComponent(recent.query)}`);
        } else if (recent.href) {
          router.push(recent.href);
        }
        return;
      }
      reset();
      onNavigate?.();
      router.push(option.href);
    },
    [onNavigate, reset, router],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (onEscape) {
        setOpen(false);
        onEscape();
        return;
      }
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
      if (activeCount) setActive((safeActive + 1) % activeCount);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (activeCount) setActive((safeActive - 1 + activeCount) % activeCount);
      return;
    }
    if (e.key === "Enter") {
      const q = query.trim();
      if (!q) {
        const selected = zeroQueryOptions[safeActive];
        if (open && selected) {
          e.preventDefault();
          chooseZeroQuery(selected);
        }
        return;
      }
      e.preventDefault();
      const hit = flat[safeActive];
      if (open && hit) {
        choose(hit, e.altKey ? "map" : "open");
      } else {
        setRecentSearches(
          saveRecentSearch({ kind: "query", label: q, query: q }),
        );
        reset();
        onNavigate?.();
        router.push(`/search?q=${encodeURIComponent(q)}`);
      }
    }
  };

  const showPanel = open;
  const hasActiveOption = isZeroQuery
    ? Boolean(zeroQueryOptions[safeActive])
    : Boolean(flat[safeActive]);
  const activeId =
    showPanel && hasActiveOption ? `${listboxId}-${safeActive}` : undefined;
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
          lang={te ? "te" : undefined}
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
            te ? "ఆలయం, పట్టణం లేదా యాత్ర" : "Search temples or towns"
          }
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            setRecentSearches(loadRecentSearches());
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
        {query && (
          <button
            type="button"
            className={styles.clearButton}
            lang={te ? "te" : undefined}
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

      {showPanel && (
        <div className={styles.panel}>
          <div
            id={listboxId}
            role="listbox"
            lang={te ? "te" : undefined}
            aria-label={
              isZeroQuery
                ? te
                  ? "ఇటీవలి శోధనలు మరియు సూచనలు"
                  : "Recent searches and quick suggestions"
                : te
                  ? "శోధన ఫలితాలు"
                  : "Search results"
            }
          >
            {isZeroQuery ? (
              <>
                {recentSearches.length > 0 && (
                  <div
                    role="group"
                    aria-labelledby={`${listboxId}-recent`}
                    className={styles.group}
                  >
                    <div className={styles.groupHeader}>
                      <p
                        id={`${listboxId}-recent`}
                        lang={te ? "te" : undefined}
                        className={styles.groupLabel}
                      >
                        {te ? "ఇటీవలి శోధనలు" : "Recent searches"}
                      </p>
                      <button
                        type="button"
                        lang={te ? "te" : undefined}
                        className={styles.groupClear}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setRecentSearches(clearRecentSearches())}
                      >
                        {te ? "తుడిచివేయి" : "Clear"}
                      </button>
                    </div>
                    {recentSearches.map((recent, idx) => {
                      const option = zeroQueryOptions[idx];
                      const iconName: GlyphName =
                        recent.kind === "query"
                          ? "clock"
                          : KIND_GLYPH[recent.kind];
                      return (
                        <div
                          key={recent.id}
                          id={`${listboxId}-${idx}`}
                          role="option"
                          aria-selected={idx === safeActive}
                          className={styles.option}
                          onMouseEnter={() => setActive(idx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => chooseZeroQuery(option)}
                        >
                          <span className={styles.optionIcon}>
                            <Glyph name={iconName} size={18} />
                          </span>
                          <span className={styles.optionText}>
                            <span className={styles.optionTitle}>
                              {recent.label}
                              {!te && recent.labelTe ? (
                                <span lang="te" className={styles.optionLocal}>
                                  {recent.labelTe}
                                </span>
                              ) : null}
                            </span>
                            {recent.subtitle ? (
                              <span className={styles.optionMeta}>
                                {recent.subtitle}
                              </span>
                            ) : null}
                          </span>
                          <button
                            type="button"
                            tabIndex={-1}
                            lang={te ? "te" : undefined}
                            className={styles.optionRemove}
                            aria-label={
                              te
                                ? `${recent.label} తొలగించండి`
                                : `Remove ${recent.label} from recent searches`
                            }
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setRecentSearches(removeRecentSearch(recent.id));
                            }}
                          >
                            <Glyph name="close" size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div
                  role="group"
                  aria-labelledby={`${listboxId}-suggestions`}
                  className={styles.group}
                >
                  <p
                    id={`${listboxId}-suggestions`}
                    lang={te ? "te" : undefined}
                    className={styles.groupLabel}
                  >
                    {te ? "త్వరిత సూచనలు" : "Quick suggestions"}
                  </p>
                  {QUICK_DISCOVERY_SHORTCUTS.map((shortcut, sIdx) => {
                    const idx = recentSearches.length + sIdx;
                    const option = zeroQueryOptions[idx];
                    return (
                      <div
                        key={shortcut.id}
                        id={`${listboxId}-${idx}`}
                        role="option"
                        aria-selected={idx === safeActive}
                        className={styles.option}
                        onMouseEnter={() => setActive(idx)}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => chooseZeroQuery(option)}
                      >
                        <span className={styles.optionIcon}>
                          <Glyph
                            name={shortcut.params.state ? "map" : "temple"}
                            size={18}
                          />
                        </span>
                        <span className={styles.optionText}>
                          <span
                            lang={te ? "te" : undefined}
                            className={styles.optionTitle}
                          >
                            {te ? shortcut.te : shortcut.en}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              groups.map((group, groupIndex) => {
                const label = SEARCH_GROUPS.find((g) => g.kind === group.kind);
                const labelId = `${listboxId}-${group.kind}`;
                return (
                  <div
                    key={group.kind}
                    role="group"
                    aria-labelledby={labelId}
                    className={styles.group}
                  >
                    <p
                      id={labelId}
                      lang={te ? "te" : undefined}
                      className={styles.groupLabel}
                    >
                      {te ? label?.te : label?.en}
                    </p>
                    {group.items.map((hit, itemIndex) => {
                      const i = groupStart[groupIndex] + itemIndex;
                      return (
                        <div
                          key={hit.id}
                          id={`${listboxId}-${i}`}
                          role="option"
                          aria-selected={i === safeActive}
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
                              {hit.titleTe && hit.titleTe !== hit.title ? (
                                <span
                                  lang={hit.titleLocalLang || undefined}
                                  className={styles.optionLocal}
                                >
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
                              lang={te ? "te" : undefined}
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
              })
            )}
          </div>
          {!isZeroQuery &&
          effectiveStatus === "loading" &&
          flat.length === 0 ? (
            <p
              lang={te ? "te" : undefined}
              className={styles.status}
              role="status"
            >
              {te ? "వెతుకుతోంది…" : "Searching…"}
            </p>
          ) : null}
          {!isZeroQuery && effectiveStatus === "done" && flat.length === 0 ? (
            <p
              lang={te ? "te" : undefined}
              className={styles.status}
              role="status"
            >
              {te
                ? "ఏమీ దొరకలేదు. మరో పేరు ప్రయత్నించండి."
                : "Nothing found. Try another name or spelling."}
            </p>
          ) : null}
          {!isZeroQuery && effectiveStatus === "error" ? (
            <p
              lang={te ? "te" : undefined}
              className={styles.status}
              role="status"
            >
              {te
                ? "శోధన ఇప్పుడు అందుబాటులో లేదు."
                : "Search is unavailable right now. Try again shortly."}
            </p>
          ) : null}
          {!isZeroQuery && (
            <a
              lang={te ? "te" : undefined}
              className={styles.allResults}
              href={`/search?q=${encodeURIComponent(query.trim())}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.preventDefault();
                const q = query.trim();
                setRecentSearches(
                  saveRecentSearch({ kind: "query", label: q, query: q }),
                );
                reset();
                onNavigate?.();
                router.push(`/search?q=${encodeURIComponent(q)}`);
              }}
            >
              {te ? "అన్ని ఫలితాలు" : "All results"}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
