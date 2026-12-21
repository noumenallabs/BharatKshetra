"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import {
  Badge,
  Button,
  Combobox,
  EmptyState,
  FilterChip,
  Input,
  TeluguText,
} from "@/components/ui";
import {
  NAV_SECTIONS,
  SPECIMEN_TEMPLES,
  TOKEN_GROUPS,
  TYPE_SCALE,
  type SpecimenTemple,
} from "./specimens";

export function DesignLabClient() {
  const [activeSection, setActiveSection] = useState<string>("buttons");
  const [lastButtonAction, setLastButtonAction] = useState<string>(
    "Click any button to verify interactive focus and states.",
  );
  const [searchValue, setSearchValue] = useState<string>("");
  const [comboValue, setComboValue] = useState<string>("");
  const [comboOpen, setComboOpen] = useState<boolean>(true);
  const [selectedTemple, setSelectedTemple] = useState<SpecimenTemple | null>(
    null,
  );
  const [entityType, setEntityType] = useState<string>("All Results");
  const [tradition, setTradition] = useState<string>("Shaiva");

  const filteredTemples = useMemo(() => {
    const q = comboValue.trim().toLowerCase();
    if (!q) return SPECIMEN_TEMPLES;
    return SPECIMEN_TEMPLES.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.district.toLowerCase().includes(q) ||
        t.telugu.includes(comboValue.trim()),
    );
  }, [comboValue]);

  const handleResetFilters = () => {
    setEntityType("All Results");
    setTradition("Shaiva");
    setSearchValue("");
    setLastButtonAction("Filters reset to default Gazetteer state.");
  };

  return (
    <div className="flex w-full max-w-[1280px] mx-auto flex-1 flex-col lg:flex-row">
      {/* Left Slim Sticky Section Index */}
      <aside className="w-full shrink-0 border-b border-border bg-surface p-4 lg:sticky lg:top-[57px] lg:w-[200px] lg:self-start lg:min-h-[calc(100vh-57px)] lg:border-b-0 lg:border-r">
        <div className="mb-4 border-b border-border pb-3">
          <p className="m-0 font-display text-[20px] leading-7 text-text-primary">
            Design Lab
          </p>
          <p className="m-0 mt-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
            Index
          </p>
        </div>

        <nav
          aria-label="Design Lab Sections"
          className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-1"
        >
          {NAV_SECTIONS.map((section) => {
            const isActive = activeSection === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={() => setActiveSection(section.id)}
                aria-current={isActive ? "true" : undefined}
                className={`bk-focus-ring block py-1.5 text-[13px] transition-colors duration-150 ${
                  isActive
                    ? "border-l-2 border-accent pl-2.5 font-semibold text-text-primary"
                    : "pl-3 font-medium text-text-muted hover:text-text-primary"
                }`}
              >
                {section.label}
              </a>
            );
          })}
        </nav>
      </aside>

      {/* Main Scrolling Specimen Column */}
      <div className="min-w-0 flex-1 px-6 py-8 lg:px-8 flex flex-col gap-8">
        {/* Page Masthead */}
        <header className="border-b border-border pb-6">
          <p className="m-0 mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
            DEV ONLY · GAZETTEER PRIMITIVES
          </p>
          <h1 className="m-0 mb-2 font-display text-[36px] leading-[1.1] text-text-primary">
            Gazetteer Design Lab
          </h1>
          <p className="m-0 text-base leading-6 text-text-muted">
            Canonical controls and semantic tokens for Bharat Kshetra.
          </p>
        </header>

        {/* Buttons Section */}
        <section
          id="buttons"
          className="scroll-mt-20 border-b border-border pb-8"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-[18px] font-semibold leading-6 text-text-primary">
              Buttons
            </h2>
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-text-muted">
              4PX RADIUS · 1.5PX INK BORDER · 44PX MIN TARGET
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 rounded-[4px] border border-border bg-surface p-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col items-start gap-2.5">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-text-muted">
                Primary
              </span>
              <Button
                variant="primary"
                onClick={() =>
                  setLastButtonAction("Primary ink button activated.")
                }
              >
                Get directions
              </Button>
            </div>

            <div className="flex flex-col items-start gap-2.5">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-text-muted">
                Secondary
              </span>
              <Button
                variant="secondary"
                onClick={() =>
                  setLastButtonAction("Secondary ink outline button activated.")
                }
              >
                Save
              </Button>
            </div>

            <div className="flex flex-col items-start gap-2.5">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-text-muted">
                Text Link
              </span>
              <Button
                variant="link"
                onClick={() =>
                  setLastButtonAction("Kumkum text link activated.")
                }
              >
                Open entry
              </Button>
            </div>

            <div className="flex flex-col items-start gap-2.5">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-text-muted">
                Destructive (Admin)
              </span>
              <Button
                variant="destructive"
                onClick={() =>
                  setLastButtonAction(
                    "Admin-only kumkum outline destructive button activated.",
                  )
                }
              >
                Remove entry
              </Button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-border bg-surface-alt px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" size="lg">
                Phone Primary (48px)
              </Button>
              <Button variant="primary" disabled>
                Disabled Primary
              </Button>
              <Button variant="secondary" disabled>
                Disabled Secondary
              </Button>
            </div>
            <p
              role="status"
              aria-live="polite"
              className="m-0 text-xs text-text-muted"
            >
              {lastButtonAction}
            </p>
          </div>
        </section>

        {/* Inputs & Combobox Section */}
        <section
          id="inputs-combobox"
          className="scroll-mt-20 border-b border-border pb-8"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-[18px] font-semibold leading-6 text-text-primary">
              Inputs &amp; Combobox
            </h2>
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-text-muted">
              48PX HEIGHT · RAISED PARCHMENT · 1.5PX INK BORDER
            </span>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="design-lab-search"
                className="text-xs font-semibold text-text-primary"
              >
                Search Field
              </label>
              <Input
                id="design-lab-search"
                size="lg"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                leadingIcon={<Search size={18} />}
                placeholder="Search a temple, town or deity"
              />
              <p className="m-0 text-xs text-text-muted">
                Tab into either control to inspect the 2px kumkum focus ring
                with 3px offset.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="design-lab-combobox"
                className="text-xs font-semibold text-text-primary"
              >
                Combobox (Bilingual Listbox)
              </label>
              <div className="relative">
                <Combobox<SpecimenTemple>
                  id="design-lab-combobox"
                  value={comboValue}
                  onValueChange={(next) => {
                    setComboValue(next);
                    setSelectedTemple(null);
                  }}
                  items={filteredTemples}
                  getItemKey={(t) => t.id}
                  open={comboOpen}
                  onOpenChange={setComboOpen}
                  placeholder="Search temple name"
                  emptyText="No temples match that query."
                  listboxLabel="Temple suggestions"
                  inputClassName="pr-10"
                  listboxClassName="static mt-1.5"
                  onSelect={(t) => {
                    setComboValue(t.name);
                    setSelectedTemple(t);
                  }}
                  renderItem={(t) => (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-text-primary">
                        {t.name} —{" "}
                        <TeluguText className="text-[17px]">
                          {t.telugu}
                        </TeluguText>
                      </span>
                      <span className="shrink-0 text-xs text-text-muted">
                        {t.district}
                      </span>
                    </div>
                  )}
                />
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-3.5 text-text-primary"
                />
              </div>
              {selectedTemple ? (
                <p className="m-0 text-xs text-text-muted">
                  Selected: {selectedTemple.name} (
                  <TeluguText>{selectedTemple.telugu}</TeluguText>),{" "}
                  {selectedTemple.district}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {/* Filter Chips Section */}
        <section
          id="filter-chips"
          className="scroll-mt-20 border-b border-border pb-8"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-[18px] font-semibold leading-6 text-text-primary">
              Filter Chips
            </h2>
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-text-muted">
              34PX HEIGHT · 4PX RADIUS · UNIFORM INK FILL
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(["All Results", "Temples", "Districts", "Routes"] as const).map(
              (label) => (
                <FilterChip
                  key={label}
                  selected={entityType === label}
                  onClick={() => setEntityType(label)}
                >
                  {label}
                </FilterChip>
              ),
            )}

            <div
              aria-hidden="true"
              className="mx-1.5 hidden h-6 w-px bg-border sm:block"
            />

            {(["Shaiva", "Vaishnava", "Shakta"] as const).map((label) => (
              <FilterChip
                key={label}
                selected={tradition === label}
                onClick={() => setTradition(label)}
              >
                {label}
              </FilterChip>
            ))}
          </div>
        </section>

        {/* Status Badges & Empty State Row */}
        <section
          id="status-badges"
          className="scroll-mt-20 border-b border-border pb-8"
        >
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-5">
              <h2 className="m-0 text-[18px] font-semibold leading-6 text-text-primary">
                Status Badges
              </h2>
              <div className="flex flex-wrap items-center gap-2.5 rounded-[4px] border border-border bg-surface p-5">
                <Badge variant="outline">From records</Badge>
                <Badge variant="unverified">Hours not verified</Badge>
                <Badge variant="correction">Under correction</Badge>
                <Badge variant="outline">Community pin</Badge>
                <Badge variant="unverified">
                  Hours disputed, confirm locally
                </Badge>
              </div>
            </div>

            <div id="empty-state" className="flex flex-col gap-4 lg:col-span-7">
              <h2 className="m-0 text-[18px] font-semibold leading-6 text-text-primary">
                Empty State
              </h2>
              <EmptyState
                message="No temples match these filters."
                actionLabel="Clear filters"
                onAction={handleResetFilters}
              />
            </div>
          </div>
        </section>

        {/* Semantic Tokens Swatches */}
        <section
          id="semantic-tokens"
          className="scroll-mt-20 border-b border-border pb-8"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-[18px] font-semibold leading-6 text-text-primary">
              Semantic Tokens
            </h2>
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-text-muted">
              SRC/APP/GLOBALS.CSS · ZERO RAW HEX
            </span>
          </div>

          <div className="flex flex-col gap-6">
            {TOKEN_GROUPS.map((group) => (
              <div key={group.title}>
                <h3 className="m-0 mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">
                  {group.title}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.tokens.map((token) => (
                    <div
                      key={token.cssVar}
                      className="flex items-center gap-3.5 rounded-[4px] border border-border bg-surface p-3"
                    >
                      <div
                        aria-hidden="true"
                        className="h-11 w-11 shrink-0 rounded-[4px] border border-border-hover"
                        style={{ backgroundColor: `var(${token.cssVar})` }}
                      />
                      <div className="min-w-0">
                        <p className="m-0 text-sm font-semibold text-text-primary">
                          {token.name}
                        </p>
                        <code className="block truncate font-mono text-[11px] text-accent">
                          {token.cssVar}
                        </code>
                        <p className="m-0 mt-0.5 text-xs text-text-muted">
                          {token.role}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bilingual Typography Scale */}
        <section id="typography" className="scroll-mt-20 pb-4">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-[18px] font-semibold leading-6 text-text-primary">
              Typography
            </h2>
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-text-muted">
              TIRO TELUGU (DISPLAY) · HIND GUNTUR (INTERFACE)
            </span>
          </div>

          <div className="divide-y divide-border rounded-[4px] border border-border bg-surface">
            {TYPE_SCALE.map((row) => (
              <div
                key={row.step}
                className="grid grid-cols-1 gap-3 p-5 md:grid-cols-12 md:items-baseline"
              >
                <div className="md:col-span-3">
                  <p className="m-0 font-mono text-xs font-semibold text-accent">
                    {row.step}
                  </p>
                  <p className="m-0 mt-0.5 text-xs text-text-muted">
                    {row.spec}
                  </p>
                </div>
                <div className="flex flex-col gap-1.5 md:col-span-9">
                  <p
                    className={`m-0 text-text-primary ${row.className} ${
                      row.step === "caption" ? "font-tabular" : ""
                    }`}
                  >
                    {row.latin}
                  </p>
                  <TeluguText
                    as="p"
                    className={`m-0 text-text-primary ${row.className}`}
                  >
                    {row.telugu}
                  </TeluguText>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
