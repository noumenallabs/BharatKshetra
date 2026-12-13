import { sitemapXml } from "@/lib/services/sitemap";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ page: string }> },
) {
  const { page } = await params;
  if (!/^\d{1,7}\.xml$/.test(page)) return new Response(null, { status: 404 });
  return sitemapXml(Number(page.slice(0, -4)));
}
