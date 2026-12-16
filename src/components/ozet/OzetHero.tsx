"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ChartPie, LogOut, PiggyBank } from "lucide-react";
import { useAddTransaction } from "@/components/AppShell";
import { ThemeToggle } from "@/components/ThemeToggle";
import { formatTL } from "@/lib/format";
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

const circle =
  "grid size-12 place-items-center rounded-full bg-marka-600 text-white transition group-active:scale-95";
const item = "group flex min-w-0 flex-col items-center gap-1.5 text-[11px] font-medium text-white/85";

/** Özet ekranının lacivert üst alanı: bakiye, bu ayın özeti ve kısayollar. */
export function OzetHero({
  month,
  totals,
}: {
  month?: string;
  /** Veriler yüklenene kadar verilmez */
  totals?: { balance: number; income: number; expense: number };
}) {
  const add = useAddTransaction();
  const show = (amount: number | undefined) => (amount === undefined ? "—" : formatTL(amount));

  return (
    <section
      aria-label="Bakiye"
      className="-mx-4 -mt-[max(1rem,calc(env(safe-area-inset-top)+0.5rem))] rounded-b-[2rem] bg-lacivert px-4 pt-[max(1rem,calc(env(safe-area-inset-top)+0.5rem))] pb-5 text-white dark:bg-zinc-900"
    >
      <header className="flex min-h-11 items-center justify-between">
        <div>
          {month && <p className="text-xs font-medium text-white/60">{month}</p>}
          <h1 className="text-xl font-bold tracking-tight">Özet</h1>
        </div>
        <div className="flex gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={signOut}
            aria-label="Çıkış yap"
            className="grid size-11 place-items-center rounded-full bg-white/10 text-white"
          >
            <LogOut className="size-5" />
          </button>
        </div>
      </header>

      <div className="mt-2 text-center">
        <p className="text-xs text-white/60">Toplam bakiye</p>
        <p className="mt-0.5 break-words text-4xl font-bold tracking-tight tabular-nums">
          {show(totals?.balance)}
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs tabular-nums">
          <span>
            <span className="text-white/60">Bu ay gelir </span>
            <span className="font-semibold text-emerald-300">{show(totals?.income)}</span>
          </span>
          <span>
            <span className="text-white/60">Bu ay gider </span>
            <span className="font-semibold text-marka-300">{show(totals?.expense)}</span>
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-4">
        <button type="button" className={item} onClick={() => add("gider")}>
          <span className={circle}>
            <ArrowUpRight className="size-[22px]" />
          </span>
          Gider ekle
        </button>
        <button type="button" className={item} onClick={() => add("gelir")}>
          <span className={circle}>
            <ArrowDownLeft className="size-[22px]" />
          </span>
          Gelir ekle
        </button>
        <button
          type="button"
          className={item}
          onClick={() =>
            document.getElementById("kumbara-baslik")?.scrollIntoView({ behavior: "smooth" })
          }
        >
          <span className={circle}>
            <PiggyBank className="size-[22px]" />
          </span>
          Birikim
        </button>
        <Link href="/analiz" className={item}>
          <span className={circle}>
            <ChartPie className="size-[22px]" />
          </span>
          Analiz
        </Link>
      </div>
    </section>
  );
}
