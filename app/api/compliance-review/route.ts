import { NextRequest, NextResponse } from "next/server";
import { claimReviewLink, reviewCookie, validReviewToken } from "../../../lib/compliance-review";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || !request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Open the reviewer link directly." }, 403);
  const raw = await request.text().catch(() => "");
  if (raw.length > 1024) return reply({ error: "Invalid reviewer link." }, 400);
  try {
    const body = JSON.parse(raw);
    if (!validReviewToken(body?.invite) || !validReviewToken(body?.session)) return reply({ error: "Invalid reviewer link." }, 400);
    const expires = await claimReviewLink(body.invite, body.session);
    if (!expires) return reply({ error: "This link has been used, revoked or has expired. Ask the owner for a fresh link." }, 404);
    const response = reply({ opened: true });
    response.cookies.set(reviewCookie, body.session, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
      path: "/review", expires: new Date(expires),
    });
    return response;
  } catch {
    return reply({ error: "The review could not be opened. Please try again." }, 503);
  }
}
