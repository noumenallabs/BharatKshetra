import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import http from "node:http";
import https from "node:https";
import type { ClientRequest, IncomingMessage } from "node:http";
import {
  checkLinkHead,
  handleLinkCheck,
  MAX_REDIRECT_HOPS,
  pinnedHttpsHead,
  type HeadRequester,
  type LinkCheckOptions,
} from "../../src/lib/ingest/jobs/link-check";
import type { DnsLookupFn } from "../../src/lib/security/url";

interface FakeDbUpdate {
  table: string;
  values: Record<string, unknown>;
  column: string;
  value: unknown;
}

function createFakeDb(rows: Array<{ id: string; url: string | null }>) {
  const updates: FakeDbUpdate[] = [];
  const db = {
    selectFrom: () => ({
      select: () => ({
        where: () => ({
          limit: () => ({
            execute: async () => rows,
          }),
        }),
      }),
    }),
    updateTable: (table: string) => ({
      set: (values: Record<string, unknown>) => ({
        where: (column: string, _op: string, value: unknown) => ({
          execute: async () => {
            updates.push({ table, values, column, value });
            return [];
          },
        }),
      }),
    }),
  };
  return { db: db as unknown as LinkCheckOptions["db"], updates };
}

const publicLookup: DnsLookupFn = async () => [
  { address: "93.184.216.34", family: 4 },
];

test("handleLinkCheck blocks 302 redirect to local 127.0.0.1 HTTP canary and never writes link-check:418", async () => {
  let canaryHits = 0;
  const canaryServer = http.createServer((_req, res) => {
    canaryHits += 1;
    res.statusCode = 418;
    res.end("canary");
  });

  await new Promise<void>((resolve) =>
    canaryServer.listen(0, "127.0.0.1", resolve),
  );
  const address = canaryServer.address();
  assert.ok(address && typeof address === "object");
  const canaryUrl = `http://127.0.0.1:${address.port}/internal-canary`;

  try {
    const { db, updates } = createFakeDb([
      { id: "src-1", url: "https://public.example.com/start" },
    ]);

    const requestedUrls: string[] = [];
    const requestHead: HeadRequester = async (validated) => {
      requestedUrls.push(validated.url.toString());
      return { status: 302, location: canaryUrl };
    };

    await handleLinkCheck({ db, lookup: publicLookup, requestHead });

    assert.equal(requestedUrls.length, 1);
    assert.equal(
      canaryHits,
      0,
      "Internal 127.0.0.1 canary server must never be hit",
    );
    assert.equal(
      updates.length,
      0,
      "Must not persist link-check:418 or mark schedules stale",
    );
  } finally {
    await new Promise<void>((resolve) => canaryServer.close(() => resolve()));
  }
});

test("checkLinkHead blocks redirects to HTTP, private IPs, metadata endpoints, and private DNS targets", async () => {
  const dangerousTargets = [
    "http://public.example.com/downgrade",
    "https://127.0.0.2/health",
    "https://169.254.169.254/latest/meta-data/",
    "https://169.254.170.2/v2/credentials",
    "https://[::1]/health",
    "https://[::ffff:127.0.0.1]/health",
    "https://metadata.google.internal/",
    "https://private-dns.example.com/secret",
  ];

  const lookup: DnsLookupFn = async (hostname) => {
    if (hostname === "private-dns.example.com") {
      return [{ address: "10.0.0.42", family: 4 }];
    }
    return [{ address: "93.184.216.34", family: 4 }];
  };

  for (const target of dangerousTargets) {
    let calls = 0;
    const status = await checkLinkHead("https://public.example.com/source", {
      lookup,
      requestHead: async () => {
        calls += 1;
        return { status: 302, location: target };
      },
    });
    assert.equal(
      status,
      null,
      `Expected null for blocked redirect target: ${target}`,
    );
    assert.equal(calls, 1, `Should not connect to blocked hop: ${target}`);
  }
});

test("checkLinkHead enforces MAX_REDIRECT_HOPS and supports valid public HTTPS redirects", async () => {
  // Exactly MAX_REDIRECT_HOPS redirects followed by 200 succeeds
  let hopCount = 0;
  const okStatus = await checkLinkHead("https://public.example.com/step-0", {
    lookup: publicLookup,
    requestHead: async (validated) => {
      hopCount += 1;
      if (hopCount <= MAX_REDIRECT_HOPS) {
        return { status: 301, location: `/step-${hopCount}` };
      }
      assert.equal(validated.url.pathname, `/step-${MAX_REDIRECT_HOPS}`);
      return { status: 200, location: null };
    },
  });
  assert.equal(okStatus, 200);
  assert.equal(hopCount, MAX_REDIRECT_HOPS + 1);

  // Exceeding MAX_REDIRECT_HOPS returns null
  let loopCalls = 0;
  const cappedStatus = await checkLinkHead("https://public.example.com/loop", {
    lookup: publicLookup,
    requestHead: async () => {
      loopCalls += 1;
      return {
        status: 302,
        location: `https://public.example.com/loop-${loopCalls}`,
      };
    },
  });
  assert.equal(cappedStatus, null);
  assert.equal(loopCalls, MAX_REDIRECT_HOPS + 1);

  // Redirect without Location header returns null
  const missingLocStatus = await checkLinkHead(
    "https://public.example.com/no-loc",
    {
      lookup: publicLookup,
      requestHead: async () => ({ status: 302, location: null }),
    },
  );
  assert.equal(missingLocStatus, null);
});

