# Mizan — top to bottom

**Mizan** (الميزان, “the balance”) is a free, private zakat calculator and ledger. Without an account it works out what someone owes, in eight languages, and keeps their zakat year on their phone. With one it tracks assets and debts against nisab, logs what was given, and closes each lunar holding year (hawl) with a statement. It is explicitly an **estimation aid**, not scholarly guidance.

---

## 1. Why it exists

Mizan is the spiritual successor to **PocketChange**, an app that died when a paid third-party API trial expired. Mizan is built on the opposite principle:

> **Nothing in the critical path expires.**

| Dependency | Approach |
|---|---|
| Database | SQLite via libSQL — local file or free Turso hosting |
| Auth | Self-hosted bcrypt + DB-backed sessions |
| Nisab metal prices | Suggested by free, keyless sources, or typed by hand; how old they are is tracked |

You can clone it, run `npm install`, and it works. The README’s goal is that it still works in five years.

---

## 2. Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript |
| Database | SQLite through Drizzle ORM + `@libsql/client` |
| Styling | Tailwind CSS 3 |
| Validation | Zod |
| Tests | Vitest (pure modules), Playwright + axe (end to end, accessibility) |
| Auth | bcryptjs + HTTP-only session cookies |

**Production today:** Vercel (app) + Turso (hosted SQLite)  
**Live URL:** https://mizan-sandy-eight.vercel.app (set `APP_URL` when a custom domain is added)

---

## 3. Architecture at a glance

```
Browser
  → Proxy, src/proxy.ts (cookie check, redirects, cross-site and size limits)
  → App Router pages + API routes
  → getCurrentUser() (DB session lookup)
  → SQLite / Turso
  → Pure lib: zakat, nisab, hijri, giving-window, madhhab
```

That is the account. What a visitor without one types never leaves the browser (`mizan-*` keys in its storage), and is worked out there by the same library.

The app splits cleanly into three layers:

1. **UI** — Server Components + small client components for forms/lists
2. **API** — REST-style route handlers, all scoped to the logged-in user
3. **Pure logic** — `src/lib/zakat.ts`, `nisab.ts`, `hijri.ts`, `giving-window.ts` — no I/O, fully testable

---

## 4. Project structure

```
src/
  db/
    schema.ts       every table (see 5)
    index.ts        libSQL client (lazy init)
    seed.ts         Demo account
  i18n/             eight languages: messages/ for the public pages, app/ for the account
  content/          answers, evidence, guides and good deeds, as data
  lib/
    zakat.ts · nisab.ts · hijri.ts · madhhab.ts
    calculator.ts · my-zakat.ts · zakat-year.ts
                      the figures and the zakat year a phone keeps
    giving-window.ts  payable/indicative, metal freshness
    reckoning.ts      one loader for every page of the account
    categories.ts · asnaf.ts · forgotten.ts
    auth.ts · session.ts · validation.ts · money.ts
  app/
    page.tsx        Landing
    guide/ · calculator/ · my/ …   the free tools; [locale]/ holds the other seven languages
    method/ · guides/ · privacy/ · terms/
    (auth)/         Login, register
    (setup)/begin/  Post-register wizard
    (app)/          Home, what I own, zakat, give, statement, tools, settings
    api/            Mutations and reads
  components/       Scale, CycleActions, CloseYearPath, managers; public/ for the free pages
  proxy.ts          redirects, cross-site and size limits (Next 16 "proxy")
drizzle/            Versioned SQL migrations
```

---

## 5. Database schema

The ledger is seven tables, all tied to a user with cascade deletes:

| Table | Purpose |
|---|---|
| `users` | Email, bcrypt password hash, name, last login |
| `sessions` | Stores **SHA-256 hash** of session token (never the raw token) |
| `settings` | Currency, language, nisab, calendar, metal prices + `metals_updated_at`, hawl start, madhhab, setup flags |
| `assets` | Category, label, amount, zakatable portion, optional reminder hawl, note |
| `liabilities` | Label, amount, whether deductible |
| `giving_records` | Zakat / Zakat al-Fitr / sadaqah / purification, optional asnaf, amount, recipient, date |
| `year_snapshots` | Frozen reckoning payload + optional letter to next year |

