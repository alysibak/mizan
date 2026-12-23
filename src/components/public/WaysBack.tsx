"use client";

import Link from "next/link";
import { IconArrow } from "@/components/icons";
import { PAGE_ICONS } from "@/components/pageIcons";
import { useSignedIn } from "@/components/useSignedIn";

/** The pages most people come for, as lines of the register. */
const PLACES = [
  { href: "/guide", label: "Find out if I have to pay zakat", icon: "guide" },
  { href: "/who-can-receive", label: "Can I give zakat to…?", icon: "who" },
  { href: "/ask", label: "Ask a question", icon: "ask" },
] as const;

/**
 * The way on from a page that is missing or failed: one button, to the
 * account for someone signed in, else to the home page, and under it the
 * pages most people come for. The pages around it are the same for
 * everyone, so this reads the sign-in hint in the browser.
 */
export default function WaysBack({ back = false }: { back?: boolean }) {
  const signedIn = useSignedIn();
  return (
    <>
      <div className="mt-8">
        {signedIn ? (
          <Link href="/dashboard" className="btn-primary px-6">
            {back ? "Back to your balance" : "Go to your balance"}
          </Link>
        ) : (
          <Link href="/" className="btn-primary px-6">
            Go to the home page
          </Link>
        )}
      </div>
      <nav className="mt-12" aria-label="Pages most people come for">
        <ul className="border-t border-mist">
          {PLACES.map((place) => {
            const Icon = PAGE_ICONS[place.icon];
            return (
              <li key={place.href} className="border-b border-mist">
                <Link href={place.href} className="group flex min-h-[64px] items-center gap-4 py-3">
                  <Icon className="h-6 w-6 shrink-0 text-sage" />
                  <span className="flex-1 text-base font-semibold text-ink">{place.label}</span>
                  <IconArrow className="h-5 w-5 shrink-0 text-pine transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
