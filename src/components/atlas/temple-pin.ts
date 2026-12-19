const SVG_NS = "http://www.w3.org/2000/svg";

type SvgChildSpec = {
  tag: "path" | "line" | "polygon";
  attrs: Record<string, string>;
};

const SETTING_ICON_SPECS: Record<string, readonly SvgChildSpec[]> = {
  mountain: [{ tag: "path", attrs: { d: "m8 3 4 8 5-5 5 15H2L8 3z" } }],
  waves: [
    {
      tag: "path",
      attrs: {
        d: "M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1",
      },
    },
    {
      tag: "path",
      attrs: {
        d: "M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1",
      },
    },
    {
      tag: "path",
      attrs: {
        d: "M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1",
      },
    },
  ],
  trees: [
    {
      tag: "path",
      attrs: {
        d: "M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z",
      },
    },
    { tag: "path", attrs: { d: "M7 16v6" } },
    { tag: "path", attrs: { d: "M13 19v3" } },
    {
      tag: "path",
      attrs: {
        d: "M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5",
      },
    },
  ],
  "building-2": [
    { tag: "line", attrs: { x1: "3", x2: "21", y1: "22", y2: "22" } },
    { tag: "line", attrs: { x1: "6", x2: "6", y1: "18" } },
    { tag: "line", attrs: { x1: "10", x2: "10", y1: "18" } },
    { tag: "line", attrs: { x1: "14", x2: "14", y1: "18" } },
    { tag: "line", attrs: { x1: "18", x2: "18", y1: "18" } },
    { tag: "polygon", attrs: { points: "12 2 20 7 4 7" } },
  ],
};

export interface TemplePinParams {
  templeId?: string;
  name: string | null | undefined;
  setting: string;
  settingIcon: string;
  isSelected: boolean;
  isHovered?: boolean;
}

export function createSettingPinIconElement(
  settingIcon: string,
  doc: Pick<Document, "createElementNS"> = document,
): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");

  const shapes =
    SETTING_ICON_SPECS[settingIcon] ?? SETTING_ICON_SPECS["building-2"];
  for (const shape of shapes) {
    const child = doc.createElementNS(SVG_NS, shape.tag);
    for (const [key, value] of Object.entries(shape.attrs)) {
      child.setAttribute(key, value);
    }
    svg.appendChild(child);
  }

  return svg;
}

export function createTemplePinElement(
  params: TemplePinParams,
  doc: Pick<Document, "createElement" | "createElementNS"> = document,
): HTMLButtonElement {
  const name = params.name ?? "";

  const el = doc.createElement("button");
  el.type = "button";
  if (params.templeId) {
    el.setAttribute("data-temple-id", params.templeId);
  }
  const classNames = ["dvara-temple-pin"];
  if (params.isSelected) classNames.push("is-selected");
  if (params.isHovered) classNames.push("is-hovered");
  el.className = classNames.join(" ");
  el.setAttribute("aria-label", `${name} (${params.setting} setting)`);

  const pinBody = doc.createElement("span");
  pinBody.className = "pin-body";

  const pinIcon = doc.createElement("span");
  pinIcon.className = "pin-icon";
  pinIcon.appendChild(createSettingPinIconElement(params.settingIcon, doc));
  pinBody.appendChild(pinIcon);

  const tooltip = doc.createElement("span");
  tooltip.className = "pin-tooltip";
  tooltip.textContent = name;

  el.appendChild(pinBody);
  el.appendChild(tooltip);

  return el;
}
