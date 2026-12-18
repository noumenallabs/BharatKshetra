import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mapPublishedToDetail } from "../../src/lib/domain/temple-detail";
import { CanonicalTempleView } from "../../src/components/temple/temple-view";
import { SavedPlacesProvider } from "../../src/context/SavedPlacesContext";

function renderTempleView(
  detail: ReturnType<typeof mapPublishedToDetail>,
  stateSlug = "andhra-pradesh",
): string {
  return renderToStaticMarkup(
    createElement(
      SavedPlacesProvider,
      null,
      createElement(CanonicalTempleView, { temple: detail, stateSlug }),
    ),
  );
}

function buildPublishedFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: "temple-tirumala",
    slug: "sri-venkateswara-swamy-tirumala",
    evidenceTier: "governed",
    name: {
      primary: "Sri Venkateswara Swamy Temple",
      local: "శ్రీ వేంకటేశ్వర స్వామి ఆలయం",
    },
    state: {
      slug: "andhra-pradesh",
      name: "Andhra Pradesh",
    },
    district: {
      slug: "tirupati",
      name: "Tirupati",
      localName: "తిరుపతి",
    },
    locality: {
      en: "Tirumala",
      te: "తిరుమల",
    },
    location: {
      latitude: 13.6833,
      longitude: 79.3472,
    },
    traditions: [{ name: "Vaishnava" }],
    settings: [{ name: "Hill", icon: "mountain" }],
    overview: {
      summary:
        "Hilltop Vaishnava shrine in the Seshachalam range documented across Pallava, Chola, and Vijayanagara epigraphs.",
    },
    specialities: [{ text: "Ananda Nilaya vimana" }],
    facilities: [
      {
        id: "fac-1",
        slug: "step_free_approach",
        name: "Step-free approach",
        status: "available",
      },
      {
        id: "fac-2",
        slug: "drinking_water",
        name: "Drinking water",
        status: "available",
      },
      {
        id: "fac-3",
        slug: "footwear_stand",
        name: "",
        status: "available",
      },
    ],
    claims: [
      {
        id: "claim-1",
        kind: "inscription",
        periodLabel: "Vijayanagara",
        text: "Over six hundred stone inscriptions record royal endowments and land grants.",
        confidence: "high",
        disputed: false,
        disputeNote: null,
        sources: [
          {
            id: "src-1",
            title:
              "Tirumala Tirupati Devasthanams Epigraphical Series, Vol. III",
            author: "Dr. S. Subrahmanya Sastry",
            qualityLevel: "primary",
            url: "https://example.org/ttd-epigraphy-vol-3",
          },
        ],
      },
      {
        id: "claim-2",
        kind: "scholarly_interpretation",
        periodLabel: null,
        text: "Architectural surveys indicate the inner sanctum preserves early medieval masonry.",
        confidence: "medium",
        disputed: true,
        disputeNote:
          "Art historians differ on whether the inner sanctum masonry dates to the 9th-century Pallava phase or a 12th-century rebuild.",
        sources: [
          {
            id: "src-2",
            title: "History of Tirupati, Vol. I",
            author: "T.K.T. Viraraghavacharya",
            qualityLevel: "secondary",
            url: "https://example.org/history-of-tirupati-vol-1",
          },
          {
            id: "src-1",
            title:
              "Tirumala Tirupati Devasthanams Epigraphical Series, Vol. III",
            author: "Dr. S. Subrahmanya Sastry",
            qualityLevel: "primary",
            url: "https://example.org/ttd-epigraphy-vol-3",
          },
        ],
      },
    ],
    ...overrides,
  };
}

