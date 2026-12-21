"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/**
 * This site's address as the visitor's own browser shows it, for the address
 * bars drawn on /phone. Known only in the browser, so blank until then.
 */
export default function PageHost() {
  return useSyncExternalStore(
    noSubscribe,
    () => window.location.host,
    () => "",
  );
}
