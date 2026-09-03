import React from "react";
import type { Metadata } from "next";
import { CuratedCircuits } from "@/components/CuratedCircuits";

export const metadata: Metadata = {
  title: "Curated Sacred Circuits & Pilgrimage Routes | Dvara",
  description:
    "Explore traditional Hindu pilgrimage circuits across Andhra Pradesh, including the Pancharama Kshetrams, Ahobilam Nava Narasimha, and Jyotirlinga trails.",
};

export default function CircuitsPage() {
  return <CuratedCircuits />;
}
