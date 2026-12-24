import type { Metadata } from "next";
import PlainHeader from "@/components/public/PlainHeader";

export const metadata: Metadata = { title: "Offline", robots: { index: false } };

/**
 * Shown by the service worker when a page cannot load, at the address that
 * was asked for. Static on purpose: it is cached at install time, must never
 * carry anyone's figures, and reads the same whether or not someone is
 * signed in.
 */
export default function OfflinePage() {
  return (
    <div className="min-h-screen">
      <PlainHeader />
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-9 md:px-10 md:pt-16">
        <div className="max-w-xl">
          <h1 className="font-serif text-h1 text-ink sm:text-h1-lg">You are offline</h1>
          <p className="mt-3 text-base leading-relaxed text-sage">
            This page needs a connection to open. Nothing you saved is lost: reconnect, then try again.
          </p>
          {/* A plain link to this same address on purpose: a full page load is
              the retry, of the page that was asked for. */}
          <div className="mt-8">
            <a href="" className="btn-primary px-6">
              Try again
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
