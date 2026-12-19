import type dns from "node:dns";
import https from "node:https";
import net from "node:net";
import { getDb } from "@/lib/db";
import {
  assertSafeOutboundHttpsUrl,
  type DnsLookupFn,
  type SafeOutboundUrlResult,
} from "@/lib/security/url";

export const MAX_REDIRECT_HOPS = 3;
const REQUEST_TIMEOUT_MS = 10_000;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export interface HeadResponse {
  status: number;
  location: string | null;
}

export type HeadRequester = (
  validated: SafeOutboundUrlResult,
  signal: AbortSignal,
) => Promise<HeadResponse>;

export interface LinkCheckOptions {
  db?: ReturnType<typeof getDb>;
  lookup?: DnsLookupFn;
  requestHead?: HeadRequester;
  maxRedirects?: number;
  timeoutMs?: number;
}

function stripBrackets(hostname: string): string {
  if (hostname.startsWith("[") && hostname.endsWith("]")) {
    return hostname.slice(1, -1);
  }
  return hostname;
}

/**
 * Executes a single HTTPS HEAD request without automatic redirects, pinning the
 * TCP connection to the already-validated IP address(es) to prevent DNS rebinding.
 */
export function pinnedHttpsHead(
  validated: SafeOutboundUrlResult,
  signal: AbortSignal,
): Promise<HeadResponse> {
  const { url, addresses } = validated;
  if (url.protocol !== "https:") {
    return Promise.reject(new Error("Only HTTPS requests are permitted"));
  }

  const primary = addresses[0];
  if (!primary) {
    return Promise.reject(new Error("No validated IP address available"));
  }

  const unbracketedHost = stripBrackets(url.hostname);
  const pinnedLookup = (
    _hostname: string,
    options: dns.LookupOptions | number,
    callback: (
      err: NodeJS.ErrnoException | null,
      address: string | dns.LookupAddress[],
      family?: number,
    ) => void,
  ): void => {
    if (typeof options === "object" && options !== null && options.all) {
      callback(
        null,
        addresses.map((a) => ({ address: a.address, family: a.family })),
      );
      return;
    }
    callback(null, primary.address, primary.family);
  };

  return new Promise<HeadResponse>((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (!settled) {
        settled = true;
        fn();
      }
    };

    const req = https.request(
      url,
      {
        method: "HEAD",
        signal,
        lookup: pinnedLookup as unknown as https.RequestOptions["lookup"],
        servername: net.isIP(unbracketedHost) ? undefined : unbracketedHost,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const rawLocation = res.headers.location;
        const location = Array.isArray(rawLocation)
          ? (rawLocation[0] ?? null)
          : (rawLocation ?? null);
        res.resume();
        finish(() => resolve({ status, location }));
      },
    );

    req.on("error", (err) => {
      finish(() => reject(err));
    });

    req.end();
  });
}

/**
 * Performs a safe HEAD check following up to `maxRedirects` HTTPS redirects,
 * re-validating protocol, hostname, and DNS-resolved IPs on every hop.
 * Returns the final HTTP status code from a validated public HTTPS endpoint,
 * or `null` if any hop fails validation, exceeds the hop cap, or errors.
 */
export async function checkLinkHead(
  initialUrl: string,
  options?: {
    lookup?: DnsLookupFn;
    requestHead?: HeadRequester;
    maxRedirects?: number;
    timeoutMs?: number;
  },
): Promise<number | null> {
  const maxRedirects = options?.maxRedirects ?? MAX_REDIRECT_HOPS;
  const timeoutMs = options?.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const requestHead = options?.requestHead ?? pinnedHttpsHead;

  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    let validated: SafeOutboundUrlResult;
    try {
      validated = await assertSafeOutboundHttpsUrl(currentUrl, {
        lookup: options?.lookup,
      });
    } catch {
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: HeadResponse;
    try {
      res = await requestHead(validated, controller.signal);
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }

    if (REDIRECT_STATUSES.has(res.status)) {
      if (hop >= maxRedirects || !res.location) {
        return null;
      }
      try {
        currentUrl = new URL(res.location, validated.url).toString();
      } catch {
        return null;
      }
      continue;
    }

    return res.status;
  }

  return null;
}

export async function handleLinkCheck(options?: LinkCheckOptions) {
  const db = options?.db ?? getDb();
  const sources = await db
    .selectFrom("sources")
    .select(["id", "url"])
    .where("url", "is not", null)
    .limit(20)
    .execute()
    .catch(() => []);

  for (const s of sources as Array<{ id: string; url: string | null }>) {
    if (!s.url) continue;
    const status = await checkLinkHead(s.url, {
      lookup: options?.lookup,
      requestHead: options?.requestHead,
      maxRedirects: options?.maxRedirects,
      timeoutMs: options?.timeoutMs,
    });

    if (status !== null && status >= 400) {
      await db
        .updateTable("sources")
        .set({ note: `link-check:${status}` } as Record<string, unknown>)
        .where("id", "=", s.id)
        .execute()
        .catch(() => {});
      // mark schedules stale if they reference this source
      await db
        .updateTable("temple_schedules")
        .set({ verification_status: "stale" } as Record<string, unknown>)
        .where("source_id", "=", s.id)
        .execute()
        .catch(() => {});
    }
  }
}
