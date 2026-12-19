import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createSettingPinIconElement,
  createTemplePinElement,
} from "../../src/components/atlas/temple-pin";

class FakeElement {
  readonly tagName: string;
  readonly namespaceURI: string | null;
  type = "";
  className = "";
  textContent: string | null = "";
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];

  constructor(tagName: string, namespaceURI: string | null = null) {
    this.tagName = tagName;
    this.namespaceURI = namespaceURI;
  }

  get innerHTML(): string {
    throw new Error("innerHTML must not be read when constructing temple pins");
  }

  set innerHTML(_value: string) {
    throw new Error(
      "innerHTML must not be assigned when constructing temple pins",
    );
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  appendChild<T extends FakeElement>(child: T): T {
    this.children.push(child);
    return child;
  }

  querySelectorAllByClass(cls: string): FakeElement[] {
    const out: FakeElement[] = [];
    for (const child of this.children) {
      if (child.className.split(/\s+/).includes(cls)) {
        out.push(child);
      }
      out.push(...child.querySelectorAllByClass(cls));
    }
    return out;
  }

  querySelectorByClass(cls: string): FakeElement | null {
    return this.querySelectorAllByClass(cls)[0] ?? null;
  }

  findByTag(tagName: string): FakeElement[] {
    const out: FakeElement[] = [];
    for (const child of this.children) {
      if (child.tagName.toLowerCase() === tagName.toLowerCase()) {
        out.push(child);
      }
      out.push(...child.findByTag(tagName));
    }
    return out;
  }
}

function createStrictFakeDocument(): Pick<
  Document,
  "createElement" | "createElementNS"
> {
  return {
    createElement(tagName: string) {
      return new FakeElement(tagName) as unknown as HTMLElement;
    },
    createElementNS(namespaceURI: string, qualifiedName: string) {
      return new FakeElement(qualifiedName, namespaceURI) as unknown as Element;
    },
  } as unknown as Pick<Document, "createElement" | "createElementNS">;
}

describe("createTemplePinElement", () => {
  it("renders HTML markup in temple names as literal textContent without parsing child elements", () => {
    const doc = createStrictFakeDocument();
    const xssName =
      'Sri Shiva Temple <b data-xss-marker="bharatkshetra-pin">Test</b>';
    const pin = createTemplePinElement(
      {
        name: xssName,
        setting: "Hill",
        settingIcon: "mountain",
        isSelected: false,
      },
      doc,
    ) as unknown as FakeElement;

    assert.equal(pin.tagName, "button");
    assert.equal(pin.type, "button");
    assert.equal(pin.className, "dvara-temple-pin");
    assert.equal(pin.getAttribute("aria-label"), `${xssName} (Hill setting)`);

    const tooltip = pin.querySelectorByClass("pin-tooltip");
    assert.ok(tooltip, "tooltip span is present");
    assert.equal(tooltip.tagName, "span");
    assert.equal(
      tooltip.children.length,
      0,
      "tooltip must not contain parsed child elements",
    );
    assert.equal(
      tooltip.findByTag("b").length,
      0,
      "injected <b> element must not exist",
    );
    assert.equal(tooltip.textContent, xssName);
  });

  it("preserves legitimate punctuation verbatim without double-encoding", () => {
    const doc = createStrictFakeDocument();
    const name = `Sri Lakshmi & Narayana <East> "Main" 'Gopuram'`;
    const pin = createTemplePinElement(
      {
        name,
        setting: "Town",
        settingIcon: "building-2",
        isSelected: true,
      },
      doc,
    ) as unknown as FakeElement;

    assert.equal(pin.className, "dvara-temple-pin is-selected");
    const tooltip = pin.querySelectorByClass("pin-tooltip");
    assert.ok(tooltip);
    assert.equal(tooltip.textContent, name);
  });

  it("falls back cleanly to an empty string for empty, null, or undefined names", () => {
    const doc = createStrictFakeDocument();
    for (const rawName of ["", null, undefined]) {
      const pin = createTemplePinElement(
        {
          name: rawName,
          setting: "River",
          settingIcon: "waves",
          isSelected: false,
        },
        doc,
      ) as unknown as FakeElement;

      const tooltip = pin.querySelectorByClass("pin-tooltip");
      assert.ok(tooltip);
      assert.equal(tooltip.textContent, "");
      assert.equal(pin.getAttribute("aria-label"), " (River setting)");
    }
  });

  it("builds static SVG icon elements for all settingIcon variants without innerHTML", () => {
    const doc = createStrictFakeDocument();
    const expectedCounts: Array<[string, number]> = [
      ["mountain", 1],
      ["waves", 3],
      ["trees", 4],
      ["building-2", 6],
      ["unknown-setting", 6],
    ];

    for (const [icon, childCount] of expectedCounts) {
      const svg = createSettingPinIconElement(
        icon,
        doc,
      ) as unknown as FakeElement;
      assert.equal(svg.tagName, "svg");
      assert.equal(svg.namespaceURI, "http://www.w3.org/2000/svg");
      assert.equal(svg.getAttribute("width"), "14");
      assert.equal(svg.getAttribute("height"), "14");
      assert.equal(svg.getAttribute("viewBox"), "0 0 24 24");
      assert.equal(svg.children.length, childCount);
    }
  });

  it("sets data-temple-id and is-hovered class when templeId and isHovered are provided", () => {
    const doc = createStrictFakeDocument();
    const pin = createTemplePinElement(
      {
        templeId: "srisailam-mallikarjuna",
        name: "Mallikarjuna Swamy",
        setting: "Hill",
        settingIcon: "mountain",
        isSelected: false,
        isHovered: true,
      },
      doc,
    ) as unknown as FakeElement;

    assert.equal(pin.getAttribute("data-temple-id"), "srisailam-mallikarjuna");
    assert.equal(pin.className, "dvara-temple-pin is-hovered");
  });
});
