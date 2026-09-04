import type { Metadata } from "next";
import { Manrope, Tiro_Telugu } from "next/font/google";
import * as ReactDOM from "react-dom";
import "./globals.css";
import "./atlas.css";
import { Providers } from "@/components/Providers";
import { PublicLayoutWrapper } from "@/components/PublicLayoutWrapper";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-tabular",
  display: "swap",
});

const tiroTelugu = Tiro_Telugu({
  subsets: ["telugu"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-telugu",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Dvara — The living temple atlas",
    template: "%s | Dvara",
  },
  description:
    "Explore sacred places through geography, history, living ritual, and practical visit information. Andhra Pradesh temple atlas.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://dvara.org"
  ),
  openGraph: {
    title: "Dvara — The living temple atlas",
    description:
      "Explore sacred places through geography, history, living ritual, and practical visit information.",
    siteName: "Dvara",
    locale: "en_IN",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let locale: "en" | "te" = "en";
  try {
    const { cookies } = await import("next/headers");
    const store = await (cookies as any)();
    const v = store.get("dvara.locale")?.value;
    if (v === "te" || v === "en") locale = v;
  } catch {
    // outside request scope (build) — keep en
  }
  // rendering-resource-hints: preconnect fonts & preload basemap style
  ReactDOM.preconnect("https://fonts.googleapis.com");
  ReactDOM.preconnect("https://fonts.gstatic.com", { crossOrigin: "" } as any);
  if (process.env.NEXT_PUBLIC_BASEMAP_STYLE) {
    ReactDOM.preload(process.env.NEXT_PUBLIC_BASEMAP_STYLE, {
      as: "fetch",
      crossOrigin: "anonymous",
    } as any);
  }
  return (
    <html
      lang={locale}
      className={`h-full antialiased ${manrope.variable} ${tiroTelugu.variable}`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#main" className="skip-link">
          Skip to atlas
        </a>
        <div id="main" tabIndex={-1} className="outline-none" />
        <Providers>
          <PublicLayoutWrapper>{children}</PublicLayoutWrapper>
        </Providers>
      </body>
    </html>
  );
}