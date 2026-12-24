"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { parseAssetCsv, SAMPLE_CSV, type ImportIssue, type ImportRow } from "@/lib/import-csv";
import { readerMark } from "@/lib/calculator";
import { CATEGORY_LIST, type CategoryKey } from "@/lib/categories";
import { categoryForMadhhab, type Madhhab } from "@/lib/madhhab";
import { formatMoney, formatPercent } from "@/lib/money";
import { sendJson } from "@/lib/client-fetch";
import { plural, useAppText } from "@/components/AppText";
import { categoryWords } from "@/i18n/app/formats";
import { fmt } from "@/i18n/config";
import BottomBar from "@/components/BottomBar";

/**
 * Many holdings at once, from a spreadsheet: paste rows or choose a CSV
 * file, check each row's kind, then add them all and go back to the register.
 */
export default function AssetImport({
  currency,
  madhhab = "general",
}: {
  currency: string;
  madhhab?: Madhhab;
}) {
  const router = useRouter();
  const { t, intl } = useAppText();
  const k = t.importSheet;
  // A problem with the rows, in the account's words.
  const say = (issue: ImportIssue) => {
    const p = k.problems;
    const number = (n: number) => new Intl.NumberFormat(intl).format(n);
    if (issue.kind === "nothing" || issue.kind === "oneColumn") return p[issue.kind];
    if (issue.kind === "noName") return fmt(p.noName, { line: number(issue.line) });
    return fmt(p[issue.kind], { line: number(issue.line), label: issue.label });
  };
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ImportRow[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  function runParse(raw: string) {
    const result = parseAssetCsv(
      raw,
      (category) => categoryForMadhhab(category, madhhab).defaultZakatablePortion,
      readerMark(intl),
    );
    setErrors(result.issues.map(say));
    setPreview(result.rows.length ? result.rows : null);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    setText(raw);
    runParse(raw);
  }

  function updateRow(index: number, category: CategoryKey) {
    setPreview((rows) =>
      rows
        ? rows.map((row, i) =>
            i === index
              ? {
                  ...row,
                  category,
                  zakatablePortion: categoryForMadhhab(category, madhhab)
                    .defaultZakatablePortion,
                }
              : row,
          )
        : rows,
    );
  }

  async function importRows() {
    if (!preview?.length) return;
    setBusy(true);
    const res = await sendJson<{ count?: number }>(
      "/api/assets/import",
      "POST",
      { rows: preview },
      k.couldNot,
    );
    if (!res.ok) {
      setBusy(false);
      setErrors([res.error]);
      return;
    }
    // Back to the register, which says how many came in.
    router.push(`/assets?done=imported&n=${res.data.count ?? preview.length}`);
  }

  return (
    <div>
      <p className="max-w-prose text-base text-sage">{k.intro}</p>

      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <label className="btn-ghost cursor-pointer">
          {k.choose}
          <input
            type="file"
            accept=".csv,text/csv,text/plain"
            className="sr-only"
            onChange={onFile}
          />
        </label>
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine hover:text-ink"
          onClick={() => {
            setText(SAMPLE_CSV);
            runParse(SAMPLE_CSV);
          }}
        >
          {k.sample}
        </button>
      </div>

      <label htmlFor="sheet-rows" className="label mb-1.5 mt-6">
        {k.pasteLabel}
      </label>
      <textarea
        id="sheet-rows"
        dir="ltr"
        wrap="off"
        className="field min-h-[10rem] py-3 font-mono text-sm"
        placeholder={"chequing,9500\nTFSA brokerage,12000"}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text.trim() && runParse(text)}
      />
      <div className="mt-3">
        <button type="button" className="btn-ghost" onClick={() => runParse(text)} disabled={!text.trim()}>
          {k.preview}
        </button>
      </div>

      {errors.length > 0 && (
        <ul className="mt-4 space-y-1 text-base text-danger" role="alert">
          {errors.map((err) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
      )}

      {preview && preview.length > 0 && (
        // Three columns, so a phone shows every figure without scrolling
        // sideways: the part that counts sits under its amount.
        <table className="mt-6 w-full table-fixed text-start text-base">
          <thead className="text-label text-sage">
            <tr>
              <th className="w-[32%] py-2 pe-3 text-start font-semibold">{k.name}</th>
              <th className="py-2 pe-3 text-start font-semibold">{k.kind}</th>
              <th className="w-[30%] py-2 text-end font-semibold">{k.amount}</th>
            </tr>
          </thead>
          <tbody>
            {preview.map((row, i) => (
              <tr key={`${row.label}-${i}`} className="border-t border-mist align-top">
                <td className="break-words py-3 pe-3 text-ink" dir="auto">
                  {row.label}
                </td>
                <td className="py-2 pe-3">
                  <select
                    aria-label={fmt(k.kindFor, { label: row.label })}
                    className="field min-h-[44px] py-1 ps-3 text-base"
                    value={row.category}
                    onChange={(e) => updateRow(i, e.target.value as CategoryKey)}
                  >
                    {CATEGORY_LIST.map((c) => (
                      <option key={c.key} value={c.key}>
                        {categoryWords(t, c.key, madhhab).label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 text-end">
                  <span className="block whitespace-nowrap font-serif nums">{formatMoney(row.amount, currency, intl)}</span>
                  <span className="block text-sm text-sage nums">
                    {fmt(t.assets.counted, { amount: formatPercent(row.zakatablePortion, 0, intl) })}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <BottomBar>
        <button type="button" className="btn-primary w-full md:w-auto" onClick={importRows} disabled={busy || !preview?.length}>
          {busy ? k.busy : plural(k.bringIn, preview?.length ?? 0, intl)}
        </button>
      </BottomBar>
    </div>
  );
}
