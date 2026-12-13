import { PlaceBrowse, type BrowseQuery } from "@/components/place-browse";

export default async function SearchPage({searchParams}:{searchParams:Promise<BrowseQuery>}) {
  const {page,q}=await searchParams;
  return <PlaceBrowse search page={page} q={q}/>;
}
