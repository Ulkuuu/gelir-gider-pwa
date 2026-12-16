"use client";

import { mutate, refreshAll } from "./store";
import { getSupabase } from "./supabase/client";

/**
 * Supabase öncesi sürümün bu tarayıcıda bıraktığı kayıtları hesaba aktarır.
 * localStorage'daki kopyalar silinmez.
 */

const DONE_KEY = "gelir-gider:aktarim";

type Json = Record<string, unknown>;

function readList(key: string): Json[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(value)
      ? value.filter((v): v is Json => typeof v === "object" && v !== null)
      : [];
  } catch {
    return [];
  }
}

const isDate = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isAmount = (v: unknown) => Number.isSafeInteger(v) && (v as number) > 0;
const INCOME = ["maas-burs", "ek-gelir"];
const EXPENSE = ["market", "yeme-icme", "ulasim", "faturalar", "giyim", "eglence", "saglik"];
const matchesType = (r: Json) =>
  (r.type === "gelir" && INCOME.includes(r.category as string)) ||
  (r.type === "gider" && EXPENSE.includes(r.category as string));
const text = (v: unknown) => (typeof v === "string" ? v : "");

export function collectLocalData() {
  const transactions = readList("gelir-gider:islemler")
    // "ornek-" ile başlayanlar ilk sürümün örnek verileridir, gerçek kayıt değil.
    .filter((t) => typeof t.id === "string" && !t.id.startsWith("ornek-"))
    .filter((t) => isAmount(t.amount) && isDate(t.date) && matchesType(t))
    .map((t) => ({
      key: t.id,
      type: t.type,
      amount: t.amount,
      category: t.category,
      date: t.date,
      description: text(t.description),
    }));

  const recurring = readList("gelir-gider:tekrarlayanlar")
    .filter((r) => typeof r.id === "string" && isAmount(r.amount) && isDate(r.startDate) && matchesType(r))
    .map((r) => ({
      key: r.id,
      type: r.type,
      amount: r.amount,
      category: r.category,
      description: text(r.description),
      start_date: r.startDate,
      handled: Array.isArray(r.handled) ? r.handled.filter((m) => typeof m === "string") : [],
    }));

  const limits = readList("gelir-gider:butceler")
    .filter((l) => isAmount(l.limit) && EXPENSE.includes(l.category as string))
    .map((l) => ({ category: l.category, monthly_limit: l.limit }));

  const goals = readList("gelir-gider:hedefler")
    .filter((g) => typeof g.id === "string" && text(g.name) !== "" && isAmount(g.target))
    .map((g) => ({
      key: g.id,
      name: g.name,
      target: g.target,
      deposits: (Array.isArray(g.deposits) ? (g.deposits as Json[]) : [])
        .filter((d) => typeof d?.id === "string" && isAmount(d.amount) && isDate(d.date))
        .map((d) => ({ key: d.id, amount: d.amount, date: d.date })),
    }));

  return { transactions, recurring, limits, goals };
}

export function pendingLocalRecords(): number {
  try {
    if (window.localStorage.getItem(DONE_KEY)) return 0;
  } catch {
    return 0;
  }
  const { transactions, recurring, limits, goals } = collectLocalData();
  return transactions.length + recurring.length + limits.length + goals.length;
}

export function dismissLocalImport() {
  try {
    window.localStorage.setItem(DONE_KEY, "1");
  } catch {
    // Saklanamazsa kart bir sonraki açılışta yine görünür.
  }
}

export async function importLocalData(): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase().rpc("import_local_data", { p_data: collectLocalData() }),
  );
  if (ok) {
    dismissLocalImport();
    refreshAll();
  }
  return ok;
}
