import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DesignLabClient } from "./design-lab-client";
import { isDesignLabEnabled } from "./guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gazetteer Design Lab",
  description:
    "Development-only catalog of Gazetteer semantic tokens, bilingual typography, and UI primitives.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignLabPage() {
  if (!isDesignLabEnabled()) {
    notFound();
  }

  return <DesignLabClient />;
}
