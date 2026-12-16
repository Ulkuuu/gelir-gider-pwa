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

      <section className="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-5 text-white shadow-lg shadow-blue-600/20">
        <p className="flex items-center gap-2 text-sm text-blue-100">
          <Wallet className="size-4" />
          Toplam Bakiye
        </p>
        <p className="mt-2 break-words text-4xl font-bold tracking-tight tabular-nums">
          {formatTL(balance)}
        </p>
        <p className="mt-2 text-xs text-blue-200">Tüm zamanların geliri eksi gideri</p>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <section className="min-w-0 rounded-3xl bg-white p-4 shadow-sm dark:bg-zinc-900">
          <span className="grid size-9 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <ArrowDownLeft className="size-5" />
          </span>
          <p className="mt-3 text-xs font-medium text-zinc-500 dark:text-zinc-400">Bu Ayki Gelir</p>
          <p className="mt-0.5 break-words text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatTL(income)}
          </p>
        </section>
        <section className="min-w-0 rounded-3xl bg-white p-4 shadow-sm dark:bg-zinc-900">
          <span className="grid size-9 place-items-center rounded-full bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300">
            <ArrowUpRight className="size-5" />
          </span>
          <p className="mt-3 text-xs font-medium text-zinc-500 dark:text-zinc-400">Bu Ayki Gider</p>
          <p className="mt-0.5 break-words text-lg font-semibold tabular-nums text-red-600 dark:text-red-400">
            {formatTL(expense)}
          </p>
        </section>
      </div>

      <SavingsGoals goals={goals} today={today} />

      <div className="mt-6 mb-2 flex items-center justify-between px-1">
        <h2 className="text-lg font-semibold">Son İşlemler</h2>
        <Link
          href="/islemler"
          className="flex h-11 items-center text-sm font-medium text-blue-600 dark:text-blue-400"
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
          Henüz işlem yok. Sağ alttaki + ile ilk işlemini ekle.
        </p>
      )}

      <RecurringList rules={rules} today={today} />
    </>
  );
}
