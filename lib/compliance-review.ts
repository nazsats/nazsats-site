import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { getServiceClient } from "./supabase/service";

export const reviewCookie = "nazsats_compliance_review";
const tokenFormat = /^[A-Za-z0-9_-]{43}$/;

export type ReviewBrief = {
  reviewedOn: string;
  overview: { label: string; text: string }[];
  priorities: { title: string; timing: string; actions: string[] }[];
  sections: {
    title: string;
    state: string;
    summary: string;
    held: string[];
    needed: string[];
    actions: string[];
    evidence: string;
    references?: { label: string; url: string }[];
  }[];
};

export function validReviewToken(value: unknown): value is string {
  return typeof value === "string" && tokenFormat.test(value);
}

function fingerprint(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function newReviewLink() {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await getServiceClient().from("compliance_review_links")
    .insert({ invite_hash: fingerprint(token), expires_at: expiresAt });
  if (error) throw new Error("Unable to create reviewer link");
  return { token, expiresAt };
}

export async function claimReviewLink(invite: string, session: string) {
  const db = getServiceClient();
  const inviteHash = fingerprint(invite);
  const sessionHash = fingerprint(session);
  const now = new Date().toISOString();
  const { data, error } = await db.from("compliance_review_links")
    .update({ session_hash: sessionHash, claimed_at: now })
    .eq("invite_hash", inviteHash).is("claimed_at", null).is("revoked_at", null).gt("expires_at", now)
    .select("expires_at").maybeSingle();
  if (error) throw new Error("Unable to open reviewer link");
  if (data) return data.expires_at as string;

  const prior = await db.from("compliance_review_links").select("expires_at")
    .eq("invite_hash", inviteHash).eq("session_hash", sessionHash).is("revoked_at", null).gt("expires_at", now)
    .maybeSingle();
  if (prior.error) throw new Error("Unable to check reviewer link");
  return prior.data ? prior.data.expires_at as string : null;
}

export async function getReviewBrief(session: string) {
  if (!validReviewToken(session)) return null;
  const db = getServiceClient();
  const grant = await db.from("compliance_review_links").select("id")
    .eq("session_hash", fingerprint(session)).is("revoked_at", null)
    .gt("expires_at", new Date().toISOString()).maybeSingle();
  if (grant.error) throw new Error("Unable to verify reviewer access");
  if (!grant.data) return null;
  const brief = await db.from("compliance_review_brief").select("content").eq("id", "current").maybeSingle();
  if (brief.error || !brief.data) throw new Error("Reviewer brief unavailable");
  return brief.data.content as ReviewBrief;
}
