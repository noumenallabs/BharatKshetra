"use client";

import { Compass, Mountain, Trees, Waves, ArrowUpRight } from "lucide-react";

const ROUTES = [
  {
    id: "tirumala-chittoor",
    districtSlug: "tirupati",
    firstTempleId: "tirumala",
    title: "Tirumala and the temple towns of Chittoor",
    start: "Tirupati",
    icon: Mountain,
    number: "01",
  },
  {
    id: "srisailam-nallamala",
    districtSlug: "nandyal",
    firstTempleId: "srisailam-bhramaramba-mallikarjuna-temple",
    title: "Srisailam and the Nallamala sacred landscape",
    start: "Srisailam",
    icon: Trees,
    number: "02",
  },
  {
    id: "simhachalam-coast",
    districtSlug: "visakhapatnam",
    firstTempleId: "simhachalam-varaha-lakshmi-narasimha-temple",
    title: "Simhachalam and the northern coast",
    start: "Visakhapatnam",
    icon: Waves,
    number: "03",
  },
];

interface RouteBandProps {
  onDistrictSelect: (districtSlug: string) => void;
  onTempleSelect: (templeId: string) => void;
}

export function RouteBand({ onDistrictSelect, onTempleSelect }: RouteBandProps) {
  return (
    <section className="route-band bottom-band" aria-label="Sacred routes">
      <h2>
        <Compass size={18} style={{ color: "var(--color-kumkum)" }} />
        <span>Sacred routes</span>
      </h2>
      <div className="routes">
        {ROUTES.map((route) => {
          const Icon = route.icon;
          return (
            <button
              key={route.id}
              type="button"
              className="route"
              onClick={() => {
                onDistrictSelect(route.districtSlug);
                onTempleSelect(route.firstTempleId);
              }}
            >
              <Icon size={18} />
              <span className="route-number">{route.number}</span>
              <span className="route-copy">
                {route.title}
                <small>Begin in {route.start}</small>
              </span>
              <ArrowUpRight size={17} className="route-arrow" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
