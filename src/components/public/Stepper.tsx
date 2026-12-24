/**
 * Where someone is in the questions, as a calm row of short segments: one
 * for each question, those reached filled. The words beside it ("Step 2 of
 * 5") say the same for screen readers, so the row itself is hidden from them.
 */
export default function Stepper({
  n,
  total,
  tone = "page",
  className = "",
}: {
  /** The question they are on, counted from 1. */
  n: number;
  total: number;
  /** On the page, or on the night panel. */
  tone?: "page" | "night";
  className?: string;
}) {
  const night = tone === "night";
  return (
    <ol className={"flex gap-1 " + className} aria-hidden>
      {Array.from({ length: Math.max(1, total) }, (_, i) => (
        <li
          key={i}
          className={
            "h-1 min-w-0 flex-1 rounded-full transition-colors duration-200 " +
            (i < n ? (night ? "bg-gold" : "bg-pine") : night ? "bg-white/20" : "bg-mist")
          }
        />
      ))}
    </ol>
  );
}
