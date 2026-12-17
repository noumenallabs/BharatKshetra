import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DesignLabClient } from "@/components/design-lab/DesignLabClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Design Lab",
  description:
    "Internal Gazetteer token matrix, multi-script typography specimens, map pin states, and Radix UI controls.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignLabPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DesignLabClient />;
}
