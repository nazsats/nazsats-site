import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase } from "../../../../lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const address = new URL("/interns", request.nextUrl);
  if (code) {
    const supabase = await getServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data, error: claimError } = await supabase.rpc("claim_intern_profile");
      if (!claimError && data) return NextResponse.redirect(address);
      address.searchParams.set("status", "no_access");
      return NextResponse.redirect(address);
    }
  }
  address.searchParams.set("status", "invalid_link");
  return NextResponse.redirect(address);
}
