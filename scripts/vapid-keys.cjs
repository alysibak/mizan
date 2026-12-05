#!/usr/bin/env node
// A new pair of keys for reminders that pop up on a phone (Web Push).
// Put both in the deployment's environment; keep the private one secret.
// Changing them later means each phone turns its reminder on again.
//
//   node scripts/vapid-keys.cjs
const { createECDH } = require("crypto");

const ecdh = createECDH("prime256v1");
ecdh.generateKeys();
let privateKey = ecdh.getPrivateKey();
if (privateKey.length < 32) privateKey = Buffer.concat([Buffer.alloc(32 - privateKey.length), privateKey]);

console.log(`VAPID_PUBLIC_KEY=${ecdh.getPublicKey().toString("base64url")}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey.toString("base64url")}`);
