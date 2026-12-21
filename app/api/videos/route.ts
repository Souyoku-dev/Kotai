import { NextRequest, NextResponse } from "next/server";
import { findVideos } from "@/lib/videos";

// GET /api/videos?q=<question> → { videos, source }. Never errors to the page:
// an empty list just means no strip is shown under the answer.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 300) ?? "";
  if (!q) return NextResponse.json({ videos: [], source: "none" });
  try {
    return NextResponse.json(await findVideos(q));
  } catch (error) {
    console.error("Videos API error:", error);
    return NextResponse.json({ videos: [], source: "none" });
  }
}
