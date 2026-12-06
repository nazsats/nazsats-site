import { NextRequest, NextResponse } from "next/server";
import { isSiteAdmin } from "../../../../lib/supabase/admin-access";
import { getPortalSupabase } from "../../../../lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const address = new URL("/interns", request.nextUrl);
  if (code) {
    const supabase = await getPortalSupabase();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (isSiteAdmin(data.user)) return NextResponse.redirect(new URL("/admin/interns", request.nextUrl));
      await supabase.rpc("record_portal_browser_use");
      return NextResponse.redirect(address);
    }
  }
  address.searchParams.set("status", "invalid_link");
  return NextResponse.redirect(address);
}
