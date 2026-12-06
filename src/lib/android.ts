// The Play Store app: the installable site wrapped as a Trusted Web Activity,
// which opens it full-screen. Android trusts the wrapper only when this site
// lists the app's package and signing-key fingerprint at
// /.well-known/assetlinks.json. Both come from the Play Console once the app
// exists; until they are set, nothing is served.
//
//   ANDROID_PACKAGE      "org.example.mizan"
//   ANDROID_CERT_SHA256  "AB:CD:…" (32 pairs; comma-separated for more than one)

const PACKAGE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export function androidApp(): { packageName: string; fingerprints: string[] } | null {
  const packageName = process.env.ANDROID_PACKAGE?.trim();
  const fingerprints = (process.env.ANDROID_CERT_SHA256 ?? "")
    .split(",")
    .map((f) => f.trim().toUpperCase())
    .filter((f) => FINGERPRINT.test(f));
  return packageName && PACKAGE.test(packageName) && fingerprints.length ? { packageName, fingerprints } : null;
}

/** The Digital Asset Links statement Android reads, or null when no app is set. */
export function assetLinks() {
  const app = androidApp();
  if (!app) return null;
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: app.packageName,
        sha256_cert_fingerprints: app.fingerprints,
      },
    },
  ];
}
