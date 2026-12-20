import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  facilityFilterValues,
  filtersSchema,
  localeSchema,
  settingFilterValues,
  traditionFilterValues,
} from "../../src/lib/domain/schemas";
import {
  correctionSubmissionSchema,
  templeFilterQuerySchema,
  updateCorrectionSchema,
} from "../../src/lib/validations";

describe("domain schemas", () => {
  describe("filtersSchema", () => {
    it("applies empty array defaults when fields are omitted", () => {
      const parsed = filtersSchema.parse({});
      assert.deepEqual(parsed, {
        tradition: [],
        setting: [],
        facility: [],
      });
    });

    it("accepts all valid tradition, setting, facility, and district values", () => {
      const parsed = filtersSchema.parse({
        tradition: [...traditionFilterValues],
        setting: [...settingFilterValues],
        facility: [...facilityFilterValues],
        district: "tirupati",
      });
      assert.deepEqual(parsed.tradition, [...traditionFilterValues]);
      assert.deepEqual(parsed.setting, [...settingFilterValues]);
      assert.deepEqual(parsed.facility, [...facilityFilterValues]);
      assert.equal(parsed.district, "tirupati");
    });

    it("rejects unknown filter values", () => {
      assert.equal(
        filtersSchema.safeParse({ tradition: ["unknown_tradition"] }).success,
        false,
      );
      assert.equal(
        filtersSchema.safeParse({ setting: ["desert"] }).success,
        false,
      );
      assert.equal(
        filtersSchema.safeParse({ facility: ["parking"] }).success,
        false,
      );
    });
  });

  describe("localeSchema", () => {
    it("accepts supported locales and rejects unsupported ones", () => {
      assert.equal(localeSchema.parse("en"), "en");
      assert.equal(localeSchema.parse("te"), "te");
      assert.equal(localeSchema.safeParse("hi").success, false);
      assert.equal(localeSchema.safeParse("").success, false);
    });
  });
});

