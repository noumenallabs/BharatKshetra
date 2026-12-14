"use client";

import type { GlyphName } from "@/components/glyphs/glyph";

export interface SacredRoute {
  id: string;
  districtSlug: string;
  firstTempleId: string;
  title: string;
  start: string;
  glyph: GlyphName;
  number: string;
}

// Curated starting points. Shared by the desktop route band and the mobile sheet's routes row.
export const SACRED_ROUTES: SacredRoute[] = [
  {
    id: "tirumala-chittoor",
    districtSlug: "tirupati",
    firstTempleId: "tirumala",
    title: "Tirumala & Seshachalam Hills",
    start: "Tirupati · Andhra Pradesh",
    glyph: "temple",
    number: "01",
  },
  {
    id: "srisailam-nallamala",
    districtSlug: "nandyal",
    firstTempleId: "srisailam-bhramaramba-mallikarjuna-temple",
    title: "Srisailam & Nallamala Jyotirlinga",
    start: "Srisailam · Nallamala",
    glyph: "jyotirlinga",
    number: "02",
  },
  {
    id: "simhachalam-coast",
    districtSlug: "visakhapatnam",
    firstTempleId: "simhachalam-varaha-lakshmi-narasimha-temple",
    title: "Simhachalam & Eastern Coast",
    start: "Visakhapatnam · Coast",
    glyph: "spring",
    number: "03",
  },
];
