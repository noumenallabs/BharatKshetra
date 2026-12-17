import type { Metadata } from "next";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { CircuitsList } from "@/components/circuits/circuits-list";

export const metadata: Metadata = {
  title: "Sacred circuits and pilgrimage routes | Bharat Kshetra",
  description:
    "Published Hindu pilgrimage circuits in the atlas, with their shrines, span, suggested duration and travel notes.",
};

// Published routes come from PostgreSQL; refresh with the rest of the public catalog.
export const revalidate = 300;

export default async function CircuitsPage() {
  const routes = await publicCatalogService
    .listRoutesNationwide()
    .catch(() => null);

  return <CircuitsList routes={routes} />;
}
