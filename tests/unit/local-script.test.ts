import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  detectLocalLang,
  detectLocalScript,
  langToIso15924Script,
} from "../../src/lib/i18n/local-script";
import { MIGRATIONS } from "../../src/lib/db/migrate";

describe("local-script Unicode detector and BCP-47 mapper", () => {
  it("detects all pan-India Indic scripts and maps them to BCP-47 language tags", () => {
    const cases: Array<[string, string | undefined, string, string]> = [
      ["సింహాచలం", "andhra-pradesh", "Telu", "te"],
      ["श्री सिद्धिविनायक मंदिर", "maharashtra", "Deva", "mr"],
      ["काशी विश्वनाथ मंदिर", "uttar-pradesh", "Deva", "hi"],
      ["श्री मंगेशी देवस्थान", "goa", "Deva", "kok"],
      ["ठाकुरबारी मन्दिर", "sikkim", "Deva", "ne"],
      ["மீனாட்சி அம்மன் கோவில்", "tamil-nadu", "Taml", "ta"],
      ["ശ്രീ പത്മനാഭസ്വാമി ക്ഷേത്രം", "kerala", "Mlym", "ml"],
      ["ಶ್ರೀ ಚಾಮುಂಡೇಶ್ವರಿ ದೇವಸ್ಥಾನ", "karnataka", "Knda", "kn"],
      ["কালীঘাট মন্দির", "west-bengal", "Beng", "bn"],
      ["কামাখ্যা মন্দিৰ", "assam", "Beng", "as"],
      ["સોમનાથ મંદિર", "gujarat", "Gujr", "gu"],
      ["ଜଗନ୍ନାଥ ମନ୍ଦିର", "odisha", "Orya", "or"],
      ["ਦੁਰਗਿਆਣਾ ਮੰਦਰ", "punjab", "Guru", "pa"],
      ["ꯁ꯭ꯔꯤ ꯒꯣꯕꯤꯟꯗꯖꯤ ꯂꯥꯏꯁꯪ", "manipur", "Mtei", "mni"],
    ];

    for (const [text, stateSlug, expectedScript, expectedLang] of cases) {
      assert.equal(detectLocalScript(text), expectedScript, text);
      assert.equal(detectLocalLang(text, stateSlug), expectedLang, text);
      assert.equal(
        langToIso15924Script(expectedLang),
        expectedScript,
        expectedLang,
      );
    }
  });

  it("handles edge cases: Telugu outside AP/TS, Latin strings, mixed scripts, and symbols", () => {
    // 2 Yanam (Puducherry) temples in Telugu script must map to 'te', not 'ta'
    assert.equal(
      detectLocalLang(
        "మీసాల వెంకన్న (శ్రీ వేంకటేశ్వర స్వామి) దేవాలయం, యానాం",
        "puducherry",
      ),
      "te",
    );
    // Mixed Indic + Latin prefers dominant Indic script
    assert.equal(detectLocalLang("Shiva Temple (शिव मंदिर)", "delhi"), "hi");
    // Pure Latin seed edge cases resolve to 'en'
    assert.equal(
      detectLocalLang("Thanga Balamurugan Aalayam", "tamil-nadu"),
      "en",
    );
    assert.equal(detectLocalLang("Swaminarayan ", "gujarat"), "en");
    // Symbol/digit-only strings fall back to state default language
    assert.equal(detectLocalLang("108", "kerala"), "ml");
    assert.equal(detectLocalLang("108", "unknown-state"), "en");
    // Null / blank returns null
    assert.equal(detectLocalLang(null, "maharashtra"), null);
    assert.equal(detectLocalLang("   ", "maharashtra"), null);
    // Additional script/lang helpers
    assert.equal(detectLocalLang("مندر", "jammu-and-kashmir"), "ur");
    assert.equal(detectLocalLang("ལྷ་ཁང", "ladakh"), "bo");
    assert.equal(langToIso15924Script(null), "Zyyy");
    assert.equal(langToIso15924Script("xx"), "Zyyy");
  });

  it("resolves a valid non-null BCP-47 tag for 100% of populated name_local seed records across all 35 states/UTs", () => {
    const passDir = path.resolve(process.cwd(), "src/lib/db/seeds/pass1-urban");
    const files = fs
      .readdirSync(passDir)
      .filter((f) => f.endsWith(".json"))
      .sort();
    const records: Array<{ state_slug: string; name_local?: string | null }> =
      [];
    for (const file of files) {
      const chunk = JSON.parse(
        fs.readFileSync(path.join(passDir, file), "utf8"),
      ) as Array<{ state_slug: string; name_local?: string | null }>;
      records.push(...chunk);
    }
    const swarm = JSON.parse(
      fs.readFileSync(
        path.resolve(
          process.cwd(),
          "src/lib/db/seeds/swarm-verified-temples.json",
        ),
        "utf8",
      ),
    ) as Array<{ state_slug: string; name_local?: string | null }>;
    records.push(...swarm);

    let populated = 0;
    const langs = new Set<string>();
    const bcp47 = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

    for (const r of records) {
      const trimmed = r.name_local?.trim();
      if (!trimmed) continue;
      populated++;
      const lang = detectLocalLang(trimmed, r.state_slug);
      assert.ok(
        lang,
        `expected non-null lang for "${trimmed}" (${r.state_slug})`,
      );
      assert.match(lang, bcp47, `invalid BCP-47 tag "${lang}"`);
      langs.add(lang);
    }

    assert.ok(
      populated >= 13612,
      `expected at least 13,612 populated name_local seed records, got ${populated}`,
    );
    for (const expected of [
      "te",
      "hi",
      "mr",
      "ta",
      "ml",
      "kn",
      "bn",
      "as",
      "gu",
      "or",
      "pa",
      "mni",
      "en",
    ]) {
      assert.ok(
        langs.has(expected),
        `expected language "${expected}" in dataset`,
      );
    }
  });

  it("registers v019_name_local_and_lang as the latest database migration", () => {
    const latest = MIGRATIONS[MIGRATIONS.length - 1];
    assert.equal(latest.name, "v019_name_local_and_lang");
    assert.equal(typeof latest.up, "function");
    assert.equal(typeof latest.down, "function");
    assert.ok(latest.checksum.length <= 64);
  });
});
