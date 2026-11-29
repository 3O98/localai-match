import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface OllamaTagItem {
  name?: string;
  model?: string;
}

export async function GET() {
  try {
    const res = await fetch("http://localhost:11434/api/tags", {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(1500),
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ connected: false, tags: [] });
    }
    const data = (await res.json()) as { models?: OllamaTagItem[] };
    const tags = (data.models ?? [])
      .map((m) => (m.name || m.model || "").toLowerCase())
      .filter(Boolean);

    return NextResponse.json({ connected: true, tags });
  } catch {
    // Handle connection refused / offline Ollama silently
    return NextResponse.json({ connected: false, tags: [] });
  }
}
