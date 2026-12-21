import Link from "next/link";
import { RECKONING_STEPS } from "@/lib/reckoning-path";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { accountText } from "@/lib/account-locale";
import { fmt } from "@/i18n/config";

export default async function ReckoningNightPage() {
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const { t, intl } = await accountText(settings.locale);
  const k = t.closeYear;
  const number = (n: number) => new Intl.NumberFormat(intl).format(n);
  return (
    <div className="space-y-10">
      <header>
        <p className="eyebrow">{k.eyebrow}</p>
        <h1 className="mt-1 font-serif text-4xl text-ink">{k.title}</h1>
        <p className="mt-3 max-w-lg text-base leading-relaxed text-sage">{k.intro}</p>
      </header>

      <ol className="space-y-0 divide-y divide-mist border-y border-mist">
        {RECKONING_STEPS.map((s) => (
          <li key={s.id}>
            <Link
              href={s.href}
              className="block py-8 transition hover:bg-mist/20"
            >
              <p className="text-xs tracking-[0.2em] text-brassDeep">{fmt(k.step, { n: number(s.n) })}</p>
              <p className="mt-2 font-serif text-2xl text-ink">{k.steps[s.id]}</p>
            </Link>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-3">
        <Link href={RECKONING_STEPS[0]!.href} className="btn-primary">
          {k.start}
        </Link>
        <Link href="/dashboard" className="btn-ghost">
          {k.backHome}
        </Link>
      </div>
    </div>
  );
}
