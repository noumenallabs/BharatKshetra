import { GET_routes } from "@/lib/api/public-handlers";

export async function GET(request: Request) {
  return GET_routes(request);
}