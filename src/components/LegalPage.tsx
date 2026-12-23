import AboutFrame from "@/components/AboutFrame";

/** A link in the running text of the privacy policy and terms. */
export const LEGAL_LINK = "text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine";

/** Shared frame for the privacy policy and terms: the title, the date, and the sections in reading size. */
export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <AboutFrame>
      <h1 className="font-serif text-h1 text-ink sm:text-h1-lg">{title}</h1>
      <p className="mt-2 text-sm text-sage">Last updated {updated}</p>
      <div className="mt-8 space-y-10 text-base leading-relaxed text-sage">{children}</div>
    </AboutFrame>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-serif text-h2 text-ink">{title}</h2>
      {children}
    </section>
  );
}
