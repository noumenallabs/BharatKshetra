import { PlaceBrowse, type BrowseQuery } from "@/components/place-browse";

export default async function DistrictPage({
  params,
  searchParams,
}: {
  params: Promise<{ stateSlug: string; districtSlug: string }>;
  searchParams: Promise<BrowseQuery>;
}) {
  const { page, q } = await searchParams;
  const { stateSlug, districtSlug } = await params;
  return (
    <PlaceBrowse state={stateSlug} district={districtSlug} page={page} q={q} />
  );
}
