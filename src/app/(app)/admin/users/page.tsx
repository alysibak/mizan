import Link from "next/link";
import { redirect } from "next/navigation";
import { count, desc, gte } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { adminToConfirm, isAdmin } from "@/lib/admin";
import ConfirmFirst from "../ConfirmFirst";
import AdminTabs from "../AdminTabs";
import type { Metadata } from "next";

const PAGE_SIZE = 100;

function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  // SQLite CURRENT_TIMESTAMP has no zone marker but is UTC.
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso.replace(" ", "T")}Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

// The admin pages are in English only, as their words are.
export const metadata: Metadata = { title: "Who has entered" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const me = await getCurrentUser();
  if (me && adminToConfirm(me)) return <ConfirmFirst email={me.email} />;
  if (!me || !isAdmin(me)) {
    redirect("/dashboard");
  }

  const requested = Number((await searchParams).page);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;

  const [[total], [active7], [active30], rows] = await Promise.all([
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(users).where(gte(users.lastLoginAt, daysAgoIso(7))),
    db.select({ n: count() }).from(users).where(gte(users.lastLoginAt, daysAgoIso(30))),
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        createdAt: users.createdAt,
        lastLoginAt: users.lastLoginAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
  ]);
  const pages = Math.max(1, Math.ceil((total?.n ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-8">
      <header className="space-y-4">
        <h1 className="nums font-serif text-h1 text-ink md:text-h1-lg">Who has entered</h1>
        <AdminTabs current="/admin/users" />
        <p className="max-w-prose text-base text-sage">
          Accounts that registered on Mizan, with when they signed up and when
          they last signed in (UTC). Only visible to you. Ledgers stay private:
          nothing here shows what anyone holds or gives.
        </p>
      </header>

      <dl className="grid gap-6 sm:grid-cols-3">
        {[
          ["Accounts", total?.n ?? 0],
          ["Signed in, last 7 days", active7?.n ?? 0],
          ["Signed in, last 30 days", active30?.n ?? 0],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="label">{label}</dt>
            <dd className="mt-1 font-serif text-2xl text-ink nums">
              {Number(value).toLocaleString("en")}
            </dd>
          </div>
        ))}
      </dl>

      <div className="card overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-mist px-4 py-3 text-sm text-sage">
          <span>
            Page {page} of {pages}
          </span>
          <span className="flex gap-4">
            {page > 1 ? (
              <Link href={`/admin/users?page=${page - 1}`} className="font-semibold text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine">
                Newer
              </Link>
            ) : null}
            {page < pages ? (
              <Link href={`/admin/users?page=${page + 1}`} className="font-semibold text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine">
                Older
              </Link>
            ) : null}
          </span>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Accounts">
          <table className="w-full min-w-[32rem] text-start text-sm">
            <thead className="border-b border-mist text-sm text-sage">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-semibold">Name</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">Email</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">Signed up</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">Last signed in</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-b border-mist/70 last:border-0">
                  <td className="px-4 py-3 font-medium text-ink">{u.name}</td>
                  <td className="px-4 py-3 text-sage">{u.email}</td>
                  <td className="px-4 py-3 text-sage nums">
                    {formatWhen(u.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-sage nums">
                    {formatWhen(u.lastLoginAt)}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-start text-sage"
                  >
                    No accounts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
