import { describe, expect, it } from "vitest";
import {
  BROWSER_SCRIPT,
  describeDevice,
  detectBrowser,
  isGuide,
  markBrowser,
  type BrowserFacts,
  type NavigatorLike,
} from "./device";

// What each browser says about itself (navigator.userAgent), late 2026.
const SAFARI_26 = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1";
const SAFARI_27 = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.1 Mobile/15E148 Safari/604.1";
const SAFARI_18 = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15";
const IOS_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1";
const IOS_FIREFOX = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/146.0 Mobile/15E148 Safari/605.1.15";
const IOS_INSTAGRAM = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 412.0.0.35.87 (iPhone15,3; iOS 18_6; en_GB; en-GB; scale=3.00; 1290x2796; 830216544)";
const IOS_FACEBOOK = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/512.0.0.41.106;FBBV/739432451]";
const ANDROID_CHROME = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const SAMSUNG = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36";
const ANDROID_EDGE = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 EdgA/143.0.3650.66";
const ANDROID_FIREFOX = "Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0";
const ANDROID_OPERA = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36 OPR/93.0.4585.78";
const ANDROID_WEBVIEW = "Mozilla/5.0 (Linux; Android 13; SM-S918B Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/119.0.6045.193 Mobile Safari/537.36";
const WINDOWS_CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const MAC_SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15";

const phone = (userAgent: string, rest: Partial<NavigatorLike> = {}): BrowserFacts =>
  detectBrowser({ userAgent, maxTouchPoints: 5, ...rest });
const computer = (userAgent: string): BrowserFacts => detectBrowser({ userAgent, maxTouchPoints: 0 });

describe("detectBrowser", () => {
  it("knows Safari on an iPhone, and where this Safari keeps its Share button", () => {
    expect(phone(SAFARI_26)).toEqual({ guide: "safari", device: "iphone", inApp: false, safari: "menu" });
    expect(phone(SAFARI_27).safari).toBe("menu");
    expect(phone(SAFARI_18).safari).toBe("bar");
  });

  it("tells an iPad, which says it is a Mac, from a Mac by touch", () => {
    expect(phone(IPAD)).toMatchObject({ guide: "safari", device: "iphone", safari: "menu" });
    expect(computer(MAC_SAFARI)).toMatchObject({ guide: "computer", device: "computer" });
  });

  it("knows Chrome on an iPhone, and gives the other iPhone browsers Safari's steps", () => {
    expect(phone(IOS_CHROME)).toMatchObject({ guide: "ios-chrome", device: "iphone", inApp: false });
    expect(phone(IOS_FIREFOX)).toMatchObject({ guide: "safari", device: "iphone" });
  });

  it("knows each Android browser with steps of its own", () => {
    expect(phone(ANDROID_CHROME)).toMatchObject({ guide: "chrome", device: "android", inApp: false });
    expect(phone(SAMSUNG).guide).toBe("samsung");
    expect(phone(ANDROID_EDGE).guide).toBe("edge");
    expect(phone(ANDROID_FIREFOX)).toMatchObject({ guide: "firefox", device: "android" });
    // Opera and the like copy Chrome closely enough to share its steps.
    expect(phone(ANDROID_OPERA).guide).toBe("chrome");
    // An Android browser that hides its system in the user agent still says so in its hints.
    expect(phone("Mozilla/5.0 (Linux; K) Chrome/143.0.0.0 Mobile", { userAgentData: { platform: "Android" } }).device).toBe(
      "android",
    );
  });

  it("knows a page opened inside another app", () => {
    expect(phone(IOS_INSTAGRAM)).toMatchObject({ guide: "safari", inApp: true });
    expect(phone(IOS_FACEBOOK)).toMatchObject({ guide: "safari", inApp: true, safari: "bar" });
    expect(phone(ANDROID_WEBVIEW)).toMatchObject({ guide: "chrome", device: "android", inApp: true });
  });

  it("knows a computer, and never stops on a browser that says nothing", () => {
    expect(computer(WINDOWS_CHROME)).toEqual({ guide: "computer", device: "computer", inApp: false, safari: "menu" });
    expect(detectBrowser({})).toMatchObject({ guide: "computer", device: "computer" });
  });
});

describe("describeDevice", () => {
  it("still answers the calendar and the install hint as before", () => {
    expect(describeDevice(SAFARI_18, 5)).toEqual({ platform: "iphone", inApp: false, notSafari: false });
    expect(describeDevice(IOS_CHROME, 5)).toEqual({ platform: "iphone", inApp: false, notSafari: true });
    expect(describeDevice(IPAD, 0).platform).toBe("computer");
    expect(describeDevice(ANDROID_WEBVIEW, 5)).toEqual({ platform: "android", inApp: true, notSafari: false });
  });
});

/** An element that records its attributes, for markBrowser. */
function element() {
  const attributes = new Map<string, string>();
  return {
    attributes,
    setAttribute: (name: string, value: string) => void attributes.set(name, value),
    removeAttribute: (name: string) => void attributes.delete(name),
  };
}

describe("markBrowser", () => {
  it("marks the page with the guide, and the rest only where it applies", () => {
    const root = element();
    root.setAttribute("data-phone-inapp", "");
    markBrowser(root, phone(SAFARI_18));
    expect(Object.fromEntries(root.attributes)).toEqual({
      "data-phone-guide": "safari",
      "data-phone-device": "iphone",
      "data-phone-safari": "bar",
    });
    markBrowser(root, phone(ANDROID_WEBVIEW));
    expect(Object.fromEntries(root.attributes)).toEqual({
      "data-phone-guide": "chrome",
      "data-phone-device": "android",
      "data-phone-inapp": "",
    });
  });
});

describe("BROWSER_SCRIPT", () => {
  it("marks the page on its own, before anything else has loaded", () => {
    const root = element();
    new Function("document", "navigator", BROWSER_SCRIPT)({ documentElement: root }, { userAgent: SAMSUNG, maxTouchPoints: 5 });
    expect(root.attributes.get("data-phone-guide")).toBe("samsung");
    expect(root.attributes.get("data-phone-device")).toBe("android");
  });

  it("never stops the page, whatever the browser", () => {
    expect(() => new Function("document", "navigator", BROWSER_SCRIPT)({}, {})).not.toThrow();
    expect(() => new Function("document", "navigator", BROWSER_SCRIPT)(undefined, undefined)).not.toThrow();
    expect(BROWSER_SCRIPT).not.toMatch(/\?\.|\?\?/);
  });
});

describe("isGuide", () => {
  it("knows the guides, and nothing else", () => {
    expect(isGuide("samsung")).toBe(true);
    expect(isGuide("opera")).toBe(false);
    expect(isGuide(null)).toBe(false);
  });
});
