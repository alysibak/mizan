import ForgottenWealthTool from "@/components/ForgottenWealthTool";
import { accountTitle } from "@/i18n/app/page-title";

export async function generateMetadata() {
  return accountTitle((t) => t.closeYear.steps.forgotten);
}

export default function ForgottenPage() {
  return <ForgottenWealthTool />;
}
