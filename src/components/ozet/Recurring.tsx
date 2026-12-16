"use client";

import { BellRing, Check, Repeat, Trash2 } from "lucide-react";
import { useToast } from "@/components/AppShell";
import { getCategory } from "@/lib/categories";
import { formatDate, formatMonth, formatTL } from "@/lib/format";
import { dueOccurrences, nextDate, type Occurrence } from "@/lib/recurring";
import {
  confirmOccurrence,
  removeRecurringRule,
  skipOccurrence,
  undoOccurrence,
} from "@/lib/store";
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
    <section aria-labelledby="onay-baslik" className="mb-4">
      <h2 id="onay-baslik" className="flex items-center gap-2 px-1 text-sm font-semibold">
        <BellRing className="size-4 text-amber-600 dark:text-amber-400" />
        Onay bekleyenler ({due.length})
      </h2>
      <p className="mt-0.5 mb-2 px-1 text-xs text-zinc-500 dark:text-zinc-400">
        Günü gelen ödemelerin. Gerçekleştiyse “Onayla”, bu ay olmadıysa “Bu ay atla”.
      </p>
      <ul className="space-y-2">
        {due.map((o) => {
          const category = getCategory(o.rule.category);
          const Icon = category.icon;
          return (
            <li
              key={`${o.rule.id}-${o.month}`}
              className="rounded-3xl bg-white p-3 shadow-sm ring-1 ring-amber-400/60 dark:bg-zinc-900 dark:ring-amber-500/40"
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
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-semibold text-white"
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

/** Tanımlı tekrarlayan işlemlerin listesi; buradan durdurulabilirler. */
export function RecurringList({ rules, today }: { rules: RecurringRule[]; today: string }) {
  const showToast = useToast();
  if (rules.length === 0) return null;

  async function stop(rule: RecurringRule) {
    if (
      !window.confirm(
        `“${title(rule)}” artık her ay tekrarlanmasın mı? Daha önce eklenen işlemler silinmez.`,
      )
    )
      return;
    if (await removeRecurringRule(rule.id)) showToast({ message: "Tekrar durduruldu" });
  }

  return (
    <section aria-labelledby="tekrar-baslik" className="mt-6">
      <h2 id="tekrar-baslik" className="px-1 text-lg font-semibold">
        Tekrarlayan İşlemler
      </h2>
      <p className="mb-2 px-1 text-xs text-zinc-500 dark:text-zinc-400">
        Kira, maaş, abonelik gibi her ay olanlar. Günü gelince sana sorarız.
      </p>
      <ul className="divide-y divide-zinc-100 rounded-3xl bg-white shadow-sm dark:divide-zinc-800 dark:bg-zinc-900">
        {rules.map((rule) => (
          <li key={rule.id} className="flex min-h-16 items-center gap-3 pl-3 pr-1">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              <Repeat className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium">{title(rule)}</span>
              <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                Sıradaki: {formatDate(nextDate(rule, today))}
              </span>
            </span>
            <span
              className={`shrink-0 text-sm font-semibold tabular-nums ${
                rule.type === "gelir" ? "text-emerald-600 dark:text-emerald-400" : ""
              }`}
            >
              {rule.type === "gelir" ? "+" : "-"}
              {formatTL(rule.amount)}
            </span>
            <button
              type="button"
              onClick={() => stop(rule)}
              aria-label={`${title(rule)} tekrarını durdur`}
              className="grid size-11 shrink-0 place-items-center rounded-xl text-zinc-400 transition-colors hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400"
            >
              <Trash2 className="size-[18px]" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