The others are small: one-time tokens for emailed links, rate-limit counters, sealed copies on their way to a new phone, phone reminders, feedback and problem reports, and the partners, needs and pledges of Mizan Neighbours (off by default).

Key design choices in `schema.ts`:

- **Nisab prices are saved in the ledger** and change only when its owner says so — no paid metals API on the critical path
- **Ledger hawl start** drives payable status; per-asset dates are reminders only
- **Partial zakatable portions** support long-term stocks (~25% default estimate) and pensions
- **One user = one ledger** — the family page weighs each person's wealth on the phone, not in a shared ledger

Locally the DB defaults to `./mizan.db`. In production it points at Turso via `DATABASE_URL` + `DATABASE_AUTH_TOKEN`.

---

## 6. Authentication and authorization

### Sign-up / login flow

1. Register → bcrypt hash (cost 12) stored in `users`
2. Login → random 32-byte token in an HTTP-only cookie
3. Only the **SHA-256 hash** of that token is stored in `sessions`
4. Sessions expire after 30 days
5. With two-step sign-in on, a right password returns a five-minute ticket; the authenticator code exchanges it for a session (`/api/auth/login/two-factor`)
6. Forgotten password: a one-time recovery code, or (when the server sends email) a 30-minute link to a confirmed address
7. “Continue with Google”, when the server has a Google client set up

### Two layers of protection

**Proxy** (`src/proxy.ts`, Next 16’s name for middleware) — UX guard only:
- Redirects unauthenticated users away from `/dashboard`, `/assets`, etc.
- Does **not** trust the cookie alone for security

**Server-side** (`getCurrentUser()` in `session.ts`) — authoritative:
- Looks up the token hash in the DB
- Checks expiry
- Every API route calls this and scopes queries with `userId`

Update/delete operations match on **both** record ID and owner ID, so guessing UUIDs cannot access another account’s data.

If a stale cookie exists (session deleted/expired), the app layout redirects to `/api/auth/clear-stale` to wipe it, and so does each account page by itself (`pageUser()`): going from page to page does not run the layout again.

---

## 7. The zakat engine (core logic)

Everything important lives in pure functions in `src/lib/zakat.ts`.

### Calculation pipeline

```
Assets × zakatable portion  →  gross zakatable
Minus deductible liabilities →  net zakatable
Compare to nisab             →  is zakat due?
Apply rate                   →  zakat due
```

### Nisab (`nisab.ts`)

Two prophetic standards:

| Standard | Weight | Typical use |
|---|---|---|
| Gold | 85g | Higher threshold |
| Silver | 595g | Lower threshold — many scholars prefer this |

In rupees and taka the weights are the ones used there: 7.5 tola of gold (87.48g) and 52.5 tola of silver (612.36g).

The **price per gram** is today's, or typed by hand. Mizan shows both thresholds and lets you pick which one applies.

### Rates

- **Lunar year:** 2.5% (one-fortieth)
- **Solar (Gregorian) year:** 2.5% × (365.25 / 354.367) ≈ **2.577%**

The solar adjustment accounts for the lunar year being ~11 days shorter, so wealth is not under-assessed over time if you reckon on the Gregorian calendar.

### Worked example (from README/tests)

```
Cash + gold + trading stocks  = 18,000
Credit card (deductible)      = -2,000
Net zakatable                 = 16,000

Silver nisab (595g × $1.05/g) =    625  ← lower, commonly chosen
Gold nisab   (85g × $90/g)    =  7,650

16,000 > both → zakat due
Lunar: 16,000 × 2.5%   = $400.00
Solar: 16,000 × 2.5768% = $412.28
```

---

## 8. Asset categories

`categories.ts` defines 12 asset types with default zakatable portions and explanatory notes:

| Category | Default portion | Notes |
|---|---|---|
| Cash, bank, gold, silver, crypto, trading stocks, inventory | 100% | Fully zakatable |
| Jewellery you wear | 0%, or 100% for the Hanafi school | Editable — the schools differ |
| Long-term stocks | 25% | Editable — reflects zakatable underlying assets |
| Receivables | 100% | Editable if recovery is doubtful |
| Pension | 25% | Editable — depends on access/structure |
| Other | 100% | Editable |

The UI surfaces the reasoning so users can adjust to the guidance they follow.

---

## 9. Hawl (holding year)

