export default function SavedLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading saved places"
      className="min-h-screen flex-1"
      style={{ background: "var(--color-canvas)" }}
    >
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-5 py-7 pb-20">
        <div className="flex flex-col gap-2">
          <div
            className="h-8 w-64 animate-pulse rounded-sm"
            style={{ background: "var(--color-surface-alt)" }}
          />
          <div
            className="h-4 w-96 max-w-full animate-pulse rounded-sm"
            style={{ background: "var(--color-surface-alt)" }}
          />
        </div>
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex flex-col gap-3 rounded-sm p-6"
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
              }}
            >
              <div
                className="h-5 w-1/2 animate-pulse rounded-sm"
                style={{ background: "var(--color-surface-alt)" }}
              />
              <div
                className="h-4 w-1/3 animate-pulse rounded-sm"
                style={{ background: "var(--color-surface-alt)" }}
              />
              <div
                className="h-4 w-full animate-pulse rounded-sm"
                style={{ background: "var(--color-surface-alt)" }}
              />
            </div>
          ))}
        </div>
        <span className="sr-only">Loading saved places…</span>
      </div>
    </div>
  );
}
