import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveLocaleFromValues } from "@/lib/i18n/server-locale";

describe("resolveLocaleFromValues", () => {
  it("defaults to en when neither query param nor cookies are set", () => {
    assert.equal(resolveLocaleFromValues(), "en");
    assert.equal(
      resolveLocaleFromValues(undefined, undefined, undefined),
      "en",
    );
    assert.equal(resolveLocaleFromValues("", "", ""), "en");
  });

  it("prefers ?lang= query param over cookies", () => {
    assert.equal(resolveLocaleFromValues("te", "en", "en"), "te");
    assert.equal(resolveLocaleFromValues("en", "te", "te"), "en");
    assert.equal(resolveLocaleFromValues(["te", "en"], "en", "en"), "te");
  });

  it("falls back to bharatkshetra.locale cookie when ?lang= is missing or invalid", () => {
    assert.equal(resolveLocaleFromValues(undefined, "te", "en"), "te");
    assert.equal(resolveLocaleFromValues("fr", "te", "en"), "te");
    assert.equal(resolveLocaleFromValues(undefined, "en", "te"), "en");
  });

  it("falls back to legacy dvara.locale cookie when primary cookie is missing or invalid", () => {
    assert.equal(resolveLocaleFromValues(undefined, undefined, "te"), "te");
    assert.equal(resolveLocaleFromValues("hi", "invalid", "te"), "te");
  });

  it("defaults to en when all values are invalid", () => {
    assert.equal(resolveLocaleFromValues("hi", "ta", "kn"), "en");
  });
});
