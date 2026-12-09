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

const LINKS = [
  { href: "/dashboard", label: "Home", Icon: IconBalance, match: ["/dashboard"] },
  { href: "/assets", label: "What I own", Icon: IconLedger, match: ["/assets", "/tools/forgive"] },
  {
    href: "/year",
    label: "Zakat",
    Icon: IconYear,
    match: ["/year", "/zakat", "/statement", "/tools/reckoning-night", "/tools/forgotten", "/tools/envelopes"],
  },
  { href: "/giving", label: "Give", Icon: IconGiving, match: ["/giving"] },
];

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

  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-mist bg-paper/80 px-3 py-6 md:flex">
      <div className="mb-10 px-3">
        {/* Signed in, the logo is the account's home; all of Mizan is in the Menu. */}
        <Link href="/dashboard" className="inline-flex min-h-[44px] items-center font-serif text-2xl tracking-tight text-ink">
          Mizan
        </Link>
        <p className="mt-1 text-xs text-sage">{name}</p>
      </div>

      <nav className="flex flex-col gap-0.5">
        {LINKS.map(({ href, label, Icon, match }) => {
          const active = match.some((m) => pathname.startsWith(m));
          return (
            <Link
              key={href}
              href={href}
              className={
                "flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm transition " +
                (active
                  ? "border-pine bg-pine/5 font-medium text-pine"
                  : "border-transparent text-sage hover:border-mist hover:text-ink")
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
        {isAdmin && (
          <Link
            href="/admin/users"
            className={
              "flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm transition " +
              (pathname.startsWith("/admin")
                ? "border-pine bg-pine/5 font-medium text-pine"
                : "border-transparent text-sage hover:border-mist hover:text-ink")
            }
          >
            <IconUsers className="h-5 w-5" />
            Visitors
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
            "flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm transition " +
            (pathname.startsWith("/settings")
              ? "border-pine bg-pine/5 font-medium text-pine"
              : "border-transparent text-sage hover:text-ink")
          }
        >
          <IconSettings className="h-5 w-5" />
          Settings
        </Link>
        <Link
          href="/method"
          className="flex min-h-[44px] items-center border-l-2 border-transparent px-3 text-sm text-sage hover:text-ink"
        >
          How it works
        </Link>
        <Link
          href="/privacy"
          className="flex min-h-[44px] items-center border-l-2 border-transparent px-3 text-sm text-sage hover:text-ink"
        >
          Privacy
        </Link>
        <button
          type="button"
          onClick={() => void signOut(router)}
          className="flex w-full items-center gap-3 border-l-2 border-transparent px-3 py-2.5 text-left text-sm text-sage transition hover:text-danger"
        >
          <IconSignOut className="h-5 w-5" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
