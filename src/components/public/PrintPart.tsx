"use client";

import { IconPrinter } from "@/components/icons";

/**
 * Print one part of the page, marked `data-part` (see globals.css), or with
 * no `part`, the whole page.
 */
export default function PrintPart({
  part,
  label,
  primary = false,
}: {
  part?: string;
  label: string;
  primary?: boolean;
}) {
  function print() {
    const root = document.documentElement;
    if (part) {
      root.dataset.printPart = part;
      const done = () => {
        delete root.dataset.printPart;
        window.removeEventListener("afterprint", done);
      };
      window.addEventListener("afterprint", done);
    }
    window.print();
  }
  return (
    <button
      type="button"
      className={(primary ? "btn-primary px-5 py-3 text-base" : "btn-ghost") + " print:hidden"}
      onClick={print}
    >
      <IconPrinter className="h-5 w-5" />
      {label}
    </button>
  );
}
