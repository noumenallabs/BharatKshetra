import React from "react";

/**
 * Flat Gazetteer route loading skeletons.
 * Per docs/design/gazetteer-for-pilgrims.md section 3.6, nothing animates on load.
 */
export function PublicPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="mx-auto w-full max-w-[840px] px-5 py-10"
    >
      <span className="sr-only">Loading page</span>

      <div className="mb-8 flex flex-col gap-3">
        <div
          className="h-3 w-24 rounded-none"
          style={{ backgroundColor: "var(--color-surface-alt)" }}
        />
        <div
          className="h-9 w-2/3 max-w-[360px] rounded-none"
          style={{ backgroundColor: "var(--color-surface-alt)" }}
        />
        <div
          className="h-4 w-full max-w-[520px] rounded-none"
          style={{ backgroundColor: "var(--color-surface-alt)" }}
        />
      </div>

      <div
        className="flex flex-col"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="flex items-start justify-between gap-4 py-5"
            style={{ borderBottom: "1px solid var(--color-border)" }}
          >
            <div className="flex flex-1 flex-col gap-2.5">
              <div
                className="h-5 w-1/2 max-w-[260px] rounded-none"
                style={{ backgroundColor: "var(--color-surface-alt)" }}
              />
              <div
                className="h-3.5 w-3/4 max-w-[420px] rounded-none"
                style={{ backgroundColor: "var(--color-surface-alt)" }}
              />
            </div>
            <div
              className="h-6 w-16 shrink-0 rounded-none"
              style={{ backgroundColor: "var(--color-surface-alt)" }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="w-full max-w-[1200px]"
    >
      <span className="sr-only">Loading admin workspace</span>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div
            className="h-7 w-64 rounded-none"
            style={{ backgroundColor: "var(--color-surface-alt)" }}
          />
          <div
            className="h-4 w-96 max-w-full rounded-none"
            style={{ backgroundColor: "var(--color-surface-alt)" }}
          />
        </div>
        <div
          className="h-10 w-36 rounded-none"
          style={{ backgroundColor: "var(--color-surface-alt)" }}
        />
      </div>

      <div
        className="mb-6 h-14 w-full rounded-none"
        style={{
          backgroundColor: "var(--color-surface)",
          border: "1px solid var(--color-border)",
        }}
      />

      <div
        className="rounded-none"
        style={{
          backgroundColor: "var(--color-surface)",
          border: "1px solid var(--color-border)",
        }}
      >
        {[0, 1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between gap-4 px-4 py-4"
            style={
              row > 0
                ? { borderTop: "1px solid var(--color-border)" }
                : undefined
            }
          >
            <div
              className="h-4 w-1/3 rounded-none"
              style={{ backgroundColor: "var(--color-surface-alt)" }}
            />
            <div
              className="h-4 w-1/4 rounded-none"
              style={{ backgroundColor: "var(--color-surface-alt)" }}
            />
            <div
              className="h-4 w-20 rounded-none"
              style={{ backgroundColor: "var(--color-surface-alt)" }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
