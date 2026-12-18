"use client";

import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { useToast } from "@/components/AppShell";
import { Ikon3D } from "@/components/Ikon3D";
import { CardSheet } from "@/components/kartlar/CardSheet";
import { cardTotals, useCards, type Card } from "@/lib/cards";
import { formatTL } from "@/lib/format";

/** Özet ekranındaki "Kartlarım" bölümü: kartların güncel bakiye ve borcu elle girilir. */
export function CardsSection() {
  const cards = useCards();
  const showToast = useToast();
  const [sheet, setSheet] = useState<Card | "yeni" | null>(null);

  if (!cards) return null;
  const totals = cardTotals(cards);

  return (
    <section aria-label="Kartlarım" className="mt-4">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-[17px] font-semibold">Kartlarım</h2>
        <button
          type="button"
          onClick={() => setSheet("yeni")}
          className="flex h-11 items-center gap-1 text-sm font-medium text-marka-600 dark:text-marka-400"
        >
          <Plus className="size-4" />
          Kart ekle
        </button>
      </div>

      {cards.length === 0 ? (
        <button
          type="button"
          onClick={() => setSheet("yeni")}
          className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white p-4 text-left dark:border-zinc-700 dark:bg-zinc-900"
        >
          <Ikon3D ad="banka-karti" className="size-16 shrink-0" />
          <span className="min-w-0">
            <span className="block text-[15px] font-medium">Kartlarını ekle</span>
            <span className="block text-xs text-zinc-500 dark:text-zinc-400">
              Banka kartlarındaki parayı ve kredi kartı borçlarını gir, toplam bakiyene ve borcuna eklensin.
            </span>
          </span>
        </button>
      ) : (
        <>
          <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl bg-white dark:divide-zinc-800 dark:bg-zinc-900">
            {cards.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setSheet(c)}
                  aria-label={`${c.name} kartını düzenle`}
                  className="flex min-h-[4.5rem] w-full items-center gap-3 px-4 text-left active:bg-zinc-50 dark:active:bg-zinc-800/60"
                >
                  <Ikon3D ad={c.kind === "banka" ? "banka-karti" : "kredi-karti"} className="-ml-1 size-12 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{c.name}</span>
                    <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                      {c.kind === "banka" ? "Banka kartı · bakiye" : "Kredi kartı · borç"}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 text-sm font-semibold tabular-nums ${
                      c.kind === "banka"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-rose-700 dark:text-rose-300"
                    }`}
                  >
                    {formatTL(c.amount)}
                  </span>
                  <ChevronRight className="size-[18px] shrink-0 text-zinc-400" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex flex-wrap gap-x-4 px-1 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
            <span>
              Kartlardaki para{" "}
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {formatTL(totals.money)}
              </span>
            </span>
            <span>
              Kart borcu{" "}
              <span className="font-semibold text-rose-700 dark:text-rose-300">{formatTL(totals.debt)}</span>
            </span>
          </p>
        </>
      )}

      {sheet && (
        <CardSheet
          card={sheet === "yeni" ? null : sheet}
          onClose={() => setSheet(null)}
          onSaved={(message) => showToast({ message })}
        />
      )}
    </section>
  );
}
