"use client";

import { Minus, Plus } from "lucide-react";
import { useAddTransaction } from "@/components/AppShell";
import { formatTL } from "@/lib/format";

/** Özet ekranının başındaki bakiye kartı ve anlık gelir/gider ekleme düğmeleri. */
export function BalanceCard({
  totals,
}: {
  /** Veriler yüklenene kadar verilmez */
  totals?: { balance: number; income: number; expense: number };
}) {
  const add = useAddTransaction();
  const show = (amount: number | undefined) => (amount === undefined ? "—" : formatTL(amount));

  return (
    <section aria-label="Bakiye" className="rounded-3xl bg-marka-100 p-5 dark:bg-zinc-900">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">Toplam bakiyen</p>
      <p className="break-words text-[28px] leading-tight font-semibold tracking-tight tabular-nums">
        {show(totals?.balance)}
      </p>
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
          className="flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-marka-600 text-sm font-medium text-white transition active:scale-[0.97]"
        >
          <Minus className="size-[18px]" />
          Gider ekle
        </button>
        <button
          type="button"
          onClick={() => add("gelir")}
          className="flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-white text-sm font-medium transition active:scale-[0.97] dark:bg-zinc-800"
        >
          <Plus className="size-[18px]" />
          Gelir ekle
        </button>
      </div>
    </section>
  );
}
