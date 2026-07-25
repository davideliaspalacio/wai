import { createHash } from "crypto";
import { cookies } from "next/headers";

// Deliberately simple gate (spec ask: "algo sencillo"). If ADMIN_PASSWORD is
// unset the admin is open — fine for local dev; set it for any shared deploy.
const COOKIE = "ti_admin";

function tokenFor(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

export async function isAdmin(): Promise<boolean> {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return true; // no password configured → open
  const jar = await cookies();
  return jar.get(COOKIE)?.value === tokenFor(pw);
}

export async function signIn(password: string): Promise<boolean> {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return true;
  if (password !== pw) return false;
  const jar = await cookies();
  jar.set(COOKIE, tokenFor(pw), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 hours
  });
  return true;
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export function adminPasswordRequired(): boolean {
  return !!process.env.ADMIN_PASSWORD;
}
