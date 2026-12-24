import { describe, it } from "node:test";
import assert from "node:assert";
import { SACRED_RIVERS, getSacredRiver } from "../../src/lib/geo/sacred-rivers";

describe("sacred rivers", () => {
  it("runs each line from source to mouth", () => {
    // Godavari: source near Trimbak (west), mouth on the Bay of Bengal (east).
    const godavari = getSacredRiver("godavari");
    assert.ok(godavari);
    const [srcLng] = godavari.coordinates[0];
    const [mouthLng] = godavari.coordinates[godavari.coordinates.length - 1];
    assert.ok(srcLng < 74.5 && mouthLng > 81.5);
    // Narmada flows west: source at Amarkantak, mouth near Bharuch.
    const narmada = getSacredRiver("narmada");
    assert.ok(narmada);
    assert.ok(
      narmada.coordinates[0][0] >
        narmada.coordinates[narmada.coordinates.length - 1][0],
    );
  });

  it("has unique slugs and finds rivers case-insensitively", () => {
    const slugs = SACRED_RIVERS.map((r) => r.slug);
    assert.strictEqual(new Set(slugs).size, slugs.length);
    assert.strictEqual(getSacredRiver(" Ganga ")?.slug, "ganga");
    assert.strictEqual(getSacredRiver("nile"), null);
  });

  it("states each river's length as the length of its line", () => {
    const km = (a: [number, number], b: [number, number]) => {
      const rad = Math.PI / 180;
      const dLat = (b[1] - a[1]) * rad;
      const dLng = (b[0] - a[0]) * rad;
      const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2;
      return 2 * 6371.0088 * Math.asin(Math.sqrt(h));
    };
    for (const r of SACRED_RIVERS) {
      let total = 0;
      for (let i = 1; i < r.coordinates.length; i++) {
        total += km(r.coordinates[i - 1], r.coordinates[i]);
      }
      assert.ok(
        Math.abs(total - r.lengthKm) <= 2,
        `${r.slug}: ${total.toFixed(0)} km vs ${r.lengthKm}`,
      );
    }
  });
});
