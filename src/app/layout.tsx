import type { Metadata, Viewport } from "next";
import { Newsreader, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import PwaSetup from "@/components/PwaSetup";
import Analytics from "@/components/Analytics";
import CrashReporter from "@/components/CrashReporter";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, siteUrl } from "@/lib/site";
import { RETURNING_SCRIPT } from "@/lib/guide-state";

// The two Latin faces, preloaded: Newsreader for headings and every figure
// (its figures are lining and tabular, with a real tnum feature, and its
// optical size runs to 72 for the big ones), Source Sans 3 for text and
// controls. Each script's own faces load with its pages (LanguageFrame).
const newsreader = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: `${SITE_NAME}: zakat calculator and ledger`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "zakat calculator",
    "zakat",
    "nisab",
    "hawl",
    "sadaqah",
    "Islamic finance",
    "zakat al-fitr",
    "gold nisab",
    "silver nisab",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: "/",
    locale: "en",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/icon.svg",
    apple: { url: "/icons/apple-touch-icon.png", sizes: "180x180" },
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Mizan" },
  formatDetection: { telephone: false },
};

/** Larger text, if this browser chose it (see TextSizeToggle). */
const TEXT_SIZE_SCRIPT = `try{if(localStorage.getItem("mizan-text-size")==="large")document.documentElement.classList.add("text-large")}catch(e){}`;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F3EC" },
    { media: "(prefers-color-scheme: dark)", color: "#0D1512" },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // The text-size choice, and whether this is someone coming back (see
    // lib/guide-state), are applied before the first paint, so the classes
    // on <html> can differ from the server's.
    <html
      lang="en"
      className={`${newsreader.variable} ${sourceSans.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: RETURNING_SCRIPT }} />
      </head>
      <body>
        {children}
        <PwaSetup />
        <Analytics />
        <CrashReporter />
      </body>
    </html>
  );
}
