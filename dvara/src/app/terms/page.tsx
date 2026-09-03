export const metadata = {
  title: "Terms of Use — Dvara",
  description: "Terms and conditions for utilizing the Dvara living temple atlas and datasets.",
};

export default function TermsOfUsePage() {
  return (
    <main
      style={{
        maxWidth: 720,
        margin: "0 auto",
        padding: "80px 24px",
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
        Terms of Use
      </h1>
      <p style={{ color: "var(--color-soft-stone)", fontSize: 16, marginBottom: 32 }}>
        Guidelines for accessing, citing, and exploring the Dvara cultural atlas.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>1. Purpose & Scope</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        Dvara is a cultural and historical research atlas intended for educational, scholarly, and respectful pilgrimage planning. The catalog reflects governed research records and does not constitute a legal, theological, or statutory determination of temple ownership or ritual authority.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>2. Evidence & Accuracy</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        We strive for rigorous epigraphical and geographical accuracy. However, temple timings, festival dates, and road conditions are subject to local administrative changes. Visitors are encouraged to verify current darshan schedules directly with local devasthanams before travel.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>3. Intellectual Property & Citations</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        Historical texts, summaries, and structural categorizations authored by Dvara editors are protected by copyright. Factual historical inscriptions and public records cited herein remain under their respective source credits and academic citations. You are welcome to cite Dvara for research purposes with appropriate attribution.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>4. Responsible Use</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        Automated harvesting or scraping of Dvara datasets for commercial resale, deceptive devotional apps, or uncredited republication is strictly prohibited. For bulk research access or scholarly partnerships, please contact our research team.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 36 }}>5. Provisional Name Notice</h2>
      <p style={{ color: "var(--color-soft-stone)", lineHeight: 1.65 }}>
        &quot;Dvara&quot; is a working name used during active beta development. Formal trademark clearance and institutional licensing are governed under the project roadmap.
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
        Last Updated: August 31, 2026. Dvara Living Temple Atlas.
      </div>
    </main>
  );
}
