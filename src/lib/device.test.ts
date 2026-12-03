import { describe, expect, it } from "vitest";
import { describeDevice } from "./device";

const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const IOS_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/138.0.7204.156 Mobile/15E148 Safari/604.1";
const IOS_FACEBOOK = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/512.0.0.41.106;FBBV/739432451]";
const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const ANDROID_CHROME = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36";
const ANDROID_WEBVIEW = "Mozilla/5.0 (Linux; Android 13; SM-S918B Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/119.0.6045.193 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36";

describe("describeDevice", () => {
  it("knows an iPhone, and Safari from the other iPhone browsers", () => {
    expect(describeDevice(SAFARI, 5)).toEqual({ platform: "iphone", inApp: false, notSafari: false });
    expect(describeDevice(IOS_CHROME, 5)).toEqual({ platform: "iphone", inApp: false, notSafari: true });
  });

  it("knows a page opened inside another app", () => {
    expect(describeDevice(IOS_FACEBOOK, 5).inApp).toBe(true);
    expect(describeDevice(ANDROID_WEBVIEW, 5)).toEqual({ platform: "android", inApp: true, notSafari: false });
  });

  it("tells an iPad, which says it is a Mac, from a Mac by touch", () => {
    expect(describeDevice(IPAD, 5).platform).toBe("iphone");
    expect(describeDevice(IPAD, 0).platform).toBe("computer");
  });

  it("knows Android and computers", () => {
    expect(describeDevice(ANDROID_CHROME, 5)).toEqual({ platform: "android", inApp: false, notSafari: false });
    expect(describeDevice(WINDOWS, 0)).toEqual({ platform: "computer", inApp: false, notSafari: false });
  });
});
