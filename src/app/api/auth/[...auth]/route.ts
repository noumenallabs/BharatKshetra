import { Auth } from "@auth/core";
import {
  issueSession,
  revokeSession,
  sessionName,
} from "@/server/auth/identity";

async function handler(request: Request) {
  const {
    AUTH_URL,
    AUTH_SECRET,
    OIDC_ISSUER,
    OIDC_CLIENT_ID,
    OIDC_CLIENT_SECRET,
  } = process.env;
  if (
    !AUTH_URL ||
    !AUTH_SECRET ||
    !OIDC_ISSUER ||
    !OIDC_CLIENT_ID ||
    !OIDC_CLIENT_SECRET
  ) {
    return new Response("Administrator sign-in is not configured.", {
      status: 503,
    });
  }
  const origin = new URL(AUTH_URL);
  if (
    origin.origin !== new URL(request.url).origin ||
    (process.env.NODE_ENV === "production" && origin.protocol !== "https:") ||
    new URL(OIDC_ISSUER).protocol !== "https:"
  ) {
    return new Response("Invalid sign-in origin.", { status: 400 });
  }
  return Auth(request, {
    basePath: "/api/auth",
    secret: AUTH_SECRET,
    trustHost: true,
    providers: [
      {
        id: "oidc",
        name: "Staff account",
        type: "oidc",
        issuer: OIDC_ISSUER,
        clientId: OIDC_CLIENT_ID,
        clientSecret: OIDC_CLIENT_SECRET,
        checks: ["pkce", "state", "nonce"],
        authorization: {
          params: { scope: "openid profile email", prompt: "login" },
        },
      },
    ],
    cookies: {
      sessionToken: {
        name: sessionName,
        options: {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          secure: origin.protocol === "https:",
        },
      },
    },
    session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
    callbacks: {
      async jwt({ token, account }) {
        if (!account) return token;
        // Auth.js validates the ID token. Account linking is a separate operator action.
        const sid = await issueSession(OIDC_ISSUER, account.providerAccountId);
        if (!sid) throw new Error("This identity has no staff access.");
        return { sid };
      },
    },
    events: {
      async signOut(message) {
        if ("token" in message && typeof message.token?.sid === "string") {
          await revokeSession(message.token.sid);
        }
      },
    },
  });
}
export { handler as GET, handler as POST };
