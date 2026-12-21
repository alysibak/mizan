import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { addressesCanBeConfirmed, adminToConfirm, isAdmin } = await import("./admin");

const OWNER = "Owner@Example.com";
const confirmed = { email: "owner@example.com", emailVerifiedAt: "2026-12-01T00:00:00Z" };
const unconfirmed = { email: "owner@example.com", emailVerifiedAt: null };

function emailOn() {
  vi.stubEnv("EMAIL_FROM", "Mizan <hello@mizan.test>");
  vi.stubEnv("APP_URL", "https://mizan.test");
  vi.stubEnv("RESEND_API_KEY", "re_test");
}

beforeEach(() => {
  for (const name of [
    "EMAIL_FROM",
    "APP_URL",
    "NEXT_PUBLIC_APP_URL",
    "VERCEL_PROJECT_PRODUCTION_URL",
    "RESEND_API_KEY",
    "EMAIL_OUTBOX_FILE",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
  ]) {
    vi.stubEnv(name, "");
  }
  vi.stubEnv("ADMIN_EMAIL", ` someone@else.com , ${OWNER} `);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("admin access", () => {
  it("needs a listed address", () => {
    emailOn();
    expect(isAdmin({ email: "stranger@example.com", emailVerifiedAt: "2026-12-01" })).toBe(false);
    expect(isAdmin(null)).toBe(false);
    vi.stubEnv("ADMIN_EMAIL", "");
    expect(isAdmin(confirmed)).toBe(false);
  });

  it("needs the address confirmed where it can be confirmed by email", () => {
    emailOn();
    expect(addressesCanBeConfirmed()).toBe(true);
    expect(isAdmin(confirmed)).toBe(true);
    expect(isAdmin(unconfirmed)).toBe(false);
    expect(adminToConfirm(unconfirmed)).toBe(true);
    expect(adminToConfirm(confirmed)).toBe(false);
    expect(adminToConfirm({ email: "stranger@example.com", emailVerifiedAt: null })).toBe(false);
  });

  it("needs it confirmed where Google sign-in can confirm it", () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "id.apps.googleusercontent.com");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    expect(addressesCanBeConfirmed()).toBe(true);
    expect(isAdmin(unconfirmed)).toBe(false);
    expect(adminToConfirm(unconfirmed)).toBe(true);
  });

  it("takes the address alone where nothing can confirm it, rather than lock the owner out", () => {
    expect(addressesCanBeConfirmed()).toBe(false);
    expect(isAdmin(unconfirmed)).toBe(true);
    expect(adminToConfirm(unconfirmed)).toBe(false);
  });
});
