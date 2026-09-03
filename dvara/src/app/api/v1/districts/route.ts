import { GET_districts } from "@/lib/api/public-handlers";

export async function GET(request: Request) {
  return GET_districts(request);
}
