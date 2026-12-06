import { NextRequest, NextResponse } from "next/server";
import { engagements, filterHiringTopics, isEngagement, isTrack, receiptPattern, tracks, type Engagement, type HiringTrack } from "../../../lib/hiring";
import {
  areHiringQuestions, createHiringBrowser, createHiringChallenge, findHiringReceipt, hiringCookie,
  hiringCookieLifetime, parseHiringApplication, readHiringBrowser, reserveHiringAttempt, sealHiringQuestions,
  verifyHiringProof,
} from "../../../lib/hiring-server";
import { getServiceClient } from "../../../lib/supabase/service";

export const runtime = "nodejs";
export const maxDuration = 20;

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

const unavailable = "Applications are temporarily unavailable. Please try again shortly.";

export async function GET(request: NextRequest) {
  try {
    const existing = readHiringBrowser(request);
    const browser = existing ?? createHiringBrowser();
    const saved = existing ? await findHiringReceipt(browser.receipt) : null;
    const response = reply(saved
      ? { receipt: browser.receipt, status: saved.status }
      : { challenge: createHiringChallenge(browser.browserKey) });
    if (!existing) response.cookies.set(hiringCookie, browser.cookie, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
      path: "/api/hiring", maxAge: hiringCookieLifetime,
    });
    return response;
  } catch {
    return reply({ error: unavailable }, 503);
  }
}

async function generateQuestions(track: HiringTrack, engagement: Engagement, topics: string[]) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const result = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: 'Write four fair, short application questions. Use the work area and optional project topics only. Ask about a project, a decision, how they checked their work, and what they would improve. Allow examples from coursework or self-directed practice. Never request personal details or score the person. Return JSON {"questions":["...?","...?","...?","...?"]}.',
        },
        {
          role: "user",
          content: `Work area: ${tracks[track].label}\nEngagement: ${engagements[engagement]}\nProject topics: ${topics.join(", ") || "general work in the role"}`,
        },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 180,
      temperature: 0.3,
      store: false,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) return null;
  const response = await result.json();
  const content = response.choices?.[0]?.message?.content;
  if (typeof content !== "string") return null;
  const { questions }: { questions?: unknown } = JSON.parse(content);
  return areHiringQuestions(questions) ? questions : null;
}

export async function POST(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return reply({ error: "Open the form on the NAZSATS website." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Invalid form request." }, 415);
  if (Number(request.headers.get("content-length")) > 48_000) return reply({ error: "The application is too long." }, 413);
  const raw = await request.text().catch(() => "");
  if (Buffer.byteLength(raw) > 48_000) return reply({ error: "The application is too long." }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid object");
  } catch { return reply({ error: "Invalid form request." }, 400); }

  try {
    const browser = readHiringBrowser(request);
    if (body.action === "status") {
      const receipt = typeof body.receipt === "string" ? body.receipt.trim() : "";
      if (!receiptPattern.test(receipt)) return reply({ error: "Enter the private receipt code from your application." }, 400);
      if (!(await reserveHiringAttempt(request, "status", browser?.browserKey ?? "0".repeat(64)))) {
        return reply({ error: "Too many status checks. Try again later." }, 429);
      }
      const saved = await findHiringReceipt(receipt);
      return saved ? reply({ status: saved.status, updatedAt: saved.updated_at }) : reply({ error: "No application matches this receipt." }, 404);
    }

    if (body.action !== "questions" && body.action !== "submit") return reply({ error: "Invalid form action." }, 400);
    if (typeof body.companyFax === "string" && body.companyFax.trim()) {
      return reply({ error: "The application could not be verified." }, 400);
    }
    if (!browser || !verifyHiringProof(browser.browserKey, body.challenge, body.proof)) {
      return reply({ error: "Refresh verification to continue.", refreshChallenge: true }, 403);
    }

    const existing = await findHiringReceipt(browser.receipt);
    if (existing) return reply({ receipt: browser.receipt, status: existing.status });

    if (body.action === "questions") {
      if (!isTrack(body.track) || !isEngagement(body.engagement)) return reply({ error: "Choose a work area and engagement first." }, 400);
      if (!(await reserveHiringAttempt(request, "questions", browser.browserKey))) return reply({ tailored: false });
      const questions = await generateQuestions(body.track, body.engagement, filterHiringTopics(body.topics)).catch(() => null);
      return questions ? reply({ tailored: true, questions, questionSet: sealHiringQuestions(browser.browserKey, body.track, questions) }) : reply({ tailored: false });
    }

    const parsed = parseHiringApplication(body, browser.browserKey);
    if (!parsed.application) return reply({ error: parsed.error }, 400);
    if (!(await reserveHiringAttempt(request, "submit", browser.browserKey))) return reply({ error: "Too many attempts. Try again later." }, 429);

    const { error } = await getServiceClient().from("hiring_applications").insert({
      ...parsed.application, browser_key: browser.browserKey, receipt_hash: browser.receiptHash,
    });
    if (error?.code === "23505") {
      const saved = await findHiringReceipt(browser.receipt);
      if (saved) return reply({ receipt: browser.receipt, status: saved.status });
      return reply({ error: "An application already exists for this browser or contact. Use your original receipt to check it." }, 409);
    }
    if (error) throw new Error("Hiring application could not be saved");
    return reply({ receipt: browser.receipt, status: "pending" }, 201);
  } catch {
    console.error("[hiring] request could not be completed");
    return reply({ error: unavailable }, 503);
  }
}
