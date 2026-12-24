import { NextResponse } from "next/server";

import { baseUrl } from "@/lib/gateway";
import { isAuthenticated } from "@/lib/session";

export async function POST(request: Request) {
    if (!(await isAuthenticated())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const apiKey = typeof body?.apiKey === "string" ? body.apiKey.trim() : "";
    const model = typeof body?.model === "string" ? body.model.trim() : "";
    const prompt = typeof body?.prompt === "string" ? body.prompt : "";
    const maxTokens =
        typeof body?.maxTokens === "number" && Number.isFinite(body.maxTokens)
            ? Math.max(1, Math.min(1024, Math.floor(body.maxTokens)))
            : 128;

    if (!apiKey) {
        return NextResponse.json({ error: "API key is required" }, { status: 400 });
    }
    if (!model) {
        return NextResponse.json({ error: "Model is required" }, { status: 400 });
    }
    if (!prompt.trim()) {
        return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    try {
        const upstream = await fetch(`${baseUrl()}/v1/chat/completions`, {
            method: "POST",
            cache: "no-store",
            signal: AbortSignal.timeout(60000),
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model,
                messages: [{ role: "user", content: prompt }],
                stream: true,
                max_tokens: maxTokens,
            }),
        });

        if (!upstream.ok || !upstream.body) {
            const payload = await upstream.json().catch(() => ({ error: { message: `HTTP ${upstream.status}` } }));
            return NextResponse.json(payload, { status: upstream.status });
        }

        return new Response(upstream.body, {
            status: 200,
            headers: {
                "Content-Type": "text/event-stream",
                "Cache-Control": "no-cache",
            },
        });
    } catch {
        return NextResponse.json({ error: { message: "Gateway unreachable" } }, { status: 502 });
    }
}
