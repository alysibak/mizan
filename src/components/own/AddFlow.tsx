"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CATEGORY_LIST } from "@/lib/categories";
import type { Madhhab } from "@/lib/madhhab";
import { haveKind, isGuideAlso, isHaveKind, kindForCategory, type HaveKind, type HaveText } from "@/lib/have-kinds";
import { localePath } from "@/i18n/config";
import { useAppText } from "@/components/AppText";
import { HaveElsewhere, HaveTiles } from "@/components/HaveTiles";
import AssetForm, { type AssetPrices } from "@/components/AssetForm";
import BackLink, { BackChevron } from "@/components/BackLink";
import { IconArrow } from "@/components/icons";
import DebtForm from "./DebtForm";
import { LineIcon } from "./kinds";

type Choice = HaveKind | "debt";

/** What the address asks for: a tile, or a kind of holding from an older link. */
function chosen(params: URLSearchParams): { choice: Choice | null; category?: string; label?: string } {
  const kind = params.get("kind");
  const category = params.get("category") ?? undefined;
  const known = category && CATEGORY_LIST.some((c) => c.key === category) ? category : undefined;
  const label = params.get("label")?.trim().slice(0, 120) || undefined;
  if (kind === "debt") return { choice: "debt", label };
  if (isHaveKind(kind)) return { choice: kind, category: known, label };
  if (known) return { choice: kindForCategory(known), category: known, label };
  return { choice: null, label };
}

/**
 * Adding to what you own, in two steps: what it is, on the same tiles the
 * guide and setup ask with (or a debt, below them), then its details. Each
 * step has its own address, so the phone's back gesture steps back too.
 */
export default function AddFlow({
  currency,
  madhhab,
  prices,
  have,
}: {
  currency: string;
  madhhab: Madhhab;
  prices: AssetPrices;
  have: HaveText;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const { locale, t } = useAppText();
  const a = t.assets;
  const { choice, category, label } = chosen(params);
  const heading = useRef<HTMLHeadingElement>(null);
  // Whether the tiles are one step back in this tab's history.
  const fromTiles = useRef(false);
  const first = useRef(true);
  // Back on the tiles, the one chosen last stays marked.
  const [last, setLast] = useState<Choice | null>(null);

  // A new step: start at its top, and say where you are.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [choice]);

  function choose(next: Choice) {
    fromTiles.current = true;
    setLast(next);
    window.history.pushState(null, "", `/assets/new?kind=${next}`);
  }

  function backToTiles() {
    if (fromTiles.current) window.history.back();
    else window.history.replaceState(null, "", "/assets/new");
  }

  const saved = (id: string) => router.push(`/assets?done=added&id=${id}`);

  if (!choice) {
    return (
      <div>
        <BackLink href="/assets">{a.title}</BackLink>
        <fieldset className="mt-3">
          <legend className="mb-5">
            <h1 ref={heading} tabIndex={-1} className="font-serif text-h1 text-ink outline-none md:text-h1-lg">
              {a.whatIsIt}
            </h1>
          </legend>
          {/* The guide's tiles, in its order, as setup shows them too. */}
          <HaveTiles names={have.names} isOn={(k) => k === last} onPick={choose} />
        </fieldset>
        <div className="mt-8 border-t border-mist pt-2">
          <button type="button" className="row rounded-tile px-1" onClick={() => choose("debt")}>
            <LineIcon category={null} />
            <span className="min-w-0">
              <span className="row-title">{a.debtTile}</span>
              <span className="row-detail whitespace-normal">{a.debtsIntro}</span>
            </span>
            <IconArrow className="h-5 w-5 text-sage" />
          </button>
        </div>
      </div>
    );
  }

  const name = choice === "debt" ? a.debtTile : have.names[choice];
  // Kinds worked out on a page of their own point there first.
  const also = choice !== "debt" && isGuideAlso(choice) ? choice : null;
  const holdable = choice !== "debt" && haveKind(choice).categories.length > 0;

  return (
    <div>
      <button
        type="button"
        onClick={backToTiles}
        className="-ms-1 inline-flex min-h-[44px] items-center gap-1 pe-2 text-label font-semibold text-pine hover:text-ink"
      >
        <BackChevron />
        {a.whatIsIt}
      </button>
      <h1 ref={heading} tabIndex={-1} className="mt-3 font-serif text-h1 text-ink outline-none md:text-h1-lg">
        <bdi>{name}</bdi>
      </h1>
      {also ? (
        <div className="mt-4">
          <HaveElsewhere kind={also} line={have.pages[also]} href={localePath(locale, haveKind(also).href!)} />
        </div>
      ) : null}
      <div className="mt-4">
        {choice === "debt" ? (
          <DebtForm onSaved={(row) => saved(row.id)} />
        ) : holdable ? (
          <AssetForm
            key={choice}
            kind={choice}
            currency={currency}
            madhhab={madhhab}
            prices={prices}
            initialCategory={category}
            initialLabel={label}
            onSaved={(row) => saved(row.id)}
          />
        ) : null}
      </div>
    </div>
  );
}
