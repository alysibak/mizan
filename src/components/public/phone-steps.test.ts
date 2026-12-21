import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PICTURED } from "./PhonePictures";
import { LOCALES } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

describe("Put Mizan on your phone", () => {
  it("has a step's words for every picture, in every language", () => {
    const en = messagesFor("en").phone.steps;
    for (const locale of LOCALES) {
      const steps = messagesFor(locale).phone.steps;
      for (const [browser, pictures] of Object.entries(PICTURED)) {
        expect(steps[browser as keyof typeof steps], `${locale}: ${browser}`).toHaveLength(pictures.length);
      }
      expect(steps.firefox, locale).toHaveLength(en.firefox.length);
      expect(steps.computer, locale).toHaveLength(en.computer.length);
    }
  });

  it("has a real screenshot of Mizan behind the pictures in every language", () => {
    for (const locale of LOCALES) {
      expect(fs.existsSync(path.join("public", "phone", `home-${locale}.webp`)), locale).toBe(true);
    }
  });
});
