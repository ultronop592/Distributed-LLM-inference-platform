import { NextResponse } from "next/server";

import { checkLimit, clientKey, recordFailure, resetLimit } from "@/lib/login-limiter";
import { passwordMatches, setSession } from "@/lib/session";
import {
  normalizeEmail,
  provisionBackendKey,
  updateUserApiKey,
  verifyUserPassword,
} from "@/lib/users";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const mode = typeof body?.mode === "string" ? body.mode : "auto";
  const email = typeof body?.email === "string" ? normalizeEmail(body.email) : "";
  const password = typeof body?.password === "string" ? body.password : "";

  const scope = mode === "admin" || !email ? "login-admin" : `login-${email}`;
  const key = clientKey(request.headers.get("x-forwarded-for"), scope);
  const retryAfter = checkLimit(key);
  if (retryAfter !== null) {
    return NextResponse.json(
      { error: "Too many attempts" },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  if (!password) {
    return NextResponse.json({ error: "Password is required" }, { status: 400 });
  }

  if (mode === "admin" || !email) {
    if (!passwordMatches(password)) {
      recordFailure(key);
      return NextResponse.json({ error: "Invalid administrator password" }, { status: 401 });
    }
    resetLimit(key);
    await setSession({
      sub: "admin",
      email: "admin@cloudscale.local",
      name: "Cluster Admin",
      role: "admin",
    });
    return NextResponse.json({
      ok: true,
      user: { name: "Cluster Admin", email: "admin@cloudscale.local", role: "admin" },
    });
  }

  let user = verifyUserPassword(email, password);
  if (!user) {
    recordFailure(key);
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  if (!user.apiKey) {
    const provisioned = await provisionBackendKey(`user-${user.email.split("@")[0]}`);
    if (provisioned.key) {
      user =
        updateUserApiKey(user.id, {
          apiKey: provisioned.key,
          keyId: provisioned.id,
          keyPrefix: provisioned.prefix,
        }) ?? user;
    }
  }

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
