"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  IconBalance,
  IconLedger,
  IconYear,
  IconGiving,
  IconSettings,
  IconSignOut,
  IconUsers,
} from "./icons";
import { signOut } from "./SignOutButton";
import SiteMenu, { type MenuProps } from "./SiteMenu";
import { useAppText } from "./AppText";
import { localePath } from "@/i18n/config";

/** The account's four places, in the sidebar and the phone's tab bar. */
export const PLACES = [
  { href: "/dashboard", word: "home", Icon: IconBalance, match: ["/dashboard"] },
  { href: "/assets", word: "assets", Icon: IconLedger, match: ["/assets", "/tools/forgive"] },
  {
    href: "/year",
    word: "zakat",
    Icon: IconYear,
    match: ["/year", "/zakat", "/statement", "/tools/reckoning-night", "/tools/forgotten", "/tools/envelopes"],
  },
  { href: "/giving", word: "give", Icon: IconGiving, match: ["/giving"] },
] as const;

export default function Nav({
  name,
  isAdmin = false,
  menu,
}: {
  name: string;
  isAdmin?: boolean;
  menu: MenuProps;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, t } = useAppText();

  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-e border-mist bg-paper/80 px-3 py-6 md:flex">
      <div className="mb-10 px-3">
        {/* The logo leads to all of Mizan, not only the account. */}
        <Link
          href={localePath(locale, "/")}
          className="inline-flex min-h-[44px] items-center font-serif text-2xl tracking-tight text-ink"
        >
          Mizan
        </Link>
        <p className="mt-1 text-xs text-sage">{name}</p>
      </div>

      <nav className="flex flex-col gap-0.5">
        {PLACES.map(({ href, word, Icon, match }) => {
          const active = match.some((m) => pathname.startsWith(m));
          return (
            <Link
              key={href}
              href={href}
              className={
                "flex items-center gap-3 border-s-2 px-3 py-2.5 text-sm transition " +
                (active
                  ? "border-pine bg-pine/5 font-medium text-pine"
                  : "border-transparent text-sage hover:border-mist hover:text-ink")
              }
            >
              <Icon className="h-5 w-5" />
              {t.nav[word]}
            </Link>
          );
        })}
        {isAdmin && (
          <Link
            href="/admin/users"
            className={
              "flex items-center gap-3 border-s-2 px-3 py-2.5 text-sm transition " +
              (pathname.startsWith("/admin")
                ? "border-pine bg-pine/5 font-medium text-pine"
                : "border-transparent text-sage hover:border-mist hover:text-ink")
            }
          >
            <IconUsers className="h-5 w-5" />
            {t.nav.visitors}
          </Link>
        )}
      </nav>

      {/* Everything outside the ledger: Zakat al-Fitr, missed years, questions… */}
      <div className="mt-6 px-3">
        <SiteMenu {...menu} />
      </div>

      <div className="mt-auto space-y-0.5 border-t border-mist pt-4">
        <Link
          href="/settings"
          className={
            "flex items-center gap-3 border-s-2 px-3 py-2.5 text-sm transition " +
            (pathname.startsWith("/settings")
              ? "border-pine bg-pine/5 font-medium text-pine"
              : "border-transparent text-sage hover:text-ink")
          }
        >
          <IconSettings className="h-5 w-5" />
          {t.nav.settings}
        </Link>
        <Link
          href="/method"
          className="flex min-h-[44px] items-center border-s-2 border-transparent px-3 text-sm text-sage hover:text-ink"
        >
          {t.nav.howItWorks}
        </Link>
        <Link
          href="/privacy"
          className="flex min-h-[44px] items-center border-s-2 border-transparent px-3 text-sm text-sage hover:text-ink"
        >
          {t.nav.privacy}
        </Link>
        <button
          type="button"
          onClick={() => void signOut(router, locale, t)}
          className="flex w-full items-center gap-3 border-s-2 border-transparent px-3 py-2.5 text-start text-sm text-sage transition hover:text-danger"
        >
          <IconSignOut className="h-5 w-5 rtl:-scale-x-100" />
          {t.nav.signOut}
        </button>
      </div>
    </aside>
  );
}
