import { afterEach, describe, expect, it, vi } from "vitest";
import { androidApp, assetLinks } from "./android";

const FP = Array.from({ length: 32 }, (_, i) => (i * 7).toString(16).padStart(2, "0").slice(-2)).join(":");

describe("the Play Store app's asset links", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("serves nothing until the package and fingerprint are set", () => {
    vi.stubEnv("ANDROID_PACKAGE", "");
    vi.stubEnv("ANDROID_CERT_SHA256", "");
    expect(assetLinks()).toBeNull();
    vi.stubEnv("ANDROID_PACKAGE", "org.example.mizan");
    expect(assetLinks()).toBeNull();
  });

  it("lists the package and every well-formed fingerprint, in capitals", () => {
    vi.stubEnv("ANDROID_PACKAGE", "org.example.mizan");
    vi.stubEnv("ANDROID_CERT_SHA256", `${FP}, not-a-fingerprint`);
    expect(androidApp()).toEqual({ packageName: "org.example.mizan", fingerprints: [FP.toUpperCase()] });
    expect(assetLinks()?.[0].target.sha256_cert_fingerprints).toEqual([FP.toUpperCase()]);
  });

  it("refuses a package name that is not one", () => {
    vi.stubEnv("ANDROID_PACKAGE", "mizan");
    vi.stubEnv("ANDROID_CERT_SHA256", FP);
    expect(androidApp()).toBeNull();
  });
});
