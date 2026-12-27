import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gateway } from "./gateway";

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: "user" | "admin";
  apiKey?: string;
  keyId?: number;
  keyPrefix?: string;
  createdAt: number;
};

type UserStore = {
  users: UserRecord[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

function ensureStore(): UserStore {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!existsSync(USERS_FILE)) {
    const empty: UserStore = { users: [] };
    writeFileSync(USERS_FILE, JSON.stringify(empty, null, 2), { mode: 0o600 });
    return empty;
  }
  try {
    const raw = readFileSync(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<UserStore>;
    return { users: Array.isArray(parsed.users) ? parsed.users : [] };
  } catch {
    return { users: [] };
  }
}

function saveStore(store: UserStore): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
  writeFileSync(USERS_FILE, JSON.stringify(store, null, 2), { mode: 0o600 });
}

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString("hex");
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function findUserByEmail(email: string): UserRecord | null {
  const normalized = normalizeEmail(email);
  const store = ensureStore();
  return store.users.find((u) => u.email === normalized) ?? null;
}

export function findUserById(id: string): UserRecord | null {
  const store = ensureStore();
  return store.users.find((u) => u.id === id) ?? null;
}

export async function provisionBackendKey(label: string): Promise<{
  id?: number;
  key?: string;
  prefix?: string;
}> {
  const safeName = label.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 48) || "user-key";
  try {
    const res = await gateway("/api/keys", {
      method: "POST",
      body: JSON.stringify({ name: safeName }),
    });
    if (!res.ok) return {};
    const data = (await res.json()) as { id?: number; key?: string; prefix?: string };
    return data;
  } catch {
    return {};
  }
}

export function createUser(input: {
  name: string;
  email: string;
  password: string;
  role?: "user" | "admin";
  apiKey?: string;
  keyId?: number;
  keyPrefix?: string;
}): UserRecord {
  const store = ensureStore();
  const normalized = normalizeEmail(input.email);
  if (store.users.some((u) => u.email === normalized)) {
    throw new Error("EMAIL_EXISTS");
  }
  const salt = randomBytes(16).toString("hex");
  const passwordHash = hashPassword(input.password, salt);
  const record: UserRecord = {
    id: randomUUID(),
    name: input.name.trim() || normalized.split("@")[0],
    email: normalized,
    passwordHash,
    salt,
    role: input.role ?? "user",
    apiKey: input.apiKey,
    keyId: input.keyId,
    keyPrefix: input.keyPrefix,
    createdAt: Date.now(),
  };
  store.users.push(record);
  saveStore(store);
  return record;
}

export function verifyUserPassword(email: string, password: string): UserRecord | null {
  const user = findUserByEmail(email);
  if (!user) return null;
  const candidate = Buffer.from(hashPassword(password, user.salt), "hex");
  const actual = Buffer.from(user.passwordHash, "hex");
  if (candidate.length !== actual.length) return null;
  if (!timingSafeEqual(candidate, actual)) return null;
  return user;
}

export function updateUserApiKey(
  userId: string,
  keyData: { apiKey: string; keyId?: number; keyPrefix?: string },
): UserRecord | null {
  const store = ensureStore();
  const idx = store.users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;
  store.users[idx] = {
    ...store.users[idx],
    apiKey: keyData.apiKey,
    keyId: keyData.keyId,
    keyPrefix: keyData.keyPrefix,
  };
  saveStore(store);
  return store.users[idx];
}

let cachedAdminPlaygroundKey: string | null = null;

export async function resolveSessionApiKey(session: {
  sub: string;
  email: string;
  role: "user" | "admin";
}): Promise<string | null> {
  if (session.role === "user") {
    const user = findUserById(session.sub);
    if (!user) return null;
    if (user.apiKey) return user.apiKey;
    const provisioned = await provisionBackendKey(`user-${user.email.split("@")[0]}`);
    if (provisioned.key) {
      updateUserApiKey(user.id, {
        apiKey: provisioned.key,
        keyId: provisioned.id,
        keyPrefix: provisioned.prefix,
      });
      return provisioned.key;
    }
    return null;
  }

  if (cachedAdminPlaygroundKey) {
    return cachedAdminPlaygroundKey;
  }
  const provisioned = await provisionBackendKey("admin-playground");
  if (provisioned.key) {
    cachedAdminPlaygroundKey = provisioned.key;
    return provisioned.key;
  }
  return null;
}
