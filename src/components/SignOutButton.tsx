"use client";

import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { localePath, type Locale } from "@/i18n/config";
import type { AppMessages } from "@/i18n/app/en";
import { useAppText } from "@/components/AppText";
import { IconSignOut } from "./icons";

/** End this session on the server, then leave for the home page in the account's language. */
export async function signOut(router: ReturnType<typeof useRouter>, locale: Locale, t: AppMessages) {
  const res = await sendJson("/api/auth/logout", "POST", undefined, t.nav.couldNotSignOut);
  if (!res.ok) {
    window.alert(`${res.error}\n\n${t.nav.stillSignedIn}`);
    return;
  }
  router.push(localePath(locale, "/"));
  router.refresh();
}

export default function SignOutButton({
  className,
  label,
  icon = true,
}: {
  className?: string;
  label?: string;
  icon?: boolean;
}) {
  const router = useRouter();
  const { locale, t } = useAppText();

  return (
    <button
      type="button"
      onClick={() => void signOut(router, locale, t)}
      className={
        className ?? "btn-ghost w-full justify-center text-danger md:hidden"
      }
    >
      {icon ? <IconSignOut className="h-5 w-5" /> : null}
      {label ?? t.nav.signOut}
    </button>
  );
}
