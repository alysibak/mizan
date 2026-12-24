import Link from "next/link";

/**
 * The top bar's name alone, where the full header cannot be drawn: a page
 * that failed, or the page shown with no connection. It sits where the
 * name sits on every other page.
 */
export default function PlainHeader() {
  return (
    <header className="border-b border-mist print:hidden">
      <div className="mx-auto flex max-w-6xl items-center px-gutter py-2 md:px-10 md:py-3">
        <Link href="/" className="inline-flex min-h-[44px] items-center font-serif text-[1.625rem] tracking-tight text-ink">
          Mizan
        </Link>
      </div>
    </header>
  );
}
