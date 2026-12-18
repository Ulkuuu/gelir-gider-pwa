"use client";

import { parseAmount } from "./format";
import { createResource, mutate } from "./store";
import { getSupabase } from "./supabase/client";

/**
 * Kartlar: her kartın güncel tutarını kullanıcı elle girer. Banka kartında bu tutar bakiye,
 * kredi kartında borçtur. Toplamlar Özet ekranındaki bakiyeye ve güncel borca eklenir.
 * Veritabanında `cards.opening` sütununda saklanır (bkz. supabase/kartlar.sql).
 */

export type CardKind = "banka" | "kredi";

export interface Card {
  id: string;
  name: string;
  kind: CardKind;
  /** Banka kartında bakiye, kredi kartında borç (kuruş) */
  amount: number;
}

interface CardRow {
  id: string;
  name: string;
  kind: CardKind;
  opening: number;
}

const cards = createResource<Card[]>(async () => {
  const { data, error } = await getSupabase()
    .from("cards")
    .select("id, name, kind, opening")
    .order("created_at");
  if (error) throw error;
  return (data as CardRow[]).map((r) => ({
    id: r.id,
    name: r.name,
    kind: r.kind,
    amount: r.opening,
  }));
});

export const useCards = cards.use;
/** Yüklenip yüklenmediği ve hata durumu da gerekiyorsa */
export const useCardsSnapshot = cards.useSnapshot;

export async function addCard(kind: CardKind, name: string, amount: number): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase().from("cards").insert({ name, kind, opening: amount }),
  );
  if (ok) await cards.refresh();
  return ok;
}

export async function updateCard(id: string, name: string, amount: number): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase().from("cards").update({ name, opening: amount }).eq("id", id),
  );
  if (ok) await cards.refresh();
  return ok;
}

export async function removeCard(id: string): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("cards").delete().eq("id", id));
  if (ok) await cards.refresh();
  return ok;
}

export interface CardTotals {
  /** Banka kartlarındaki toplam para */
  money: number;
  /** Kredi kartlarındaki toplam borç */
  debt: number;
}

export function cardTotals(list: Card[]): CardTotals {
  let money = 0;
  let debt = 0;
  for (const c of list) {
    if (c.kind === "banka") money += c.amount;
    else debt += c.amount;
  }
  return { money, debt };
}

/** "0", "0,00" gibi sıfırı da kabul eder; parseAmount sıfırı reddeder. Geçersizse null. */
export function parseMoney(input: string): number | null {
  const s = input.trim();
  if (s !== "" && /^0*(,0{0,2})?$/.test(s)) return 0;
  return parseAmount(s);
}
