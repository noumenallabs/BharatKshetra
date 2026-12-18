import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  apiAdminRequest,
  parseAdminApiResponse,
} from "../../src/lib/admin/admin-api";

describe("parseAdminApiResponse", () => {
  it("returns ok with data on 200/201 success envelope", () => {
    const res = parseAdminApiResponse<{ id: string }>(true, 200, {
      success: true,
      data: { id: "temple-1" },
    });
    assert.deepEqual(res, {
      ok: true,
      data: { id: "temple-1" },
      error: null,
    });
  });

  it("returns ok with null data on 200 success without data field (e.g. unpublish)", () => {
    const res = parseAdminApiResponse(true, 200, { success: true });
    assert.deepEqual(res, {
      ok: true,
      data: null,
      error: null,
    });
  });

  it("extracts fieldErrors and message on 400 VALIDATION_ERROR", () => {
    const res = parseAdminApiResponse(false, 400, {
      error: {
        code: "VALIDATION_ERROR",
        message: "Publish reason is required",
        fieldErrors: { reason: "Reason must be at least 10 characters" },
      },
    });
    assert.equal(res.ok, false);
    assert.equal(res.data, null);
    assert.equal(res.error, "Publish reason is required");
    assert.deepEqual(res.fieldErrors, {
      reason: "Reason must be at least 10 characters",
    });
  });

  it("extracts blockingIssues and combines them into error message on PUBLISHING_GATE_FAILED", () => {
    const res = parseAdminApiResponse(false, 422, {
      error: {
        code: "PUBLISHING_GATE_FAILED",
        message: "Publishing gate failed",
        blockingIssues: [
          "Add at least one verified epigraphic or gazetteer citation",
          "Fact-check sign-off required",
        ],
      },
    });
    assert.equal(res.ok, false);
    assert.equal(res.data, null);
    assert.ok(res.error?.includes("Publishing gate failed"));
    assert.ok(
      res.error?.includes(
        "Add at least one verified epigraphic or gazetteer citation",
      ),
    );
    assert.deepEqual(res.blockingIssues, [
      "Add at least one verified epigraphic or gazetteer citation",
      "Fact-check sign-off required",
    ]);
  });

  it("handles string error and top-level message fallbacks", () => {
    const strErr = parseAdminApiResponse(false, 500, {
      error: "Database unavailable",
    });
    assert.equal(strErr.ok, false);
    assert.equal(strErr.error, "Database unavailable");

    const msgErr = parseAdminApiResponse(false, 502, {
      message: "Bad gateway",
    });
    assert.equal(msgErr.ok, false);
    assert.equal(msgErr.error, "Bad gateway");

    const statusFallback = parseAdminApiResponse(false, 503, null);
    assert.equal(statusFallback.ok, false);
    assert.equal(statusFallback.error, "Request failed with status 503");
  });

  it("treats success: false envelope as failure even with 200 status", () => {
    const res = parseAdminApiResponse(true, 200, {
      success: false,
      error: { message: "Rejected by policy" },
    });
    assert.equal(res.ok, false);
    assert.equal(res.error, "Rejected by policy");
  });
});

describe("apiAdminRequest", () => {
  it("sends JSON body with credentials and returns parsed success result", async () => {
    let capturedInit: RequestInit | undefined;
    const mockFetch = (async (
      _url: string | URL | Request,
      init?: RequestInit,
    ) => {
      capturedInit = init;
      return new Response(
        JSON.stringify({ success: true, data: { id: "abc" } }),
        {
          status: 201,
          headers: { "content-type": "application/json" },
        },
      );
    }) as typeof fetch;

    const res = await apiAdminRequest<{ id: string }>(
      "POST",
      "/api/v1/admin/temples",
      { name: { en: "Test" } },
      mockFetch,
    );

    assert.equal(res.ok, true);
    assert.deepEqual(res.data, { id: "abc" });
    assert.equal(capturedInit?.method, "POST");
    assert.equal(capturedInit?.credentials, "include");
  });

  it("returns structured error on network rejection", async () => {
    const mockFetch = (async () => {
      throw new Error("Connection refused");
    }) as typeof fetch;

    const res = await apiAdminRequest(
      "PUT",
      "/api/v1/admin/temples/123",
      {},
      mockFetch,
    );
    assert.equal(res.ok, false);
    assert.equal(res.data, null);
    assert.equal(res.error, "Connection refused");
  });
});
