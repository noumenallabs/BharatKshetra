export default function SearchLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading search"
      className="min-h-screen flex-1"
      style={{ background: "var(--color-canvas)" }}
    >
      <div className="mx-auto flex w-full max-w-[840px] flex-col gap-5 px-5 py-7 pb-20">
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
        <div
          className="h-14 w-full animate-pulse rounded-sm"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        />
        <div
          className="flex flex-wrap gap-2 pb-4"
          style={{ borderBottom: "1px solid var(--color-border)" }}
        >
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-8 w-24 animate-pulse rounded-full"
              style={{ background: "var(--color-surface-alt)" }}
            />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="flex flex-col gap-2 rounded-sm p-5"
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
              }}
            >
              <div
                className="h-4 w-1/2 animate-pulse rounded-sm"
                style={{ background: "var(--color-surface-alt)" }}
              />
              <div
                className="h-3.5 w-3/4 animate-pulse rounded-sm"
                style={{ background: "var(--color-surface-alt)" }}
              />
            </div>
          ))}
        </div>
        <span className="sr-only">Loading search…</span>
      </div>
    </div>
  );
}
