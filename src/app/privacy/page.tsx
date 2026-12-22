export const metadata = {
  title: "Privacy Policy — Bharat Kshetra",
  description:
    "Privacy policy and data governance practices for Bharat Kshetra living temple atlas.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto min-h-screen max-w-[680px] bg-canvas px-5 py-8 sm:py-14 font-sans text-body-lg text-text-primary">
      <h1 className="font-display text-display font-normal mb-2">
        Privacy Policy
      </h1>
      <p className="text-lead text-text-muted mb-8">
        How Bharat Kshetra handles visitor information, telemetry, and local
        storage.
      </p>

      <h2 className="text-xl font-semibold mt-9 mb-2">
        1. No User Tracking or Accounts
      </h2>
      <p className="text-text-muted leading-relaxed">
        Bharat Kshetra is a public cultural atlas. Public exploration does not
        require creating an account, logging in, or sharing personal identity.
        We do not sell user data, utilize behavioral ad trackers, or deploy
        commercial tracking pixels.
      </p>

      <h2 className="text-xl font-semibold mt-9 mb-2">
        2. Local Device Storage
      </h2>
      <p className="text-text-muted leading-relaxed">
        When you bookmark or save temples for visit planning, these preferences
        are stored locally on your device using browser{" "}
        <code className="bg-surface-alt px-1.5 py-0.5 rounded-[4px] text-text-primary">
          localStorage
        </code>{" "}
        (
        <code className="bg-surface-alt px-1.5 py-0.5 rounded-[4px] text-text-primary">
          bharatkshetra.saved-temple-ids.v1
        </code>
        ). This information never leaves your browser and can be cleared at any
        time directly through the Saved Places interface or your browser
        settings.
      </p>

      <h2 className="text-xl font-semibold mt-9 mb-2">
        3. Correction Submissions
      </h2>
      <p className="text-text-muted leading-relaxed">
        When you suggest a factual correction to a temple record, any provided
        contact email is stored securely solely for editorial follow-up and
        verification. Submitter contact details are permanently purged after 180
        days unless legally mandated.
      </p>

      <h2 className="text-xl font-semibold mt-9 mb-2">
        4. Server Telemetry &amp; Map Tiles
      </h2>
      <p className="text-text-muted leading-relaxed">
        Standard web server logs record IP addresses, browser user agents, and
        requested URL endpoints for performance monitoring, error diagnostics,
        and rate limiting. Map interactions use self-hosted and open boundary
        data without commercial telemetry SDKs.
      </p>

      <h2 className="text-xl font-semibold mt-9 mb-2">
        5. Policy Updates &amp; Contact
      </h2>
      <p className="text-text-muted leading-relaxed">
        Any updates to this privacy policy will be posted on this page with a
        revised effective date. For questions regarding data practices, please
        reach us through the methodology feedback channels.
      </p>

      <div className="border-t border-border mt-12 pt-4 text-small text-text-muted">
        Effective Date: August 31, 2026. Bharat Kshetra Living Temple Atlas.
      </div>
    </div>
  );
}