test("handleLinkCheck skips unsafe source URLs and updates DB only on genuine public >= 400 status", async () => {
  const { db, updates } = createFakeDb([
    { id: "unsafe-1", url: "https://169.254.170.2/v2/credentials" },
    { id: "unsafe-2", url: "https://[::ffff:127.0.0.1]/health" },
    { id: "public-ok", url: "https://ok.example.com/temple" },
    { id: "public-404", url: "https://broken.example.com/temple" },
  ]);

  const requestedHosts: string[] = [];
  const requestHead: HeadRequester = async (validated) => {
    requestedHosts.push(validated.url.hostname);
    if (validated.url.hostname === "broken.example.com") {
      return { status: 404, location: null };
    }
    return { status: 200, location: null };
  };

  await handleLinkCheck({ db, lookup: publicLookup, requestHead });

  assert.deepEqual(requestedHosts, ["ok.example.com", "broken.example.com"]);
  assert.deepEqual(updates, [
    {
      table: "sources",
      values: { note: "link-check:404" },
      column: "id",
      value: "public-404",
    },
    {
      table: "temple_schedules",
      values: { verification_status: "stale" },
      column: "source_id",
      value: "public-404",
    },
  ]);
});

test("pinnedHttpsHead validates inputs and pins DNS lookup + TLS SNI on https.request", async (t) => {
  const controller = new AbortController();

  await assert.rejects(
    () =>
      pinnedHttpsHead(
        {
          url: new URL("http://example.com/"),
          addresses: [{ address: "93.184.216.34", family: 4 }],
        },
        controller.signal,
      ),
    /Only HTTPS/,
  );

  await assert.rejects(
    () =>
      pinnedHttpsHead(
        {
          url: new URL("https://example.com/"),
          addresses: [],
        },
        controller.signal,
      ),
    /No validated IP/,
  );

  let capturedOptions: https.RequestOptions | undefined;
  t.mock.method(
    https,
    "request",
    (
      _url: URL,
      options: https.RequestOptions,
      cb?: (res: IncomingMessage) => void,
    ): ClientRequest => {
      capturedOptions = options;
      const req = new EventEmitter() as ClientRequest;
      req.end = (() => {
        const res = new EventEmitter() as IncomingMessage;
        res.statusCode = 301;
        res.headers = { location: "https://example.com/canonical" };
        res.resume = () => res;
        cb?.(res);
        return req;
      }) as ClientRequest["end"];
      return req;
    },
  );

  const response = await pinnedHttpsHead(
    {
      url: new URL("https://example.com/original"),
      addresses: [
        { address: "93.184.216.34", family: 4 },
        { address: "2606:2800:220:1:248:1893:25c8:1946", family: 6 },
      ],
    },
    controller.signal,
  );

  assert.deepEqual(response, {
    status: 301,
    location: "https://example.com/canonical",
  });
  assert.equal(capturedOptions?.method, "HEAD");
  assert.equal(capturedOptions?.servername, "example.com");
  assert.equal(typeof capturedOptions?.lookup, "function");

  // Verify pinned lookup returns pre-validated IP(s) for both single and { all: true } modes
  const lookupFn = capturedOptions!.lookup as unknown as (
    hostname: string,
    opts: { all?: boolean } | number,
    cb: (err: Error | null, addr: unknown, family?: number) => void,
  ) => void;

  await new Promise<void>((resolve, reject) => {
    lookupFn("evil-rebind.example.com", { all: true }, (err, addr) => {
      try {
        assert.equal(err, null);
        assert.deepEqual(addr, [
          { address: "93.184.216.34", family: 4 },
          { address: "2606:2800:220:1:248:1893:25c8:1946", family: 6 },
        ]);
        resolve();
      } catch (e) {
        reject(e);
      }
    });
  });

  await new Promise<void>((resolve, reject) => {
    lookupFn("evil-rebind.example.com", {}, (err, addr, family) => {
      try {
        assert.equal(err, null);
        assert.equal(addr, "93.184.216.34");
        assert.equal(family, 4);
        resolve();
      } catch (e) {
        reject(e);
      }
    });
  });
});
