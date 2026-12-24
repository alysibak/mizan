import type { Metadata } from "next";
import Link from "next/link";
import { PAGE_ICONS } from "@/components/pageIcons";
import { readNeighboursMode } from "@/lib/neighbours";
import { IconChevron, IconQuestion } from "@/components/icons";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import PhoneLink from "@/components/public/PhoneLink";
import RamadanCountdown from "@/components/public/RamadanCountdown";
import ResumeCard from "@/components/public/ResumeCard";
import StartCard from "@/components/public/StartCard";
import WatchHow from "@/components/public/WatchHow";
import WelcomeBack from "@/components/public/WelcomeBack";
import { ReadyList } from "@/components/public/GetReady";
import { LOCALE_INFO, fmt, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { SITE_NAME, siteUrl } from "@/lib/site";

export function landingMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).landing;
  return {
    title: { absolute: m.metaTitle },
    description: m.metaDescription,
    alternates: { canonical: localePath(locale, "/"), languages: languageAlternates("/") },
    openGraph: {
      title: m.metaTitle,
      description: m.metaDescription,
      url: localePath(locale, "/"),
      locale: LOCALE_INFO[locale].og,
    },
  };
}

/**
 * The home page in one language. Static, so it never touches the database;
 * a signed-in visitor sees "My account" in the header.
 */
