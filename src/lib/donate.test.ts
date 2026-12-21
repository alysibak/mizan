import { afterEach, describe, expect, it, vi } from "vitest";
import { donateUrl } from "./donate";

describe("donation address", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is missing until DONATE_URL is set, so there is no page and no link", () => {
    vi.stubEnv("DONATE_URL", "");
    expect(donateUrl()).toBeNull();
    vi.stubEnv("DONATE_URL", "   ");
    expect(donateUrl()).toBeNull();
  });

  it("takes only a plain https link", () => {
    vi.stubEnv("DONATE_URL", "http://example.org/give");
    expect(donateUrl()).toBeNull();
    vi.stubEnv("DONATE_URL", "javascript:alert(1)");
    expect(donateUrl()).toBeNull();
    vi.stubEnv("DONATE_URL", "not a link");
    expect(donateUrl()).toBeNull();
    vi.stubEnv("DONATE_URL", " https://example.org/give ");
    expect(donateUrl()).toBe("https://example.org/give");
  });
});
