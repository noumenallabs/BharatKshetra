export async function GET(
  request: Request,
  { params }: { params: Promise<{ stateSlug: string; slug: string }> },
) {
  const { stateSlug, slug } = await params;
  const target = new URL(request.url);
  target.pathname =
    "/" + encodeURIComponent(stateSlug) + "/" + encodeURIComponent(slug);
  return Response.redirect(target, 301);
}
