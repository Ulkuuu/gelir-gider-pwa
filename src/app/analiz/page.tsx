"use client";

import { useState } from "react";
import { ChartPie } from "lucide-react";
import { BudgetLimits } from "@/components/analiz/BudgetLimits";
import { CategoryDistribution } from "@/components/analiz/CategoryDistribution";
import { MonthComparison } from "@/components/analiz/MonthComparison";
import { MonthSelect } from "@/components/MonthSelect";
import { PageHeader } from "@/components/PageHeader";
import { currentMonth } from "@/lib/format";
import { useBudgetLimits, useTransactions } from "@/lib/store";

export default function AnalizPage() {
  const transactions = useTransactions();
  const limits = useBudgetLimits();
  const [month, setMonth] = useState<string | null>(null);

  if (!transactions || !limits) {
    return (
      <>
        <PageHeader title="Analiz" />
        <div className="h-48 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
      </>
    );
  }

  const selected = month ?? currentMonth();
  const inScope =
    selected === "tumu" ? transactions : transactions.filter((t) => t.date.startsWith(selected));
  const needsMonth = (
    <p className="rounded-3xl bg-white p-6 text-center text-sm text-zinc-500 shadow-sm dark:bg-zinc-900 dark:text-zinc-400">
      Bu bölüm aylık çalışır. Görmek için yukarıdan bir ay seç.
    </p>
  );

  return (
    <>
      <PageHeader
        title="Analiz"
        info={{
          icon: ChartPie,
          text: "Paranın nereye gittiğini burada görürsün. Önce aşağıdan hangi aya bakacağını seç.",
          gradient: "from-amber-500 to-orange-600",
        }}
      />
      <MonthSelect transactions={transactions} value={selected} onChange={setMonth} />

      <div className="mt-5 space-y-7">
        <CategoryDistribution transactions={inScope} />

        <section aria-labelledby="kiyas-baslik">
          <h2 id="kiyas-baslik" className="px-1 text-lg font-semibold">
            Geçen Ay Kıyaslaması
          </h2>
          <p className="mb-2 px-1 text-xs text-zinc-500 dark:text-zinc-400">
            Geçen aya göre daha çok mu harcadın, daha az mı? Kırmızı arttı, yeşil azaldı demek.
          </p>
          {selected === "tumu" ? (
            needsMonth
          ) : (
            <MonthComparison transactions={transactions} month={selected} />
          )}
        </section>

        <section aria-labelledby="butce-baslik">
          <h2 id="butce-baslik" className="px-1 text-lg font-semibold">
            Aylık Bütçe Limitleri
          </h2>
          <p className="mb-2 px-1 text-xs text-zinc-500 dark:text-zinc-400">
            Kendine harcama sınırı koy. 🟢 rahatsın · 🟡 sınıra yaklaştın · 🔴 sınırı aştın
          </p>
          {selected === "tumu" ? (
            needsMonth
          ) : (
            <BudgetLimits transactions={transactions} limits={limits} month={selected} />
          )}
        </section>
      </div>
    </>
  );
}
