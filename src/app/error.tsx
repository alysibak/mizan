"use client";

import { useEffect } from "react";
import TroublePage from "@/components/TroublePage";
import { crashNote, sendCrash } from "@/lib/crash-report";

/** Shown when a page fails to render. The digest matches the server log line. */
export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    sendCrash(crashNote(`${error.name}: ${error.message}${error.digest ? ` [${error.digest}]` : ""}`));
  }, [error]);
  return <TroublePage kind="broken" reference={error.digest} />;
}
