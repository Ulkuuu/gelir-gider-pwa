"use client";

import { fromISODate, parseAmount, toISODate } from "./format";
import { createResource, mutate, refreshTransactions } from "./store";
import { getSupabase } from "./supabase/client";
import type { Transaction } from "./types";

/**
 * Kartlar ve kart ödemeleri. Bakiye/borç veritabanında saklanmaz: kartın açılış tutarına
 * karta bağlı işlemler ve ödemeler eklenerek burada hesaplanır (bkz. cardValue).
 */

export type CardKind = "banka" | "kredi";
export type CardColor = "adacayi" | "mavi" | "mor" | "turuncu" | "pembe" | "siyah";

/** Tailwind sınıfları tam yazılı kalmalı ki derlemeye girsin. */
export const CARD_COLORS: { id: CardColor; label: string; gradient: string; dot: string }[] = [
  { id: "adacayi", label: "Adaçayı", gradient: "from-marka-500 to-marka-800", dot: "bg-marka-600" },
  { id: "mavi", label: "Mavi", gradient: "from-sky-500 to-blue-700", dot: "bg-blue-600" },
  { id: "mor", label: "Mor", gradient: "from-violet-500 to-purple-800", dot: "bg-violet-600" },
  { id: "turuncu", label: "Turuncu", gradient: "from-orange-400 to-rose-600", dot: "bg-orange-500" },
  { id: "pembe", label: "Pembe", gradient: "from-pink-400 to-fuchsia-700", dot: "bg-pink-500" },
  { id: "siyah", label: "Siyah", gradient: "from-zinc-600 to-zinc-950", dot: "bg-zinc-800" },
];

export const colorOf = (id: CardColor) => CARD_COLORS.find((c) => c.id === id) ?? CARD_COLORS[0];

export interface Card {
  id: string;
  name: string;
  kind: CardKind;
  color: CardColor;
  /** Kartı eklediğin andaki bakiye (banka) veya borç (kredi), kuruş */
  opening: number;
  /** Yalnızca kredi kartı, kuruş */
  limit: number | null;
  cutDay: number | null;
  dueDay: number | null;
}

export interface CardPayment {
  id: string;
  /** Borcu ödenen kredi kartı */
  toCard: string;
  /** Parası çıkan banka kartı; boşsa başka bir yerden */
  fromCard: string | null;
  amount: number;
  date: string;
  createdAt: number;
}

interface CardRow {
  id: string;
  name: string;
  kind: CardKind;
  color: CardColor;
  opening: number;
  card_limit: number | null;
  cut_day: number | null;
  due_day: number | null;
}

const cards = createResource<Card[]>(async () => {
  const { data, error } = await getSupabase()
    .from("cards")
    .select("id, name, kind, color, opening, card_limit, cut_day, due_day")
    .order("created_at");
  if (error) throw error;
  return (data as CardRow[]).map((r) => ({
    id: r.id,
    name: r.name,
    kind: r.kind,
    color: r.color,
    opening: r.opening,
    limit: r.card_limit,
    cutDay: r.cut_day,
    dueDay: r.due_day,
  }));
});

interface PaymentRow {
  id: string;
  to_card: string;
  from_card: string | null;
  amount: number;
  date: string;
  created_at: string;
}

const payments = createResource<CardPayment[]>(async () => {
  const { data, error } = await getSupabase()
    .from("card_payments")
    .select("id, to_card, from_card, amount, date, created_at")
    .order("date", { ascending: false });
  if (error) throw error;
  return (data as PaymentRow[]).map((r) => ({
    id: r.id,
    toCard: r.to_card,
    fromCard: r.from_card,
    amount: r.amount,
    date: r.date,
    createdAt: Date.parse(r.created_at),
  }));
});

export const useCards = cards.use;
export const useCardPayments = payments.use;

export type CardFields = Pick<Card, "name" | "color"> &
  Partial<Pick<Card, "limit" | "cutDay" | "dueDay">>;

/** Yeni kart ekler; kimliğini döner. */
export async function addCard(
  kind: CardKind,
  opening: number,
  f: CardFields,
): Promise<string | null> {
  const inserted: { id: string | null } = { id: null };
  const ok = await mutate(async () => {
    const result = await getSupabase()
      .from("cards")
      .insert({
        name: f.name,
        kind,
        color: f.color,
        opening,
        card_limit: kind === "kredi" ? (f.limit ?? null) : null,
        cut_day: kind === "kredi" ? (f.cutDay ?? null) : null,
        due_day: kind === "kredi" ? (f.dueDay ?? null) : null,
      })
      .select("id")
      .single();
    inserted.id = (result.data as { id: string } | null)?.id ?? null;
    return result;
  });
  if (ok) await cards.refresh();
  return ok ? inserted.id : null;
}

