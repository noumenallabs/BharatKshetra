export function AtlasLoadingState({
  label = "Loading the atlas…",
  labelTe = "అట్లాస్ లోడ్ అవుతోంది…",
}: {
  label?: string;
  labelTe?: string;
}) {
  return (
    <section
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full max-w-[680px] flex-col gap-5 px-5 py-16 sm:py-24"
    >
      <p
        className="text-xs font-semibold uppercase tracking-[0.08em]"
        style={{ color: "var(--color-accent)" }}
      >
        Bharat Kshetra
      </p>
      <div className="flex flex-col gap-1.5">
        <p className="font-display text-[26px] font-normal leading-[1.15]">
          {label}
        </p>
        <p
          lang="te"
          className="text-base"
          style={{ color: "var(--color-text-muted)" }}
        >
          {labelTe}
        </p>
      </div>
      <div aria-hidden="true" className="flex flex-col gap-3 pt-2">
        {[75, 62, 82].map((width, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-2.5 rounded-sm p-4"
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
            }}
          >
            <div
              className="h-3.5 rounded-sm"
              style={{
                width: `${width}%`,
                background: "var(--color-surface-alt)",
              }}
            />
            <div
              className="h-2.5 rounded-sm"
              style={{
                width: `${Math.max(35, width - 28)}%`,
                background: "var(--color-surface-alt)",
              }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
