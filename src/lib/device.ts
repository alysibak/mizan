// Which phone a visitor holds, and whether Mizan already opens from its home
// screen, so the page shows one set of steps and not two.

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
  // iPadOS reports itself as a Mac with touch.
  const ios = /iphone|ipad|ipod/i.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  const android = !ios && /android/i.test(userAgent);
  return {
    platform: ios ? "iphone" : android ? "android" : "computer",
    // "; wv)" marks Android's web view, which apps use for links opened inside them.
    inApp: /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|musical_ly|BytedanceWebview|; wv\)/i.test(userAgent),
    notSafari: ios && /CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent),
  };
}

/** This browser's device. Browser only. */
export function thisDevice(): Device {
  return describeDevice(navigator.userAgent, navigator.maxTouchPoints);
}

/** Opened from the home screen, as an app. Browser only. */
export function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}
