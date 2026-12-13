import { sitemapXml } from "@/lib/services/sitemap";

export const dynamic = "force-dynamic";

export function GET() {
  return sitemapXml();
}
