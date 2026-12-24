import { renderSVG } from "uqr";
import { MizanIcon } from "@/components/public/PhonePictures";
import { LOCALES, LOCALE_INFO } from "@/i18n/config";
import { siteUrl } from "@/lib/site";

/**
 * The clinic's slide. Every size is a share of the slide's own width, so it
 * reads the same as a thumbnail, on paper and on a projector. Black on white
 * in either theme: projectors wash out anything paler.
 */
export default function KitSlide({ className = "" }: { className?: string }) {
  const target = new URL("/guide", siteUrl());
  const qr = renderSVG(target.toString(), {
    border: 0,
    ecc: "M",
    blackColor: "#000000",
    whiteColor: "#ffffff",
  }).replace("<svg", '<svg aria-hidden="true" focusable="false"');
  return (
    <div className={"[container-type:inline-size] " + className}>
      <section
        aria-label="Slide"
        className="flex aspect-video w-full flex-col justify-between bg-white p-[5cqw] text-black"
      >
        <p className="flex items-center gap-[1.4cqw] font-serif text-[2.6cqw]">
          <MizanIcon className="h-[4.2cqw] w-[4.2cqw]" />
          Mizan · الميزان
        </p>
        <div className="flex items-center justify-between gap-[5cqw]">
          <div className="min-w-0">
            <p className="font-serif text-[5.4cqw] leading-[1.08]">Work out your zakat in five minutes</p>
            <p className="mt-[2.4cqw] text-[2.5cqw] leading-snug">It is free, with no sign-up, and what you type stays on your phone.</p>
            <p className="mt-[0.8cqw] text-[2.5cqw] leading-snug">Volunteers can sit with you after the prayer</p>
          </div>
          <div
            className="aspect-square w-[25cqw] shrink-0 [&>svg]:h-full [&>svg]:w-full"
            role="img"
            aria-label={`Scan to open the guide: ${target.toString()}`}
            dangerouslySetInnerHTML={{ __html: qr }}
          />
        </div>
        <div>
          {/* Each name isolated, so two right-to-left names never swap places. */}
          <p className="text-[1.9cqw] leading-snug">
            {LOCALES.map((l, i) => (
              <span key={l}>
                {i > 0 ? " · " : ""}
                <bdi>{LOCALE_INFO[l].name}</bdi>
              </span>
            ))}
          </p>
          <p className="mt-[0.6cqw] text-[2.2cqw] font-semibold" dir="ltr">
            {target.host}
            {target.pathname}
          </p>
        </div>
      </section>
    </div>
  );
}
