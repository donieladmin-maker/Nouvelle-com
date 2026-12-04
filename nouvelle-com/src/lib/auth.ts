import crypto from "crypto";
import { cookies } from "next/headers";

/**
 * Authentification de l'espace admin.
 *
 * Le PIN n'est plus vérifié dans le navigateur : il est comparé côté serveur
 * avec la variable d'environnement ADMIN_PIN. En cas de succès, on pose un
 * cookie HttpOnly signé (HMAC-SHA256), impossible à lire ou à forger depuis
 * le JavaScript de la page.
 */

export const ADMIN_COOKIE = "nc_admin";
export const ADMIN_MAX_AGE = 60 * 60 * 8; // 8 heures

function adminPin(): string {
  return process.env.ADMIN_PIN || "2026";
}

function signingSecret(): string {
  return (
    process.env.ADMIN_SECRET ||
    process.env.ADMIN_PIN ||
    "nouvelle-com-dev-secret"
  );
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", signingSecret()).update(payload).digest("hex");
}

export function checkPin(pin: unknown): boolean {
  if (typeof pin !== "string") return false;
  const expected = adminPin();
  const a = Buffer.from(pin);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const expiresAt = Date.now() + ADMIN_MAX_AGE * 1000;
  const payload = `admin.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

export function isValidSessionToken(token: string | undefined | null): boolean {
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [role, expiresAt, signature] = parts;
  if (role !== "admin") return false;
  if (!Number.isFinite(Number(expiresAt))) return false;
  if (Number(expiresAt) < Date.now()) return false;

  const expected = sign(`${role}.${expiresAt}`);
  const provided = Buffer.from(signature, "hex");
  const reference = Buffer.from(expected, "hex");
  if (provided.length !== reference.length) return false;

  return crypto.timingSafeEqual(provided, reference);
}

/** Vrai si la requête courante possède une session admin valide. */
export function isAdmin(): boolean {
  return isValidSessionToken(cookies().get(ADMIN_COOKIE)?.value);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_MAX_AGE,
  };
}
