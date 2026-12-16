import { notFound, permanentRedirect } from "next/navigation";
import { STATE_SLUGS } from "@/components/site/atlas-paths";

interface LegacyDistrictPageProps {
  params: Promise<{ stateSlug: string; districtSlug: string }>;
}

// Links from before the revamp used /[state]/[district]. Districts live at /[state]/districts/[slug].
export default async function LegacyDistrictPage({
  params,
}: LegacyDistrictPageProps) {
  const { stateSlug, districtSlug } = await params;
  if (
    !STATE_SLUGS.has(stateSlug) ||
    ["districts", "temples", "routes"].includes(districtSlug)
  )
    notFound();
  permanentRedirect(`/${stateSlug}/districts/${districtSlug}`);
}
