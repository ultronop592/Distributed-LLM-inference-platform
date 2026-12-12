import { NextResponse } from "next/server";

import { checkLimit, clientKey, recordFailure, resetLimit } from "@/lib/login-limiter";
import { passwordMatches, setSession } from "@/lib/session";

export async function POST(request: Request) {
    const key = clientKey(request.headers.get("x-forwarded-for"));
    const retryAfter = checkLimit(key);
    if (retryAfter !== null) {
        return NextResponse.json(
            { error: "Too many attempts" },
            { status: 429, headers: { "Retry-After": String(retryAfter) } },
        );
    }

    const body = await request.json().catch(() => null);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!password || !passwordMatches(password)) {
        recordFailure(key);
        return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    resetLimit(key);
    await setSession();
    return NextResponse.json({ ok: true });
}
