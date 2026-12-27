import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { signJwt, verifyJwt } from "./jwt";

const COOKIE_NAME = "cs_session";
const MAX_AGE_SECONDS = 8 * 60 * 60;

export type SessionClaims = {
  sub: string;
  email: string;
  name: string;
  role: "user" | "admin";
  keyId?: number;
  iat: number;
  exp: number;
};

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET must be at least 16 characters");
  }
  return secret;
}

export function verifyToken(token: string): SessionClaims | null {
  try {
    const claims = verifyJwt<Omit<SessionClaims, "iat" | "exp">>(token, getSecret());
    if (!claims || typeof claims.sub !== "string" || typeof claims.email !== "string") {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionClaims | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function isAuthenticated(): Promise<boolean> {
  return (await getSession()) !== null;
}

export async function setSession(claims?: {
  sub?: string;
  email?: string;
  name?: string;
  role?: "user" | "admin";
  keyId?: number;
}): Promise<void> {
  const payload = {
    sub: claims?.sub ?? "admin",
    email: claims?.email ?? "admin@cloudscale.local",
    name: claims?.name ?? "Cluster Admin",
    role: claims?.role ?? "admin",
    ...(claims?.keyId !== undefined ? { keyId: claims.keyId } : {}),
  };
  const token = signJwt(payload, getSecret(), MAX_AGE_SECONDS);
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export function passwordMatches(candidate: string): boolean {
  const expected = process.env.DASHBOARD_PASSWORD;
  if (!expected) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
