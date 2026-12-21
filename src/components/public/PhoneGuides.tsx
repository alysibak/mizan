import { HomeScreenPicture, StepPicture, type PictureProps, type Pictured } from "@/components/public/PhonePictures";
import { GUIDES, type Guide } from "@/lib/device";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

// Each browser's steps, all on the page and each shown only when <html>
// names its browser: lib/device's BROWSER_SCRIPT names the visitor's own
// before the first paint, and the row of browser names in PhoneInstall
// names another. Without scripts, PhoneView shows them all.
const SHOWN: Record<Guide, string> = {
  safari: "[html[data-phone-guide=safari]_&]:block",
  "ios-chrome": "[html[data-phone-guide=ios-chrome]_&]:block",
  chrome: "[html[data-phone-guide=chrome]_&]:block",
  samsung: "[html[data-phone-guide=samsung]_&]:block",
  edge: "[html[data-phone-guide=edge]_&]:block",
  firefox: "[html[data-phone-guide=firefox]_&]:block",
  computer: "[html[data-phone-guide=computer]_&]:block",
};

/** The steps with a picture each: a big number, the phone at that step, and what to tap. */
function PictureSteps({
  texts,
  browser,
  pictures,
  className = "flex",
}: {
  texts: string[];
  browser: Pictured;
  pictures: PictureProps;
  className?: string;
}) {
  return (
    <ol className={"mt-6 flex-wrap justify-center gap-x-4 gap-y-8 " + className}>
      {texts.map((text, i) => (
        <li key={i} className="flex w-[calc(50%-0.5rem)] max-w-[13rem] flex-col items-center text-center sm:w-48">
          <span
            aria-hidden
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-pine font-serif text-3xl font-semibold text-porcelain nums"
          >
            {i + 1}
          </span>
          <div className="mt-3 w-full">
            <StepPicture browser={browser} step={i} {...pictures} />
          </div>
          <p className="mt-3 text-base leading-snug text-ink">{text}</p>
        </li>
      ))}
    </ol>
  );
}

/** Numbered steps in words alone, for the browsers without pictures. */
function TextSteps({ texts }: { texts: string[] }) {
  return (
    <ol className="mt-6 space-y-3">
      {texts.map((text, i) => (
        <li key={i} className="card flex items-start gap-4 p-4 sm:p-5">
          <span
            aria-hidden
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pine font-serif text-xl font-semibold text-porcelain nums"
          >
            {i + 1}
          </span>
          <p className="pt-1.5 text-lg leading-snug text-ink">{text}</p>
        </li>
      ))}
    </ol>
  );
}

/**
 * How to add Mizan to the home screen in each browser people use: drawn,
 * step by step, for Safari, Chrome (iPhone and Android), Samsung Internet
 * and Edge; in words for Firefox and a computer.
 */
export default function PhoneGuides({ m, locale }: { m: Messages["phone"]; locale: Locale }) {
  // The menus are drawn in the page's language, laid out as a phone set to
  // it would lay them out; Urdu and Bengali pictures keep English words, as
  // their phones mostly are, so they stay left to right.
  const pictures: PictureProps = { labels: m.labels, shot: `/phone/home-${locale}.webp`, rtl: locale === "ar" };
  const note = "mt-5 text-base leading-relaxed text-sage";
  return (
    <>
      {GUIDES.map((guide) => (
        <section
          key={guide}
          data-guide={guide}
          aria-labelledby={`guide-${guide}`}
          className={"mt-10 hidden scroll-mt-24 " + SHOWN[guide]}
        >
          <h2 id={`guide-${guide}`} className="text-2xl font-bold text-pine sm:text-3xl">
            {m.browsers[guide]}
          </h2>
          {guide === "safari" ? (
            <>
              {/* Safari 26 and later keep Share behind •••; before, it sat in the bar. */}
              <PictureSteps
                texts={m.steps.safari}
                browser="safari"
                pictures={pictures}
                className="flex [html[data-phone-safari=bar]_&]:hidden"
              />
              <PictureSteps
                texts={m.steps.safariBar}
                browser="safariBar"
                pictures={pictures}
                className="hidden [html[data-phone-safari=bar]_&]:flex"
              />
              <p className={note}>{m.safariNote}</p>
            </>
          ) : guide === "firefox" || guide === "computer" ? (
            <TextSteps texts={m.steps[guide]} />
          ) : (
            <PictureSteps texts={m.steps[guide]} browser={guide} pictures={pictures} />
          )}
          {guide === "computer" ? (
            <p className={note}>{m.computerNote}</p>
          ) : (
            <div className="mt-8 flex items-center gap-4 border border-pine/30 bg-pine/5 p-4">
              <HomeScreenPicture
                kind={guide === "safari" || guide === "ios-chrome" ? "iphone" : "android"}
                className="w-14 shrink-0"
              />
              <p className="text-lg leading-snug text-ink">{m.done}</p>
            </div>
          )}
        </section>
      ))}
    </>
  );
}
