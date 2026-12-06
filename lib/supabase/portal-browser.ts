import { createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "nazsats-portal-browser";
export const PORTAL_BROWSER_HEADER = "x-nazsats-portal-browser";

export async function portalBrowserProof() {
  const token = (await cookies()).get(COOKIE)?.value;
  const key = process.env.INTERN_BROWSER_SIGNING_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token) || !key) return null;
  return createHmac("sha256", key).update(`nazsats-portal-v1:${token}`).digest("hex");
}

export async function setNewPortalBrowser() {
  (await cookies()).set(COOKIE, randomBytes(32).toString("base64url"), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/interns",
    maxAge: 180 * 24 * 60 * 60,
  });
}
