import type { Metadata, Viewport } from "next";
import { Manrope, Tiro_Telugu } from "next/font/google";
import * as ReactDOM from "react-dom";
import "./globals.css";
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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFAF3",
};

export const metadata: Metadata = {
  title: {
    default: "Bharat Kshetra — The Living Temple Atlas",
    template: "%s | Bharat Kshetra",
  },
  description:
    "Explore sacred places through geography, history, living ritual, and practical visit information. Pan-India living temple atlas.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://bharatkshetra.org"
  ),
  openGraph: {
    title: "Bharat Kshetra — The Living Temple Atlas",
    description:
      "Explore sacred places through geography, history, living ritual, and practical visit information.",
    siteName: "Bharat Kshetra",
    locale: "en_IN",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Static-compatible root layout (no cookies() call so ISR revalidate works across public routes).
  // Fonts are self-hosted via next/font/google; preconnect to vector basemap tiles instead.
  ReactDOM.preconnect("https://tiles.openfreemap.org", { crossOrigin: "" } as any);
  if (process.env.NEXT_PUBLIC_BASEMAP_STYLE) {
    ReactDOM.preload(process.env.NEXT_PUBLIC_BASEMAP_STYLE, {
      as: "fetch",
      crossOrigin: "anonymous",
    } as any);
  }
  return (
    <html
      lang="en"
      className={`h-full antialiased ${manrope.variable} ${tiroTelugu.variable}`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#main" className="skip-link">
          Skip to atlas
        </a>
        <Providers>
          <PublicLayoutWrapper>
            {children}
          </PublicLayoutWrapper>
        </Providers>
      </body>
    </html>
  );
}
