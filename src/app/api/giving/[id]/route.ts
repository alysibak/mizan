import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { givingRecords } from "@/db/schema";
import { firstIssue, givingChangeSchema } from "@/lib/validation";
import { errorJson, readJson, writableUser } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

/** Change a gift: the whole gift is sent and checked, as when it was noted. */
export async function PATCH(request: Request, { params }: Ctx) {
  const { user, response } = await writableUser();
  if (response) return response;
  const { id } = await params;
  const parsed = givingChangeSchema.safeParse(await readJson(request));
  if (!parsed.success) return errorJson(firstIssue(parsed.error), 400);
  const data = {
    ...parsed.data,
    // Asnaf tags describe zakat recipients only.
    asnaf: parsed.data.type === "zakat" ? (parsed.data.asnaf ?? null) : null,
  };
  const [row] = await db
    .update(givingRecords)
    .set(data)
    .where(and(eq(givingRecords.id, id), eq(givingRecords.userId, user.id)))
    .returning();
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const { user, response } = await writableUser();
  if (response) return response;
  const { id } = await params;
  const [row] = await db
    .delete(givingRecords)
    .where(and(eq(givingRecords.id, id), eq(givingRecords.userId, user.id)))
    .returning({ id: givingRecords.id });
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
