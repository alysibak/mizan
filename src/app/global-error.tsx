"use client";

import "./globals.css";
import { useEffect } from "react";
import { crashNote, sendCrash } from "@/lib/crash-report";

/** Last resort when the root layout itself fails. Keeps its own <html>. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    sendCrash(crashNote(`${error.name}: ${error.message}${error.digest ? ` [${error.digest}]` : ""}`));
  }, [error]);
  return (
    <html lang="en">
      <body>
        {/* The root layout failed, so none of its fonts or header: the name,
            the plain words, and the one thing to do. */}
        <main className="mx-auto max-w-6xl px-gutter pb-16 pt-6 md:px-10">
          <p className="font-serif text-[1.625rem] tracking-tight text-ink">Mizan</p>
          <div className="mt-9 max-w-xl">
            <h1 className="font-serif text-h1 text-ink">Mizan could not load</h1>
            <p className="mt-3 text-base leading-relaxed text-sage">Nothing you have saved has been lost. Please try again in a moment.</p>
            {error.digest ? (
              <p className="mt-3 text-sm text-sage">
                Reference: <span className="tabular-nums">{error.digest}</span>
              </p>
            ) : null}
            <div className="mt-8">
              <button type="button" className="btn-primary px-6" onClick={() => reset()}>
                Try again
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
