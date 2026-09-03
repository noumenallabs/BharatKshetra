# Lighthouse / Performance Evidence — Placeholder

**Status:** Placeholder — manual execution required (Track 4D)
**Date:** 2026-09-02
**Commit:** b79171af

## Why placeholder
- `lighthouse` CLI not installed in repo (`package.json` has no lighthouse dep, `which lighthouse` empty). CI performance gate requires manual `npx lighthouse` against running `pnpm dev` on :3000 or `pnpm build && pnpm start`.
- `docs/release/evidence/performance/` was empty at audit time (verified 2026-09-02).
- No `lighthouse` npm script exists; `performance` script missing.

## Required manual steps (QA owner)
```bash
pnpm build
pnpm start &  # or pnpm dev
npx lighthouse http://localhost:3000 --output=json --output=html --output-path=docs/release/evidence/performance/lighthouse.json --chrome-flags="--headless --no-sandbox"
npx lighthouse http://localhost:3000/atlas --output=json --output-path=docs/release/evidence/performance/lighthouse-atlas.json --chrome-flags="--headless --no-sandbox"
# Core Web Vitals targets: LCP <2.5s, CLS <0.1, INP <200ms, Performance score >=90
```

## Current perf signals (static)
- `next build` output available in `docs/release/evidence/build/build.log` (Next 16.3.3, static optimization)
- No runtime Web Vitals collected yet — add `web-vitals` library or Vercel Analytics for field data
- `eslint-config-next/core-web-vitals` enabled in `eslint.config.mjs` (covers `next/image` LCP warnings — see lint.log for 3× `@next/next/no-img-element` warnings in `src/app/admin/media/page.tsx`)

## Acceptance
Replace this placeholder with:
- `lighthouse.json` + `lighthouse.html` per route (/, /atlas, /about)
- `meta.json` updated with exitCode 0, scores, sha256
