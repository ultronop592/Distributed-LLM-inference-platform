import { NextResponse } from "next/server";

import { getSession } from "@/lib/session";
import { findUserById } from "@/lib/users";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const user = session.role === "user" ? findUserById(session.sub) : null;
  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.sub,
      name: session.name,
      email: session.email,
      role: session.role,
      keyPrefix: user?.keyPrefix ?? null,
      exp: session.exp,
    },
  });
}
