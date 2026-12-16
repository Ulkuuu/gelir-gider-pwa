"use client";

import { CalendarDays, ChevronDown } from "lucide-react";
import { currentMonth, formatMonth } from "@/lib/format";
import type { Transaction } from "@/lib/types";

export function MonthSelect({
  transactions,
  value,
  onChange,
}: {
  transactions: Transaction[];
  value: string;
  onChange: (month: string) => void;
}) {
  // Seçili aydaki son işlem silinse de o ay listede kalsın; yoksa kutu başka bir ay gösterir.
  const months = [
    ...new Set([
      currentMonth(),
      ...(value === "tumu" ? [] : [value]),
      ...transactions.map((t) => t.date.slice(0, 7)),
    ]),
  ]
    .sort()
    .reverse();

  return (
    <label className="relative flex w-full items-center">
      <span className="sr-only">Ay filtresi</span>
      <CalendarDays className="pointer-events-none absolute left-3 size-[18px] text-zinc-400" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full appearance-none rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 pl-10 pr-10 text-base font-medium outline-none focus:ring-2 focus:ring-marka-600 dark:bg-zinc-900"
      >
        <option value="tumu">Tüm aylar</option>
        {months.map((m) => (
          <option key={m} value={m}>
            {formatMonth(m)}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-5 text-zinc-400" />
    </label>
  );
}
