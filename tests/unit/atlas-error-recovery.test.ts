import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { classifyMapError, districtHref } from "@/lib/atlas/recovery";

describe("districtHref", () => {
  it("builds canonical state-scoped district URLs when stateSlug is concrete", () => {
    assert.equal(
      districtHref("andhra-pradesh", "tirupati"),
      "/andhra-pradesh/districts/tirupati",
    );
  });

  it("falls back to a valid root district URL when stateSlug is all or missing", () => {
    assert.equal(districtHref("all", "tirupati"), "/?district=tirupati");
    assert.equal(districtHref("pan-india", "guntur"), "/?district=guntur");
    assert.equal(districtHref(null, "chittoor"), "/?district=chittoor");
    assert.equal(districtHref(undefined, "kurnool"), "/?district=kurnool");
  });
});

describe("classifyMapError", () => {
  it("treats HTTP 500 and AJAXError failures as transient without tearing down the map", () => {
    assert.deepEqual(
      classifyMapError({
        error: {
          name: "AJAXError",
          status: 500,
          message: "AJAXError: Internal Server Error (500)",
        },
      }),
      { severity: "transient", shouldResetStyle: false },
    );
  });

  it("treats OpenFreeMap style fetch failures as transient with style reset", () => {
    assert.deepEqual(
      classifyMapError({
        error: {
          message:
            "Failed to fetch https://tiles.openfreemap.org/styles/liberty",
        },
      }),
      { severity: "transient", shouldResetStyle: true },
    );
  });

  it("classifies HTTP 429 rate limits separately", () => {
    assert.deepEqual(
      classifyMapError({
        error: { status: 429, message: "Too Many Requests" },
      }),
      { severity: "rate_limit", shouldResetStyle: false },
    );
  });

  it("treats unrecognised WebGL/worker failures as fatal", () => {
    assert.deepEqual(classifyMapError(new Error("WebGL context lost")), {
      severity: "fatal",
      shouldResetStyle: false,
    });
  });
});
