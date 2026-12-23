import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { isDemoUser } from "@/lib/demo";
import { ensureExample, forgetOldContacts, membersOf, membershipsOf, neighboursMode, partnerDesk } from "@/lib/neighbours-store";
import PartnerDesk from "@/components/neighbours/PartnerDesk";
import { ExampleBanner } from "@/components/neighbours/NeedBits";

export const dynamic = "force-dynamic";

/** Everything a mosque does on Neighbours, on one page. */
export default async function PartnerPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  // Off hides the desk too: its actions are refused, and its pledges carry
  // givers' names and contacts.
  if (neighboursMode() === "off") notFound();
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/partner");
  await ensureExample();
  await forgetOldContacts();
  const mine = await membershipsOf(user.id);
  if (!mine.length) {
    return (
      <div>
        <h1 className="font-serif text-h1 text-ink sm:text-h1-lg">Mosque desk</h1>
        <p className="mt-3 text-base leading-relaxed text-sage">
          Your account is not part of a mosque on Mizan Neighbours yet. If your mosque would like to take part, read{" "}
          <Link
            href="/neighbours/for-mosques"
            className="text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine"
          >
            what taking part means
          </Link>
          . If it already does, ask its lead to add you with the email you signed in with.
        </p>
      </div>
    );
  }
  const wanted = (await searchParams).p;
  const current = mine.find((m) => m.partner.slug === wanted) ?? mine[0];
  const [desk, members] = await Promise.all([partnerDesk(current.partner.id), membersOf(current.partner.id)]);
  const readOnly = isDemoUser(user);

  return (
    <div className="space-y-6">
      {current.partner.example ? <ExampleBanner /> : null}
      {mine.length > 1 ? (
        // Which desk: names in a line, the open one in ink and underlined.
        <nav aria-label="Your mosques" className="flex flex-wrap gap-x-6 border-b border-mist">
          {mine.map((m) => (
            <Link
              key={m.partner.id}
              href={`/partner?p=${m.partner.slug}`}
              aria-current={m.partner.id === current.partner.id ? "page" : undefined}
              className="-mb-px inline-flex min-h-[48px] items-center border-b-2 border-transparent text-label font-semibold text-pine hover:text-ink aria-[current=page]:border-ink aria-[current=page]:text-ink"
            >
              {m.partner.name}
            </Link>
          ))}
        </nav>
      ) : null}
      <PartnerDesk
        partner={current.partner}
        role={current.role === "lead" ? "lead" : "member"}
        userId={user.id}
        readOnly={readOnly}
        desk={desk.map((d) => ({
          ...d,
          // What the desk needs from each promise: never more than the mosque needs to match a payment.
          pledges: d.pledges.map((p) => ({
            id: p.id,
            code: p.code,
            amount: p.amount,
            received: p.received,
            name: p.name,
            contact: p.contact,
            status: p.status,
            createdAt: p.createdAt,
          })),
        }))}
        members={members.map((m) => ({ userId: m.userId, name: m.name, email: m.email, role: m.role }))}
      />
    </div>
  );
}
