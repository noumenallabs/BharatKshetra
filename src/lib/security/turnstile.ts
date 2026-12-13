export async function checkChallenge(token: unknown, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return process.env.NODE_ENV === "production" ||
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
      ? "unavailable"
      : "passed";
  }
  if (typeof token !== "string" || !token || token.length > 2048)
    return "invalid";
  const body = new URLSearchParams({ secret, response: token });
  if (ip !== "unknown") body.set("remoteip", ip);
  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
        signal: AbortSignal.timeout(5000),
      },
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
