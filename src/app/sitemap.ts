import type { MetadataRoute } from "next";
import { LOCALES, languageAlternates, localePath } from "@/i18n/config";
import { CALC_CURRENCIES } from "@/lib/calculator";
import { ENGLISH_TOOL_PATHS } from "@/lib/public-tools";
import { GUIDES } from "@/content/guides";
import { siteUrl } from "@/lib/site";
import { readNeighboursMode } from "@/lib/neighbours";
import { donateUrl } from "@/lib/donate";

// Read at request time, so a self-hosted image picks up its own APP_URL.
export const dynamic = "force-dynamic";

type Freq = "hourly" | "weekly" | "monthly" | "yearly";

/** Pages that exist in every language, with hreflang links between them. */
const TRANSLATED: { path: string; priority: number; changeFrequency: Freq }[] =
  [
    { path: "/", priority: 1, changeFrequency: "monthly" },
    { path: "/calculator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/guide", priority: 0.8, changeFrequency: "monthly" },
    { path: "/who-can-receive", priority: 0.8, changeFrequency: "monthly" },
    { path: "/zakat-al-fitr", priority: 0.8, changeFrequency: "monthly" },
    { path: "/what-counts", priority: 0.8, changeFrequency: "monthly" },
    { path: "/missed-years", priority: 0.7, changeFrequency: "monthly" },
    { path: "/ask", priority: 0.7, changeFrequency: "monthly" },
    { path: "/worksheet", priority: 0.5, changeFrequency: "yearly" },
    { path: "/sources", priority: 0.6, changeFrequency: "yearly" },
    { path: "/poster", priority: 0.5, changeFrequency: "yearly" },
    { path: "/phone", priority: 0.6, changeFrequency: "yearly" },
    { path: "/my", priority: 0.8, changeFrequency: "monthly" },
    { path: "/give", priority: 0.7, changeFrequency: "yearly" },
    { path: "/ramadan", priority: 0.8, changeFrequency: "monthly" },
    { path: "/fasts", priority: 0.8, changeFrequency: "monthly" },
    { path: "/sadaqah", priority: 0.8, changeFrequency: "monthly" },
    { path: "/interest", priority: 0.8, changeFrequency: "monthly" },
    { path: "/shop", priority: 0.8, changeFrequency: "monthly" },
    { path: "/family", priority: 0.8, changeFrequency: "monthly" },
    { path: "/quiz", priority: 0.8, changeFrequency: "monthly" },
    { path: "/farm", priority: 0.8, changeFrequency: "monthly" },
    { path: "/debts", priority: 0.8, changeFrequency: "monthly" },
    { path: "/independence", priority: 0.5, changeFrequency: "yearly" },
    { path: "/nisab", priority: 0.8, changeFrequency: "hourly" },
    ...CALC_CURRENCIES.map((c) => ({
      path: `/nisab/${c.toLowerCase()}`,
      priority: 0.6,
      changeFrequency: "hourly" as const,
    })),
  ];

/** English-only pages. */
const ENGLISH: { path: string; priority: number; changeFrequency: Freq }[] = [
  ...ENGLISH_TOOL_PATHS.map((path) => ({
    path,
    priority: 0.8,
    changeFrequency: "monthly" as const,
  })),
  { path: "/guides", priority: 0.7, changeFrequency: "monthly" },
  ...GUIDES.map((g) => ({ path: g.path, priority: 0.7, changeFrequency: "monthly" as const })),
  { path: "/method", priority: 0.6, changeFrequency: "monthly" },
  { path: "/method/changes", priority: 0.4, changeFrequency: "monthly" },
  { path: "/mosque-kit", priority: 0.6, changeFrequency: "monthly" },
  { path: "/register", priority: 0.5, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const abs = (p: string) => new URL(p, base).toString();
  const out: MetadataRoute.Sitemap = [];
  // The page for gifts is there only once there is somewhere to give.
  const translated = donateUrl()
    ? [...TRANSLATED, { path: "/donate", priority: 0.4, changeFrequency: "yearly" as const }]
    : TRANSLATED;
  for (const page of translated) {
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(page.path)).map(([l, p]) => [
        l,
        abs(p),
      ]),
    );
    for (const locale of LOCALES) {
      out.push({
        url: abs(localePath(locale, page.path)),
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        alternates: { languages },
      });
    }
  }
  const english =
    readNeighboursMode(process.env.NEIGHBOURS) === "on"
      ? [
          ...ENGLISH,
          { path: "/neighbours", priority: 0.7, changeFrequency: "hourly" as const },
          { path: "/neighbours/for-mosques", priority: 0.5, changeFrequency: "yearly" as const },
        ]
      : ENGLISH;
  for (const page of english) {
    out.push({
      url: abs(page.path),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    });
  }
  return out;
}
