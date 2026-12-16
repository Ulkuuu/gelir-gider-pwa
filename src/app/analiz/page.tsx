"use client";

import { useState } from "react";
import { BudgetLimits } from "@/components/analiz/BudgetLimits";
import { CategoryDistribution } from "@/components/analiz/CategoryDistribution";
import { MonthComparison } from "@/components/analiz/MonthComparison";
import { MonthSelect } from "@/components/MonthSelect";
import { PageHeader } from "@/components/PageHeader";
import { currentMonth } from "@/lib/format";
import { useBudgetLimits, useTransactions } from "@/lib/store";

const TABS = [
  { id: "dagilim", label: "Dağılım" },
  { id: "kiyas", label: "Geçen aya göre" },
  { id: "butce", label: "Bütçe" },
] as const;

export default function AnalizPage() {
  const transactions = useTransactions();
  const limits = useBudgetLimits();
  const [month, setMonth] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("dagilim");

  if (!transactions || !limits) {
    return (
      <>
        <PageHeader title="Analiz" description="Paranın nereye gittiğini gör." />
        <div className="h-48 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
      </>
    );
  }

  const selected = month ?? currentMonth();
  const inScope =
    selected === "tumu" ? transactions : transactions.filter((t) => t.date.startsWith(selected));
  const needsMonth = (
    <p className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 p-6 text-center text-sm text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
      Bu bölüm aylık çalışır. Görmek için yukarıdan bir ay seç.
    </p>
  );

  return (
    <>
      <PageHeader title="Analiz" description="Paranın nereye gittiğini gör." />
      <MonthSelect transactions={transactions} value={selected} onChange={setMonth} />

      <div className="my-3 grid grid-cols-[1fr_1.4fr_1fr] rounded-2xl bg-zinc-200/70 p-1 dark:bg-zinc-900">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={`h-10 rounded-xl text-[13px] font-semibold transition-colors ${
              tab === id
                ? "bg-white text-marka-700 shadow-sm dark:bg-zinc-700 dark:text-marka-300"
                : "text-zinc-500 dark:text-zinc-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "dagilim" ? (
        <CategoryDistribution transactions={inScope} />
      ) : selected === "tumu" ? (
        needsMonth
      ) : tab === "kiyas" ? (
        <MonthComparison transactions={transactions} month={selected} />
      ) : (
        <BudgetLimits transactions={transactions} limits={limits} month={selected} />
      )}
    </>
  );
}
