import localFont from "next/font/local";

/**
 * Gulzar, the Nastaliq face Urdu is read in. At the same font size its
 * letters stand about 15% smaller than Latin ones, so "مینو" beside "Menu"
 * read a size too small. Served from here rather than from Google Fonts so
 * that `size-adjust` can scale Gulzar's own glyphs: Latin letters and figures
 * on an Urdu page stay in Source Sans at their size, and every Urdu screen,
 * public or signed in, is fixed at once. Only Arabic script is drawn with it
 * (the unicode-range), and only on pages that need it (never preloaded).
 *
 * The file is Google Fonts' Arabic subset of Gulzar 1.000, under the SIL Open
 * Font License (OFL.txt, beside it).
 */
export const gulzar = localFont({
  src: "./gulzar/Gulzar-Regular-arabic.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-gulzar",
  display: "swap",
  preload: false,
  // The subset has no Latin letters to measure a fallback face from.
  adjustFontFallback: false,
  declarations: [
    { prop: "size-adjust", value: "118%" },
    {
      prop: "unicode-range",
      value:
        "U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC",
    },
  ],
});
