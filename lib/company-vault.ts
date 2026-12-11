import { createHash, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { cookies, headers } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { isSiteAdmin } from "./supabase/admin-access";
import { getCurrentUser } from "./supabase/server";
import { getServiceClient } from "./supabase/service";

export const VAULT_BUCKET = "company-vault";
export const VAULT_MAX_BYTES = 3 * 1024 * 1024;
export const VAULT_TEXT_LIMIT = 25_000;
export const VAULT_FILE_TYPES = ".pdf,.docx,.xlsx,.pptx,.txt,.csv,.png,.jpg,.jpeg";
export const VAULT_EXPIRY_KEY = "company_vault_expires_at";
const browserCookie = process.env.VERCEL === "1" ? "__Host-nazsats-vault" : "nazsats-vault";

export function reviewerExpiry(user: User | null | undefined) {
  const value: unknown = user?.app_metadata[VAULT_EXPIRY_KEY];
  const time = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : null;
}

export function reviewerWindowActive(expiry: number | null) {
  return expiry !== null && expiry > Date.now();
}

export async function vaultIp() {
  if (process.env.VERCEL !== "1") return process.env.NODE_ENV === "development" ? "127.0.0.1" : null;
  const ip = (await headers()).get("x-vercel-forwarded-for")?.trim() ?? "";
  return isIP(ip) ? ip : null;
}

export async function vaultBrowserHash(create = false) {
  const jar = await cookies();
  let proof = jar.get(browserCookie)?.value ?? "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(proof)) {
    if (!create) return null;
    proof = randomBytes(32).toString("base64url");
    jar.set(browserCookie, proof, { httpOnly: true, secure: process.env.VERCEL === "1", sameSite: "strict", path: "/", maxAge: 60 * 60 * 24 * 90 });
  }
  return createHash("sha256").update(proof).digest("hex");
}

export async function vaultAccess() {
  const user = await getCurrentUser();
  if (!user?.email_confirmed_at) return { state: "signed-out" } as const;
  if (isSiteAdmin(user)) return { state: "owner", user, browser: null } as const;

  const service = getServiceClient();
  const { data: settings, error } = await service.from("company_vault_access")
    .select("reviewer_id,reviewer_email,approved_browser_id").eq("id", 1).maybeSingle();
  if (error) return { state: "unavailable" } as const;
  if (settings?.reviewer_id !== user.id || settings.reviewer_email !== user.email?.trim().toLowerCase()) return { state: "denied" } as const;
  const expiry = reviewerExpiry(user);
  if (!reviewerWindowActive(expiry)) return { state: "expired" } as const;

  const [ip, hash] = await Promise.all([vaultIp(), vaultBrowserHash()]);
  if (!ip) return { state: "network" } as const;
  if (!hash) return { state: "request", user, ip } as const;
  const { data: request, error: lookupError } = await service.from("company_vault_browsers")
    .select("id").eq("user_id", user.id).eq("proof_hash", hash).eq("ip", ip).maybeSingle();
  if (lookupError) return { state: "unavailable" } as const;
  if (!request) return { state: "request", user, ip } as const;
  if (request.id !== settings.approved_browser_id) return { state: "pending", user, ip } as const;
  return { state: "reviewer", user, browser: request.id, expiry } as const;
}

export function canUseVault(access: Awaited<ReturnType<typeof vaultAccess>>) {
  return access.state === "owner" || access.state === "reviewer";
}
