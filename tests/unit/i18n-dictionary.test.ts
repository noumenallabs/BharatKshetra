import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  DICTIONARY,
  resolveBilingualHeading,
  resolveLocaleCookie,
  translate,
  translateSetting,
  translateStateName,
  type TranslationKey,
} from "../../src/lib/i18n/dictionary";
import { EvidenceRibbon } from "../../src/components/evidence/evidence-ribbon";

describe("i18n dictionary", () => {
  it("contains non-empty English and Telugu translations for every key", () => {
    const keys = Object.keys(DICTIONARY) as TranslationKey[];
    assert.ok(
      keys.length > 50,
      "expected dictionary to cover UI chrome across routes",
    );

    for (const key of keys) {
      const entry = DICTIONARY[key];
      assert.equal(typeof entry.en, "string", `missing en string for ${key}`);
      assert.equal(typeof entry.te, "string", `missing te string for ${key}`);
      assert.ok(entry.en.trim().length > 0, `empty en string for ${key}`);
      assert.ok(entry.te.trim().length > 0, `empty te string for ${key}`);
      assert.equal(translate(key, "en"), entry.en);
      assert.equal(translate(key, "te"), entry.te);
    }
  });
});

describe("resolveBilingualHeading", () => {
  it("returns English primary and Telugu secondary in English mode without duplication", () => {
    const heading = resolveBilingualHeading(
      "Srisailam Mallikarjuna",
      "శ్రీశైలం మల్లికార్జున",
      "en",
    );
    assert.deepEqual(heading, {
      primary: "Srisailam Mallikarjuna",
      primaryLang: "en",
      secondary: "శ్రీశైలం మల్లికార్జున",
      secondaryLang: "te",
    });
  });

  it("returns Telugu primary and English secondary in Telugu mode without duplicate Telugu headings", () => {
    const heading = resolveBilingualHeading(
      "Srisailam Mallikarjuna",
      "శ్రీశైలం మల్లికార్జున",
      "te",
    );
    assert.deepEqual(heading, {
      primary: "శ్రీశైలం మల్లికార్జున",
      primaryLang: "te",
      secondary: "Srisailam Mallikarjuna",
      secondaryLang: "en",
    });
    assert.notEqual(heading.primary, heading.secondary);
  });

  it("falls back to English primary with no secondary when Telugu label is absent", () => {
    assert.deepEqual(
      resolveBilingualHeading("Pancharama Kshetras", null, "te"),
      {
        primary: "Pancharama Kshetras",
        primaryLang: "en",
        secondary: null,
        secondaryLang: null,
      },
    );
    assert.deepEqual(
      resolveBilingualHeading("Pancharama Kshetras", "   ", "te"),
      {
        primary: "Pancharama Kshetras",
        primaryLang: "en",
        secondary: null,
        secondaryLang: null,
      },
    );
  });

  it("suppresses secondary label when English and Telugu strings are identical", () => {
    assert.deepEqual(resolveBilingualHeading("Tirupati", "Tirupati", "te"), {
      primary: "Tirupati",
      primaryLang: "te",
      secondary: null,
      secondaryLang: null,
    });
    assert.deepEqual(
      resolveBilingualHeading("Tirupati", "  Tirupati  ", "en"),
      {
        primary: "Tirupati",
        primaryLang: "en",
        secondary: null,
        secondaryLang: null,
      },
    );
  });
});

describe("translateSetting and translateStateName", () => {
  it("translates known terrain settings in Telugu and preserves English labels", () => {
    assert.equal(translateSetting("hill", "en"), "hill");
    assert.equal(
      translateSetting("hill", "te"),
      DICTIONARY.setting_short_hill.te,
    );
    assert.equal(
      translateSetting("riverbank", "te"),
      DICTIONARY.setting_short_river.te,
    );
    assert.equal(
      translateSetting("coastal", "te"),
      DICTIONARY.setting_short_coast.te,
    );
    assert.equal(
      translateSetting("forest", "te"),
      DICTIONARY.setting_short_forest.te,
    );
    assert.equal(
      translateSetting("town", "te"),
      DICTIONARY.setting_short_town.te,
    );
    assert.equal(
      translateSetting("island", "te"),
      DICTIONARY.setting_short_island.te,
    );
  });

  it("falls back gracefully for unknown settings or empty input", () => {
    assert.equal(translateSetting(null, "te"), null);
    assert.equal(translateSetting("  ", "te"), null);
    assert.equal(translateSetting("plateau", "te"), "plateau");
  });

  it("translates known Indian state names in Telugu and preserves fallback", () => {
    assert.equal(
      translateStateName("andhra-pradesh", "Andhra Pradesh", "te"),
      "ఆంధ్రప్రదేశ్",
    );
    assert.equal(translateStateName("telangana", "Telangana", "te"), "తెలంగాణ");
    assert.equal(
      translateStateName("andhra-pradesh", "Andhra Pradesh", "en"),
      "Andhra Pradesh",
    );
    assert.equal(
      translateStateName("unknown-state", "Unknown Region", "te"),
      "Unknown Region",
    );
  });
});

describe("EvidenceRibbon Telugu localization", () => {
  it("renders Telugu lane labels and caption when locale is te", () => {
    const history = [
      { kind: "inscription", periodLabel: "Kakatiya" },
      { kind: "scholarly_interpretation", periodLabel: "Vijayanagara" },
      { kind: "oral_tradition" },
    ];
    const markup = renderToStaticMarkup(
      createElement(EvidenceRibbon, { history, locale: "te" }),
    );
    assert.ok(markup.includes(DICTIONARY.temple_ribbon_inscription.te));
    assert.ok(markup.includes(DICTIONARY.temple_ribbon_scholarship.te));
    assert.ok(markup.includes(DICTIONARY.temple_ribbon_tradition.te));
    assert.ok(markup.includes(DICTIONARY.temple_ribbon_undated.te));
  });

  it("renders localized empty message when no dated evidence exists in Telugu", () => {
    const markup = renderToStaticMarkup(
      createElement(EvidenceRibbon, { history: [], locale: "te" }),
    );
    assert.ok(markup.includes(DICTIONARY.temple_evidence_none.te));
  });
});

describe("resolveLocaleCookie", () => {
  it("prefers bharatkshetra.locale over legacy dvara.locale", () => {
    assert.equal(resolveLocaleCookie("te", "en"), "te");
    assert.equal(resolveLocaleCookie("en", "te"), "en");
  });

  it("falls back to legacy dvara.locale when bharatkshetra.locale is absent or invalid", () => {
    assert.equal(resolveLocaleCookie(undefined, "te"), "te");
    assert.equal(resolveLocaleCookie("fr", "te"), "te");
    assert.equal(resolveLocaleCookie(null, "en"), "en");
  });

  it("defaults to en when neither cookie contains a valid locale", () => {
    assert.equal(resolveLocaleCookie(undefined, undefined), "en");
    assert.equal(resolveLocaleCookie("hi", "ta"), "en");
  });
});
