import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { company, services } from "../../../lib/company";
import { getFaqAnswer, maxContextLength, maxQuestionLength } from "../../../lib/company-chat";
import { getServiceClient } from "../../../lib/supabase/service";

export const runtime = "nodejs";
export const maxDuration = 20;

const unavailable = "Custom answers are temporarily unavailable. Try a suggested question below or use the contact page.";
const system = `You answer public service questions for ${company.legalName}, registered in Maharashtra, India. Use only these company facts:
${services.map(({ title, text }) => `${title}: ${text}`).join("\n")}
For quotes, timelines or contact details, use the contact page or ${company.email}. Do not provide personal names, street addresses or phone numbers. Never invent fees, guarantees, customers or credentials. Stay on NAZSATS services. Reply in plain text in at most 2 short sentences.`;

function visitorKey(request: NextRequest) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Chat rate limiter is missing its server key");
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  return createHmac("sha256", secret).update(`service-chat:${day}:${ip}`).digest("hex");
}

function chatError(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return chatError("Open the assistant on the NAZSATS website.", 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return chatError("Send your question from the chat panel.", 415);
  }
  if (Number(request.headers.get("content-length")) > 4096) return chatError("That question is too long.", 413);

  const raw = await request.text().catch(() => "");
  if (Buffer.byteLength(raw) > 4096) return chatError("That question is too long.", 413);
  let body: { question?: unknown; previous?: { question?: unknown; answer?: unknown } } | null;
  try {
    body = JSON.parse(raw);
  } catch {
    return chatError("Send a question to get started.", 400);
  }

  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > maxQuestionLength) {
    return chatError(`Enter a question up to ${maxQuestionLength} characters.`, 400);
  }

  const faq = getFaqAnswer(question);
  if (faq) return NextResponse.json({ answer: faq });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return chatError(unavailable, 503);

  try {
    const { data: reserved, error } = await getServiceClient()
      .rpc("reserve_website_chat", { client_key: visitorKey(request) })
      .abortSignal(AbortSignal.timeout(4500));
    if (error || typeof reserved !== "boolean") {
      console.error("[website chat] rate limiter unavailable", error?.code);
      return chatError(unavailable, 503);
    }
    if (!reserved) {
      return chatError("The assistant has reached its daily limit. You can still try a suggested question or contact us.", 429);
    }

    const previousQuestion = body?.previous?.question;
    const previousAnswer = body?.previous?.answer;
    const messages = [{ role: "system", content: system }];
    if (typeof previousQuestion === "string" && typeof previousAnswer === "string") {
      messages.push({
        role: "user",
        content: `Previous exchange for context only: ${JSON.stringify({
          question: previousQuestion.slice(0, maxContextLength),
          answer: previousAnswer.slice(0, maxContextLength),
        })}`,
      });
    }
    messages.push({ role: "user", content: question });

    const result = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        max_completion_tokens: 96,
        temperature: 0.3,
        store: false,
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!result.ok) {
      console.error("[website chat] provider error", result.status);
      return chatError(unavailable, 503);
    }

    const response = await result.json();
    const answer = response.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return chatError(unavailable, 503);
    return NextResponse.json({ answer: answer.trim().slice(0, 600) });
  } catch {
    console.error("[website chat] request failed");
    return chatError(unavailable, 503);
  }
}
