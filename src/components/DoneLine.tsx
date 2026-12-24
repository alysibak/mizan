"use client";

import { useEffect, useState, type ReactNode } from "react";
import { IconTick } from "@/components/icons";

/**
 * What just happened, in one quiet line at the top of the page it brought
 * you back to: "Added “Savings”", "Saved", "4 figures up to date". The line
 * arrives with the page, so a screen reader would not hear it as news: the
 * same words are put in a live region a moment after the page has opened.
 */
export default function DoneLine({ text, children }: { text: string; children?: ReactNode }) {
  const [said, setSaid] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => setSaid(text), 500);
    return () => window.clearTimeout(id);
  }, [text]);
  return (
    <div className="mb-6">
      <p aria-hidden className="flex items-start gap-2 text-label font-semibold text-ink">
        <IconTick className="mt-px h-5 w-5 shrink-0 text-gain" />
        <span className="min-w-0">{text}</span>
      </p>
      {/* A detail, read in its place: "What you own $28,300 → $29,500". */}
      {children}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
