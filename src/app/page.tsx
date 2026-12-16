"use client";

import Link from "next/link";
import { BalanceCard } from "@/components/ozet/BalanceCard";
import { LocalImportCard } from "@/components/ozet/LocalImportCard";
import { RecurringDue } from "@/components/ozet/Recurring";
import { SpendingCard } from "@/components/ozet/SpendingCard";
import { PageHeader } from "@/components/PageHeader";
import { TransactionFeed } from "@/components/TransactionFeed";
import { formatMonth } from "@/lib/format";
import { sortTransactions, useRecurringRules, useTransactions } from "@/lib/store";
import { useToday } from "@/lib/useToday";

export default function OzetPage() {
  const transactions = useTransactions();
  const rules = useRecurringRules();
  const today = useToday();

  if (!transactions || !rules || !today) {
    return (
      <>
        <PageHeader title="Özet" />
        <BalanceCard />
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
      <PageHeader
        title="Özet"
        action={
          <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
            {formatMonth(month)}
          </span>
        }
      />

      <BalanceCard totals={{ balance, income, expense }} />

      <div className="mt-4 empty:hidden">
        <LocalImportCard />
      </div>

      <RecurringDue rules={rules} today={today} />

      <div className="mt-4 flex items-center justify-between px-1">
        <h2 className="text-[17px] font-semibold">Son işlemler</h2>
        <Link
          href="/islemler"
          className="flex h-11 items-center text-sm font-medium text-marka-600 dark:text-marka-400"
        >
          Tümü
        </Link>
      </div>
      {recent.length > 0 ? (
        <TransactionFeed transactions={recent} totals={false} />
      ) : (
        <p className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 p-6 text-center text-sm text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
          Henüz işlem yok. Bir şey harcadığında yukarıdan “Gider ekle”ye dokun.
        </p>
      )}

      <SpendingCard transactions={transactions} today={today} />
    </>
  );
}
