/** Pages that show the atlas: `/`, `/[state]` and `/[state]/districts/[district]` (spec 4.1). */

export const STATE_SLUGS = new Set([
  "andaman-and-nicobar-islands",
  "andhra-pradesh",
  "arunachal-pradesh",
  "assam",
  "bihar",
  "chandigarh",
  "chhattisgarh",
  "dadra-and-nagar-haveli-and-daman-and-diu",
  "delhi",
  "goa",
  "gujarat",
  "haryana",
  "himachal-pradesh",
  "jammu-and-kashmir",
  "jharkhand",
  "karnataka",
  "kerala",
  "ladakh",
  "lakshadweep",
  "madhya-pradesh",
  "maharashtra",
  "manipur",
  "meghalaya",
  "mizoram",
  "nagaland",
  "odisha",
  "puducherry",
  "punjab",
  "rajasthan",
  "sikkim",
  "tamil-nadu",
  "telangana",
  "tripura",
  "uttar-pradesh",
  "uttarakhand",
  "west-bengal",
]);

export function isAtlasPath(pathname: string): boolean {
  if (pathname === "/") return true;
  const segments = pathname.split("/").filter(Boolean);
  if (!STATE_SLUGS.has(segments[0] ?? "")) return false;
  return (
    segments.length === 1 ||
    (segments.length === 3 && segments[1] === "districts")
  );
}

/** The district slug in an atlas path, if any. */
export function districtFromPath(pathname: string): string | null {
  const segments = pathname.split("/").filter(Boolean);
  return segments.length === 3 && segments[1] === "districts"
    ? segments[2]
    : null;
}
