import { GET_districts } from "@/lib/api/public-handlers";

export async function GET(
  request: Request,
  context: { params: Promise<{ stateSlug: string }> }
) {
  return GET_districts(request, context);
}