"use client";

import { useState, useSyncExternalStore } from "react";
import AnswerList, { type AnswerItem } from "@/components/public/AnswerList";
import { IconChevron } from "@/components/icons";
import type { ShareLabels } from "@/components/public/ShareButton";
import { searchEntries } from "@/lib/search";
import type { Messages } from "@/i18n/messages/en";
import type { Locale } from "@/i18n/config";

export interface AnswerGroup {
  key: string;
  title: string;
  items: AnswerItem[];
}

/**
 * Every answer on the site, folded by topic until someone types; then one
 * list of what matches. Without scripts every topic can still be opened.
 */
export default function AskSearch({
  groups,
  m,
  locale,
  listen,
  stop,
  share,
  evidenceSuffix,
}: {
  groups: AnswerGroup[];
  m: Messages["ask"];
  locale: Locale;
  listen: string;
  stop: string;
  share: { label: string; labels: ShareLabels; path: string };
  evidenceSuffix?: string;
}) {
  // A search started elsewhere (the menu) arrives as ?q=; typing takes over from it.
  const fromUrl = useSyncExternalStore(
    () => () => {},
    () => (new URLSearchParams(window.location.search).get("q") ?? "").slice(0, 80),
    () => "",
  );
  const [typed, setQuery] = useState<string | null>(null);
  const query = typed ?? fromUrl;
  const searching = query.trim().length > 1;
  const items = groups.flatMap((g) => g.items);
  const found = searching
    ? searchEntries(
        items.map((item) => ({ ...item, title: item.label, body: `${item.verdict ?? ""} ${item.answer}` })),
        query,
        locale,
      )
    : items;
  const list = (shown: AnswerItem[]) => (
    <AnswerList
      items={shown}
      lang={locale}
      listen={listen}
      stop={stop}
      more={m.more}
      share={share}
      evidenceSuffix={evidenceSuffix}
    />
  );

  return (
    <div className="space-y-8">
      <div role="search" className="max-w-xl">
        <label className="label mb-1.5" htmlFor="ask-q">
          {m.searchLabel}
        </label>
        <input
          id="ask-q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          className="field text-lg"
          placeholder={m.placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <section aria-labelledby="ask-results">
        <h2 id="ask-results" className="font-serif text-h2 text-ink">
          {searching ? m.resultsTitle : m.allTitle}
        </h2>
        <div className="mt-4">
          {searching ? (
            found.length > 0 ? (
              list(found)
            ) : (
              <p role="status" className="text-base text-sage">
                {m.none}
              </p>
            )
          ) : (
            // A contents list: each topic in Newsreader with how many answers
            // it holds, opening onto those answers. Its own group name keeps
            // the answers' chevrons turning on their own.
            <ul className="border-t border-mist">
              {groups.map((g) => (
                <li key={g.key} className="border-b border-mist">
                  <details className="group/topic">
                    <summary className="flex min-h-[60px] cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 flex-1 font-serif text-xl leading-snug text-ink">{g.title}</span>
                      <span className="text-sm text-sage nums">{g.items.length}</span>
                      <IconChevron className="h-5 w-5 shrink-0 text-sage transition-transform duration-200 group-open/topic:rotate-180" />
                    </summary>
                    <div className="pb-6">{list(g.items)}</div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