describe("mapPublishedToDetail", () => {
  it("hydrates claim sources, disputed flag, disputeNote, and readable labels", () => {
    const detail = mapPublishedToDetail(buildPublishedFixture());

    assert.equal(detail.history.length, 2);
    assert.equal(detail.history[0]?.label, "Vijayanagara");
    assert.equal(detail.history[0]?.periodLabel, "Vijayanagara");
    assert.equal(detail.history[0]?.disputed, false);
    assert.equal(detail.history[0]?.sources?.length, 1);
    assert.equal(
      detail.history[0]?.sources?.[0]?.title,
      "Tirumala Tirupati Devasthanams Epigraphical Series, Vol. III",
    );
    assert.equal(
      detail.history[0]?.sources?.[0]?.author,
      "Dr. S. Subrahmanya Sastry",
    );

    // Undated scholarly claim should fall back to a readable heading, not raw snake_case kind
    assert.equal(detail.history[1]?.label, "Scholarly note");
    assert.equal(detail.history[1]?.periodLabel, null);
    assert.equal(detail.history[1]?.disputed, true);
    assert.match(detail.history[1]?.disputeNote ?? "", /9th-century Pallava/);
    assert.equal(detail.history[1]?.sources?.length, 2);
  });

  it("maps facilities to localized names with title-case fallback and no raw slugs", () => {
    const detail = mapPublishedToDetail(buildPublishedFixture());
    assert.deepEqual(detail.features, [
      "Step-free approach",
      "Drinking water",
      "Footwear Stand",
    ]);
    for (const feature of detail.features) {
      assert.doesNotMatch(feature, /_/);
    }
  });

  it("produces plain reader-facing sourceStatus across all evidence tiers without jargon", () => {
    const governed = mapPublishedToDetail(buildPublishedFixture());
    assert.equal(governed.sourceStatus, "Based on 2 cited sources");

    const sourceAttributed = mapPublishedToDetail(
      buildPublishedFixture({ evidenceTier: "source_attributed" }),
    );
    assert.equal(
      sourceAttributed.sourceStatus,
      "Based on 2 cited sources — editorial review ongoing",
    );
    assert.doesNotMatch(sourceAttributed.sourceStatus, /machine-collected/i);
    assert.doesNotMatch(sourceAttributed.sourceStatus, /source-attributed/i);

    const community = mapPublishedToDetail(
      buildPublishedFixture({
        evidenceTier: "community_attributed",
        claims: [],
      }),
    );
    assert.match(community.sourceStatus, /not yet editorially reviewed/i);
  });
});

describe("CanonicalTempleView markup", () => {
  it("renders inline citations, disputed note, deduplicated Sources bibliography, and plain labels", () => {
    const detail = mapPublishedToDetail(buildPublishedFixture());
    const html = renderTempleView(detail);

    // Plain editorial status without jargon
    assert.match(html, /<dt>Editorial status<\/dt>/);
    assert.match(html, /Editorially reviewed/);
    assert.doesNotMatch(html, /Evidence tier/i);
    assert.doesNotMatch(html, /machine-collected citation/i);
    assert.doesNotMatch(html, /Dated bars come from named periods/i);

    // No raw facility slugs
    assert.match(html, /Step-free approach/);
    assert.match(html, /Footwear Stand/);
    assert.doesNotMatch(html, /step_free_approach/);
    assert.doesNotMatch(html, /footwear_stand/);

    // No duplicated claim period heading
    const vijayanagaraHeadings =
      html.match(/<h4[^>]*>Vijayanagara<\/h4>/g) ?? [];
    assert.equal(vijayanagaraHeadings.length, 1);
    assert.doesNotMatch(html, /tp-claim-period/);

    // Disputed note rendered visibly
    assert.match(html, /Disputed note/);
    assert.match(html, /9th-century Pallava phase/);

    // Inline citations with author and link
    assert.match(html, /Source:.*https:\/\/example\.org\/ttd-epigraphy-vol-3/);
    assert.match(html, /Dr\. S\. Subrahmanya Sastry/);
    assert.match(html, /T\.K\.T\. Viraraghavacharya/);

    // Deduplicated Sources bibliography: src-1 appears in both claims but only once in Sources <ol>
    const sourcesSection = html.split('aria-labelledby="tp-sources"')[1] ?? "";
    const src1Matches =
      sourcesSection.match(
        /Tirumala Tirupati Devasthanams Epigraphical Series, Vol\. III/g,
      ) ?? [];
    assert.equal(src1Matches.length, 1);
    assert.match(sourcesSection, /History of Tirupati, Vol\. I/);
    assert.match(sourcesSection, /Suggest a correction/);
  });

  it("renders undated ribbon state when all claims are undated", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({
        claims: [
          {
            id: "claim-undated",
            kind: "scholarly_interpretation",
            periodLabel: null,
            text: "Local architectural study notes Dravidian pillar motifs.",
            confidence: "medium",
            disputed: false,
            disputeNote: null,
            sources: [],
          },
        ],
      }),
    );
    const html = renderTempleView(detail);

    assert.match(html, /Undated claims recorded/);
    assert.doesNotMatch(html, /No dated evidence yet/);
    assert.match(html, /0 inscription · 1 scholarly · 0 tradition/);
  });
});
