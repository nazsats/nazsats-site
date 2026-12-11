import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSiteAdmin } from "./lib/supabase/admin-access";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  if (pathname === "/interns" || pathname.startsWith("/interns/") || pathname === "/vault" || pathname.startsWith("/vault/")) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  const isLoginPage = pathname === "/admin/login";
  const isAdmin = isSiteAdmin(user);
  const redirectTo = (destination: string) => {
    const url = request.nextUrl.clone();
    url.pathname = destination;
    url.search = "";
    const destinationResponse = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => destinationResponse.cookies.set(cookie));
    destinationResponse.headers.set("Cache-Control", "private, no-store");
    return destinationResponse;
  };

  if (!isLoginPage && !isAdmin) return redirectTo(user ? "/interns" : "/admin/login");
  if (isLoginPage && isAdmin) return redirectTo("/admin");
  if (pathname === "/admin/interns" || pathname.startsWith("/admin/interns/")) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/interns/:path*", "/vault/:path*"],
};