export default function LandingView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.landing;
  const intl = LOCALE_INFO[locale].intl;
  // Needs near you, once real partners are listed (English for now).
  const neighbours = locale === "en" && readNeighboursMode(process.env.NEIGHBOURS) === "on";
  // The main button opens the one-question-at-a-time guide: someone new is
  // asked one thing at a time instead of meeting every field at once. The
  // full calculator is a tap away in the Menu and from the guide.
  const guide = localePath(locale, "/guide");
  const others = [
    ...(neighbours ? ([["/neighbours", "Help a family near you", "neighbours"]] as const) : []),
    ["/who-can-receive", m.choose.who, "who"],
    ["/zakat-al-fitr", m.choose.fitr, "fitr"],
    ["/ask", m.choose.ask, "ask"],
  ] as const;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-porcelain">
      <SiteHeader locale={locale} />

      {/* The question, one door in, and what to have ready. Everything else is in the Menu. */}
      <main>
        {/* Someone coming back on a phone: their panel is followed straight
            by the other questions, with a section's space between, not the
            room left for what someone new reads. */}
        <section className="mx-auto grid max-w-6xl gap-x-20 gap-y-12 px-gutter pb-14 pt-9 md:px-10 md:pb-20 md:pt-16 lg:grid-cols-[minmax(0,1fr)_21rem] lg:pt-20 max-md:[html.returning_&]:pb-8">
          <div className="min-w-0">
            {/* The question people arrive with. */}
            <h1 className="landing-title animate-fade-up">{m.question}</h1>
            {/* Someone coming back: their answer, or the question they
                stopped at, instead of the door for someone new. */}
            <div className="returning-only mt-8 max-w-xl animate-fade-up">
              <WelcomeBack
                locale={locale}
                labels={{
                  ...m.back,
                  account: all.common.nav.yourLedger,
                  start: m.start.button,
                  clearConfirm: all.calc.clearConfirm,
                  change: all.guide.result.change,
                  yours: all.guide.result.yours,
                  none: all.guide.result.none,
                  stillToGive: all.calc.stillToGive,
                  allGiven: all.calc.allGiven,
                  questions: {
                    cash: all.guide.steps.cash.title,
                    bank: all.guide.steps.bank.title,
                    gold: all.guide.steps.gold.title,
                    jewellery: all.guide.steps.jewellery.title,
                    silver: all.guide.steps.silver.title,
                    more: all.guide.steps.more.title,
                    debts: all.guide.steps.debts.title,
                    nisab: all.guide.steps.nisab.title,
                  },
                }}
              />
            </div>
            {/* One door for someone new: Start, which opens with what to have
                ready and then one question at a time. Everything else waits. */}
            <div className="first-visit mt-5 animate-fade-up md:mt-6" style={{ animationDelay: "60ms" }}>
              <StartCard
                m={m.start}
                href={`${guide}?start`}
                watch={
                  // Thirty seconds of the guide playing itself, for someone who would rather watch than read.
                  <WatchHow
                    locale={locale}
                    intl={intl}
                    guideHref={`${guide}?start`}
                    labels={{
                      ...m.watch,
                      captions: m.watch.captions.map((line) => fmt(line, { next: all.guide.next, see: all.guide.seeResult })),
                      listen: all.common.listen,
                      stop: all.common.stopListening,
                      stage: {
                        have: all.guide.have.title,
                        kinds: [all.calc.fields.cash.label, all.calc.fields.bank.label, all.calc.fields.gold.label],
                        cash: all.guide.steps.cash.title,
                        bank: all.guide.steps.bank.title,
                        next: all.guide.next,
                        see: all.guide.seeResult,
                        yours: all.guide.result.yours,
                        dueHint: m.quick.dueHint,
                      },
                    }}
                  />
                }
              />
            </div>
          </div>

          {/* What to have ready (for someone new) and the other tools that
              remember something: gone altogether, with its share of the grid's
              gap, when someone coming back has nothing here to see. */}
          <div className="flex min-w-0 flex-col gap-12 lg:mt-3 [html.returning_&:not(:has(>:not(.first-visit)))]:hidden">
            {/* What the questions will ask about, to have near before starting. */}
            <section
              aria-labelledby="have-ready"
              className="first-visit animate-fade-up border-t border-mist pt-6"
              style={{ animationDelay: "120ms" }}
            >
              <h2 id="have-ready" className="text-label font-semibold text-sage">
                {all.guide.ready.title}
              </h2>
              <ReadyList items={all.guide.ready.items} className="mt-4" />
              <p className="mt-5 text-sm text-sage">{all.guide.ready.guess}</p>
            </section>
            {/* For someone coming back: the other tools that remember something. */}
            <ResumeCard
              locale={locale}
              labels={{
                title: all.common.resume.title,
                continue: all.common.resume.continue,
                stillToGive: all.calc.stillToGive,
                allGiven: all.calc.allGiven,
                missed: m.choose.missed,
                seeAll: all.my.seeAll,
                lines: all.my.lines,
                inEnglish: all.common.inEnglish,
              }}
            />
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-gutter pb-16 md:px-10 md:pb-24">
          {/* Other answers, as a quiet list, like the tools on Home. */}
          <section aria-labelledby="other-questions">
            <h2 id="other-questions" className="font-serif text-h2 text-ink">
              {m.start.other}
            </h2>
            <nav aria-label={m.chooseTitle} className="mt-3">
              <ul className="fit-grid fit-grid-4">
                {others.map(([path, label, icon]) => {
                  const Icon = PAGE_ICONS[icon] ?? IconQuestion;
                  return (
                    <li key={path} className="border-t border-mist">
                      <Link
                        href={localePath(locale, path)}
                        className="flex min-h-[56px] items-start gap-3 py-3.5 text-ink transition-colors hover:text-pine"
                      >
                        <Icon className="mt-px h-5 w-5 shrink-0 text-sage" />
                        <span className="text-label leading-snug">{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </section>
          {/* Two quiet lines: keep Mizan for next year, and when Ramadan comes. */}
          <div className="mt-8 grid items-start gap-x-20 gap-y-8 lg:mt-12 lg:grid-cols-2">
            {/* Next year starts from the home screen, not a search. */}
            <PhoneLink
              href={localePath(locale, "/phone")}
              label={all.phone.nav}
              body={all.phone.benefitsLine}
              className="border-y border-mist"
            />
            <RamadanCountdown
              m={all.ramadan}
              reminders={all.common.reminders}
              locale={locale}
              planLink={false}
              compact
              className="lg:pt-3"
            />
          </div>
        </div>
      </main>

      <SiteFooter locale={locale} path="/" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          url: new URL(localePath(locale, "/"), siteUrl()).toString(),
          inLanguage: locale,
          description: m.metaDescription,
        }}
      />
    </div>
  );
}

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="mt-4 divide-y divide-mist border-y border-mist">
      {items.map((f) => (
        <details key={f.q} className="group">
          <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">{f.q}</span>
            <IconChevron className="h-5 w-5 shrink-0 text-sage transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <p className="max-w-2xl pb-5 text-base leading-relaxed text-sage">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
