"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRightLeft, Banknote, Pencil, Scale, Trash2 } from "lucide-react";
import { useToast } from "../AppShell";
import { SwipeableTransactionRow } from "../TransactionRow";
import { AdjustSheet, CardFormSheet, PaymentSheet } from "./CardForms";
import { CardVisual } from "./CardVisual";
import {
  addCardPayment,
  cardValue,
  removeCard,
  removeCardPayment,
  useCardPayments,
  useCards,
  type Card,
  type CardPayment,
} from "@/lib/cards";
import { formatDate, formatTL } from "@/lib/format";
import { useTransactions } from "@/lib/store";
import { useToday } from "@/lib/useToday";
import type { Transaction } from "@/lib/types";

const actionClass =
  "flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-white px-2 text-[13px] font-semibold text-zinc-700 border border-zinc-200 active:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200";

function PaymentRow({ p, card, cards }: { p: CardPayment; card: Card; cards: Card[] }) {
  const showToast = useToast();
  const incoming = p.toCard === card.id;
  const other = cards.find((c) => c.id === (incoming ? p.fromCard : p.toCard));
  const sub = incoming
    ? other
      ? `${other.name} kartından`
      : "Başka bir yerden"
    : `${other?.name ?? "Kart"} borcuna`;

  async function remove() {
    if (!(await removeCardPayment(p.id))) return;
    showToast({
      message: "Ödeme silindi",
      action: {
        label: "Geri al",
        run: () =>
          addCardPayment({ toCard: p.toCard, fromCard: p.fromCard, amount: p.amount, date: p.date }),
      },
    });
  }

  return (
    <li className="flex min-h-16 items-center gap-3 pl-3 pr-1">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
        <ArrowRightLeft className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">
          {incoming ? "Borç ödemesi" : "Kart ödemesi"}
        </span>
        <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">{sub}</span>
      </span>
      <span className="shrink-0 text-sm font-semibold tabular-nums">
        {incoming && card.kind === "kredi" ? "" : "-"}
        {formatTL(p.amount)}
      </span>
      <button
        type="button"
        onClick={remove}
        aria-label="Ödemeyi sil"
        className="grid size-11 shrink-0 place-items-center rounded-xl text-zinc-400 hover:text-red-600 active:bg-red-50 dark:text-zinc-500 dark:hover:text-red-400 dark:active:bg-red-500/10"
      >
        <Trash2 className="size-[18px]" />
      </button>
    </li>
  );
}

type Movement = { date: string; at: number; t?: Transaction; p?: CardPayment };

export function CardDetail() {
  const id = useSearchParams().get("id");
  const router = useRouter();
  const showToast = useToast();
  const cards = useCards();
  const payments = useCardPayments();
  const transactions = useTransactions();
  const today = useToday();
  const [sheet, setSheet] = useState<"duzenle" | "odeme" | "duzelt" | null>(null);

  const back = (
    <Link
      href="/kartlar"
      aria-label="Kartlarıma dön"
      className="mb-2 grid size-11 place-items-center rounded-full bg-white border border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <ArrowLeft className="size-5" />
    </Link>
  );

  if (!cards || !payments || !transactions || !today) {
    return (
      <>
        {back}
        <div className="h-44 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
      </>
    );
  }

  const card = cards.find((c) => c.id === id);
  if (!card) {
    return (
      <>
        {back}
        <p className="rounded-2xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          Bu kart bulunamadı. Silinmiş olabilir.
        </p>
      </>
    );
  }

  const credit = card.kind === "kredi";
  const value = cardValue(card, transactions, payments);
  const movements: Movement[] = [
    ...transactions
      .filter((t) => t.cardId === card.id)
      .map((t) => ({ date: t.date, at: t.createdAt, t })),
    ...payments
      .filter((p) => p.toCard === card.id || p.fromCard === card.id)
      .map((p) => ({ date: p.date, at: p.createdAt, p })),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  const days = new Map<string, Movement[]>();
  for (const m of movements) days.set(m.date, [...(days.get(m.date) ?? []), m]);

  async function remove() {
    const ok = window.confirm(
      `“${card!.name}” kartı silinsin mi?\n\nKarta bağlı işlemler silinmez, yalnızca karttan ayrılır. Bu karta ait ödemeler silinir.`,
    );
    if (!ok || !(await removeCard(card!.id))) return;
    showToast({ message: "Kart silindi" });
    router.replace("/kartlar");
  }

  return (
    <>
      {back}
      <CardVisual card={card} value={value} today={today} />

      <div className="mt-3 flex gap-2">
        {credit ? (
          <button type="button" onClick={() => setSheet("odeme")} className={actionClass}>
            <Banknote className="size-4 shrink-0" />
            Ödeme yap
          </button>
        ) : null}
        <button type="button" onClick={() => setSheet("duzelt")} className={actionClass}>
          <Scale className="size-4 shrink-0" />
          {credit ? "Borcu düzelt" : "Bakiyeyi düzelt"}
        </button>
        <button type="button" onClick={() => setSheet("duzenle")} className={actionClass}>
          <Pencil className="size-4 shrink-0" />
          Düzenle
        </button>
      </div>

      <h2 className="mt-6 mb-2 px-1 text-[17px] font-semibold">Hareketler</h2>
      {days.size === 0 ? (
        <p className="rounded-2xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          Bu karta bağlı hareket yok. Yeni işlem eklerken bu kartı seçebilirsin.
        </p>
      ) : (
        <div className="space-y-4">
          {[...days].map(([date, items]) => (
            <section key={date}>
              <h3 className="mb-1.5 px-2 text-[13px] font-semibold text-zinc-500 dark:text-zinc-400">
                {formatDate(date)}
              </h3>
              <ul className="overflow-hidden rounded-3xl border border-zinc-200 bg-white py-1 dark:border-zinc-800 dark:bg-zinc-900">
                {items.map((m) =>
                  m.t ? (
                    <SwipeableTransactionRow key={m.t.id} t={m.t} showDate={false} />
                  ) : m.p ? (
                    <PaymentRow key={m.p.id} p={m.p} card={card} cards={cards} />
                  ) : null,
                )}
              </ul>
            </section>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={remove}
        className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-red-600 dark:text-red-400"
      >
        <Trash2 className="size-[18px]" />
        Kartı sil
      </button>

      {sheet === "duzenle" && (
        <CardFormSheet
          card={card}
          onClose={() => setSheet(null)}
          onSaved={() => showToast({ message: "Kart güncellendi" })}
        />
      )}
      {sheet === "odeme" && (
        <PaymentSheet
          card={card}
          debt={value}
          bankCards={cards.filter((c) => c.kind === "banka")}
          onClose={() => setSheet(null)}
          onSaved={() => showToast({ message: "Ödeme kaydedildi" })}
        />
      )}
      {sheet === "duzelt" && (
        <AdjustSheet
          card={card}
          computed={value}
          onClose={() => setSheet(null)}
          onSaved={() => showToast({ message: credit ? "Borç düzeltildi" : "Bakiye düzeltildi" })}
        />
      )}
    </>
  );
}
