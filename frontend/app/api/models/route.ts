import { NextResponse } from "next/server";

import { baseUrl } from "@/lib/gateway";
import { getSession } from "@/lib/session";
import { resolveSessionApiKey } from "@/lib/users";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = await resolveSessionApiKey(session);
  if (!apiKey) {
    return NextResponse.json({ models: [] }, { status: 200 });
  }

  try {
    const res = await fetch(`${baseUrl()}/v1/models`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) {
      return NextResponse.json({ models: [] }, { status: 200 });
    }
    const payload = (await res.json()) as { data?: Array<{ id?: string }> };
    const models = Array.isArray(payload.data)
      ? payload.data.map((m) => m.id).filter((id): id is string => typeof id === "string" && id.length > 0)
      : [];
    return NextResponse.json({ models });
  } catch {
    return NextResponse.json({ models: [] }, { status: 200 });
  }
}
