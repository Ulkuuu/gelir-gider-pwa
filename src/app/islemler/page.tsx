"use client";

import { useState } from "react";
import { Download, ListChecks, Search, X } from "lucide-react";
import { MonthSelect } from "@/components/MonthSelect";
import { PageHeader } from "@/components/PageHeader";
import { SwipeableTransactionRow } from "@/components/TransactionRow";
import { getCategory } from "@/lib/categories";
import { downloadCSV, transactionsToCSV } from "@/lib/export";
import { currentMonth, formatTL } from "@/lib/format";
import { sortTransactions, useTransactions } from "@/lib/store";

const normalize = (s: string) => s.toLocaleLowerCase("tr-TR");

export default function IslemlerPage() {
  const transactions = useTransactions();
  const [month, setMonth] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  if (!transactions) {
    return (
      <>
        <PageHeader title="İşlemler" />
        <div className="h-48 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
      </>
    );
  }

  const selected = month ?? currentMonth();
  const q = normalize(query.trim());
  // Dışa aktarma seçili ayın tamamını alır; arama yalnızca listeyi süzer.
  const inMonth = sortTransactions(transactions).filter(
    (t) => selected === "tumu" || t.date.startsWith(selected),
  );
  const visible = inMonth.filter(
    (t) =>
      q === "" ||
      normalize(t.description).includes(q) ||
      normalize(getCategory(t.category).label).includes(q),
  );
  let income = 0;
  let expense = 0;
  for (const t of visible) {
    if (t.type === "gelir") income += t.amount;
    else expense += t.amount;
  }

  return (
    <>
      <PageHeader
        title="İşlemler"
        info={{
          icon: ListChecks,
          text: "Bütün gelir ve giderlerin burada. Ay seçebilir, arama yapabilir, yanlış girdiğini çöp kutusuyla silebilirsin.",
          gradient: "from-emerald-500 to-cyan-600",
        }}
      />

      <div className="space-y-2">
        <MonthSelect transactions={transactions} value={selected} onChange={setMonth} />
        <button
          type="button"
          disabled={inMonth.length === 0}
          onClick={() =>
            downloadCSV(
              `gelir-gider-${selected === "tumu" ? "tum-aylar" : selected}.csv`,
              transactionsToCSV(inMonth),
            )
          }
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-sm font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none dark:disabled:bg-zinc-900 dark:disabled:text-zinc-600"
        >
          <Download className="size-[18px]" />
          Excel/CSV İndir
        </button>
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 size-[18px] text-zinc-400" />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Açıklama veya kategori ara"
            aria-label="İşlemlerde ara"
            className="h-12 w-full rounded-2xl bg-white pl-10 pr-12 text-base shadow-sm outline-none focus:ring-2 focus:ring-violet-600 dark:bg-zinc-900"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Aramayı temizle"
              className="absolute right-1 grid size-11 place-items-center text-zinc-400"
            >
              <X className="size-5" />
            </button>
          )}
        </div>
      </div>

      <div className="my-4 flex items-center justify-between px-1 text-xs text-zinc-500 dark:text-zinc-400">
        <span>{visible.length} işlem</span>
        <span className="flex gap-3 font-medium tabular-nums">
          <span className="text-emerald-600 dark:text-emerald-400">+{formatTL(income)}</span>
          <span className="text-red-600 dark:text-red-400">-{formatTL(expense)}</span>
        </span>
      </div>

      {visible.length > 0 ? (
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-3xl bg-white shadow-sm dark:divide-zinc-800 dark:bg-zinc-900">
          {visible.map((t) => (
            <SwipeableTransactionRow key={t.id} t={t} />
          ))}
        </ul>
      ) : (
        <div className="rounded-3xl bg-white p-8 text-center text-sm text-zinc-500 shadow-sm dark:bg-zinc-900 dark:text-zinc-400">
          <p>{q ? `“${query.trim()}” için sonuç bulunamadı.` : "Bu dönemde işlem yok."}</p>
          {selected !== "tumu" && (
            <button
              type="button"
              onClick={() => setMonth("tumu")}
              className="mt-2 h-11 font-medium text-violet-600 dark:text-violet-400"
            >
              Tüm aylarda göster
            </button>
          )}
        </div>
      )}
    </>
  );
}
