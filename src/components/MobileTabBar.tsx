"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PLACES } from "./Nav";
import { useAppText } from "./AppText";

export default function MobileTabBar() {
  const pathname = usePathname();
  const { t } = useAppText();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-mist bg-paper/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-4">
        {PLACES.map(({ href, word, Icon, match }) => {
          const active = match.some((m) => pathname.startsWith(m));
          return (
            <li key={href}>
              <Link
                href={href}
                className={
                  "flex min-h-[56px] flex-col items-center justify-center gap-1 text-[13px] transition active:bg-mist/40 " +
                  (active ? "text-pine" : "text-sage")
                }
              >
                <Icon className="h-6 w-6" />
                <span className={active ? "font-medium" : ""}>{t.nav[word]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
