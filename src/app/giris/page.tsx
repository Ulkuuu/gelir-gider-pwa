"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, MailCheck, Wallet } from "lucide-react";
import { safeNext } from "@/lib/safeNext";
import { getSupabase } from "@/lib/supabase/client";

type Mode = "giris" | "kayit";

function errorMessage(code: string | undefined, fallback: string): string {
  switch (code) {
    case "invalid_credentials":
      return "E-posta veya şifre hatalı.";
    case "email_not_confirmed":
      return "E-posta adresin henüz doğrulanmamış. Gelen kutundaki bağlantıya tıkla.";
    case "user_already_exists":
    case "email_exists":
      return "Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.";
    case "weak_password":
      return "Şifre yeterince güçlü değil. Daha uzun bir şifre dene.";
    case "email_address_invalid":
    case "validation_failed":
      return "Geçerli bir e-posta adresi gir.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.";
    case "signup_disabled":
      return "Yeni kayıtlar şu an kapalı.";
    default:
      return fallback;
  }
}

const inputClass =
  "h-13 w-full rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 px-4 text-base shadow-sm outline-none focus:ring-2 focus:ring-marka-600 dark:bg-zinc-900";

function AuthForm() {
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const [mode, setMode] = useState<Mode>("giris");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    searchParams.get("hata") === "dogrulama"
      ? "Doğrulama bağlantısı geçersiz ya da süresi dolmuş. Bağlantıyı kayıt olduğun tarayıcıda aç veya giriş yapmayı dene."
      : "",
  );
  const [confirmationSent, setConfirmationSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const auth = getSupabase().auth;
    try {
      if (mode === "giris") {
        const { error } = await auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          setError(errorMessage(error.code, "Giriş yapılamadı. Bağlantını kontrol edip tekrar dene."));
          return;
        }
      } else {
        const { data, error } = await auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          },
        });
        if (error) {
          setError(errorMessage(error.code, "Kayıt olunamadı. Bağlantını kontrol edip tekrar dene."));
          return;
        }
        if (!data.session) {
          setConfirmationSent(true);
          return;
        }
      }
      // Tam sayfa geçişi: proxy yeni oturum çerezini görsün.
      location.assign(next);
    } finally {
      setBusy(false);
    }
  }

  if (confirmationSent) {
    return (
      <div className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-8 text-center dark:bg-zinc-900">
        <MailCheck className="mx-auto size-12 text-emerald-600 dark:text-emerald-400" />
        <h2 className="mt-4 text-lg font-semibold">E-postanı kontrol et</h2>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          <span className="font-medium break-all">{email.trim()}</span> adresine bir doğrulama
          bağlantısı gönderdik. Bağlantıyı bu tarayıcıda aç.
        </p>
        <button
          type="button"
          onClick={() => {
            setConfirmationSent(false);
            setMode("giris");
            setPassword("");
          }}
          className="mt-6 h-12 w-full rounded-2xl bg-zinc-100 text-sm font-semibold dark:bg-zinc-800"
        >
          Giriş ekranına dön
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 rounded-2xl bg-zinc-200/60 p-1 dark:bg-zinc-900">
        {(["giris", "kayit"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={`h-11 rounded-xl text-sm font-semibold transition-colors ${
              mode === m
                ? "bg-white shadow-sm dark:bg-zinc-700"
                : "text-zinc-500 dark:text-zinc-400"
            }`}
          >
            {m === "giris" ? "Giriş Yap" : "Kayıt Ol"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-4 space-y-3">
        {mode === "kayit" && (
          <input
            className={inputClass}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ad Soyad"
            aria-label="Ad Soyad"
            autoComplete="name"
            maxLength={120}
            required
          />
        )}
        <input
          className={inputClass}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-posta"
          aria-label="E-posta"
          autoComplete="email"
          autoCapitalize="none"
          required
        />
        <input
          className={inputClass}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === "kayit" ? "Şifre (en az 6 karakter)" : "Şifre"}
          aria-label="Şifre"
          autoComplete={mode === "kayit" ? "new-password" : "current-password"}
          minLength={mode === "kayit" ? 6 : undefined}
          required
        />

        {error && (
          <p role="alert" className="px-1 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-marka-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:opacity-60"
        >
          {busy && <Loader2 className="size-5 animate-spin" />}
          {mode === "giris" ? "Giriş Yap" : "Kayıt Ol"}
        </button>
      </form>
    </>
  );
}

export default function GirisPage() {
  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col justify-center py-8">
      <div className="mb-8 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-marka-600 text-white shadow-lg shadow-marka-600/20">
          <Wallet className="size-8" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Gelir-Gider Takip</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Kişisel ve ortak harcamaların tek yerde
        </p>
      </div>
      <Suspense fallback={<div className="h-64" />}>
        <AuthForm />
      </Suspense>
    </div>
  );
}
