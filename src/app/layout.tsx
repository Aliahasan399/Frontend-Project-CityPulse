import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  Instrument_Sans,
  Noto_Sans_Bengali,
} from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { THEME_BOOTSTRAP_SCRIPT } from "@/lib/theme";
import { SITE_ORIGIN, withBasePath } from "@/lib/deployment";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

const bengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CityPulse — Understand Your City. Move Smarter.",
    template: "%s · CityPulse",
  },
  description:
    "CityPulse is a frontend-first urban mobility and public intelligence platform for Dhaka: weather, air quality, transit reference, traffic, journeys, alerts, nearby services, and analytics.",
  applicationName: "CityPulse",
  metadataBase: new URL(SITE_ORIGIN),
  alternates: { canonical: "./" },
  authors: [{ name: "Ali Ahasan" }],
  keywords: [
    "CityPulse",
    "Dhaka",
    "urban mobility",
    "air quality",
    "public transport",
    "Next.js",
    "MapLibre",
  ],
  manifest: withBasePath("/manifest.webmanifest"),
  icons: {
    icon: [
      { url: withBasePath("/favicon.svg"), type: "image/svg+xml" },
      { url: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: withBasePath("/icons/icon-192.png"), sizes: "192x192" }],
  },
  openGraph: {
    url: "./",
    title: "CityPulse — Understand Your City. Move Smarter.",
    description:
      "A city companion for Dhaka: air, weather, transport, journeys, and public data — with clear labels for what is live and what is simulated.",
    siteName: "CityPulse",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "CityPulse — Understand Your City. Move Smarter.",
    description: "Urban mobility and public intelligence for Dhaka.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#071213" },
    { media: "(prefers-color-scheme: light)", color: "#f2efe7" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${bricolage.variable} ${instrument.variable} ${bengali.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
