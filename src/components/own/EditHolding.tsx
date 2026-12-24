"use client";

import { useRouter } from "next/navigation";
import type { Asset, Liability } from "@/db/schema";
import type { Madhhab } from "@/lib/madhhab";
import AssetForm, { type AssetPrices } from "@/components/AssetForm";
import DebtForm from "./DebtForm";

/** Changing a holding on its own page, then back to the register with it marked. */
export function EditAsset({
  asset,
  currency,
  madhhab,
  prices,
}: {
  asset: Asset;
  currency: string;
  madhhab: Madhhab;
  prices: AssetPrices;
}) {
  const router = useRouter();
  return (
    <AssetForm
      asset={asset}
      currency={currency}
      madhhab={madhhab}
      prices={prices}
      onSaved={(row) => router.push(`/assets?done=saved&id=${row.id}#line-${row.id}`)}
    />
  );
}

/** Changing a debt on its own page. */
export function EditDebt({ debt }: { debt: Liability }) {
  const router = useRouter();
  return <DebtForm debt={debt} onSaved={(row) => router.push(`/assets?done=saved&id=${row.id}#line-${row.id}`)} />;
}
