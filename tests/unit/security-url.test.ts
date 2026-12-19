import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertSafeOutboundHttpsUrl,
  isHttpsPublicUrl,
  isPublicIpAddress,
  sanitizeRichText,
  UnsafeUrlError,
} from "../../src/lib/security/url";

test("isHttpsPublicUrl rejects internal, loopback, metadata, IPv6, and IPv4-mapped URLs", () => {
  const blockedUrls = [
    // Core regression cases from SSRF reproduction
    "https://169.254.170.2/v2/credentials",
    "https://[::1]/health",
    "https://[::ffff:127.0.0.1]/health",
    "https://[::ffff:169.254.169.254]/latest/meta-data/",
    "https://127.0.0.2/health",
    "https://0.0.0.0/",
    "https://metadata.google.internal/",

    // Additional loopback, unspecified, RFC1918, CGNAT, link-local, reserved IPv4
    "https://127.0.0.1/",
    "https://127.255.255.254/",
    "https://0.1.2.3/",
    "https://10.0.0.1/",
    "https://10.255.255.254/",
    "https://100.64.0.1/",
    "https://100.127.255.254/",
    "https://169.254.169.254/latest/meta-data/",
    "https://172.16.0.1/",
    "https://172.31.255.254/",
    "https://192.0.0.1/",
    "https://192.0.2.1/",
    "https://192.88.99.1/",
    "https://192.168.0.1/",
    "https://198.18.0.1/",
    "https://198.51.100.1/",
    "https://203.0.113.1/",
    "https://224.0.0.1/",
    "https://240.0.0.1/",
    "https://255.255.255.255/",

    // Decimal, hex, octal, and shorthand IPv4 literals
    "https://2130706433/",
    "https://0x7f000001/",
    "https://0177.0.0.1/",
    "https://127.1/",
    "https://169.254.43522/",
    "https://0xa9fea9fe/",

    // Non-public IPv6 literals
    "https://[::]/",
    "https://[fc00::1]/",
    "https://[fd12:3456:789a::1]/",
    "https://[fe80::1]/",
    "https://[fec0::1]/",
    "https://[ff02::1]/",
    "https://[2001:db8::1]/",
    "https://[2001::1]/",
    "https://[2002:7f00:1::1]/",
    "https://[64:ff9b::127.0.0.1]/",

    // Internal hostnames, single-label hosts, credentials, non-HTTPS, invalid URLs
    "https://localhost/",
    "https://localhost./",
    "https://api.localhost/",
    "https://printer.local/",
    "https://service.internal/",
    "https://host.localdomain/",
    "https://router.home.arpa/",
    "https://metadata/",
    "https://redis/",
    "https://user:pass@example.com/",
    "http://example.com/",
    "javascript:alert(1)",
    "file:///etc/passwd",
    "not-a-url",
    "",
  ];

  for (const url of blockedUrls) {
    assert.equal(
      isHttpsPublicUrl(url),
      false,
      `Expected blocked URL to return false: ${url}`,
    );
  }
});

test("isHttpsPublicUrl accepts valid public HTTPS URLs", () => {
  const allowedUrls = [
    "https://example.com/",
    "https://example.com/temples/kashi?lang=en#details",
    "https://sub.domain.bharatkshetra.org/path",
    "https://93.184.216.34/",
    "https://1.1.1.1/",
    "https://172.15.255.254/",
    "https://172.32.0.1/",
    "https://100.63.255.254/",
    "https://100.128.0.1/",
    "https://[2606:2800:220:1:248:1893:25c8:1946]/",
  ];

  for (const url of allowedUrls) {
    assert.equal(
      isHttpsPublicUrl(url),
      true,
      `Expected public URL to return true: ${url}`,
    );
  }
});

