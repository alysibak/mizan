import { NextResponse } from "next/server";
import { assetLinks } from "@/lib/android";

// Read when asked, so a self-hosted copy can set its app without rebuilding.
export const dynamic = "force-dynamic";

/** Which Android app may open this site full-screen (see src/lib/android.ts). */
export function GET() {
  const links = assetLinks();
  if (!links) return new NextResponse("Not found", { status: 404 });
  return NextResponse.json(links, { headers: { "Cache-Control": "public, max-age=3600" } });
}
