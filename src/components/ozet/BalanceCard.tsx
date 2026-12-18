"use client";

import { Minus, Plus } from "lucide-react";
import { useAddTransaction } from "@/components/AppShell";
import { Ikon3D } from "@/components/Ikon3D";
import { formatTL } from "@/lib/format";

/** Özet ekranının başındaki bakiye kartı, bu ayın gelir/gideri ve anlık ekleme düğmeleri. */
export function BalanceCard({
  totals,
}: {
  /** Veriler yüklenene kadar verilmez. `balance` kartlardaki parayı da içerir. */
  totals?: {
    balance: number;
    income: number;
    expense: number;
    /** Banka kartlarındaki toplam para (balance içinde) */
    cardMoney: number;
    /** Kredi kartlarındaki toplam borç */
    cardDebt: number;
    hasCards: boolean;
  };
}) {
  const add = useAddTransaction();
  const show = (amount: number | undefined) => (amount === undefined ? "—" : formatTL(amount));

  return (
    <section aria-label="Bakiye">
      <div className="gradyan relative flex min-h-44 flex-col justify-between rounded-3xl p-5">
        <Ikon3D ad="kese" className="pointer-events-none absolute -top-4 right-2 size-28 drop-shadow-lg" />
        <p className="text-[14px] opacity-60">Toplam bakiyen</p>
        <div>
          <p className="break-words text-[38px] leading-none font-light tracking-tight tabular-nums">
            {show(totals?.balance)}
          </p>
          {totals?.hasCards && (
            <p className="mt-2 text-[12px] opacity-60 tabular-nums">
              Kartlardaki {formatTL(totals.cardMoney)} dahil
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-white p-4 dark:bg-zinc-900">
          <p className="flex items-center gap-1.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
            Bu ay gelen
          </p>
          <p className="mt-5 break-words text-[22px] leading-tight font-light tabular-nums">
            {show(totals?.income)}
          </p>
        </div>
        <div className="rounded-3xl bg-white p-4 dark:bg-zinc-900">
          <p className="flex items-center gap-1.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            <span className="size-2 rounded-full bg-rose-500" aria-hidden />
            Bu ay giden
          </p>
          <p className="mt-5 break-words text-[22px] leading-tight font-light tabular-nums">
            {show(totals?.expense)}
          </p>
        </div>
      </div>

      {totals?.hasCards && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-3xl bg-zinc-100 px-5 py-4 dark:bg-zinc-800">
          <span className="text-[14px] text-zinc-600 dark:text-zinc-300">Güncel borcun</span>
          <span className="text-[20px] font-light text-rose-700 tabular-nums dark:text-rose-300">
            {formatTL(totals.cardDebt)}
          </span>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => add("gider")}
          className="flex h-14 items-center justify-center gap-2 rounded-full bg-marka-600 text-[15px] font-medium text-white transition active:scale-[0.97]"
        >
          <Minus className="size-[18px]" />
          Gider ekle
        </button>
        <button
          type="button"
          onClick={() => add("gelir")}
          className="flex h-14 items-center justify-center gap-2 rounded-full bg-marka-600 text-[15px] font-medium text-white transition active:scale-[0.97]"
        >
          <Plus className="size-[18px]" />
          Gelir ekle
        </button>
      </div>
    </section>
  );
}