test("isPublicIpAddress classifies IPv4, IPv6, mapped, zone-scoped, and malformed inputs", () => {
  assert.equal(isPublicIpAddress("93.184.216.34"), true);
  assert.equal(isPublicIpAddress("8.8.8.8"), true);
  assert.equal(isPublicIpAddress("2606:2800:220:1:248:1893:25c8:1946"), true);
  assert.equal(isPublicIpAddress("[2606:2800:220:1:248:1893:25c8:1946]"), true);

  assert.equal(isPublicIpAddress(""), false);
  assert.equal(isPublicIpAddress("127.0.0.2"), false);
  assert.equal(isPublicIpAddress("0177.0.0.1"), false);
  assert.equal(isPublicIpAddress("0x7f000001"), false);
  assert.equal(isPublicIpAddress("2130706433"), false);
  assert.equal(isPublicIpAddress("127.1"), false);
  assert.equal(isPublicIpAddress("169.254.170.2"), false);
  assert.equal(isPublicIpAddress("::1"), false);
  assert.equal(isPublicIpAddress("[::ffff:127.0.0.1]"), false);
  assert.equal(isPublicIpAddress("::ffff:169.254.169.254"), false);
  assert.equal(isPublicIpAddress("fe80::1%eth0"), false);
  assert.equal(isPublicIpAddress("2001:db8::1"), false);
  assert.equal(isPublicIpAddress("not-an-ip"), false);
  assert.equal(isPublicIpAddress("1:2:3::4::5"), false);
  assert.equal(isPublicIpAddress("999.999.999.999"), false);
});

test("sanitizeRichText preserves public HTTPS links and strips unsafe links and scripts", () => {
  const input =
    '<p><a href="https://example.com/info">Public</a> ' +
    '<a href="https://[::ffff:127.0.0.1]/admin">Internal</a> ' +
    '<a href="http://example.com/plain">HTTP</a>' +
    "<script>alert(1)</script></p>";

  const sanitized = sanitizeRichText(input);
  assert.match(
    sanitized,
    /<a href="https:\/\/example\.com\/info" rel="noopener noreferrer">Public<\/a>/,
  );
  assert.match(sanitized, /<a>Internal<\/a>/);
  assert.match(sanitized, /<a>HTTP<\/a>/);
  assert.doesNotMatch(sanitized, /script/i);
});

test("assertSafeOutboundHttpsUrl validates DNS resolution and rejects private or mixed records", async () => {
  const publicResult = await assertSafeOutboundHttpsUrl(
    "https://example.com/page",
    {
      lookup: async () => [
        { address: "93.184.216.34", family: 4 },
        { address: "2606:2800:220:1:248:1893:25c8:1946", family: 6 },
      ],
    },
  );
  assert.equal(publicResult.url.hostname, "example.com");
  assert.deepEqual(publicResult.addresses, [
    { address: "93.184.216.34", family: 4 },
    { address: "2606:2800:220:1:248:1893:25c8:1946", family: 6 },
  ]);

  // Literal public IP bypasses DNS lookup
  let dnsCalled = false;
  const literalResult = await assertSafeOutboundHttpsUrl(
    "https://1.1.1.1/health",
    {
      lookup: async () => {
        dnsCalled = true;
        return [];
      },
    },
  );
  assert.equal(dnsCalled, false);
  assert.deepEqual(literalResult.addresses, [
    { address: "1.1.1.1", family: 4 },
  ]);

  // Domain resolving to private IPv4
  await assert.rejects(
    () =>
      assertSafeOutboundHttpsUrl("https://rebind.example.com/", {
        lookup: async () => [{ address: "169.254.169.254", family: 4 }],
      }),
    UnsafeUrlError,
  );

  // Dual-stack where one record is public and one is loopback
  await assert.rejects(
    () =>
      assertSafeOutboundHttpsUrl("https://dual.example.com/", {
        lookup: async () => [
          { address: "93.184.216.34", family: 4 },
          { address: "::1", family: 6 },
        ],
      }),
    UnsafeUrlError,
  );

  // Domain resolving to IPv4-mapped loopback
  await assert.rejects(
    () =>
      assertSafeOutboundHttpsUrl("https://mapped.example.com/", {
        lookup: async () => [{ address: "::ffff:127.0.0.1", family: 6 }],
      }),
    UnsafeUrlError,
  );

  // Empty DNS response
  await assert.rejects(
    () =>
      assertSafeOutboundHttpsUrl("https://empty.example.com/", {
        lookup: async () => [],
      }),
    UnsafeUrlError,
  );

  // Invalid IP literal in DNS response
  await assert.rejects(
    () =>
      assertSafeOutboundHttpsUrl("https://bad-dns.example.com/", {
        lookup: async () => [{ address: "not-an-ip", family: 4 }],
      }),
    UnsafeUrlError,
  );

  // Literal private URL rejected immediately
  await assert.rejects(
    () => assertSafeOutboundHttpsUrl("https://127.0.0.2/health"),
    UnsafeUrlError,
  );
});