export async function updateCard(card: Card, f: CardFields): Promise<boolean> {
  const credit = card.kind === "kredi";
  const ok = await mutate(() =>
    getSupabase()
      .from("cards")
      .update({
        name: f.name,
        color: f.color,
        card_limit: credit ? (f.limit ?? null) : null,
        cut_day: credit ? (f.cutDay ?? null) : null,
        due_day: credit ? (f.dueDay ?? null) : null,
      })
      .eq("id", card.id),
  );
  if (ok) await cards.refresh();
  return ok;
}

/** Gerçek bakiye/borç farklıysa kartın açılış tutarını kaydırarak hesaplananı gerçeğe eşitler. */
export async function adjustCard(card: Card, computed: number, actual: number): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase()
      .from("cards")
      .update({ opening: card.opening + (actual - computed) })
      .eq("id", card.id),
  );
  if (ok) await cards.refresh();
  return ok;
}

/** Kartı siler. Karta bağlı işlemler silinmez, yalnızca karttan ayrılır; kart ödemeleri silinir. */
export async function removeCard(id: string): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("cards").delete().eq("id", id));
  if (ok) await Promise.all([cards.refresh(), payments.refresh(), refreshTransactions()]);
  return ok;
}

export async function addCardPayment(
  p: Pick<CardPayment, "toCard" | "fromCard" | "amount" | "date">,
): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase()
      .from("card_payments")
      .insert({ to_card: p.toCard, from_card: p.fromCard, amount: p.amount, date: p.date }),
  );
  if (ok) await payments.refresh();
  return ok;
}

export async function removeCardPayment(id: string): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("card_payments").delete().eq("id", id));
  if (ok) await payments.refresh();
  return ok;
}

// ---------------------------------------------------------------------------
// Hesaplamalar (saf fonksiyonlar)
// ---------------------------------------------------------------------------

/**
 * Banka kartı için bakiye, kredi kartı için borç (kuruş).
 * Banka: açılış + gelir - gider - karttan çıkan ödeme + karta gelen ödeme.
 * Kredi: açılış + gider - gelir (iade) - karta gelen ödeme + karttan çekilen para.
 */
export function cardValue(card: Card, transactions: Transaction[], pays: CardPayment[]): number {
  const bank = card.kind === "banka";
  let value = card.opening;
  for (const t of transactions) {
    if (t.cardId !== card.id) continue;
    const spend = t.type === "gider" ? t.amount : -t.amount;
    value += bank ? -spend : spend;
  }
  for (const p of pays) {
    if (p.toCard === card.id) value += bank ? p.amount : -p.amount;
    if (p.fromCard === card.id) value += bank ? -p.amount : p.amount;
  }
  return value;
}

export interface CardsSummary {
  /** Banka kartlarındaki toplam para */
  money: number;
  /** Kredi kartlarındaki toplam borç */
  debt: number;
  /** money - debt */
  net: number;
}

export function summarize(list: Card[], transactions: Transaction[], pays: CardPayment[]): CardsSummary {
  let money = 0;
  let debt = 0;
  for (const c of list) {
    const v = cardValue(c, transactions, pays);
    if (c.kind === "banka") money += v;
    else debt += v;
  }
  return { money, debt, net: money - debt };
}

function clampDay(year: number, monthIndex: number, day: number): Date {
  return new Date(year, monthIndex, Math.min(day, new Date(year, monthIndex + 1, 0).getDate()));
}

/** Verilen ayın gününe denk gelen ilk tarih (bugün dahil) ve kaç gün kaldığı. 31 gibi günler kısa aylarda son güne iner. */
export function nextDay(day: number, today: string): { date: string; days: number } {
  const t = fromISODate(today);
  let d = clampDay(t.getFullYear(), t.getMonth(), day);
  if (d < t) d = clampDay(t.getFullYear(), t.getMonth() + 1, day);
  return { date: toISODate(d), days: Math.round((d.getTime() - t.getTime()) / 86_400_000) };
}

/** "0", "0,00" gibi sıfırı da kabul eder; parseAmount sıfırı reddeder. Geçersizse null. */
export function parseMoney(input: string): number | null {
  const s = input.trim();
  if (s !== "" && /^0*(,0{0,2})?$/.test(s)) return 0;
  return parseAmount(s);
}
