"use client";

import Link from "next/link";
import { LocalImportCard } from "@/components/ozet/LocalImportCard";
import { OzetHero } from "@/components/ozet/OzetHero";
import { SpendingCard } from "@/components/ozet/SpendingCard";
import { RecurringDue, RecurringList } from "@/components/ozet/Recurring";
import { SavingsGoals } from "@/components/ozet/SavingsGoals";
import { TransactionFeed } from "@/components/TransactionFeed";
import { formatMonth } from "@/lib/format";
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
        <OzetHero />
        <div className="mt-5 h-36 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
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
      <OzetHero month={formatMonth(month)} totals={{ balance, income, expense }} />

      <div className="mt-4 empty:hidden">
        <LocalImportCard />
      </div>

      <RecurringDue rules={rules} today={today} />

      <SpendingCard transactions={transactions} today={today} />

      <div className="mt-5 flex items-center justify-between px-1">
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
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
          Henüz işlem yok. Alttaki + ile ilkini ekle.
        </p>
      )}

      <SavingsGoals goals={goals} today={today} />

      <RecurringList rules={rules} today={today} />
    </>
  );
}
