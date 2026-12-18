export default function TempleDetailLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading temple page"
      className="mx-auto flex w-full max-w-[840px] flex-1 flex-col gap-6 px-5 py-10 sm:py-14"
      style={{ background: "var(--color-canvas)" }}
    >
      <div
        className="h-3.5 w-48 animate-pulse rounded-sm"
        style={{ background: "var(--color-surface-alt)" }}
      />
      <div className="flex flex-col gap-3">
        <div
          className="h-10 w-3/4 animate-pulse rounded-sm"
          style={{ background: "var(--color-surface-alt)" }}
        />
        <div
          className="h-5 w-1/3 animate-pulse rounded-sm"
          style={{ background: "var(--color-surface-alt)" }}
        />
      </div>
      <div
        className="flex flex-col gap-4 rounded-sm p-6"
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
        }}
      >
        <div
          className="h-4 w-full animate-pulse rounded-sm"
          style={{ background: "var(--color-surface-alt)" }}
        />
        <div
          className="h-4 w-11/12 animate-pulse rounded-sm"
          style={{ background: "var(--color-surface-alt)" }}
        />
        <div
          className="h-4 w-4/5 animate-pulse rounded-sm"
          style={{ background: "var(--color-surface-alt)" }}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="flex flex-col gap-3 rounded-sm p-5"
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
            }}
          >
            <div
              className="h-3.5 w-28 animate-pulse rounded-sm"
              style={{ background: "var(--color-surface-alt)" }}
            />
            <div
              className="h-4 w-full animate-pulse rounded-sm"
              style={{ background: "var(--color-surface-alt)" }}
            />
            <div
              className="h-4 w-2/3 animate-pulse rounded-sm"
              style={{ background: "var(--color-surface-alt)" }}
            />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading temple record…</span>
    </div>
  );
}
