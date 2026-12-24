"use client";

import { useEffect } from "react";
import Link from "next/link";
import PlainHeader from "@/components/public/PlainHeader";
import { useSignedIn } from "@/components/useSignedIn";
import { crashNote, sendCrash } from "@/lib/crash-report";

/** Shown when a page fails to render. The digest matches the server log line. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const signedIn = useSignedIn();
  useEffect(() => {
    sendCrash(crashNote(`${error.name}: ${error.message}${error.digest ? ` [${error.digest}]` : ""}`));
  }, [error]);
  return (
    <div className="min-h-screen">
      <PlainHeader />
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-9 md:px-10 md:pt-16">
        <div className="max-w-xl">
          <h1 className="font-serif text-h1 text-ink sm:text-h1-lg">This page could not be shown</h1>
          <p className="mt-3 text-base leading-relaxed text-sage">
            Nothing you saved has been lost. Try again; if it keeps happening, check your connection or come back in a
            few minutes.
          </p>
          {error.digest ? (
            <p className="mt-3 text-sm text-sage">
              Reference: <span className="tabular-nums">{error.digest}</span>
            </p>
          ) : null}
          {/* One button: try again. The way out sits quietly beside it, to the
              account for someone signed in, else to the home page. */}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="button" className="btn-primary px-6" onClick={() => reset()}>
              Try again
            </button>
            <Link
              href={signedIn ? "/dashboard" : "/"}
              className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
            >
              {signedIn ? "Back to your balance" : "Go to the home page"}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
