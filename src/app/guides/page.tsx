import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { IconArrow } from "@/components/icons";
import { GUIDES } from "@/content/guides";

export const metadata: Metadata = {
  title: "Zakat guides: gold, savings, shares, crypto, pensions, property",
  description:
    "Plain answers to the zakat questions people ask most: what counts, how to value it, and where the schools of fiqh differ.",
  alternates: { canonical: "/guides" },
};

export default function GuidesIndex() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      {/* One column, set at the start of the header's frame, as on every public page. */}
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-6 md:px-10 md:pt-10">
        <div className="max-w-3xl">
          <header className="max-w-2xl">
            <p className="eyebrow">Guides</p>
            <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">Zakat on what you own</h1>
            <p className="mt-3 text-base leading-relaxed text-sage">
              What counts, how to value it on your zakat day, and where the schools differ. Each guide ends where the
              numbers are: the calculator.
            </p>
          </header>
          {/* The guides as lines of the register: the title, what it answers, an arrow. */}
          <ul className="mt-8 border-t border-mist">
            {GUIDES.map((g) => (
              <li key={g.slug} className="border-b border-mist">
                <Link href={g.path} className="group flex min-h-[64px] items-center gap-4 py-4">
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold leading-snug text-ink">{g.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-sage">{g.metaDescription}</span>
                  </span>
                  <IconArrow className="h-5 w-5 shrink-0 text-pine transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
