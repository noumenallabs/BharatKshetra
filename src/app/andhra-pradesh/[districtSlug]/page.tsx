import { permanentRedirect } from "next/navigation";

interface LegacyDistrictPageProps {
  params: Promise<{ districtSlug: string }>;
}

export default async function LegacyDistrictPage({ params }: LegacyDistrictPageProps) {
  const { districtSlug } = await params;
  permanentRedirect(`/andhra-pradesh/districts/${districtSlug}`);
}
