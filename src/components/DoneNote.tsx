import { IconTick } from "@/components/icons";

/**
 * Something worked: a small tick and the words, calm, where the action was
 * ("A link is on its way", "Your email is confirmed"). A live region unless
 * the page opened with it, so a screen reader hears it as news only when it is.
 */
export default function DoneNote({
  children,
  live = true,
  className = "",
}: {
  children: React.ReactNode;
  live?: boolean;
  className?: string;
}) {
  return (
    <p role={live ? "status" : undefined} className={"flex items-start gap-2 text-base text-ink " + className}>
      <IconTick className="mt-[0.2em] h-5 w-5 shrink-0 text-gain" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
