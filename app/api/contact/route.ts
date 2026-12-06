import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "../../../lib/supabase/service";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(body: Record<string, unknown>, key: string) {
  return typeof body[key] === "string" ? body[key].trim() : "";
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Please fill in the contact form." }, { status: 400 });
  }

  const name = field(body, "name");
  const email = field(body, "email");
  const message = field(body, "message");

  if (!name || !email || !message) {
    return NextResponse.json({ error: "Please fill in all fields." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (name.length > 120 || email.length > 200 || message.length > 5000) {
    return NextResponse.json({ error: "Please shorten your submission." }, { status: 400 });
  }

  try {
    const { error } = await getServiceClient().from("contact_messages").insert({ name, email, message });
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch {
    console.error("[contact] Could not save inquiry");
    return NextResponse.json(
      { error: "Your message couldn’t be saved. Please try again or contact us by email." },
      { status: 503 },
    );
  }
}
