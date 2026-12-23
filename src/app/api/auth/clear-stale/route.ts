import { redirect } from "next/navigation";
import { destroySession } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

/**
 * Clear a session cookie that no longer opens an account, then send the
 * visitor to login. Only such a one: this is a plain address, and following a
 * link to it must not sign anybody out.
 */
export async function GET() {
  if (await getCurrentUser()) redirect("/dashboard");
  await destroySession();
  redirect("/login");
}
