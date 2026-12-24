import { afterEach, describe, expect, it, vi } from "vitest";
import { isPublicPath, send, track } from "./analytics";

describe("isPublicPath", () => {
  it("counts public pages in every language", () => {
    for (const p of [
      "/",
      "/calculator",
      "/ar",
      "/ar/calculator",
      "/fr/nisab",
      "/nisab/pkr",
      "/tr/nisab/try",
      "/zakat-al-fitr",
      "/fasts",
      "/guides",
      "/guides/zakat-on-gold",
    ]) {
      expect(isPublicPath(p)).toBe(true);
    }
  });

  it("never counts pages inside an account", () => {
    for (const p of [
      "/dashboard",
      "/giving",
      "/ar/dashboard",
      "/settings",
      "/begin",
      "/year",
      "/tools/forgive",
    ]) {
      expect(isPublicPath(p)).toBe(false);
    }
  });
});

describe("what is counted", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("names the page by its path alone, never what follows it in the address", () => {
    vi.stubEnv("NEXT_PUBLIC_PLAUSIBLE_DOMAIN", "mizan.example");
    const page = {
      location: {
        origin: "https://mizan.example",
        pathname: "/ask",
        href: "https://mizan.example/ask?q=can+I+give+it+to+my+sister#answer",
      },
    } as { location: object; plausible?: { q: unknown[] } };
    vi.stubGlobal("window", page);
    send("pageview");
    track("Share", { via: "copy" });
    expect(page.plausible!.q).toEqual([
      ["pageview", { u: "https://mizan.example/ask" }],
      ["Share", { props: { via: "copy" }, u: "https://mizan.example/ask" }],
    ]);
  });
});
