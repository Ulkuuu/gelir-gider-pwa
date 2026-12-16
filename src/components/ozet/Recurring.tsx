"use client";

import { BellRing, Check } from "lucide-react";
import { useToast } from "@/components/AppShell";
import { getCategory } from "@/lib/categories";
import { formatDate, formatMonth, formatTL } from "@/lib/format";
import { dueOccurrences, type Occurrence } from "@/lib/recurring";
import { confirmOccurrence, skipOccurrence, undoOccurrence } from "@/lib/store";
import type { RecurringRule } from "@/lib/types";

const title = (rule: RecurringRule) => rule.description || getCategory(rule.category).label;

/** Günü gelmiş tekrarlayan işlemler için tek tıkla onaylanan bildirim kartları. */
export function RecurringDue({ rules, today }: { rules: RecurringRule[]; today: string }) {
  const showToast = useToast();
  const due = dueOccurrences(rules, today);
  if (due.length === 0) return null;

  async function handle(o: Occurrence, action: "onayla" | "atla") {
    const ok = await (action === "onayla" ? confirmOccurrence(o) : skipOccurrence(o));
    if (!ok) return;
    showToast({
      message: action === "onayla" ? "İşlem eklendi" : `${formatMonth(o.month)} atlandı`,
      action: { label: "Geri al", run: () => undoOccurrence(o) },
    });
  }

  return (
    <section aria-labelledby="onay-baslik" className="mt-5">
      <h2 id="onay-baslik" className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold">
        <BellRing className="size-4 text-amber-600 dark:text-amber-400" />
        Onay bekleyenler ({due.length})
      </h2>
      <ul className="space-y-2">
        {due.map((o) => {
          const category = getCategory(o.rule.category);
          const Icon = category.icon;
          return (
            <li
              key={`${o.rule.id}-${o.month}`}
              className="rounded-2xl bg-white p-3 ring-1 ring-amber-400/60 dark:bg-zinc-900 dark:ring-amber-500/40"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-xl ${category.badge}`}
                >
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{title(o.rule)}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {category.label} · {formatDate(o.date)}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-sm font-semibold tabular-nums ${
                    o.rule.type === "gelir" ? "text-emerald-600 dark:text-emerald-400" : ""
                  }`}
                >
                  {o.rule.type === "gelir" ? "+" : "-"}
                  {formatTL(o.rule.amount)}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-[1fr_1.5fr] gap-2">
                <button
                  type="button"
                  onClick={() => handle(o, "atla")}
                  className="h-11 rounded-xl bg-zinc-100 text-sm font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  Bu ay atla
                </button>
                <button
                  type="button"
                  onClick={() => handle(o, "onayla")}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-marka-600 text-sm font-semibold text-white"
                >
                  <Check className="size-[18px]" />
                  Onayla
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

