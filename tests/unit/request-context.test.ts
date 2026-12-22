import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getRequestId,
  getTraceHeaders,
} from "../../src/lib/api/request-context";

const UUID_V7_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe("getRequestId", () => {
  it("echoes x-request-id unchanged when present", () => {
    const req = new Request("http://localhost/api/v1/states", {
      headers: { "x-request-id": "req-custom-123" },
    });
    assert.equal(getRequestId(req), "req-custom-123");
  });

  it("generates a UUIDv7 fallback when x-request-id is missing", () => {
    const req = new Request("http://localhost/api/v1/states");
    assert.match(getRequestId(req), UUID_V7_REGEX);
  });

  it("generates a UUIDv7 fallback when x-request-id is empty", () => {
    const req = new Request("http://localhost/api/v1/states", {
      headers: { "x-request-id": "" },
    });
    assert.match(getRequestId(req), UUID_V7_REGEX);
  });

  it("generates a UUIDv7 fallback when request is undefined", () => {
    assert.match(getRequestId(undefined), UUID_V7_REGEX);
    assert.match(getRequestId(), UUID_V7_REGEX);
  });
});

describe("getTraceHeaders", () => {
  it("extracts both traceparent and baggage when present", () => {
    const traceparent =
      "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01";
    const baggage = "userId=alice,env=test";
    const req = new Request("http://localhost/api/v1/states", {
      headers: { traceparent, baggage },
    });
    assert.deepEqual(getTraceHeaders(req), { traceparent, baggage });
  });

  it("extracts only traceparent when baggage is missing or empty", () => {
    const traceparent =
      "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01";
    const reqMissing = new Request("http://localhost/api/v1/states", {
      headers: { traceparent },
    });
    assert.deepEqual(getTraceHeaders(reqMissing), { traceparent });

    const reqEmpty = new Request("http://localhost/api/v1/states", {
      headers: { traceparent, baggage: "" },
    });
    assert.deepEqual(getTraceHeaders(reqEmpty), { traceparent });
  });

  it("extracts only baggage when traceparent is missing or empty", () => {
    const baggage = "region=ap";
    const reqMissing = new Request("http://localhost/api/v1/states", {
      headers: { baggage },
    });
    assert.deepEqual(getTraceHeaders(reqMissing), { baggage });

    const reqEmpty = new Request("http://localhost/api/v1/states", {
      headers: { traceparent: "", baggage },
    });
    assert.deepEqual(getTraceHeaders(reqEmpty), { baggage });
  });

  it("returns an empty object when trace headers are missing or empty", () => {
    const reqMissing = new Request("http://localhost/api/v1/states");
    assert.deepEqual(getTraceHeaders(reqMissing), {});

    const reqEmpty = new Request("http://localhost/api/v1/states", {
      headers: { traceparent: "", baggage: "" },
    });
    assert.deepEqual(getTraceHeaders(reqEmpty), {});
  });

  it("returns an empty object when request is undefined", () => {
    assert.deepEqual(getTraceHeaders(undefined), {});
    assert.deepEqual(getTraceHeaders(), {});
  });
});
