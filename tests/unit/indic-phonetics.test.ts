import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  generateIndicSoundMatrixKey,
  indicPhoneticMatch,
  stripSacredAffixes,
} from "../../src/lib/ingest/indic-phonetics";

describe("Indic Sound Matrix Phonetic Invariant Tests", () => {
  it("generates matching phonetic invariant across Telugu, Tamil, Devanagari, and English for Kalahasteeswara", () => {
    const telugu = "శ్రీ కాళహస్తీశ్వర";
    const tamil = "காளஹஸ்தீஸ்வரர்";
    const devanagari = "कालहस्तीश्वर";
    const english = "Sri Kalahasteeswara Swamy";

    const keyTelugu = generateIndicSoundMatrixKey(telugu);
    const keyTamil = generateIndicSoundMatrixKey(tamil);
    const keyDevanagari = generateIndicSoundMatrixKey(devanagari);
    const keyEnglish = generateIndicSoundMatrixKey(english);

    // All should produce the exact same invariant key: "klhstsvr"
    assert.equal(keyTelugu, keyEnglish, `Telugu (${keyTelugu}) should match English (${keyEnglish})`);
    assert.equal(keyTamil, keyEnglish, `Tamil (${keyTamil}) should match English (${keyEnglish})`);
    assert.equal(keyDevanagari, keyEnglish, `Devanagari (${keyDevanagari}) should match English (${keyEnglish})`);
  });

  it("evaluates high phonetic confidence between variants with prefixes", () => {
    const match1 = indicPhoneticMatch("Sri Kalahasteeswara Swamy", "శ్రీ కాళహస్తీశ్వర");
    assert.equal(match1.matches, true);
    assert.ok(match1.confidence >= 0.9);

    const match2 = indicPhoneticMatch("Tirumala Venkateswara Swamy", "Tirupati Balaji");
    // Venkateswara != Balaji
    assert.equal(match2.matches, false);
  });

  it("strips sacred affixes cleanly", () => {
    const res1 = stripSacredAffixes("Sri Kalahasteeswara Swamy Devalayam");
    assert.ok(!res1.includes("sri"));
    assert.ok(!res1.includes("swamy"));
    assert.ok(!res1.includes("devalayam"));

    const res2 = stripSacredAffixes("Arulmigu Meenakshi Amman Kovil");
    assert.ok(!res2.includes("arulmigu"));
    assert.ok(!res2.includes("kovil"));
  });

  it("collapses aspiration, retroflexion, and sibilant differences", () => {
    // Gandikota Madhavaraya vs Madavaraya
    assert.equal(
      generateIndicSoundMatrixKey("Madhavaraya Swamy"),
      generateIndicSoundMatrixKey("Madavaraya")
    );

    // Shiva vs Siva
    assert.equal(
      generateIndicSoundMatrixKey("Shiva"),
      generateIndicSoundMatrixKey("Siva")
    );
  });
});
