import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "nc_admin_session";
export const ORG_COOKIE_NAME = "nc_org_session";

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.ADMIN_PIN ||
    process.env.NEXT_PUBLIC_ADMIN_PIN ||
    process.env.PIN_ADMIN ||
    "nouvelle-com-secret-key-2026"
  );
}

export function getExpectedAdminPin(): string {
  return (
    process.env.ADMIN_PIN ||
    process.env.NEXT_PUBLIC_ADMIN_PIN ||
    process.env.PIN_ADMIN ||
    "2026"
  ).trim();
}

export function signPayload(payload: string): string {
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedPayload(token: string | undefined): string | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

export function isAdminServer(): boolean {
  try {
    const raw = cookies().get(ADMIN_COOKIE_NAME)?.value;
    return verifySignedPayload(raw) === "admin:authenticated";
  } catch {
    return false;
  }
}

export interface OrganizerSessionData {
  id: string;
  name: string;
  email: string;
}

export function getOrganizerSessionServer(): OrganizerSessionData | null {
  try {
    const raw = cookies().get(ORG_COOKIE_NAME)?.value;
    const decoded = verifySignedPayload(raw);
    if (!decoded) return null;
    const parsed = JSON.parse(decoded) as OrganizerSessionData;
    return parsed?.id && parsed?.email ? parsed : null;
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored || !stored.includes(":")) return false;
  const [salt, originalHash] = stored.split(":");
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHash, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}
