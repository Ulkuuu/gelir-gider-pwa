import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/safeNext";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/** E-posta doğrulama bağlantısının döndüğü adres: koddan oturum oluşturur. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const failure = NextResponse.redirect(new URL("/giris?hata=dogrulama", origin));
  if (!code) return failure;

  const response = NextResponse.redirect(new URL(safeNext(searchParams.get("next")), origin));
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies, headers) => {
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return error ? failure : response;
}
