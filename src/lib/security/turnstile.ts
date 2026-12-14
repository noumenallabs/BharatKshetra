/**
 * Cloudflare Turnstile check for public correction submissions.
 * Adapted from the place-dossier branch, with one difference: with neither key
 * configured the check passes, so corrections keep working (behind the
 * persistent rate limit) until keys are added. A half-configured pair fails
 * closed, because the form would show a widget the server cannot verify.
 */
export type ChallengeResult = "passed" | "invalid" | "unavailable";

export async function checkChallenge(
  token: unknown,
  ip: string,
): Promise<ChallengeResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!secret) return siteKey ? "unavailable" : "passed";
  if (!siteKey) return "unavailable";
  if (typeof token !== "string" || !token || token.length > 2048)
    return "invalid";
  const body = new URLSearchParams({ secret, response: token });
  if (ip !== "unknown") body.set("remoteip", ip);
  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body, signal: AbortSignal.timeout(5000) },
    );
    if (!response.ok) return "unavailable";
    const result = await response.json();
    return result.success === true && result.action === "correction"
      ? "passed"
      : "invalid";
  } catch {
    return "unavailable";
  }
}
