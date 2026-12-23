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
  const [message, setMessage] = useState<string | null>(null);

  function runParse(raw: string) {
    setMessage(null);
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
    setMessage(null);
    const res = await sendJson<{ count?: number }>(
      "/api/assets/import",
      "POST",
      { rows: preview },
      k.couldNot,
    );
    setBusy(false);
    if (!res.ok) {
      setErrors([res.error]);
      return;
    }
    setMessage(plural(k.added, res.data.count ?? preview.length, intl));
    setPreview(null);
    setText("");
    router.refresh();
  }

  return (
    <details className="card group p-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
        <span className="font-serif text-lg text-ink">{k.title}</span>
        <span className="text-sage transition group-open:rotate-45" aria-hidden>
          +
        </span>
      </summary>
      <p className="mt-3 text-sm text-sage">{k.intro}</p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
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
          className="inline-flex min-h-[44px] items-center text-sm text-pine hover:underline"
          onClick={() => {
            setText(SAMPLE_CSV);
            runParse(SAMPLE_CSV);
          }}
        >
          {k.sample}
        </button>
      </div>

      <textarea
        aria-label={k.pasteLabel}
        dir="ltr"
        className="field mt-4 min-h-[8rem] font-mono text-xs"
        placeholder={"chequing,9500\nTFSA brokerage,12000"}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text.trim() && runParse(text)}
      />
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          className="btn-ghost"
          onClick={() => runParse(text)}
          disabled={!text.trim()}
        >
          {k.preview}
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={importRows}
          disabled={busy || !preview?.length}
        >
          {busy ? k.busy : plural(k.bringIn, preview?.length ?? 0, intl)}
        </button>
      </div>

      {errors.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-danger">
          {errors.map((err) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
      )}
      {message && <p className="mt-3 text-sm text-gain">{message}</p>}

      {preview && preview.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-start text-sm">
            <thead className="text-xs uppercase tracking-wide text-sage">
              <tr>
                <th className="py-2 text-start font-medium">{k.name}</th>
                <th className="py-2 text-start font-medium">{k.kind}</th>
                <th className="py-2 text-start font-medium">{k.amount}</th>
                <th className="py-2 text-start font-medium">{k.counted}</th>
              </tr>
            </thead>
            <tbody>
              {preview.map((row, i) => (
                <tr key={`${row.label}-${i}`} className="border-t border-mist">
                  <td className="py-2 text-ink" dir="auto">
                    {row.label}
                  </td>
                  <td className="py-2">
                    <select
                      aria-label={fmt(k.kindFor, { label: row.label })}
                      className="field py-1 text-sm"
                      value={row.category}
                      onChange={(e) =>
                        updateRow(i, e.target.value as CategoryKey)
                      }
                    >
                      {CATEGORY_LIST.map((c) => (
                        <option key={c.key} value={c.key}>
                          {categoryWords(t, c.key, madhhab).label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 nums">{formatMoney(row.amount, currency, intl)}</td>
                  <td className="py-2 nums text-sage">
                    {formatPercent(row.zakatablePortion, 0, intl)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
