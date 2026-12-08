export const metadata = {
  title: "Privacy Policy — Bharat Kshetra",
  description: "Privacy policy and data governance practices for Bharat Kshetra living temple atlas.",
};

export default function PrivacyPolicyPage() {
  return (
    <div
      style={{
        maxWidth: 720,
        margin: "0 auto",
        padding: "clamp(24px, 5vw, 56px) 20px",
        fontFamily: "var(--font-sans)",
        color: "var(--color-black-stone)",
        background: "var(--color-jasmine-canvas)",
        minHeight: "100vh",
      }}
    >
      <h1
        style={{
          fontFamily: "Tiro Telugu, serif",
          fontSize: 36,
          fontWeight: 400,
          marginBottom: 8,
        }}
      >
        Privacy Policy
      </h1>
      <p style={{ color: "var(--color-soft-stone)", fontSize: 16, marginBottom: 32 }}>
        How Bharat Kshetra handles visitor information, telemetry, and local storage.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>1. No User Tracking or Accounts</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        Bharat Kshetra is a public cultural atlas. Public exploration does not require creating an account, logging in, or sharing personal identity. We do not sell user data, utilize behavioral ad trackers, or deploy commercial tracking pixels.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>2. Local Device Storage</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        When you bookmark or save temples for visit planning, these preferences are stored locally on your device using browser <code style={{ background: "var(--color-pale-sandalwood)", padding: "2px 6px", borderRadius: 4 }}>localStorage</code> (<code style={{ background: "var(--color-pale-sandalwood)", padding: "2px 6px", borderRadius: 4 }}>bharatkshetra.saved-temple-ids.v1</code>). This information never leaves your browser and can be cleared at any time directly through the Saved Places interface or your browser settings.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>3. Correction Submissions</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        When you suggest a factual correction to a temple record, any provided contact email is stored securely solely for editorial follow-up and verification. Submitter contact details are permanently purged after 180 days unless legally mandated.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>4. Server Telemetry & Map Tiles</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        Standard web server logs record IP addresses, browser user agents, and requested URL endpoints for performance monitoring, error diagnostics, and rate limiting. Map interactions use self-hosted and open boundary data without commercial telemetry SDKs.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>5. Policy Updates & Contact</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        Any updates to this privacy policy will be posted on this page with a revised effective date. For questions regarding data practices, please reach us through the methodology feedback channels.
      </p>

      <div
        style={{
          borderTop: "1px solid var(--color-light-sandalwood)",
          marginTop: 48,
          paddingTop: 16,
          fontSize: 13,
          color: "var(--color-soft-stone)",
        }}
      >
        Effective Date: August 31, 2026. Bharat Kshetra Living Temple Atlas.
      </div>
    </div>
  );
}
