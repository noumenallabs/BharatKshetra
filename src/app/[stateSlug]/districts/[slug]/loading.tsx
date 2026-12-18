export default function DistrictAtlasLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading district atlas"
      className="flex min-h-screen flex-1 flex-col"
      style={{ background: "var(--color-canvas)" }}
    >
      <div
        className="flex h-14 items-center justify-between px-5"
        style={{
          background: "var(--color-surface)",
          borderBottom: "1px solid var(--color-border)",
        }}
      >
        <div
          className="h-5 w-36 animate-pulse rounded-sm"
          style={{ background: "var(--color-surface-alt)" }}
        />
        <div
          className="hidden h-9 w-80 animate-pulse rounded-sm sm:block"
          style={{ background: "var(--color-surface-alt)" }}
        />
        <div className="flex gap-3">
          <div
            className="h-4 w-12 animate-pulse rounded-sm"
            style={{ background: "var(--color-surface-alt)" }}
          />
          <div
            className="h-4 w-14 animate-pulse rounded-sm"
            style={{ background: "var(--color-surface-alt)" }}
          />
        </div>
      </div>

      <div className="flex flex-1">
        <aside
          className="hidden w-[380px] shrink-0 flex-col gap-4 p-5 md:flex"
          style={{
            background: "var(--color-surface)",
            borderRight: "1px solid var(--color-border)",
          }}
        >
          <div
            className="h-3.5 w-36 animate-pulse rounded-sm"
            style={{ background: "var(--color-surface-alt)" }}
          />
          <div
            className="h-6 w-52 animate-pulse rounded-sm"
            style={{ background: "var(--color-surface-alt)" }}
          />
          <div className="mt-2 flex flex-col gap-3">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="flex flex-col gap-2 py-3"
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <div
                  className="h-4 w-3/4 animate-pulse rounded-sm"
                  style={{ background: "var(--color-surface-alt)" }}
                />
                <div
                  className="h-3 w-1/2 animate-pulse rounded-sm"
                  style={{ background: "var(--color-surface-alt)" }}
                />
              </div>
            ))}
          </div>
        </aside>
        <div className="flex flex-1 items-center justify-center p-8">
          <p
            className="text-sm font-medium"
            style={{ color: "var(--color-text-muted)" }}
          >
            Loading district atlas…
          </p>
        </div>
      </div>
    </div>
  );
}
