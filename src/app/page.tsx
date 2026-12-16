"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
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
        <PageHeader title="Özet" />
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
  const recent = sortTransactions(transactions).slice(0, 6);

  return (
    <>
      <PageHeader title="Özet" subtitle={formatMonth(month)} />

      <LocalImportCard />
      <RecurringDue rules={rules} today={today} />

      <section className="rounded-3xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-500 p-5 text-white shadow-lg shadow-fuchsia-600/25">
        <p className="flex items-center gap-2 text-sm text-white/90">
          <Wallet className="size-4" />
          Toplam Bakiye
        </p>
        <p className="mt-2 break-words text-4xl font-bold tracking-tight tabular-nums">
          {formatTL(balance)}
        </p>
        <p className="mt-2 text-xs text-white/85">
          Elinde kalan para. Bütün gelirlerinden bütün giderlerin çıkarılmış hali.
        </p>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <section className="min-w-0 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-4 text-white shadow-md">
          <span className="grid size-9 place-items-center rounded-full bg-white/20">
            <ArrowDownLeft className="size-5" />
          </span>
          <p className="mt-3 text-xs font-medium text-white/90">Bu Ayki Gelir</p>
          <p className="mt-0.5 break-words text-lg font-semibold tabular-nums">
            {formatTL(income)}
          </p>
          <p className="mt-1 text-[11px] text-white/80">Bu ay kazandığın</p>
        </section>
        <section className="min-w-0 rounded-3xl bg-gradient-to-br from-rose-500 to-orange-500 p-4 text-white shadow-md">
          <span className="grid size-9 place-items-center rounded-full bg-white/20">
            <ArrowUpRight className="size-5" />
          </span>
          <p className="mt-3 text-xs font-medium text-white/90">Bu Ayki Gider</p>
          <p className="mt-0.5 break-words text-lg font-semibold tabular-nums">
            {formatTL(expense)}
          </p>
          <p className="mt-1 text-[11px] text-white/80">Bu ay harcadığın</p>
        </section>
      </div>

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
