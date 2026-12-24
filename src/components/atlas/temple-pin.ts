import { createTempleMarkSvg } from "../glyphs/temple-mark";

export interface TemplePinParams {
  templeId?: string;
  name: string | null | undefined;
  /** Kept for callers; the pin no longer draws the setting (one mark for every temple). */
  setting?: string;
  settingIcon?: string;
  isSelected: boolean;
  isHovered?: boolean;
}

/**
 * HTML pin for a temple drawn as a DOM marker (district view). It is the one
 * temple mark standing on its point: ink by default, kumkum when selected.
 * Built with DOM calls only, so a temple name can never inject markup.
 */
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
  el.setAttribute("aria-label", name);
  if (params.isSelected) el.setAttribute("aria-pressed", "true");

  const pinBody = doc.createElement("span");
  pinBody.className = "pin-body";
  pinBody.appendChild(createTempleMarkSvg(30, doc));

  const tooltip = doc.createElement("span");
  tooltip.className = "pin-tooltip";
  tooltip.textContent = name;

  el.appendChild(pinBody);
  el.appendChild(tooltip);

  return el;
}
