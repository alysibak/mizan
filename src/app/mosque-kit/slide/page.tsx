import type { Metadata } from "next";
import KitSlide from "@/components/public/KitSlide";
import SlideControls from "@/components/public/SlideControls";

export const metadata: Metadata = {
  title: "The zakat clinic slide",
  description: "A slide for the screen in the prayer hall: work out your zakat in five minutes, with a code that opens the guide.",
  alternates: { canonical: "/mosque-kit/slide" },
  // A tool for the room, not a page to arrive at from a search.
  robots: { index: false },
};

/** The slide alone, as large as the window allows, for a screen or a projector. */
export default function SlidePage() {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-black">
      <h1 className="sr-only">The zakat clinic slide</h1>
      <SlideControls />
      <div className="flex w-full flex-1 items-center justify-center">
        <KitSlide className="w-[min(100vw,177.78dvh)]" />
      </div>
    </main>
  );
}
