"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, CreditCard, Plus } from "lucide-react";
import { CardFormSheet } from "@/components/kartlar/CardForms";
import { CardVisual, daysLeft } from "@/components/kartlar/CardVisual";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/AppShell";
import { cardValue, nextDay, summarize, useCardPayments, useCards } from "@/lib/cards";
import { formatDate, formatTL } from "@/lib/format";
import { useTransactions } from "@/lib/store";
import { useToday } from "@/lib/useToday";

const addButton =
  "flex h-11 items-center gap-1.5 rounded-full bg-marka-600 px-4 text-sm font-semibold text-white active:opacity-80";

export default function KartlarPage() {
  const cards = useCards();
  const payments = useCardPayments();
  const transactions = useTransactions();
  const today = useToday();
  const showToast = useToast();
  const [adding, setAdding] = useState(false);

  if (!cards || !payments || !transactions || !today) {
    return (
      <>
        <PageHeader title="Kartlarım" />
        <div className="h-36 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
        <div className="mt-4 h-44 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
      </>
    );
  }

  const sum = summarize(cards, transactions, payments);
  const values = new Map(cards.map((c) => [c.id, cardValue(c, transactions, payments)]));
  const upcoming = cards
    .filter((c) => c.kind === "kredi" && c.dueDay && (values.get(c.id) ?? 0) > 0)
    .map((c) => ({ card: c, debt: values.get(c.id) ?? 0, due: nextDay(c.dueDay ?? 1, today) }))
    .sort((a, b) => a.due.days - b.due.days);

  return (
    <>
      <PageHeader
        title="Kartlarım"
        description="Tüm kartlarındaki para ve borç tek yerde."
        action={
          cards.length > 0 ? (
            <button type="button" onClick={() => setAdding(true)} className={addButton}>
              <Plus className="size-4" />
              Kart ekle
            </button>
          ) : undefined
        }
      />

      {cards.length === 0 ? (
        <div className="rounded-3xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-marka-100 text-marka-700 dark:bg-marka-500/15 dark:text-marka-300">
            <CreditCard className="size-7" />
          </span>
          <h2 className="mt-4 text-lg font-semibold">Henüz kartın yok</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Banka ve kredi kartlarını ekle. Bakiyeni ve borçlarını burada birlikte gör, son ödeme
            günlerini kaçırma.
          </p>
          <button type="button" onClick={() => setAdding(true)} className={`${addButton} mx-auto mt-5`}>
            <Plus className="size-4" />
            İlk kartını ekle
          </button>
        </div>
      ) : (
        <>
          <section
            aria-label="Genel durum"
            className="rounded-3xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Net durumun</p>
            <p
              data-testid="net"
              className={`text-3xl font-bold tracking-tight tabular-nums ${
                sum.net < 0 ? "text-red-600 dark:text-red-400" : ""
              }`}
            >
              {formatTL(sum.net)}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Toplam paran eksi toplam borcun</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
                <p className="text-xs text-emerald-800 dark:text-emerald-300">Toplam param</p>
                <p
                  data-testid="para"
                  className="mt-0.5 text-[17px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-300"
                >
                  {formatTL(sum.money)}
                </p>
              </div>
              <div className="rounded-2xl bg-red-50 p-3 dark:bg-red-500/10">
                <p className="text-xs text-red-800 dark:text-red-300">Toplam borcum</p>
                <p
                  data-testid="borc"
                  className="mt-0.5 text-[17px] font-semibold tabular-nums text-red-700 dark:text-red-300"
                >
                  {formatTL(sum.debt)}
                </p>
              </div>
            </div>
          </section>

          {upcoming.length > 0 && (
            <section aria-label="Yaklaşan ödemeler" className="mt-6">
              <h2 className="mb-2 px-1 text-[17px] font-semibold">Yaklaşan ödemeler</h2>
              <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
                {upcoming.map(({ card, debt, due }) => (
                  <li key={card.id}>
                    <Link
                      href={`/kartlar/detay?id=${card.id}`}
                      className="flex min-h-16 items-center gap-3 px-4"
                    >
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-full ${
                          due.days <= 3
                            ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                            : due.days <= 7
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        <CalendarClock className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">{card.name}</span>
                        <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                          {formatDate(due.date)} · {daysLeft(due.days)}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{formatTL(debt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-label="Kartların" className="mt-6 space-y-3">
            <h2 className="px-1 text-[17px] font-semibold">Kartların</h2>
            {cards.map((c) => (
              <Link
                key={c.id}
                href={`/kartlar/detay?id=${c.id}`}
                aria-label={`${c.name} ayrıntıları`}
                className="block transition active:scale-[0.99]"
              >
                <CardVisual card={c} value={values.get(c.id) ?? 0} today={today} />
              </Link>
            ))}
          </section>
        </>
      )}

      {adding && (
        <CardFormSheet
          card={null}
          onClose={() => setAdding(false)}
          onSaved={() => showToast({ message: "Kart eklendi" })}
        />
      )}
    </>
  );
}
