"use client";

import "./globals.css";
import { useEffect } from "react";
import TroublePage from "@/components/TroublePage";
import { crashNote, sendCrash } from "@/lib/crash-report";

/** Last resort when the root layout itself fails. Keeps its own <html>. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    sendCrash(crashNote(`${error.name}: ${error.message}${error.digest ? ` [${error.digest}]` : ""}`));
  }, [error]);
  return (
    <html lang="en">
      <body>
        <TroublePage kind="broken" reference={error.digest} />
      </body>
    </html>
  );
}
