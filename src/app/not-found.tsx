import SiteHeader from "@/components/SiteHeader";
import WaysBack from "@/components/public/WaysBack";

/**
 * Any address Mizan does not have. The same page for everyone: the way on
 * below it is the account for someone signed in, else the home page.
 */
export default function NotFound() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-9 md:px-10 md:pt-16">
        <div className="max-w-xl">
          <h1 className="font-serif text-h1 text-ink sm:text-h1-lg">Nothing on this page</h1>
          <p className="mt-3 text-base leading-relaxed text-sage">
            The address may be mistyped, or the page has moved. Nothing you have saved has changed.
          </p>
          <WaysBack />
        </div>
      </main>
    </div>
  );
}
