import type { ReactNode } from "react";

/**
 * One line of the Settings register: a small picture, its name and where it
 * stands now, opened with a tap to change it in place. Lines sit together on
 * a card, hairlines between them. `id` is the address a link opens it from
 * (/settings#id).
 */
export default function SettingsGroup({
  id,
  icon,
  title,
  now,
  open = false,
  children,
}: {
  id: string;
  icon: ReactNode;
  title: ReactNode;
  /** Where it stands, in a few words, so it can be read without opening. */
  now?: ReactNode;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <div id={id} className="scroll-mt-20">
      <details open={open} className="group">
        <summary className="row cursor-pointer list-none px-4 hover:bg-paper focus-visible:outline-offset-[-3px] sm:px-5 [&::-webkit-details-marker]:hidden">
          {icon}
          <span className="min-w-0">
            <span className="row-title">{title}</span>
            {now ? <span className="row-detail whitespace-normal nums">{now}</span> : null}
          </span>
          <span aria-hidden className="text-sage">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5 transition-transform duration-200 group-open:rotate-180"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </summary>
        <div className="space-y-6 border-t border-mist px-4 pb-6 pt-5 sm:px-5">{children}</div>
      </details>
    </div>
  );
}
