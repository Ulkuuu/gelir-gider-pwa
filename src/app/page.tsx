"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { LocalImportCard } from "@/components/ozet/LocalImportCard";
import { RecurringDue, RecurringList } from "@/components/ozet/Recurring";
import { SavingsGoals } from "@/components/ozet/SavingsGoals";
import { PageHeader } from "@/components/PageHeader";
import { TransactionRow } from "@/components/TransactionRow";
import { formatMonth, formatTL } from "@/lib/format";
import {
  sortTransactions,
  useRecurringRules,
  useSavingsGoals,
  useTransactions,
} from "@/lib/store";
import { useToday } from "@/lib/useToday";

export default function OzetPage() {
  const transactions = useTransactions();
  const rules = useRecurringRules();
  const goals = useSavingsGoals();
  const today = useToday();

  if (!transactions || !rules || !goals || !today) {
    return (
      <>
        <PageHeader title="Özet" actions />
        <div className="h-36 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
      </>
    );
  }

  const month = today.slice(0, 7);
  let balance = 0;
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    balance += t.type === "gelir" ? t.amount : -t.amount;
    if (t.date.startsWith(month)) {
      if (t.type === "gelir") income += t.amount;
      else expense += t.amount;
    }
  }
  const recent = sortTransactions(transactions).slice(0, 5);

  return (
    <>
      <PageHeader title="Özet" subtitle={formatMonth(month)} actions />

      <LocalImportCard />

      <section className="rounded-3xl bg-gradient-to-br from-violet-600 to-fuchsia-600 p-5 text-white">
        <p className="text-sm text-white/80">Toplam bakiye</p>
        <p className="mt-1 break-words text-[34px] leading-tight font-bold tracking-tight tabular-nums">
          {formatTL(balance)}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          {[
            { label: "Bu ay gelir", amount: income, icon: ArrowDownLeft, color: "bg-emerald-400 text-emerald-950" },
            { label: "Bu ay gider", amount: expense, icon: ArrowUpRight, color: "bg-rose-300 text-rose-950" },
          ].map(({ label, amount, icon: Icon, color }) => (
            <div key={label} className="min-w-0 rounded-2xl bg-white/15 p-3">
              <p className="flex items-center gap-1.5 text-[11px] text-white/85">
                <span className={`grid size-5 shrink-0 place-items-center rounded-full ${color}`}>
                  <Icon className="size-3.5" strokeWidth={2.5} />
                </span>
                {label}
              </p>
              <p className="mt-1.5 break-words text-[15px] font-semibold tabular-nums">
                {formatTL(amount)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <RecurringDue rules={rules} today={today} />

      <div className="mt-5 flex items-center justify-between px-1">
        <h2 className="text-[17px] font-semibold">Son işlemler</h2>
        <Link
          href="/islemler"
          className="flex h-11 items-center text-sm font-medium text-violet-600 dark:text-violet-400"
        >
          Tümü
        </Link>
      </div>
      {recent.length > 0 ? (
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl bg-white dark:divide-zinc-800 dark:bg-zinc-900">
          {recent.map((t) => (
            <TransactionRow key={t.id} t={t} />
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
          Henüz işlem yok. Alttaki + ile ilkini ekle.
        </p>
      )}

      <SavingsGoals goals={goals} today={today} />

      <div className="mt-6 mb-2 flex items-center justify-between px-1">
        <div>
          <h2 className="text-lg font-semibold">Son İşlemler</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">En son eklediğin gelir ve giderler</p>
        </div>
        <Link
          href="/islemler"
          className="flex h-11 items-center text-sm font-medium text-violet-600 dark:text-violet-400"
        >
          Tümünü gör
        </Link>
      </div>
      {recent.length > 0 ? (
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-3xl bg-white shadow-sm dark:divide-zinc-800 dark:bg-zinc-900">
          {recent.map((t) => (
            <TransactionRow key={t.id} t={t} />
          ))}
        </ul>
      ) : (
        <p className="rounded-3xl bg-white p-8 text-center text-sm text-zinc-500 shadow-sm dark:bg-zinc-900 dark:text-zinc-400">
          Henüz işlem yok. Sağ alttaki “Ekle” butonuna basıp ilk gelirini ya da giderini yaz.
        </p>
      )}

      <RecurringList rules={rules} today={today} />
    </>
  );
}
