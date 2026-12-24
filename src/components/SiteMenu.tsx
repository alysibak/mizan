"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconClose, IconMenu, IconQuestion, IconSearch, IconSpeech } from "@/components/icons";
import { PAGE_ICONS as ICONS } from "@/components/pageIcons";
import type { DirectoryGroup } from "@/lib/site-directory";
import TextSizeToggle from "@/components/TextSizeToggle";
import { useSignedIn } from "@/components/useSignedIn";

/**
 * "Menu" at the top of every page: everything Mizan does, grouped by what
 * the visitor wants to do, as pictures. A native dialog, so Escape, the
 * back of the screen, and screen readers all behave as expected.
 */
export interface MenuProps {
  labels: { open: string; close: string };
  groups: DirectoryGroup[];
  /** The answer search, in the page's language: where it is and its words. */
  search: { action: string; label: string; placeholder: string; button: string };
  /** "Larger text", in the page's language: the switch sits at the end of the menu. */
  largerText?: string;
  /** "Report a problem", in the page's language: told which page it came from. */
  report?: { href: string; label: string };
  /** "Sign in" and "Make an account", after the tools on a phone, whose top bar may have no room for them. */
  account?: { signIn: string; register: string };
}

/**
 * How the "Menu" button looks where it sits: a quiet word with its pictogram
 * in a top bar (public pages and the app's phone header), a line like the
 * others in the app's sidebar.
 */
type MenuLook = "quiet" | "row";

const TRIGGER: Record<MenuLook, string> = {
  quiet:
    "inline-flex min-h-[44px] items-center gap-2 rounded-control px-3 text-label font-semibold text-ink transition hover:bg-mist/60 [@container(max-width:13rem)]:px-2",
  row: "flex min-h-[44px] w-full items-center gap-3 rounded-control px-3 text-start text-label font-medium text-sage transition hover:bg-mist/50 hover:text-ink",
};

export default function SiteMenu({
  labels,
  groups,
  search,
  largerText,
  report,
  account,
  look = "quiet",
}: MenuProps & { look?: MenuLook }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const signedIn = useSignedIn();
  // Signed in, the app has a Menu in its sidebar and in its phone header.
  const id = useId();
  const pathname = usePathname();
  const close = () => dialog.current?.close();

  // A link inside opens a new page: the menu should not still be open there.
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className={TRIGGER[look]}
      >
        <IconMenu className={look === "row" ? "h-5 w-5 shrink-0" : "h-5 w-5"} />
        {/* In a top bar with no room for the word (the public header's container), the pictogram alone. */}
        <span className={look === "quiet" ? "[@container(max-width:13rem)]:sr-only" : undefined}>{labels.open}</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        onClick={(e) => {
          // A tap on the dimmed backdrop, outside the panel, closes it.
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 h-full max-h-none w-full max-w-none bg-porcelain p-0 text-ink backdrop:bg-ink/50 sm:m-auto sm:h-auto sm:max-h-[88vh] sm:max-w-3xl sm:rounded-sheet sm:border sm:border-mist sm:shadow-lift"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-mist bg-porcelain px-gutter py-2.5">
          <h2 id={`${id}-title`} className="font-serif text-h2 text-ink">
            {labels.open}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label={labels.close}
            className="-me-2 flex h-11 w-11 items-center justify-center text-sage hover:text-ink"
          >
            <IconClose className="h-6 w-6" />
          </button>
        </div>
        <div className="space-y-8 px-gutter pb-10 pt-5">
          {/* Type a word, see every answer about it. */}
          <form action={search.action} method="get" role="search">
            <label className="label mb-1.5 block" htmlFor={`${id}-q`}>
              {search.label}
            </label>
            <div className="flex gap-2">
              <input
                id={`${id}-q`}
                name="q"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                placeholder={search.placeholder}
                className="field min-w-0 flex-1 text-base"
              />
              <button type="submit" className="btn-primary min-h-[48px] shrink-0 px-4" aria-label={search.button}>
                <IconSearch className="h-5 w-5" />
              </button>
            </div>
          </form>
          {/* A quiet list, two to a row, like the tools on Home: a pictogram
              and a name, hairlines between, no boxes. */}
          {groups.map((g) => (
            <section key={g.key} aria-labelledby={`${id}-${g.key}`}>
              <h3 id={`${id}-${g.key}`} className="eyebrow">
                {g.title}
              </h3>
              <ul className="fit-grid mt-2">
                {g.items.map((item) => {
                  const Icon = ICONS[item.icon] ?? IconQuestion;
                  return (
                    <li key={item.href} className="border-t border-mist">
                      <Link
                        href={item.href}
                        onClick={close}
                        className="flex h-full min-h-[56px] items-start gap-3 py-3 text-ink transition-colors hover:text-pine"
                      >
                        <Icon className="mt-px h-5 w-5 shrink-0 text-sage" />
                        <span className="text-label leading-snug">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {/* The Menu starts with working out zakat; the account comes after the tools. */}
          {account && !signedIn ? (
            <div className="grid grid-cols-2 gap-2 sm:hidden">
              <Link href="/login" onClick={close} className="btn-ghost">
                {account.signIn}
              </Link>
              <Link href="/register" onClick={close} className="btn-primary">
                {account.register}
              </Link>
            </div>
          ) : null}
          {largerText ? <TextSizeToggle label={largerText} withLabel /> : null}
          {report ? (
            <Link
              href={`${report.href}?from=${encodeURIComponent(pathname ?? "/")}`}
              onClick={close}
              className="flex min-h-[44px] items-center gap-2 text-base text-pine hover:underline"
            >
              <IconSpeech className="h-5 w-5" />
              {report.label}
            </Link>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
