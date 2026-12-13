import { redirectSlug } from "@/lib/repositories/public-place";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ stateSlug: string; slug: string }> },
) {
  const { stateSlug, slug } = await params;
  const target = new URL(request.url);
  try {
    const canonical = await redirectSlug(stateSlug, slug);
    target.pathname = "/temples/" + encodeURIComponent(canonical);
    return Response.redirect(target, 301);
  } catch {
    return new Response("Catalog temporarily unavailable", { status: 503 });
  }
}
