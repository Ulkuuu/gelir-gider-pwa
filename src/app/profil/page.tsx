"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, LogOut, Pencil, Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { FixedItems } from "@/components/profil/FixedItems";
import { ThemeToggle } from "@/components/ThemeToggle";
import { updateProfileName, useProfile, useRecurringRules, type Profile } from "@/lib/store";
import { getSupabase } from "@/lib/supabase/client";
import { useToday } from "@/lib/useToday";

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

function UserCard({ profile }: { profile: Profile }) {
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const shown = profile.name.trim() || profile.email.split("@")[0];

  if (name !== null) {
    return (
      <form
        className="space-y-3 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900"
        onSubmit={async (e) => {
          e.preventDefault();
          const value = name.trim();
          if (value === "" || busy) return;
          setBusy(true);
          const ok = await updateProfileName(profile.id, value);
          setBusy(false);
          if (ok) setName(null);
        }}
      >
        <label className="block">
          <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">Adın</span>
          <input
            className="h-12 w-full rounded-xl bg-zinc-100 px-4 text-base outline-none focus:ring-2 focus:ring-marka-600 dark:bg-zinc-800"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            autoFocus
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setName(null)}
            className="h-11 rounded-xl bg-zinc-100 text-sm font-semibold dark:bg-zinc-800"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={name.trim() === "" || busy}
            className="h-11 rounded-xl bg-marka-600 text-sm font-semibold text-white disabled:opacity-50"
          >
            Kaydet
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-marka-600 text-lg font-semibold text-white">
        {shown.charAt(0).toLocaleUpperCase("tr-TR")}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{shown}</p>
        <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{profile.email}</p>
      </div>
      <button
        type="button"
        onClick={() => setName(shown)}
        aria-label="Adını düzenle"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
      >
        <Pencil className="size-[18px]" />
      </button>
    </div>
  );
}

export default function ProfilPage() {
  const profile = useProfile();
  const rules = useRecurringRules();
  const today = useToday();

  return (
    <>
      <PageHeader title="Profil" description="Bilgilerin ve her ay değişmeyen gelir giderlerin." />

      {profile ? (
        <UserCard profile={profile} />
      ) : (
        <div className="h-20 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-900" />
      )}

      {rules && today ? (
        <>
          <FixedItems type="gelir" rules={rules} today={today} />
          <FixedItems type="gider" rules={rules} today={today} />
        </>
      ) : (
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-900" />
      )}

      <section aria-label="Diğer" className="mt-6">
        <h2 className="mb-2 px-1 text-[17px] font-semibold">Diğer</h2>
        <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:divide-zinc-800 dark:bg-zinc-900">
          <Link href="/gruplar" className="flex min-h-14 items-center gap-3 px-4">
            <Users className="size-5 shrink-0 text-zinc-500 dark:text-zinc-400" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">Ortak gruplarım</span>
              <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                Arkadaşlarınla harcamaları paylaş
              </span>
            </span>
            <ChevronRight className="size-[18px] shrink-0 text-zinc-400" />
          </Link>
          <ThemeToggle />
          <button
            type="button"
            onClick={signOut}
            className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-red-600 dark:text-red-400"
          >
            <LogOut className="size-5 shrink-0" />
            <span className="text-[15px] font-medium">Çıkış yap</span>
          </button>
        </div>
      </section>
    </>
  );
}