describe("validation schemas", () => {
  describe("correctionSubmissionSchema", () => {
    const validPayload = {
      templeName: "Sri Venkateswara Temple",
      submittedBy: "Ananya Rao",
      email: "ananya@example.com",
      category: "epigraphy" as const,
      proposedChanges:
        "Update inscription date to 1513 CE per TTD Epigraphical Series.",
    };

    it("accepts minimal and full valid correction payloads", () => {
      const minimal = correctionSubmissionSchema.parse(validPayload);
      assert.equal(minimal.templeName, validPayload.templeName);
      assert.equal(minimal.category, "epigraphy");

      const full = correctionSubmissionSchema.parse({
        ...validPayload,
        consentGiven: true,
        captchaToken: "turnstile-token-123",
        templeId: "temple-1",
        templeSlug: "tirumala",
        sourceReferences: "TTD Epigraphical Series Vol. III",
      });
      assert.equal(full.consentGiven, true);
      assert.equal(full.templeSlug, "tirumala");
    });

    it("validates required fields, email format, min length, and category enum", () => {
      const missingName = correctionSubmissionSchema.safeParse({
        ...validPayload,
        templeName: "",
      });
      assert.equal(missingName.success, false);
      assert.equal(
        missingName.error.issues[0]?.message,
        "Temple name is required",
      );

      const missingSubmitter = correctionSubmissionSchema.safeParse({
        ...validPayload,
        submittedBy: "",
      });
      assert.equal(missingSubmitter.success, false);
      assert.equal(
        missingSubmitter.error.issues[0]?.message,
        "Your name is required",
      );

      const badEmail = correctionSubmissionSchema.safeParse({
        ...validPayload,
        email: "not-an-email",
      });
      assert.equal(badEmail.success, false);
      assert.equal(
        badEmail.error.issues[0]?.message,
        "Valid email address is required",
      );

      const shortChanges = correctionSubmissionSchema.safeParse({
        ...validPayload,
        proposedChanges: "Too short",
      });
      assert.equal(shortChanges.success, false);
      assert.equal(
        shortChanges.error.issues[0]?.message,
        "Proposed changes must be at least 10 characters",
      );

      const badCategory = correctionSubmissionSchema.safeParse({
        ...validPayload,
        category: "invalid_category",
      });
      assert.equal(badCategory.success, false);

      const oversizedCaptcha = correctionSubmissionSchema.safeParse({
        ...validPayload,
        captchaToken: "x".repeat(2049),
      });
      assert.equal(oversizedCaptcha.success, false);
    });
  });

  describe("updateCorrectionSchema", () => {
    it("accepts all valid statuses with or without notes and rejects invalid statuses", () => {
      for (const status of [
        "pending",
        "approved",
        "rejected",
        "in_review",
      ] as const) {
        const parsed = updateCorrectionSchema.parse({ status });
        assert.equal(parsed.status, status);
      }

      const withNotes = updateCorrectionSchema.parse({
        status: "approved",
        notes: "Verified against inscription archive.",
      });
      assert.equal(withNotes.notes, "Verified against inscription archive.");

      assert.equal(
        updateCorrectionSchema.safeParse({ status: "closed" }).success,
        false,
      );
    });
  });

  describe("templeFilterQuerySchema", () => {
    it("applies default sort, order, page, and limit values", () => {
      const parsed = templeFilterQuerySchema.parse({});
      assert.equal(parsed.sort, "name");
      assert.equal(parsed.order, "asc");
      assert.equal(parsed.page, 1);
      assert.equal(parsed.limit, 20);
      assert.equal(parsed.tradition, undefined);
      assert.equal(parsed.setting, undefined);
      assert.equal(parsed.facility, undefined);
      assert.equal(parsed.isFeatured, undefined);
    });

    it("preprocesses tradition, setting, and facility for undefined, null, string, array, and invalid types", () => {
      const fromNulls = templeFilterQuerySchema.parse({
        tradition: null,
        setting: null,
        facility: null,
      });
      assert.equal(fromNulls.tradition, undefined);
      assert.equal(fromNulls.setting, undefined);
      assert.equal(fromNulls.facility, undefined);

      const fromStrings = templeFilterQuerySchema.parse({
        tradition: "shiva",
        setting: "hill",
        facility: "annadanam",
      });
      assert.deepEqual(fromStrings.tradition, ["shiva"]);
      assert.deepEqual(fromStrings.setting, ["hill"]);
      assert.deepEqual(fromStrings.facility, ["annadanam"]);

      const fromArrays = templeFilterQuerySchema.parse({
        tradition: ["shiva", "vishnu"],
        setting: ["hill", "river"],
        facility: ["annadanam", "accommodation"],
      });
      assert.deepEqual(fromArrays.tradition, ["shiva", "vishnu"]);
      assert.deepEqual(fromArrays.setting, ["hill", "river"]);
      assert.deepEqual(fromArrays.facility, ["annadanam", "accommodation"]);

      assert.equal(
        templeFilterQuerySchema.safeParse({ tradition: 123 }).success,
        false,
      );
      assert.equal(
        templeFilterQuerySchema.safeParse({ setting: 456 }).success,
        false,
      );
      assert.equal(
        templeFilterQuerySchema.safeParse({ facility: { bad: true } }).success,
        false,
      );
    });

    it("transforms isFeatured string values to booleans", () => {
      assert.equal(
        templeFilterQuerySchema.parse({ isFeatured: "true" }).isFeatured,
        true,
      );
      assert.equal(
        templeFilterQuerySchema.parse({ isFeatured: "false" }).isFeatured,
        false,
      );
      assert.equal(
        templeFilterQuerySchema.parse({ isFeatured: "yes" }).isFeatured,
        false,
      );
    });

    it("coerces pagination bounds and validates status, prominence, sort, and order", () => {
      const parsed = templeFilterQuerySchema.parse({
        state: "andhra-pradesh",
        stateSlug: "andhra-pradesh",
        search: "tirumala",
        district: "tirupati",
        deity: "venkateswara",
        dynasty: "vijayanagara",
        architecture: "dravida",
        tag: "divya-desam",
        bbox: "78,12,81,15",
        cursor: "abc123",
        status: "published",
        prominence: "flagship",
        sort: "distance",
        order: "desc",
        page: "3",
        limit: "50",
      });
      assert.equal(parsed.page, 3);
      assert.equal(parsed.limit, 50);
      assert.equal(parsed.status, "published");
      assert.equal(parsed.prominence, "flagship");
      assert.equal(parsed.sort, "distance");
      assert.equal(parsed.order, "desc");

      assert.equal(
        templeFilterQuerySchema.safeParse({ page: "0" }).success,
        false,
      );
      assert.equal(
        templeFilterQuerySchema.safeParse({ limit: "101" }).success,
        false,
      );
      assert.equal(
        templeFilterQuerySchema.safeParse({ status: "unknown" }).success,
        false,
      );
      assert.equal(
        templeFilterQuerySchema.safeParse({ prominence: "minor" }).success,
        false,
      );
      assert.equal(
        templeFilterQuerySchema.safeParse({ sort: "invalid" }).success,
        false,
      );
      assert.equal(
        templeFilterQuerySchema.safeParse({ order: "up" }).success,
        false,
      );
    });
  });
});
