"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PLACES } from "./Nav";
import { useAppText } from "./AppText";

/**
 * A task of its own, opened from a place: adding, changing or updating a
 * figure, noting a gift. Its one action takes the foot of the screen, and
 * its back link the way out, so the tabs step aside.
 */
const TASK = /^\/(assets|giving)\/[^/]/;

/** The phone's four places, at the foot of every signed-in page. */
export default function MobileTabBar() {
  const pathname = usePathname();
  const { t } = useAppText();
  const task = TASK.test(pathname);
  const nav = useRef<HTMLElement>(null);

  // A page's own bar of actions sits just above the tabs: it reads their
  // height, which grows with larger text, from --tab-bar (0 when hidden).
  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--tab-bar", `${el.offsetHeight}px`);
    publish();
    const watch = new ResizeObserver(publish);
    watch.observe(el);
    return () => {
      watch.disconnect();
      root.style.removeProperty("--tab-bar");
    };
  }, [task]);

  return (
    <nav
      ref={nav}
      className={"fixed inset-x-0 bottom-0 z-40 border-t border-mist bg-surface md:hidden" + (task ? " hidden" : "")}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {PLACES.map(({ href, word, Icon, match }) => {
          const active = match.some((m) => pathname.startsWith(m));
          return (
            <li key={href} className="[container-type:inline-size]">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  "relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-0.5 pb-1 pt-2 text-center text-sm leading-tight transition-colors " +
                  (active ? "font-semibold text-pine" : "text-sage hover:text-ink")
                }
              >
                {/* Where you are: a short pine rule at the top edge, as well as the colour. */}
                {active ? <span className="absolute inset-x-7 top-0 h-0.5 rounded-b-sm bg-pine" aria-hidden /> : null}
                <Icon className="h-6 w-6" />
                <span className="tab-label">{t.nav[word]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
