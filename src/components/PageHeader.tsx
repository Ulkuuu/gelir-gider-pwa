"use client";

import { LogOut, type LucideIcon } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { getSupabase } from "@/lib/supabase/client";

async function signOut() {
  if (!window.confirm("Çıkış yapılsın mı?")) return;
  const { error } = await getSupabase().auth.signOut({ scope: "local" });
  if (error) {
    window.alert("Çıkış yapılamadı. İnternet bağlantını kontrol edip tekrar dene.");
    return;
  }
  // Tam sayfa geçişi bilerek: bellekteki kullanıcı verileri de temizlensin.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign("/giris");
}

export function PageHeader({
  title,
  subtitle,
  info,
}: {
  title: string;
  subtitle?: string;
  /** Ekranın ne işe yaradığını anlatan renkli kutu */
  info?: { icon: LucideIcon; text: string; gradient: string };
}) {
  const InfoIcon = info?.icon;
  return (
    <>
    <header className="mb-4 flex items-center justify-between">
      <div>
        {subtitle && (
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{subtitle}</p>
        )}
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      </div>
      <div className="flex gap-2">
        <ThemeToggle />
        <button
          type="button"
          onClick={signOut}
          aria-label="Çıkış yap"
          className="grid size-11 place-items-center rounded-full bg-white text-zinc-600 shadow-sm dark:bg-zinc-900 dark:text-zinc-300"
        >
          <LogOut className="size-5" />
        </button>
      </div>
    </header>
    {info && InfoIcon && (
      <div
        className={`mb-4 flex items-center gap-3 rounded-3xl bg-gradient-to-br p-4 text-white shadow-md ${info.gradient}`}
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/20">
          <InfoIcon className="size-6" />
        </span>
        <p className="text-sm font-medium leading-snug">{info.text}</p>
      </div>
    )}
    </>
  );
}
