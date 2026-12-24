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

/** One line of the sidebar: where you are reads in pine, on a faint pine ground. */
function place(active: boolean) {
  return (
    "flex min-h-[44px] items-center gap-3 rounded-control px-3 text-label transition-colors " +
    (active ? "bg-pine/[0.08] font-semibold text-pine" : "font-medium text-sage hover:bg-mist/50 hover:text-ink")
  );
}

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
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-e border-mist bg-paper px-3 pb-5 pt-7 md:flex">
      <div className="mb-8 px-3">
        {/* Signed in, the logo is the account's home; all of Mizan is in the Menu. */}
        {/* The name is Latin in every language: marked English, so Arabic's
            larger display type passes over it (see latin-words). */}
        <Link href="/dashboard" lang="en" className="in-english inline-flex min-h-[44px] items-center">
          <span className="nums font-serif text-[1.625rem] font-medium tracking-[-0.01em] text-ink">Mizan</span>
        </Link>
        <p className="truncate text-sm text-sage">{name}</p>
      </div>

      <nav className="flex flex-col gap-1">
        {PLACES.map(({ href, word, Icon, match }) => {
          const active = match.some((m) => pathname.startsWith(m));
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={place(active)}>
              <Icon className="h-5 w-5 shrink-0" />
              {t.nav[word]}
            </Link>
          );
        })}
        {isAdmin && (
          <Link
            href="/admin/users"
            aria-current={pathname.startsWith("/admin") ? "page" : undefined}
            className={place(pathname.startsWith("/admin"))}
          >
            <IconUsers className="h-5 w-5 shrink-0" />
            {t.nav.visitors}
          </Link>
        )}
        {/* Everything outside the ledger: Zakat al-Fitr, missed years, questions… */}
        <SiteMenu {...menu} look="row" />
      </nav>

      <div className="mt-auto flex flex-col gap-1 border-t border-mist pt-4">
        <Link
          href="/settings"
          aria-current={pathname.startsWith("/settings") ? "page" : undefined}
          className={place(pathname.startsWith("/settings"))}
        >
          <IconSettings className="h-5 w-5 shrink-0" />
          {t.nav.settings}
        </Link>
        <button
          type="button"
          onClick={() => void signOut(router, locale, t)}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-control px-3 text-start text-label font-medium text-sage transition-colors hover:bg-mist/50 hover:text-danger"
        >
          <IconSignOut className="h-5 w-5 shrink-0 rtl:-scale-x-100" />
          {t.nav.signOut}
        </button>
        <div className="mt-2 flex flex-wrap gap-x-4 px-3 text-sm">
          <Link href="/method" className="inline-flex min-h-[44px] items-center text-sage hover:text-ink">
            {t.nav.howItWorks}
          </Link>
          <Link href="/privacy" className="inline-flex min-h-[44px] items-center text-sage hover:text-ink">
            {t.nav.privacy}
          </Link>
        </div>
      </div>
    </aside>
  );
}
