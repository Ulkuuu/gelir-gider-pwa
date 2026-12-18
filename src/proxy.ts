import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * Oturumu yeniler ve giriş yapmamış kullanıcıları /giris'e yönlendirir.
 * Bu yalnızca yönlendirmedir; verileri asıl koruyan veritabanındaki RLS'tir.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!isSupabaseConfigured) {
    return pathname === "/kurulum"
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/kurulum", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies, headers) => {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  function redirectTo(path: string) {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    // Yenilenen oturum çerezleri yönlendirmede kaybolmasın.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  if (pathname === "/kurulum") return redirectTo("/");
  if (pathname.startsWith("/auth/")) return response;
  if (pathname === "/giris") return signedIn ? redirectTo("/") : response;
  if (!signedIn) {
    const next = pathname + search;
    return redirectTo(next === "/" ? "/giris" : `/giris?next=${encodeURIComponent(next)}`);
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|sw\\.js$|manifest\\.json$|offline\\.html$|favicon\\.ico$|ocr/|.*\\.png$).*)",
  ],
};
