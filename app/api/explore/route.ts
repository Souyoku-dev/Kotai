import { NextResponse } from "next/server";
import { buildExplorePool } from "@/lib/explore/pool";

export async function GET() {
  try {
    const pool = await buildExplorePool();
    return NextResponse.json(pool);
  } catch (error) {
    console.error("Explore API error:", error);
    return NextResponse.json({ items: [], failed: ["all"] }, { status: 500 });
  }
}
