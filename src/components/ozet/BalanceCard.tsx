"use client";

import { Minus, Plus } from "lucide-react";
import { useAddTransaction } from "@/components/AppShell";
import { formatTL } from "@/lib/format";

/** Özet ekranının başındaki bakiye kartı ve anlık gelir/gider ekleme düğmeleri. */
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
    <section aria-label="Bakiye" className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">Toplam bakiyen</p>
      <p className="break-words text-[28px] leading-tight font-semibold tracking-tight tabular-nums">
        {show(totals?.balance)}
      </p>
      {totals?.hasCards && (
        <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
          <span>Kartlardaki {formatTL(totals.cardMoney)} dahil</span>
          <span>
            Güncel borcun{" "}
            <span className="font-semibold text-rose-700 dark:text-rose-300">
              {formatTL(totals.cardDebt)}
            </span>
          </span>
        </p>
      )}
      <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
        <span>
          Bu ay gelen{" "}
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
            {show(totals?.income)}
          </span>
        </span>
        <span>
          Bu ay giden{" "}
          <span className="font-semibold text-rose-700 dark:text-rose-300">
            {show(totals?.expense)}
          </span>
        </span>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => add("gider")}
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-marka-600 text-sm font-medium text-white transition active:scale-[0.97]"
        >
          <Minus className="size-[18px]" />
          Gider ekle
        </button>
        <button
          type="button"
          onClick={() => add("gelir")}
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 text-sm font-medium transition active:scale-[0.97] dark:border-zinc-700"
        >
          <Plus className="size-[18px]" />
          Gelir ekle
        </button>
      </div>
    </section>
  );
}
