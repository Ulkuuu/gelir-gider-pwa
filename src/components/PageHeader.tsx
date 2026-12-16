"use client";

import { LogOut } from "lucide-react";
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
  actions = false,
}: {
  title: string;
  subtitle?: string;
  /** Tema ve çıkış düğmeleri gösterilsin mi */
  actions?: boolean;
}) {
  return (
    <header className="mb-4 flex min-h-11 items-center justify-between">
      <div>
        {subtitle && (
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{subtitle}</p>
        )}
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      </div>
      {actions && (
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
      )}
    </header>
  );
}
