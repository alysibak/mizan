import Link from "next/link";
import { notFound } from "next/navigation";
import ToolPage, { toolMetadata } from "@/components/public/ToolPage";
import { IconArrow } from "@/components/icons";
import { GUIDES, guideBySlug } from "@/content/guides";

// Only the guides that exist; anything else 404s without rendering.
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props) {
  const guide = guideBySlug((await params).slug);
  return guide ? toolMetadata(guide) : {};
}

export default async function GuidePage({ params }: Props) {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();
  const others = GUIDES.filter((g) => g.slug !== guide.slug);
  return (
    <ToolPage
      copy={guide}
      after={
        // The other guides, as lines of the register in two columns.
        <nav className="mt-12" aria-labelledby="more-guides">
          <h2 id="more-guides" className="font-serif text-h2 text-ink">
            More guides
          </h2>
          <ul className="mt-3 grid border-t border-mist sm:grid-cols-2 sm:gap-x-8">
            {others.map((g) => (
              <li key={g.slug} className="border-b border-mist">
                <Link href={g.path} className="group flex min-h-[56px] items-center gap-4 py-3">
                  <span className="flex-1 text-base font-semibold leading-snug text-ink">{g.short}</span>
                  <IconArrow className="h-5 w-5 shrink-0 text-pine transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      }
    >
      {/* Where the guide leads: the sum itself, one button between hairlines. */}
      <div className="flex flex-col items-start gap-4 border-y border-mist py-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-base text-sage">
          Work out what you owe with today’s gold and silver prices. Free, no account, and nothing leaves your browser.
        </p>
        <Link href="/calculator" className="btn-primary shrink-0 px-6">
          Calculate your zakat
        </Link>
      </div>
    </ToolPage>
  );
}
