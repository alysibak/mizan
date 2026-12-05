import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from "crypto";
import { describe, expect, it } from "vitest";
import { encryptPush, newVapidKeys, vapidAuthorization } from "./web-push-crypto";

const b64 = (b: Buffer) => b.toString("base64url");

/** What a browser does with a push message: an independent reading of RFC 8291. */
function decrypt(body: Buffer, ua: ReturnType<typeof createECDH>, auth: Buffer): Buffer {
  const salt = body.subarray(0, 16);
  const rs = body.readUInt32BE(16);
  const idlen = body.readUInt8(20);
  const asPublic = body.subarray(21, 21 + idlen);
  const record = body.subarray(21 + idlen);
  expect(rs).toBe(4096);
  expect(record.length).toBeLessThanOrEqual(rs);
  const shared = ua.computeSecret(asPublic);
  const info = Buffer.concat([Buffer.from("WebPush: info\0"), ua.getPublicKey(), asPublic]);
  const ikm = Buffer.from(hkdfSync("sha256", shared, auth, info, 32));
  const cek = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const decipher = createDecipheriv("aes-128-gcm", cek, nonce);
  decipher.setAuthTag(record.subarray(record.length - 16));
  const padded = Buffer.concat([decipher.update(record.subarray(0, record.length - 16)), decipher.final()]);
  // The last record ends with 0x02, then any padding of zeros.
  const end = padded.lastIndexOf(2);
  expect(padded.subarray(end + 1).every((b) => b === 0)).toBe(true);
  return padded.subarray(0, end);
}

describe("encryptPush", () => {
  it("matches the worked example in RFC 8291", () => {
    const as = createECDH("prime256v1");
    as.setPrivateKey(Buffer.from("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", "base64url"));
    const body = encryptPush(
      {
        p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
        auth: "BTBZMqHH6r4Tts7J_aSIgg",
      },
      Buffer.from("When I grow up, I want to be a watermelon"),
      { salt: Buffer.from("DGv6ra1nlYgDCS1FRnbzlw", "base64url"), ecdh: as },
    );
    expect(b64(body)).toBe(
      "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
    );
  });

  it("can be read by the phone it is for, and no other", () => {
    const ua = createECDH("prime256v1");
    ua.generateKeys();
    const auth = randomBytes(16);
    const message = Buffer.from(JSON.stringify({ title: "يوم الزكاة", body: "Zakat day", url: "/ar", tag: "zakat" }));
    const body = encryptPush({ p256dh: b64(ua.getPublicKey()), auth: b64(auth) }, message);
    expect(decrypt(body, ua, auth).equals(message)).toBe(true);

    const other = createECDH("prime256v1");
    other.generateKeys();
    expect(() => decrypt(body, other, auth)).toThrow();
    expect(() => decrypt(body, ua, randomBytes(16))).toThrow();
  });

  it("is different every time", () => {
    const ua = createECDH("prime256v1");
    ua.generateKeys();
    const target = { p256dh: b64(ua.getPublicKey()), auth: b64(randomBytes(16)) };
    const a = encryptPush(target, Buffer.from("x"));
    const b = encryptPush(target, Buffer.from("x"));
    expect(a.equals(b)).toBe(false);
  });

  it("refuses a message too long for one record", () => {
    const ua = createECDH("prime256v1");
    ua.generateKeys();
    const target = { p256dh: b64(ua.getPublicKey()), auth: b64(randomBytes(16)) };
    expect(() => encryptPush(target, Buffer.alloc(4096))).toThrow();
  });
});

describe("vapidAuthorization", () => {
  const keys = { ...newVapidKeys(), subject: "mailto:hello@mizan.example" };

  it("signs a short-lived note for the push service it goes to", () => {
    const now = Date.UTC(2027, 0, 10, 6, 17);
    const header = vapidAuthorization("https://fcm.googleapis.com/fcm/send/abc", keys, now);
    const match = /^vapid t=([^,]+), k=(.+)$/.exec(header);
    expect(match).not.toBeNull();
    const [token, k] = [match![1], match![2]];
    expect(k).toBe(keys.publicKey);

    const [head, claims, signature] = token.split(".");
    expect(JSON.parse(Buffer.from(head, "base64url").toString())).toEqual({ typ: "JWT", alg: "ES256" });
    expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toEqual({
      aud: "https://fcm.googleapis.com",
      exp: Math.floor(now / 1000) + 12 * 3600,
      sub: "mailto:hello@mizan.example",
    });

    const pub = Buffer.from(keys.publicKey, "base64url");
    const key = createPublicKey({
      key: { kty: "EC", crv: "P-256", x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33, 65)) },
      format: "jwk",
    });
    const sig = Buffer.from(signature, "base64url");
    expect(sig.length).toBe(64);
    expect(verify("sha256", Buffer.from(`${head}.${claims}`), { key, dsaEncoding: "ieee-p1363" }, sig)).toBe(true);
    expect(verify("sha256", Buffer.from(`${head}.x${claims}`), { key, dsaEncoding: "ieee-p1363" }, sig)).toBe(false);
  });

  it("makes keys of the right size", () => {
    for (let i = 0; i < 20; i++) {
      const pair = newVapidKeys();
      expect(Buffer.from(pair.publicKey, "base64url").length).toBe(65);
      expect(Buffer.from(pair.privateKey, "base64url").length).toBe(32);
    }
  });
});
