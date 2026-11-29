import { NextResponse } from "next/server";
import {
  getCachedModels,
  syncModelsFromHuggingFace,
} from "@/lib/model-sync";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const refresh = searchParams.get("refresh") === "true";

  if (refresh) {
    const synced = await syncModelsFromHuggingFace();
    return NextResponse.json(synced);
  }

  const cached = getCachedModels();
  return NextResponse.json(cached);
}

export async function POST() {
  const synced = await syncModelsFromHuggingFace();
  return NextResponse.json(synced);
}
