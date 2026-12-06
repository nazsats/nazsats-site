import "server-only";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { type NextRequest } from "next/server";
import { getServiceClient } from "./supabase/service";
import { isEngagement, isTrack, linkFields, maxAnswerLength, questionCount, receiptPattern, tracks, type HiringTrack } from "./hiring";

export const hiringCookie = "nazsats_apply_browser";
export const hiringCookieLifetime = 60 * 60 * 24 * 365;
const maxProofAge = 4 * 60 * 60 * 1000;

type HiringRate = "submit" | "questions" | "status";

function hmac(context: string, value: string) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Missing hiring signing configuration");
  return createHmac("sha256", secret).update(`website-hiring:${context}:${value}`).digest("base64url");
}

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function seal(context: string, encoded: string) {
  return `${encoded}.${hmac(context, encoded)}`;
}

function openSeal(context: string, token: string) {
  const [encoded, signature, extra] = token.split(".");
  if (!encoded || !signature || extra !== undefined || !receiptPattern.test(signature)) return null;
  const expected = hmac(context, encoded);
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) ? encoded : null;
}

function browserSession(id: string) {
  const browserKey = digest(hmac("browser-key", id));
  const receipt = hmac("receipt", id);
  return { id, browserKey, receipt, receiptHash: digest(receipt), cookie: seal("browser-cookie", id) };
}

export function readHiringBrowser(request: NextRequest) {
  const token = request.cookies.get(hiringCookie)?.value;
  const id = token && openSeal("browser-cookie", token);
  return id && receiptPattern.test(id) ? browserSession(id) : null;
}

export function createHiringBrowser() {
  return browserSession(randomBytes(32).toString("base64url"));
}

export function createHiringChallenge(browserKey: string) {
  return seal(`challenge:${browserKey}`, `${Date.now()}-${randomBytes(14).toString("hex")}`);
}

export function verifyHiringProof(browserKey: string, challenge: unknown, proof: unknown) {
  if (typeof challenge !== "string" || challenge.length > 130
    || typeof proof !== "number" || !Number.isSafeInteger(proof) || proof < 0 || proof > 250_000) return false;
  const encoded = openSeal(`challenge:${browserKey}`, challenge);
  if (!encoded || !/^\d{13}-[a-f0-9]{28}$/.test(encoded)) return false;
  const age = Date.now() - Number(encoded.slice(0, 13));
  if (age < 2000 || age > maxProofAge) return false;
  const hash = createHash("sha256").update(`${challenge}:${proof}`).digest();
  return hash[0] === 0 && hash[1] < 32;
}

export function sealHiringQuestions(browserKey: string, track: HiringTrack, questions: string[]) {
  const encoded = Buffer.from(JSON.stringify({ track, questions, expires: Date.now() + maxProofAge })).toString("base64url");
  return seal(`questions:${browserKey}`, encoded);
}

export function getHiringQuestions(browserKey: string, track: HiringTrack, token: unknown): string[] | null {
  if (token === undefined || token === "") return [...tracks[track].questions];
  if (typeof token !== "string" || token.length > 3000) return null;
  const encoded = openSeal(`questions:${browserKey}`, token);
  if (!encoded) return null;
  try {
    const value: { track?: unknown; expires?: unknown; questions?: unknown } = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    return value.track === track && typeof value.expires === "number" && value.expires >= Date.now()
      && areHiringQuestions(value.questions) ? value.questions : null;
  } catch { return null; }
}

export function areHiringQuestions(questions: unknown): questions is string[] {
  return Array.isArray(questions) && questions.length === questionCount
    && new Set(questions).size === questionCount
    && questions.every((value) => typeof value === "string" && value.length >= 16 && value.length <= 160 && /^[^\r\n<>]+\?$/.test(value));
}

export async function reserveHiringAttempt(request: NextRequest, stage: HiringRate, browserKey: string) {
  const address = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const networkKey = digest(hmac("network", `${day}:${address}`));
  const { data, error } = await getServiceClient()
    .rpc("reserve_hiring_attempt", { stage, browser_key: browserKey, network_key: networkKey })
    .abortSignal(AbortSignal.timeout(4500));
  if (error || typeof data !== "boolean") throw new Error("Hiring rate limiter unavailable");
  return data;
}

export async function findHiringReceipt(receipt: string) {
  if (!receiptPattern.test(receipt)) return null;
  const { data, error } = await getServiceClient().from("hiring_applications")
    .select("status,updated_at").eq("receipt_hash", digest(receipt)).maybeSingle();
  if (error) throw new Error("Hiring status unavailable");
  return data as { status: string; updated_at: string } | null;
}

function textField(body: Record<string, unknown>, key: string) {
  return typeof body[key] === "string" ? body[key].trim() : "";
}

function phone(field: string) {
  if (!/^\+?[0-9 ()-]+$/.test(field)) return "";
  let digits = field.replace(/\D/g, "");
  if (!field.startsWith("+") && digits.length === 10) digits = `91${digits}`;
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : "";
}

function normalizeLink(value: string) {
  if (!value || value.length > 600) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".") && !url.username && !url.password ? url.toString() : "";
  } catch { return ""; }
}

export function parseHiringApplication(body: Record<string, unknown>, browserKey: string) {
  const name = textField(body, "name");
  const email = textField(body, "email").toLowerCase();
  const phoneNumber = phone(textField(body, "phone"));
  const whatsappText = textField(body, "whatsapp");
  const whatsapp = phone(whatsappText);
  const { track, engagement } = body;
  const experience = textField(body, "experience");
  const notes = textField(body, "notes");
  const available = textField(body, "availability");
  const currency = textField(body, "currency");
  const payText = textField(body, "salary");
  const salary = payText ? Number(payText) : null;

  if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200
    || !phoneNumber || (whatsappText && !whatsapp)) return { error: "Check your name, email and phone numbers. Use a country code for non-Indian numbers." };
  if (!isTrack(track) || !isEngagement(engagement) || !available || available.length > 80) {
    return { error: "Choose a work area and engagement, and enter your availability." };
  }
  if (!["INR", "USD", "EUR", "GBP", "AED"].includes(currency)
    || (salary !== null && (!/^\d{1,8}$/.test(payText) || salary > 10_000_000))) {
    return { error: "Enter a whole monthly amount, or leave it blank to discuss it later." };
  }
  if (experience.length < 15 || experience.length > 1400 || notes.length > 1000 || body.consent !== true) {
    return { error: "Include a short work example or résumé summary and agree to the application notice." };
  }

  const links: Record<string, string> = {};
  for (const field of Object.keys(linkFields)) {
    const value = textField(body, field);
    if (value) {
      const url = normalizeLink(value);
      if (!url) return { error: "Use full HTTPS links for your résumé, website or work samples." };
      links[field] = url;
    }
  }

  const questions = getHiringQuestions(browserKey, track, body.questionSet);
  if (!questions) return { error: "Your tailored questions expired. Refresh the questions and try again." };
  const answers = body.answers;
  if (!Array.isArray(answers) || answers.length !== questionCount || answers.some(
    (answer) => typeof answer !== "string" || answer.trim().length < 5 || answer.trim().length > maxAnswerLength,
  )) return { error: "Answer all four role questions in a few words or sentences." };

  return { application: {
    name, email, phone: phoneNumber, whatsapp: whatsapp || null, track, engagement,
    availability: available, salary, currency, experience, notes: notes || null,
    links, responses: questions.map((question, index) => ({ question, answer: answers[index].trim() })),
  } };
}
