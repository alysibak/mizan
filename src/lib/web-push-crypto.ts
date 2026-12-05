/**
 * Web Push without a library: a message encrypted for one phone (RFC 8291,
 * "aes128gcm") and the signed note that says it comes from this server
 * (VAPID, RFC 8292). Node's own crypto does all of it. Pure apart from the
 * random salt and keys, which tests can pass in.
 */
import {
  createCipheriv,
  createECDH,
  createHmac,
  createPrivateKey,
  randomBytes,
  sign,
  type ECDH,
} from "crypto";

const RECORD_SIZE = 4096;

function hmac(key: Buffer, data: Buffer): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

/** HKDF (RFC 5869) for one block of output, which is all Web Push needs. */
function hkdf(salt: Buffer, ikm: Buffer, info: Buffer, length: number): Buffer {
  const prk = hmac(salt, ikm);
  return hmac(prk, Buffer.concat([info, Buffer.from([1])])).subarray(0, length);
}

const label = (text: string) => Buffer.concat([Buffer.from(text, "latin1"), Buffer.from([0])]);

/**
 * The body to POST to a phone's push address: a header (salt, record size,
 * this message's public key) and one encrypted record.
 */
export function encryptPush(
  target: { p256dh: string; auth: string },
  plaintext: Buffer,
  opts: { salt?: Buffer; ecdh?: ECDH } = {},
): Buffer {
  const uaPublic = Buffer.from(target.p256dh, "base64url");
  const authSecret = Buffer.from(target.auth, "base64url");
  const salt = opts.salt ?? randomBytes(16);
  const ecdh = opts.ecdh ?? createECDH("prime256v1");
  if (!opts.ecdh) ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(uaPublic);

  const ikm = hkdf(authSecret, shared, Buffer.concat([label("WebPush: info"), uaPublic, asPublic]), 32);
  const cek = hkdf(salt, ikm, label("Content-Encoding: aes128gcm"), 16);
  const nonce = hkdf(salt, ikm, label("Content-Encoding: nonce"), 12);

  if (plaintext.length + 1 + 16 > RECORD_SIZE) throw new Error("A push message must be short.");
  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  // 0x02 marks the last (here the only) record.
  const record = Buffer.concat([cipher.update(Buffer.concat([plaintext, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);

  const header = Buffer.alloc(21);
  salt.copy(header, 0);
  header.writeUInt32BE(RECORD_SIZE, 16);
  header.writeUInt8(asPublic.length, 20);
  return Buffer.concat([header, asPublic, record]);
}

export interface VapidKeys {
  /** The uncompressed P-256 public key, URL-safe base64 (what the browser is given). */
  publicKey: string;
  /** The 32-byte private key, URL-safe base64. */
  privateKey: string;
  /** Who to contact about these messages: a mailto: or https: address. */
  subject: string;
}

/** The Authorization header that proves a push comes from this server, good for 12 hours. */
export function vapidAuthorization(endpoint: string, keys: VapidKeys, now = Date.now()): string {
  const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${b64({ typ: "JWT", alg: "ES256" })}.${b64({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 3600,
    sub: keys.subject,
  })}`;
  const pub = Buffer.from(keys.publicKey, "base64url");
  const key = createPrivateKey({
    key: {
      kty: "EC",
      crv: "P-256",
      d: padded(Buffer.from(keys.privateKey, "base64url")).toString("base64url"),
      x: pub.subarray(1, 33).toString("base64url"),
      y: pub.subarray(33, 65).toString("base64url"),
    },
    format: "jwk",
  });
  const signature = sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${unsigned}.${signature.toString("base64url")}, k=${keys.publicKey}`;
}

/** A private key is 32 bytes; one that starts with zeros can come back shorter. */
function padded(key: Buffer): Buffer {
  return key.length >= 32 ? key : Buffer.concat([Buffer.alloc(32 - key.length), key]);
}

/** A new pair of keys for VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY. */
export function newVapidKeys(): { publicKey: string; privateKey: string } {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    publicKey: ecdh.getPublicKey().toString("base64url"),
    privateKey: padded(ecdh.getPrivateKey()).toString("base64url"),
  };
}
