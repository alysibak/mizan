// Which phone and browser a visitor holds, so "Put Mizan on your phone" opens
// on the steps for that browser, and whether Mizan already opens from the
// home screen. Read from the browser's own description of itself, in the
// browser: the pages are static, so the server never sees it.

export type Platform = "iphone" | "android" | "computer";

export interface Device {
  platform: Platform;
  /** Inside another app's browser (Facebook, Instagram, …), which cannot add to the home screen. */
  inApp: boolean;
  /** An iPhone browser other than Safari (Chrome, Firefox, Edge, Opera). */
  notSafari: boolean;
}

/** From the browser's own description of itself; touch points tell an iPad from a Mac. */
export function describeDevice(userAgent: string, maxTouchPoints = 0): Device {
  const facts = detectBrowser({ userAgent, maxTouchPoints });
  return {
    platform: facts.device,
    inApp: facts.inApp,
    notSafari: facts.device === "iphone" && /CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent),
  };
}

/** This browser's device. Browser only. */
export function thisDevice(): Device {
  return describeDevice(navigator.userAgent, navigator.maxTouchPoints);
}

/** One set of steps on /phone: each of these browsers adds to the home screen its own way. */
export type Guide = "safari" | "ios-chrome" | "chrome" | "samsung" | "edge" | "firefox" | "computer";

export const GUIDES: readonly Guide[] = ["safari", "ios-chrome", "chrome", "samsung", "edge", "firefox", "computer"];

/**
 * Where Safari on an iPhone keeps its Share button: behind ••• at the foot of
 * the screen since Safari 26 ("menu"), in the bar at the foot before it ("bar").
 */
export type SafariShare = "menu" | "bar";

export interface BrowserFacts {
  guide: Guide;
  /** An iPad counts as an iPhone: the steps are the same. */
  device: Platform;
  /** Inside another app's browser (Facebook, Instagram, …), which cannot add to the home screen. */
  inApp: boolean;
  safari: SafariShare;
}

/** The parts of `navigator` read here. */
export interface NavigatorLike {
  userAgent?: string;
  maxTouchPoints?: number;
  userAgentData?: { platform?: string } | null;
}

/**
 * The browser and phone, from navigator. Also sent to the page as a script
 * (BROWSER_SCRIPT) that runs before the steps are drawn, so it is written to
 * stand alone and to run on old phones: no outside names, no nested
 * functions, no `?.` or `??`.
 */
export function detectBrowser(nav: NavigatorLike): BrowserFacts {
  const ua = nav.userAgent || "";
  const data = nav.userAgentData;
  // iPadOS says it is a Mac; only touch tells them apart.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1);
  const android = !ios && (/Android/i.test(ua) || Boolean(data && data.platform === "Android"));
  // Links opened inside Facebook, Instagram, TikTok, Snapchat or LINE, the
  // Google app on an iPhone, or any Android app's own web view ("; wv)").
  const inApp =
    /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|musical_ly|BytedanceWebview|; wv\)/i.test(ua) || (ios && /GSA\//.test(ua));
  let guide: Guide = "computer";
  if (ios) guide = /CriOS\//.test(ua) ? "ios-chrome" : "safari";
  else if (android) {
    if (/SamsungBrowser\//.test(ua)) guide = "samsung";
    else if (/EdgA\//.test(ua)) guide = "edge";
    else if (/Firefox\//.test(ua)) guide = "firefox";
    // Chrome, and the browsers that copy it closely enough to share its steps.
    else guide = "chrome";
  }
  // Safari gives its own version; iOS 26 stopped raising the system's at 18.
  const version = /Version\/(\d+)/.exec(ua);
  const system = /OS (\d+)_/.exec(ua);
  const major = version ? Number(version[1]) : system ? Number(system[1]) : 26;
  return {
    guide: guide,
    device: ios ? "iphone" : android ? "android" : "computer",
    inApp: inApp,
    safari: major >= 26 ? "menu" : "bar",
  };
}

/**
 * Marks the page with what detectBrowser found: /phone shows the steps and
 * notes for it from these alone (see globals.css). Stands alone too, as part
 * of BROWSER_SCRIPT.
 */
export function markBrowser(
  root: { setAttribute(name: string, value: string): void; removeAttribute(name: string): void },
  facts: BrowserFacts,
): void {
  const set = {
    "data-phone-guide": facts.guide,
    "data-phone-device": facts.device,
    "data-phone-inapp": facts.inApp ? "" : null,
    // Safari's newer steps are the ones shown when nothing says otherwise.
    "data-phone-safari": facts.device === "iphone" && facts.safari === "bar" ? "bar" : null,
  } as Record<string, string | null>;
  for (const name in set) {
    const value = set[name];
    if (value === null) root.removeAttribute(name);
    else root.setAttribute(name, value);
  }
}

/**
 * Runs on /phone before the steps are drawn, so the visitor's own browser is
 * the one shown from the first paint, before the page's scripts arrive.
 */
export const BROWSER_SCRIPT = `try{(${markBrowser})(document.documentElement,(${detectBrowser})(navigator))}catch(e){}`;

export function isGuide(value: string | null | undefined): value is Guide {
  return (GUIDES as readonly string[]).includes(value ?? "");
}

/** This browser's facts. Browser only. */
export function thisBrowser(): BrowserFacts {
  return detectBrowser(navigator as NavigatorLike);
}

/** Opened from the home screen, as an app. Browser only. */
export function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}
