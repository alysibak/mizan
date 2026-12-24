"use client";

import { useRouter } from "next/navigation";
import { useAppText } from "@/components/AppText";
import { signOut } from "@/components/SignOutButton";
import { IconSignOut } from "@/components/icons";

/** On a phone, the last line of Settings: signing out, a row like the ones above it. */
export default function SignOutRow() {
  const router = useRouter();
  const { locale, t } = useAppText();
  return (
    <button
      type="button"
      onClick={() => void signOut(router, locale, t)}
      className="row px-4 focus-visible:outline-offset-[-3px] sm:px-5 md:hidden"
    >
      <IconSignOut />
      <span className="row-title">{t.nav.signOut}</span>
    </button>
  );
}