`hijri.ts` tracks the lunar year requirement: wealth must stay at or above nisab for one full Hijri year before zakat falls due.

- Uses **Umm al-Qura**, as every page without an account does, or the **tabular Islamic calendar** (arithmetic), chosen in Settings; neither is moon-sighting
- Converts Gregorian ↔ Hijri via Julian Day Numbers
- `hawlDueDate()` = same Hijri date one year later
- Dashboard shows a progress bar, days remaining, and due date

Accurate enough for “days until due”; for the exact payment day, the app notes you should follow local sighting.

---

## 10. Pages and user flow

### Public

- **`/`** — Landing page (static): one Start button into the guide, “Watch how it works”, and “Welcome back” for someone who has been here
- **`/guide`** — zakat one question at a time; **`/calculator`** — all of it on one page. Live prices, no account; the figures stay in the browser and carry into a new ledger
- **`/my`** — one person's zakat year on the phone: this year's zakat, what was given, the zakat day
- **`/what-counts`**, **`/who-can-receive`**, **`/ask`**, **`/sources`**, **`/quiz`** — answers, each with its evidence
- **`/zakat-al-fitr`**, **`/missed-years`**, **`/shop`**, **`/family`**, **`/farm`**, **`/interest`**, **`/give`**, **`/ramadan`**, **`/fasts`**, **`/debts`**, **`/sadaqah`** — free tools; **`/worksheet`**, **`/poster`** and **`/phone`** to print, share and install
- **`/nisab`**, **`/nisab/{code}`** — today's silver and gold nisab in 59 currencies, hourly
- **`/ar`, `/ur`, `/bn`, `/id`, `/ms`, `/tr`, `/fr`** — all of the above in seven more languages (Arabic and Urdu right to left)
- In English: **`/guides`**, **`/method`**, **`/mosque-kit`**, **`/privacy`**, **`/terms`**
- **`/login`** (with the optional one-click demo and two-step code), **`/register`**, **`/forgot`**, **`/reset`**

### Authenticated app (`(app)/` layout)

Primary nav: Home · What I own · Zakat · Give. In the account's language.

| Page | What it does |
|---|---|
| **Home** (`/dashboard`) | Whether zakat is owed, about how much, and when; what counts beside the nisab; notices |
| **What I own** (`/assets`) | CRUD assets + debts; metals by weight; other currencies; CSV import |
| **Zakat** (`/year`) | This year's hawl, the steps that close it, the years kept and how they compare; `/zakat` shows the full working |
| **Give** (`/giving`) | Zakat, Zakat al-Fitr, interest given away; asnaf; CSV |
| **Statement** | Printable cycle statement |
| **Tools** (`/tools/…`) | The closing steps, what may have been forgotten, giving in parts, forgiving a debt |
| **Settings** | Language, currency, nisab, metals freshness, hawl, school, reminders, security, backup |
| **Begin** | Post-register: zakat day, then the first holding |

### Signature UI: over or under the nisab

`BalanceLine.tsx` on Home, and `NisabLine.tsx` on the public pages, draw what counts as a bar with a mark where the nisab is, amber while it is below — the balance the app is named for, on one line.

Closing the year: `CycleActions` + `CloseYearPath` — **anything forgotten → give → close the year** (which keeps a copy and starts the next).

---

## 11. API layer

REST-style routes under `src/app/api/`:

```
/api/auth/login (and two-factor), register, logout, recover, reset, google, demo, clear-stale
/api/account               DELETE (erase account), password, sessions, email, two-factor
/api/assets, /api/assets/[id], /api/assets/import
/api/liabilities, /api/liabilities/[id]
/api/giving, /api/giving/[id]
/api/settings, /api/settings/roll-hawl, hawl-restart, metals, language
/api/snapshots, /api/snapshots/[id]
/api/export (JSON backup), /api/export/giving (CSV), /api/import (restore)
/api/calendar/[token]    → private calendar feed: the zakat day, never amounts
/api/metals, /api/fx     → public, cached prices and exchange rates (no user data)
/api/move                → a phone's figures, sealed, on their way to a new phone
/api/push, /api/cron/…   → phone and email reminders
/api/neighbours/…        → Mizan Neighbours, when it is on
/api/health              → { ok: true } if DB reachable
```

