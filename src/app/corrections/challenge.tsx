"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Turnstile = {
  render: (
    node: HTMLElement,
    options: { sitekey: string; action: string },
  ) => string;
  remove: (id: string) => void;
};

export function Challenge() {
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const api = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!ready || !container.current || !sitekey || !api) return;
    const id = api.render(container.current, { sitekey, action: "correction" });
    return () => api.remove(id);
  }, [sitekey, ready]);
  if (!sitekey) return null;
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
        onError={() => setFailed(true)}
      />
      <div ref={container} />
      {failed && (
        <p role="alert">Verification failed to load. Please reload the page.</p>
      )}
    </>
  );
}
