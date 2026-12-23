import Link from "next/link";
import { RECKONING_STEPS } from "@/lib/reckoning-path";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { accountText } from "@/lib/account-locale";
import { QUIET_LINK } from "@/components/quiet-link";
import { accountTitle } from "@/i18n/app/page-title";

export async function generateMetadata() {
  return accountTitle((t) => t.closeYear.title);
}

export default async function ReckoningNightPage() {
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const { t, intl } = await accountText(settings.locale);
  const k = t.closeYear;
  const number = (n: number) => new Intl.NumberFormat(intl).format(n);
  return (
    <div className="max-w-2xl">
      <header>
        <p className="eyebrow">{k.eyebrow}</p>
        <h1 className="mt-1 font-serif text-h1 text-ink md:text-h1-lg">{k.title}</h1>
        <p className="mt-3 max-w-prose text-base text-sage">{k.intro}</p>
      </header>

      {/* The three steps as a register: each line its number, its name, and the way in. */}
      <ol className="card mt-8 overflow-hidden">
        {RECKONING_STEPS.map((s) => (
          <li key={s.id} className="border-b border-mist last:border-b-0">
            <Link href={s.href} className="row px-4 sm:px-5">
              <span aria-hidden className="font-serif text-xl font-medium leading-none text-sage nums">
                {number(s.n)}
              </span>
              <span className="row-title">{k.steps[s.id]}</span>
              <span aria-hidden className="text-sage">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5 rtl:-scale-x-100"
                >
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href={RECKONING_STEPS[0]!.href} className="btn-primary w-full px-6 sm:w-auto">
          {k.start}
        </Link>
        <Link href="/dashboard" className={"text-label " + QUIET_LINK}>
          {k.backHome}
        </Link>
      </div>
    </div>
  );
}
