"use client";

import { useCallback, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { BudgetSheet } from "./BudgetSheet";
import { Ikon3D } from "@/components/Ikon3D";
import { budgetLevel, sumByCategory, type BudgetLevel } from "@/lib/analytics";
import { getCategory } from "@/lib/categories";
import { formatMonth, formatTL } from "@/lib/format";
import type { BudgetLimit, Transaction } from "@/lib/types";

const LEVELS: Record<BudgetLevel, { bar: string; text: string }> = {
  normal: { bar: "bg-emerald-500", text: "text-zinc-500 dark:text-zinc-400" },
  uyari: { bar: "bg-yellow-400", text: "text-yellow-700 dark:text-yellow-400" },
  asildi: { bar: "bg-red-600 dark:bg-red-500", text: "text-red-600 dark:text-red-400" },
};

function statusText(level: BudgetLevel, spent: number, limit: number): string {
  if (level === "asildi") return `Limit ${formatTL(spent - limit)} aşıldı`;
  if (spent === limit) return "Limitin tamamı kullanıldı";
  if (level === "uyari") return `Limite yaklaşıyorsun, ${formatTL(limit - spent)} kaldı`;
  return `${formatTL(limit - spent)} kaldı`;
}

export function BudgetLimits({
  transactions,
  limits,
  month,
}: {
  transactions: Transaction[];
  limits: BudgetLimit[];
  month: string;
}) {
  const [editing, setEditing] = useState(false);
  const close = useCallback(() => setEditing(false), []);

  const spentBy = sumByCategory(
    transactions.filter((t) => t.type === "gider" && t.date.startsWith(month)),
  );
  const rows = limits
    .map(({ category, limit }) => ({
      category: getCategory(category),
      limit,
      spent: spentBy.get(category) ?? 0,
    }))
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit);

  return (
    <>
      {rows.length > 0 ? (
        <div className="rounded-3xl bg-white p-4 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {formatMonth(month)} giderleri
          </p>
          <ul className="mt-4 space-y-5">
            {rows.map(({ category, limit, spent }) => {
              const Icon = category.icon;
              const level = budgetLevel(spent, limit);
              // Aşağı yuvarla: %79,9 ekranda "%80" görünüp yeşil kalmasın.
              const percent = Math.floor((spent * 100) / limit);
              return (
                <li key={category.id} data-level={level} className="flex items-start gap-3">
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-xl ${category.badge}`}
                  >
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="min-w-0 truncate font-medium">{category.label}</span>
                      <span className={`shrink-0 font-semibold tabular-nums ${LEVELS[level].text}`}>
                        %{percent}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${category.label} bütçe kullanımı`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.min(percent, 100)}
                      aria-valuetext={`%${percent}`}
                      className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                    >
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ${LEVELS[level].bar}`}
                        style={{ width: `${Math.min((spent * 100) / limit, 100)}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {formatTL(spent)} / {formatTL(limit)}
                    </p>
                    <p className={`text-xs font-medium tabular-nums ${LEVELS[level].text}`}>
                      {statusText(level, spent, limit)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 text-sm font-semibold dark:bg-zinc-800"
          >
            <SlidersHorizontal className="size-[18px]" />
            Limitleri düzenle
          </button>
        </div>
      ) : (
        <div className="rounded-3xl bg-white p-6 text-center dark:bg-zinc-900">
          <Ikon3D ad="kese" className="mx-auto mb-1 size-24" />
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Henüz limit belirlemedin. Kategorilerine aylık limit koy, ne kadarını kullandığını
            buradan takip et.
          </p>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-marka-600 text-sm font-semibold text-white"
          >
            <SlidersHorizontal className="size-[18px]" />
            Limit belirle
          </button>
        </div>
      )}

      {editing && <BudgetSheet limits={limits} onClose={close} />}
    </>
  );
}
