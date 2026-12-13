import { PlaceBrowse, type BrowseQuery } from "@/components/place-browse";

export default async function HomePage({searchParams}:{searchParams:Promise<BrowseQuery>}) {
  const {page,q}=await searchParams;
  return <PlaceBrowse page={page} q={q}/>;
}