Pages share one loader, `loadReckoning()` in `src/lib/reckoning.ts`, so the
ledger, zakat result, payment window, and outstanding are computed one way
everywhere.

Every handler follows the same pattern (see `assets/route.ts` and `src/lib/api.ts`):

1. `signedInUser()` for reads, `writableUser()` for writes (401 signed out, 403 for the read-only demo)
2. `readJson()` (size-capped), then Zod-validate
3. Query scoped to `user.id`; `overRowLimit()` before inserts
4. Return JSON

---

## 12. Testing

```bash
npm test          # Vitest, the unit tests
npm run test:e2e  # Playwright on the production build
```

Unit tests cover the pure modules in `src/lib/`: the zakat engine, nisab, Hijri
conversion (a century of round trips), payment windows across a hawl roll, cent
rounding, CSV import, metal by weight, the public calculator (including amounts
typed the way each language writes them), price feed parsing, input validation,
snapshot payloads, and every language's words against English.

End-to-end tests walk a full zakat year on a phone, carry the calculator into
a new account, visit every public page in every language, check the read-only
demo, legal and search files, and audit the main pages against WCAG 2.1 AA in
light and dark.

CI runs lint, typecheck, tests, a fresh migration, a schema-drift check, a
production build, the end-to-end suite, and a Docker build that must boot.

---

## 13. Running and deploying

### Local dev

```bash
npm install
npm run db:migrate   # create tables
npm run db:seed      # optional demo account
npm run dev          # http://localhost:3000
```

Demo: `demo@mizan.app` / `mizan1234`

### Docker

```bash
npm run docker:up    # http://localhost:3080
```

SQLite file on a persistent volume; migrations run on container start.

### Production (current setup)

1. **Turso** — free hosted SQLite (`mizan-prod`)
2. **Vercel** — serverless Next.js
3. Env vars: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `APP_URL`, `OPERATOR_NAME`, `CONTACT_EMAIL`; optional `ADMIN_EMAIL`, `DEMO_EMAIL`, `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` (see the README)
4. `vercel.json` runs `db:migrate` before each build

Fly.io config exists but is **not recommended** — free trial expires and suspends the app.

---

## 14. Design philosophy (summary)

| Principle | How Mizan implements it |
|---|---|
| No expiring dependencies | Local SQLite, manual prices, self-hosted auth |
| Scholarly differences made visible | Gold vs silver nisab, editable portions, notes on each category |
| Separation of concerns | Pure tested engine vs Next.js I/O layer |
| Honest disclaimers | Landing footer, category notes, README |
| Privacy | Per-user data isolation; session tokens hashed at rest |

---

## 15. What could come next

Shipped since the early README wishlist: metals suggest, yearly statement, year snapshots, the setup wizard, closing the year step by step, asnaf, installable PWA, metals by weight, Zakat al-Fitr, giving CSV, account controls, recovery codes, foreign-currency holdings (manual FX), hawl restart after a nisab dip, calendar-feed reminders, Umm al-Qura, the public calculator, a read-only demo, and legal and SEO pages.

Since then: eight languages with right-to-left layout, on the public pages and in the account; the guide, My zakat and the other free tools for people without an account; live nisab pages per currency; optional email and phone reminders; Google and two-step sign-in; and Mizan Neighbours (off by default). The inheritance, halal stock and qurbani tools were taken out, to keep Mizan about zakat.

Still worth considering, roughly in order of reach:

- A scholar's review of the rulings, and native speakers' of the translations (`docs/READINESS.md`)
- Shared encrypted ledger for 2–3 people (today: one user = one ledger)
- Mid-hawl nisab breach rules (estimate-labeled)

Do not build: bank sync, auto-pay rails, fatwa AI, live paid screening APIs.

---

## Quick reference

| | |
|---|---|
| **Live app** | https://mizan-sandy-eight.vercel.app |
| **Demo login** | `demo@mizan.app` / `mizan1234` |
| **Core math** | `src/lib/zakat.ts` |
| **DB schema** | `src/db/schema.ts` |
| **Auth** | `src/lib/auth.ts` + `session.ts` |
| **Deploy** | `vercel --prod` from the `mizan` folder |

That is Mizan end to end: a self-contained zakat calculator and ledger built to outlast paid API trials, with the fiqh encoded transparently and the hard math isolated in tested pure functions.
