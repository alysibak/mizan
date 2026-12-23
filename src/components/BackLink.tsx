import Link from "next/link";

/** A chevron pointing back the way the language reads. */
export function BackChevron({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className + " shrink-0 rtl:-scale-x-100"}
    >
      <path d="M14.5 6 8.5 12l6 6" />
    </svg>
  );
}

/**
 * The way back from a page of its own to the place it belongs to, named by
 * that place: "What you own", "What you gave".
 */
export default function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="-ms-1 inline-flex min-h-[44px] items-center gap-1 pe-2 text-label font-semibold text-pine hover:text-ink"
    >
      <BackChevron />
      {children}
    </Link>
  );
}
