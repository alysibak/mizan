import AdminConfirmFirst from "@/components/AdminConfirmFirst";
import { emailEnabled } from "@/lib/email";
import { googleEnabled } from "@/lib/google";

/** What an admin page shows an admin address that is not confirmed yet. */
export default function ConfirmFirst({ email }: { email: string }) {
  return <AdminConfirmFirst email={email} canEmail={emailEnabled()} canGoogle={googleEnabled()} />;
}
