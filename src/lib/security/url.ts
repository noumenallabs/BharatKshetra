import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "metadata",
  "metadata.google.internal",
]);

const BLOCKED_HOSTNAME_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".localdomain",
  ".home.arpa",
];

export interface ResolvedAddress {
  address: string;
  family: 4 | 6;
}

export interface SafeOutboundUrlResult {
  url: URL;
  addresses: ResolvedAddress[];
}

export type DnsLookupFn = (
  hostname: string,
) => Promise<ReadonlyArray<{ address: string; family: number }>>;

export class UnsafeUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsafeUrlError";
  }
}

function stripBrackets(hostname: string): string {
  if (hostname.startsWith("[") && hostname.endsWith("]")) {
    return hostname.slice(1, -1);
  }
  return hostname;
}

function parseIpv4Part(part: string): number | null {
  if (!part) return null;
  if (/^0x[0-9a-f]+$/i.test(part)) {
    const val = Number.parseInt(part.slice(2), 16);
    return Number.isSafeInteger(val) && val >= 0 ? val : null;
  }
  if (/^0[0-7]+$/.test(part)) {
    const val = Number.parseInt(part, 8);
    return Number.isSafeInteger(val) && val >= 0 ? val : null;
  }
  if (/^(0|[1-9][0-9]*)$/.test(part)) {
    const val = Number.parseInt(part, 10);
    return Number.isSafeInteger(val) && val >= 0 ? val : null;
  }
  return null;
}

/**
 * Parses standard dotted-quad IPv4 as well as legacy decimal, octal, hex,
 * and shorthand (1–3 part) IPv4 representations into an unsigned 32-bit integer.
 */
function parseIpv4ToUint32(input: string): number | null {
  const parts = input.split(".");
  if (parts.length < 1 || parts.length > 4) return null;

  const nums: number[] = [];
  for (const part of parts) {
    const n = parseIpv4Part(part);
    if (n === null) return null;
    nums.push(n);
  }

  if (nums.length === 1) {
    return nums[0] <= 0xffffffff ? nums[0] >>> 0 : null;
  }
  if (nums.length === 2) {
    if (nums[0] > 0xff || nums[1] > 0xffffff) return null;
    return ((nums[0] << 24) | nums[1]) >>> 0;
  }
  if (nums.length === 3) {
    if (nums[0] > 0xff || nums[1] > 0xff || nums[2] > 0xffff) return null;
    return ((nums[0] << 24) | (nums[1] << 16) | nums[2]) >>> 0;
  }
  if (nums[0] > 0xff || nums[1] > 0xff || nums[2] > 0xff || nums[3] > 0xff) {
    return null;
  }
  return ((nums[0] << 24) | (nums[1] << 16) | (nums[2] << 8) | nums[3]) >>> 0;
}

function isPublicIpv4Uint32(ip: number): boolean {
  const a = (ip >>> 24) & 0xff;
  const b = (ip >>> 16) & 0xff;
  const c = (ip >>> 8) & 0xff;

  if (a === 0) return false; // 0.0.0.0/8 (unspecified / "this" network)
  if (a === 10) return false; // 10.0.0.0/8 (RFC 1918 private)
  if (a === 100 && b >= 64 && b <= 127) return false; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return false; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return false; // 169.254.0.0/16 (link-local & cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return false; // 172.16.0.0/12 (RFC 1918 private)
  if (a === 192 && b === 0 && c === 0) return false; // 192.0.0.0/24 (IETF protocol)
  if (a === 192 && b === 0 && c === 2) return false; // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 88 && c === 99) return false; // 192.88.99.0/24 (6to4 relay anycast)
  if (a === 192 && b === 168) return false; // 192.168.0.0/16 (RFC 1918 private)
  if (a === 198 && (b === 18 || b === 19)) return false; // 198.18.0.0/15 (benchmarking)
  if (a === 198 && b === 51 && c === 100) return false; // 198.51.100.0/24 (TEST-NET-2)
  if (a === 203 && b === 0 && c === 113) return false; // 203.0.113.0/24 (TEST-NET-3)
  if (a >= 224) return false; // 224.0.0.0/4 (multicast) & 240.0.0.0/4 (reserved/broadcast)

  return true;
}

function parseIpv6ToHextets(raw: string): number[] | null {
  if (!raw.includes(":") || raw.includes("%")) return null;

  const doubleColonParts = raw.split("::");
  if (doubleColonParts.length > 2) return null;

  const parseSegmentList = (segmentStr: string): number[] | null => {
    if (!segmentStr) return [];
    const parts = segmentStr.split(":");
    const out: number[] = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.includes(".")) {
        // Embedded dotted-quad IPv4 is only valid as the final segment
        if (i !== parts.length - 1) return null;
        const ipv4 = parseIpv4ToUint32(part);
        if (ipv4 === null || part.split(".").length !== 4) return null;
        out.push((ipv4 >>> 16) & 0xffff, ipv4 & 0xffff);
      } else {
        if (!/^[0-9a-f]{1,4}$/i.test(part)) return null;
        out.push(Number.parseInt(part, 16));
      }
    }
    return out;
  };

  if (doubleColonParts.length === 1) {
    const hextets = parseSegmentList(doubleColonParts[0]);
    return hextets && hextets.length === 8 ? hextets : null;
  }

  const left = parseSegmentList(doubleColonParts[0]);
  const right = parseSegmentList(doubleColonParts[1]);
  if (!left || !right) return null;

  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;

  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

