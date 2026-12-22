"use client";

import Link from "next/link";
import { IconSettings, IconUsers } from "./icons";
import SiteMenu, { type MenuProps } from "./SiteMenu";
import { useAppText } from "./AppText";

/** The phone's top bar, signed in: the name, the Menu and settings, on solid paper. */
export default function MobileHeader({ isAdmin = false, menu }: { isAdmin?: boolean; menu: MenuProps }) {
  const { t } = useAppText();
  return (
    <header
      className="sticky top-0 z-40 border-b border-mist bg-porcelain md:hidden"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="flex h-14 items-center justify-between gap-2 ps-5 pe-3">
        {/* The page says where you are, in its heading and the tabs below.
            Signed in, the logo is the account's home; all of Mizan is in the Menu. */}
        <Link
          href="/dashboard"
          className="inline-flex min-h-[44px] items-center font-serif text-[1.5rem] font-medium tracking-[-0.01em] text-ink"
        >
          Mizan
        </Link>
        <div className="flex items-center">
          <SiteMenu {...menu} look="quiet" />
          {isAdmin && (
            <Link
              href="/admin/users"
              aria-label={t.nav.visitors}
              className="flex h-11 w-11 items-center justify-center rounded-control text-ink transition hover:bg-mist/60"
            >
              <IconUsers className="h-6 w-6" />
            </Link>
          )}
          <Link
            href="/settings"
            aria-label={t.nav.settings}
            className="flex h-11 w-11 items-center justify-center rounded-control text-ink transition hover:bg-mist/60"
          >
            <IconSettings className="h-6 w-6" />
          </Link>
        </div>
      </div>
    </header>
  );
}
