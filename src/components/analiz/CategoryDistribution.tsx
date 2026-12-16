"use client";

import { useState } from "react";
import { categoryTotals } from "@/lib/analytics";
import { formatTL } from "@/lib/format";
import type { CategoryId, Transaction, TransactionType } from "@/lib/types";

const RADIUS = 80;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CategoryDistribution({ transactions }: { transactions: Transaction[] }) {
  const [type, setType] = useState<TransactionType>("gider");
  const [selectedId, setSelectedId] = useState<CategoryId | null>(null);

  const rows = categoryTotals(transactions, type);
  const total = rows.reduce((s, r) => s + r.sum, 0);
  // Seçili kategori ay değişince veya silinince listede kalmayabilir.
  const selected = rows.find((r) => r.category.id === selectedId) ?? null;
  const toggle = (id: CategoryId) => setSelectedId(selected?.category.id === id ? null : id);

  const gap = rows.length > 1 ? 2.5 : 0;
  const slices = rows.map((row, i) => {
    const before = rows.slice(0, i).reduce((s, r) => s + r.sum, 0);
    const length = (row.sum / total) * CIRCUMFERENCE;
    return {
      ...row,
      offset: (before / total) * CIRCUMFERENCE,
      // Çok küçük dilimler boşluk payı yüzünden kaybolmasın.
      visible: Math.max(length - gap, Math.min(length, 1.5)),
    };
  });

  const percentLabel = (percent: number) => (percent === 0 ? "<%1" : `%${percent}`);
  const centerAmount = formatTL(selected ? selected.sum : total);

  return (
    <section aria-labelledby="dagilim-baslik">
      <h2 id="dagilim-baslik" className="px-1 text-lg font-semibold">
        Kategori Dağılımı
      </h2>
      <p className="mb-2 px-1 text-xs text-zinc-500 dark:text-zinc-400">
        Her renk bir kategori. Dilim ne kadar büyükse o kadar çok. Ayrıntı için dokun.
      </p>
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-zinc-900">
        <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
          {(["gider", "gelir"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => {
                setType(t);
                setSelectedId(null);
              }}
              className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
                type === t
                  ? "bg-white shadow-sm dark:bg-zinc-700"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              {t === "gider" ? "Giderler" : "Gelirler"}
            </button>
          ))}
        </div>

        {rows.length > 0 ? (
          <>
            <div className="relative mx-auto my-5 size-56">
              {/* Dilimlerin klavye ve ekran okuyucu karşılığı alttaki listedir. */}
              <svg viewBox="0 0 200 200" aria-hidden className="size-full -rotate-90">
                {slices.map((s) => (
                  <circle
                    key={s.category.id}
                    data-slice={s.category.id}
                    cx="100"
                    cy="100"
                    r={RADIUS}
                    fill="none"
                    pointerEvents="stroke"
                    strokeWidth={selected?.category.id === s.category.id ? 34 : 26}
                    strokeDasharray={`${s.visible} ${CIRCUMFERENCE - s.visible}`}
                    strokeDashoffset={-s.offset}
                    onClick={() => toggle(s.category.id)}
                    className={`${s.category.stroke} cursor-pointer transition-[stroke-width,opacity] duration-200 ${
                      selected && selected.category.id !== s.category.id ? "opacity-35" : ""
                    }`}
                  />
                ))}
              </svg>
              <div
                aria-live="polite"
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-12 text-center"
              >
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {selected
                    ? selected.category.label
                    : type === "gider"
                      ? "Toplam gider"
                      : "Toplam gelir"}
                </span>
                <span
                  className={`font-bold tracking-tight tabular-nums ${
                    centerAmount.length > 13
                      ? "text-sm"
                      : centerAmount.length > 10
                        ? "text-lg"
                        : "text-xl"
                  }`}
                >
                  {centerAmount}
                </span>
                {selected && (
                  <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                    {percentLabel(selected.percent)}
                  </span>
                )}
              </div>
            </div>

            <ul className="space-y-1">
              {rows.map(({ category, sum, percent }) => {
                const Icon = category.icon;
                const active = selected?.category.id === category.id;
                return (
                  <li key={category.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggle(category.id)}
                      className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-2 text-left transition-colors ${
                        active ? "bg-zinc-100 dark:bg-zinc-800" : ""
                      }`}
                    >
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-xl ${category.badge}`}
                      >
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2 text-sm">
                          <span className="min-w-0 truncate font-medium">
                            {category.label}
                            <span className="ml-2 text-xs font-normal text-zinc-500 dark:text-zinc-400">
                              {percentLabel(percent)}
                            </span>
                          </span>
                          <span className="shrink-0 font-semibold tabular-nums">
                            {formatTL(sum)}
                          </span>
                        </span>
                        <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <span
                            className={`block h-full rounded-full ${category.bar}`}
                            style={{ width: `${(sum / total) * 100}%` }}
                          />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Bu dönemde {type === "gider" ? "gider" : "gelir"} kaydı yok.
          </p>
        )}
      </div>
    </section>
  );
}