function isPublicIpv6Hextets(hextets: number[]): boolean {
  const [h0, h1] = hextets;

  // Only Global Unicast 2000::/3 is globally routable.
  // Everything outside 2000::/3 (::, ::1, ::ffff:0:0/96 IPv4-mapped, 64:ff9b::/96 NAT64,
  // 100::/64 discard, fc00::/7 ULA, fe80::/10 link-local, fec0::/10 site-local,
  // ff00::/8 multicast, and reserved blocks) is rejected.
  if (h0 < 0x2000 || h0 > 0x3fff) return false;

  // Exclude special-use ranges inside 2000::/3:
  if (h0 === 0x2001 && h1 < 0x0200) return false; // 2001::/23 (Teredo, IETF protocol, ORCHID, benchmarking)
  if (h0 === 0x2001 && h1 === 0x0db8) return false; // 2001:db8::/32 (documentation)
  if (h0 === 0x2002) return false; // 2002::/16 (6to4 embeds arbitrary IPv4)

  return true;
}

export function isPublicIpAddress(rawIp: string): boolean {
  const ip = stripBrackets(rawIp.trim().toLowerCase());
  if (!ip) return false;

  if (ip.includes(":")) {
    const hextets = parseIpv6ToHextets(ip);
    return hextets !== null && isPublicIpv6Hextets(hextets);
  }

  const ipv4 = parseIpv4ToUint32(ip);
  if (ipv4 !== null) {
    return isPublicIpv4Uint32(ipv4);
  }

  return false;
}

function isBlockedHostname(hostname: string): boolean {
  const normalized = hostname.replace(/\.+$/, "").toLowerCase();
  if (!normalized) return true;
  if (BLOCKED_HOSTNAMES.has(normalized)) return true;
  for (const suffix of BLOCKED_HOSTNAME_SUFFIXES) {
    if (normalized.endsWith(suffix)) return true;
  }
  return false;
}

export function isHttpsPublicUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== "https:") return false;
    if (u.username || u.password) return false;

    const rawHost = stripBrackets(u.hostname).toLowerCase();
    const normalizedHost = rawHost.replace(/\.+$/, "");
    if (!normalizedHost) return false;

    if (isBlockedHostname(normalizedHost)) return false;

    // Reject IPv6 literals unless globally routable (also rejects zone-scoped IPv6)
    if (rawHost.includes(":")) {
      return isPublicIpAddress(rawHost);
    }

    // Reject IPv4 literals (including decimal/hex/octal/shorthand) unless globally routable
    if (parseIpv4ToUint32(normalizedHost) !== null) {
      return isPublicIpAddress(normalizedHost);
    }

    // Reject bare single-label hostnames (e.g. "https://redis/", "https://intranet/")
    if (!normalizedHost.includes(".")) return false;

    return true;
  } catch {
    return false;
  }
}

const defaultLookup: DnsLookupFn = (hostname) =>
  dns.lookup(hostname, { all: true, verbatim: true });

export async function assertSafeOutboundHttpsUrl(
  urlStr: string,
  options?: { lookup?: DnsLookupFn },
): Promise<SafeOutboundUrlResult> {
  if (!isHttpsPublicUrl(urlStr)) {
    throw new UnsafeUrlError("URL is not a public HTTPS URL");
  }

  const parsed = new URL(urlStr);
  const host = stripBrackets(parsed.hostname).toLowerCase();
  const ipVersion = net.isIP(host);

  if (ipVersion === 4 || ipVersion === 6) {
    if (!isPublicIpAddress(host)) {
      throw new UnsafeUrlError("IP address is not globally routable");
    }
    return {
      url: parsed,
      addresses: [{ address: host, family: ipVersion }],
    };
  }

  const lookup = options?.lookup ?? defaultLookup;
  const records = await lookup(host);
  if (!records || records.length === 0) {
    throw new UnsafeUrlError("DNS lookup returned no addresses");
  }

  const validated: ResolvedAddress[] = [];
  for (const record of records) {
    const detectedFamily = net.isIP(record.address);
    if (
      (detectedFamily !== 4 && detectedFamily !== 6) ||
      !isPublicIpAddress(record.address)
    ) {
      throw new UnsafeUrlError("Resolved IP address is not globally routable");
    }
    validated.push({ address: record.address, family: detectedFamily });
  }

  return { url: parsed, addresses: validated };
}

export function sanitizeRichText(input: string): string {
  // Minimal allowlist: p, h2, h3, ol, ul, li, em, strong, a[href https only], citation
  // Strip everything else.
  let out = input
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "");
  // Allow only specific tags
  out = out.replace(
    /<(?!\/?(p|h2|h3|ol|ul|li|em|strong|a|cite)(\s|>|\/))/gi,
    "&lt;",
  );
  // For <a>, keep only https href
  out = out.replace(/<a\s+[^>]*href="([^"]*)"[^>]*>/gi, (_m, href) => {
    return isHttpsPublicUrl(href)
      ? `<a href="${href}" rel="noopener noreferrer">`
      : "<a>";
  });
  return out.slice(0, 50_000);
}
