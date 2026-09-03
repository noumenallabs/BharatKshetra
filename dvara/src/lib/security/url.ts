export function isHttpsPublicUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== "https:") return false;
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return false;
    // SSRF: block private ranges
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(u.hostname)) return false;
    if (u.hostname === "169.254.169.254") return false; // AWS metadata
    if (u.username || u.password) return false;
    return true;
  } catch {
    return false;
  }
}

export function sanitizeRichText(input: string): string {
  // Minimal allowlist: p, h2, h3, ol, ul, li, em, strong, a[href https only], citation
  // Strip everything else.
  let out = input
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "");
  // Allow only specific tags
  out = out.replace(/<(?!\/?(p|h2|h3|ol|ul|li|em|strong|a|cite)(\s|>|\/))/gi, "&lt;");
  // For <a>, keep only https href
  out = out.replace(/<a\s+[^>]*href="([^"]*)"[^>]*>/gi, (_m, href) => {
    return isHttpsPublicUrl(href) ? `<a href="${href}" rel="noopener noreferrer">` : "<a>";
  });
  return out.slice(0, 50_000);
}
