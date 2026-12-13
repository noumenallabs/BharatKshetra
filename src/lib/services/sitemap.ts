import { sitemapCount, sitemapEntries } from "@/lib/repositories/public-place";

const base = new URL(
  process.env.NEXT_PUBLIC_SITE_URL || "https://bharatkshetra.org",
).origin;
const size = 40000;
const staticPages = ["/", "/about", "/methodology", "/privacy", "/terms"];

export async function sitemapXml(page?: number) {
  const pages = Math.max(1, Math.ceil((await sitemapCount()) / size));
  if (page !== undefined && page >= pages)
    return new Response(null, { status: 404 });
  const index = page === undefined && pages > 1;
  const tag = index ? "sitemapindex" : "urlset";
  const entries = index
    ? Array.from(
        { length: pages },
        (_, i) =>
          "<sitemap><loc>" + base + "/sitemaps/" + i + ".xml</loc></sitemap>",
      )
    : [
        ...(!page
          ? staticPages.map(
              (path) => "<url><loc>" + base + path + "</loc></url>",
            )
          : []),
        ...(await sitemapEntries(size, (page ?? 0) * size)).map(
          ({ path, updated }) => {
            const encoded = path.split("/").map(encodeURIComponent).join("/");
            return (
              "<url><loc>" +
              base +
              encoded +
              "</loc>" +
              (updated
                ? "<lastmod>" + new Date(updated).toISOString() + "</lastmod>"
                : "") +
              "</url>"
            );
          },
        ),
      ];
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><' +
      tag +
      ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      entries.join("") +
      "</" +
      tag +
      ">",
    {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=60",
      },
    },
  );
}
