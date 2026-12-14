import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "@fontsource/hind-guntur/400.css";
import "@fontsource/hind-guntur/500.css";
import "@fontsource/hind-guntur/600.css";
import "@fontsource/tiro-telugu/400.css";
import "@fontsource/tiro-telugu/400-italic.css";
import * as ReactDOM from "react-dom";
import "./globals.css";
import "./explore.css";
import { Providers } from "@/components/Providers";
import { PublicLayoutWrapper } from "@/components/PublicLayoutWrapper";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F6F0E4",
};

export const metadata: Metadata = {
  title: {
    default: "Bharat Kshetra — The Living Temple Atlas",
    template: "%s | Bharat Kshetra",
  },
  description:
    "Explore sacred places through geography, history, living ritual, and practical visit information. Pan-India living temple atlas.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://bharatkshetra.org",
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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jar = await cookies();
  const locale =
    (jar.get("bharatkshetra.locale") ?? jar.get("dvara.locale"))?.value === "te"
      ? "te"
      : "en";
  ReactDOM.preconnect("https://tiles.openfreemap.org", { crossOrigin: "" });
  if (process.env.NEXT_PUBLIC_BASEMAP_STYLE) {
    ReactDOM.preload(process.env.NEXT_PUBLIC_BASEMAP_STYLE, {
      as: "fetch",
      crossOrigin: "anonymous",
    });
  }
  return (
    <html
      lang={locale}
      className="h-full antialiased"
      style={
        {
          "--font-ui": '"Hind Guntur"',
          "--font-telugu": '"Tiro Telugu"',
        } as React.CSSProperties
      }
    >
      <body className="min-h-full flex flex-col">
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        <Providers locale={locale}>
          <PublicLayoutWrapper>{children}</PublicLayoutWrapper>
        </Providers>
      </body>
    </html>
  );
}
