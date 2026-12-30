import crypto from "crypto";
import { cookies } from "next/headers";
import type { SessionUser, UserRole } from "./types";

const SESSION_COOKIE = "kuzan_session";
const PARTNER_REF_COOKIE = "kuzan_partner_ref";

function getSecret(): string {
  return process.env.KUZAN_SESSION_SECRET || "kuzan-dev-secret-change-me-in-prod-2026";
}

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(`kuzan_salt_v1:${password}`).digest("hex");
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", getSecret()).update(payloadB64).digest("base64url");
}

export function encodeSessionToken(user: SessionUser): string {
  const payloadB64 = Buffer.from(JSON.stringify(user), "utf8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function decodeSessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = signPayload(payloadB64);
  if (sig !== expectedSig) return null;
  try {
    return JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as SessionUser;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return decodeSessionToken(token);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, encodeSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export function isStaffRole(role: UserRole): boolean {
  return ["super_admin", "admin", "confirmateur", "stock_manager", "finance"].includes(role);
}

export function canManageFinance(role: UserRole): boolean {
  return ["super_admin", "admin", "finance"].includes(role);
}

export function canManageProducts(role: UserRole): boolean {
  return ["super_admin", "admin", "stock_manager"].includes(role);
}

export function canManagePartners(role: UserRole): boolean {
  return ["super_admin", "admin", "finance"].includes(role);
}

export { PARTNER_REF_COOKIE };
