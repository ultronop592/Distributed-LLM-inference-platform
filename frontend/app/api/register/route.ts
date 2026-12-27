import { NextResponse } from "next/server";

import { checkLimit, clientKey, recordFailure, resetLimit } from "@/lib/login-limiter";
import { setSession } from "@/lib/session";
import { createUser, findUserByEmail, normalizeEmail, provisionBackendKey } from "@/lib/users";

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
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const rawEmail = typeof body?.email === "string" ? body.email : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const email = normalizeEmail(rawEmail);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    recordFailure(key);
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }
  if (password.length < 8) {
    recordFailure(key);
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }
  if (findUserByEmail(email)) {
    recordFailure(key);
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  const provisioned = await provisionBackendKey(`user-${email.split("@")[0]}`);
  const user = createUser({
    name: name || email.split("@")[0],
    email,
    password,
    role: "user",
    apiKey: provisioned.key,
    keyId: provisioned.id,
    keyPrefix: provisioned.prefix,
  });

  resetLimit(key);
  await setSession({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    keyId: user.keyId,
  });

  return NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      keyPrefix: user.keyPrefix ?? null,
    },
  });
}
