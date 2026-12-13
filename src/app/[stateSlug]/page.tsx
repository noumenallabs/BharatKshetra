import { PlaceBrowse, type BrowseQuery } from "@/components/place-browse";

export default async function StatePage({
  params,
  searchParams,
}: {
  params: Promise<{ stateSlug: string }>;
  searchParams: Promise<BrowseQuery>;
}) {
  const { page, q } = await searchParams;
  const { stateSlug } = await params;
  return <PlaceBrowse state={stateSlug} page={page} q={q} />;
}
