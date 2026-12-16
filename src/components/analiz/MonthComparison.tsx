"use client";

import { Minus, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import {
  changeBetween,
  comparisonPeriods,
  expensesIn,
  sumByCategory,
  type Change,
} from "@/lib/analytics";
import { CATEGORIES } from "@/lib/categories";
import { formatMonth, formatTL, fromISODate } from "@/lib/format";
import type { Transaction } from "@/lib/types";

const shortDate = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" });

function periodLabel(start: string, end: string): string {
  return shortDate.formatRange(fromISODate(start), fromISODate(end));
}

// Harcamada artış kötü (kırmızı), azalış iyi (yeşil).
const STYLES: Record<Change["kind"], { icon: typeof Minus; text: string }> = {
  artti: { icon: TrendingUp, text: "text-red-600 dark:text-red-400" },
  azaldi: { icon: TrendingDown, text: "text-emerald-600 dark:text-emerald-400" },
  ayni: { icon: Minus, text: "text-zinc-500 dark:text-zinc-400" },
  yeni: { icon: Sparkles, text: "text-amber-700 dark:text-amber-400" },
};

function sentence(label: string, change: Change, current: number): string {
  switch (change.kind) {
    case "yeni":
      return `${label}: geçen ay bu dönemde harcama yoktu`;
    case "ayni":
      return `${label} harcamaların geçen ayla aynı`;
    case "azaldi":
      if (current === 0) return `${label}: bu dönemde hiç harcama yok`;
      if (change.percent === 0) return `${label} harcamaların geçen aya göre çok az azaldı`;
      return `${label} harcamaların geçen aya göre %${change.percent} azaldı`;
    case "artti":
      if (change.percent === 0) return `${label} harcamaların geçen aya göre çok az arttı`;
      return `${label} harcamaların geçen aya göre %${change.percent} arttı`;
  }
}

function totalBadge(change: Change): string {
  switch (change.kind) {
    case "yeni":
      return "Kıyas yok";
    case "ayni":
      return "Değişmedi";
    case "azaldi":
      return change.percent === 0 ? "Çok az azaldı" : `%${change.percent} azaldı`;
    case "artti":
      return change.percent === 0 ? "Çok az arttı" : `%${change.percent} arttı`;
  }
}

function Bar({
  label,
  amount,
  max,
  color,
}: {
  label: string;
  amount: number;
  max: number;
  color: string;
}) {
  return (
    <div>
      <div className="flex justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span>{label}</span>
        <span className="tabular-nums">{formatTL(amount)}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${color}`}
          style={{ width: `${max > 0 ? (amount / max) * 100 : 0}%` }}
        />
      </div>
    </div>
  );
}

export function MonthComparison({
  transactions,
  month,
}: {
  transactions: Transaction[];
  month: string;
}) {
  const { current, previous, partial } = comparisonPeriods(month);
  const now = sumByCategory(expensesIn(transactions, current));
  const before = sumByCategory(expensesIn(transactions, previous));

  const rows = CATEGORIES.filter(
    (c) => c.type === "gider" && (now.has(c.id) || before.has(c.id)),
  )
    .map((category) => ({
      category,
      current: now.get(category.id) ?? 0,
      previous: before.get(category.id) ?? 0,
    }))
    .sort((a, b) => Math.abs(b.current - b.previous) - Math.abs(a.current - a.previous));

  const totalNow = rows.reduce((s, r) => s + r.current, 0);
  const totalBefore = rows.reduce((s, r) => s + r.previous, 0);
  const totalChange = changeBetween(totalNow, totalBefore);
  const TotalIcon = STYLES[totalChange.kind].icon;

  const previousMonth = formatMonth(previous.start.slice(0, 7));
  const currentLabel = partial ? "Bu ay" : formatMonth(month);
  const previousLabel = partial ? "Geçen ay" : previousMonth;

  return (
    <>
      <p className="mb-2 px-1 text-xs text-zinc-500 dark:text-zinc-400">
        {periodLabel(current.start, current.end)} ile {periodLabel(previous.start, previous.end)}{" "}
        arası giderler kıyaslanıyor.
      </p>

      {rows.length > 0 ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{currentLabel}</p>
              <p className="mt-1 break-words text-lg font-semibold tabular-nums">
                {formatTL(totalNow)}
              </p>
            </div>
            <div className="min-w-0 rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {previousLabel}
              </p>
              <p className="mt-1 break-words text-lg font-semibold tabular-nums">
                {formatTL(totalBefore)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
            <TotalIcon className={`size-6 shrink-0 ${STYLES[totalChange.kind].text}`} />
            <div className="min-w-0">
              <p className={`font-semibold ${STYLES[totalChange.kind].text}`}>
                {totalBadge(totalChange)}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {totalChange.kind === "yeni"
                  ? "Geçen ayın bu döneminde kayıtlı gider yok."
                  : totalChange.kind === "ayni"
                    ? "Toplam giderin geçen ayla aynı."
                    : `Toplamda ${formatTL(Math.abs(totalNow - totalBefore))} ${
                        totalChange.kind === "artti" ? "daha fazla" : "daha az"
                      } harcadın.`}
              </p>
            </div>
          </div>

          <ul className="divide-y divide-zinc-100 rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 px-4 shadow-sm dark:divide-zinc-800 dark:bg-zinc-900">
            {rows.map((row) => {
              const change = changeBetween(row.current, row.previous);
              const { icon: ChangeIcon, text } = STYLES[change.kind];
              const max = Math.max(row.current, row.previous);
              return (
                <li key={row.category.id} className="space-y-2 py-4">
                  <p className={`flex items-start gap-2 text-sm font-medium ${text}`}>
                    <ChangeIcon className="mt-0.5 size-4 shrink-0" />
                    {sentence(row.category.label, change, row.current)}
                  </p>
                  <Bar label={currentLabel} amount={row.current} max={max} color={row.category.bar} />
                  <Bar
                    label={previousLabel}
                    amount={row.previous}
                    max={max}
                    color="bg-zinc-300 dark:bg-zinc-600"
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-8 text-center text-sm text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
          Bu iki dönemde kayıtlı gider yok. Gider ekledikçe kıyaslama burada görünecek.
        </p>
      )}
    </>
  );
}
