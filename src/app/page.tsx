"use client";

import Link from "next/link";
import { Ikon3D } from "@/components/Ikon3D";
import { BalanceCard } from "@/components/ozet/BalanceCard";
import { CardsSection } from "@/components/ozet/CardsSection";
import { LocalImportCard } from "@/components/ozet/LocalImportCard";
import { RecurringDue } from "@/components/ozet/Recurring";
import { SpendingCard } from "@/components/ozet/SpendingCard";
import { TransactionFeed } from "@/components/TransactionFeed";
import { cardTotals, useCardsSnapshot } from "@/lib/cards";
import { sortTransactions, useRecurringRules, useTransactions } from "@/lib/store";
import { useToday } from "@/lib/useToday";

/** Sağ üstteki pembe-lavanta tarih rozeti: gün ve ay adı. */
function DateBadge({ today }: { today: string }) {
  const [y, m, d] = today.split("-").map(Number);
  const monthName = new Date(y, m - 1, d).toLocaleDateString("tr-TR", { month: "long" });
  return (
    <div className="gradyan grid size-16 shrink-0 place-items-center rounded-2xl text-center leading-tight">
      <div>
        <p className="text-[22px] font-bold">{d}</p>
        <p className="-mt-0.5 text-[12px] opacity-70">{monthName}</p>
      </div>
    </div>
  );
}

/** Özet'te görünür başlık yok; ekran okuyucular için gizli h1 ve sağda tarih rozeti kalır. */
function OzetBaslik({ children }: { children?: React.ReactNode }) {
  return (
    <header className="mb-4 flex min-h-16 items-center justify-end">
      <h1 className="sr-only">Özet</h1>
      {children}
    </header>
  );
}

export default function OzetPage() {
  const transactions = useTransactions();
  const rules = useRecurringRules();
  const today = useToday();
  const cardState = useCardsSnapshot();
  // Kartlar yüklenemezse (hata) sayfa yine de açılır; yalnızca yüklenirken iskelet gösterilir.
  const cardsLoading = cardState.data === null && cardState.error === null;

  if (!transactions || !rules || !today || cardsLoading) {
    return (
      <>
        <OzetBaslik />
        <BalanceCard />
      </>
    );
  }

  const month = today.slice(0, 7);
  let balance = 0;
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    balance += t.type === "gelir" ? t.amount : -t.amount;
    if (t.date.startsWith(month)) {
      if (t.type === "gelir") income += t.amount;
      else expense += t.amount;
    }
  }
  const cards = cardTotals(cardState.data ?? []);
  const recent = sortTransactions(transactions).slice(0, 5);

  return (
    <>
      <OzetBaslik>
        <DateBadge today={today} />
      </OzetBaslik>

      <BalanceCard
        totals={{
          balance: balance + cards.money,
          income,
          expense,
          cardMoney: cards.money,
          cardDebt: cards.debt,
          hasCards: (cardState.data?.length ?? 0) > 0,
        }}
      />

      <CardsSection />

      <div className="mt-4 empty:hidden">
        <LocalImportCard />
      </div>

      <RecurringDue rules={rules} today={today} />

      <div className="mt-4 flex items-center justify-between px-1">
        <h2 className="text-[17px] font-semibold">Son işlemler</h2>
        <Link
          href="/islemler"
          className="flex h-11 items-center text-sm font-medium text-marka-600 dark:text-marka-400"
        >
          Tümü
        </Link>
      </div>
      {recent.length > 0 ? (
        <TransactionFeed transactions={recent} totals={false} />
      ) : (
        <div className="rounded-2xl bg-white p-6 text-center dark:bg-zinc-900">
          <Ikon3D ad="banknot" className="mx-auto size-24" />
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Henüz işlem yok. Bir şey harcadığında yukarıdan “Gider ekle”ye dokun.
          </p>
        </div>
      )}

      <SpendingCard transactions={transactions} today={today} />
    </>
  );
}
