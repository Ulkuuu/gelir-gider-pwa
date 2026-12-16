import { CATEGORIES, type Category } from "./categories";
import { fromISODate, toISODate, todayISO } from "./format";
import type { CategoryId, Transaction, TransactionType } from "./types";

export interface CategoryTotal {
  category: Category;
  /** Kuruş cinsinden */
  sum: number;
  /** Tam sayı yüzde; listedeki yüzdelerin toplamı her zaman 100'dür. */
  percent: number;
}

/** Verilen işlemleri kategorilere göre toplar, büyükten küçüğe sıralar. */
export function categoryTotals(
  transactions: Transaction[],
  type: TransactionType,
): CategoryTotal[] {
  const sums = sumByCategory(transactions.filter((t) => t.type === type));
  const rows = CATEGORIES.filter((c) => c.type === type)
    .map((category) => ({ category, sum: sums.get(category.id) ?? 0, percent: 0 }))
    .filter((r) => r.sum > 0)
    .sort((a, b) => b.sum - a.sum);

  const total = rows.reduce((s, r) => s + r.sum, 0);
  if (total === 0) return rows;

  // En büyük kalan yöntemi: tek tek yuvarlayınca toplam %99 veya %101 çıkmasın.
  for (const r of rows) r.percent = Math.floor((r.sum * 100) / total);
  let missing = 100 - rows.reduce((s, r) => s + r.percent, 0);
  const byRemainder = [...rows].sort(
    (a, b) => ((b.sum * 100) % total) - ((a.sum * 100) % total),
  );
  for (const r of byRemainder) {
    if (missing <= 0) break;
    r.percent += 1;
    missing -= 1;
  }
  return rows;
}

export function sumByCategory(transactions: Transaction[]): Map<CategoryId, number> {
  const sums = new Map<CategoryId, number>();
  for (const t of transactions) sums.set(t.category, (sums.get(t.category) ?? 0) + t.amount);
  return sums;
}

interface Period {
  start: string;
  end: string;
}

/**
 * Seçili ay ile bir önceki ayın kıyaslanacak gün aralıkları.
 * İçinde bulunulan ay için iki ay da ayın 1'inden bugünün gününe kadar alınır
 * (önceki ay daha kısaysa son gününe kadar). Bitmiş aylar tam ay kıyaslanır.
 */
export function comparisonPeriods(
  month: string,
  today: string = todayISO(),
): { current: Period; previous: Period; partial: boolean } {
  const first = fromISODate(`${month}-01`);
  const y = first.getFullYear();
  const m = first.getMonth();
  const daysIn = (offset: number) => new Date(y, m + offset + 1, 0).getDate();
  const partial = month === today.slice(0, 7);
  const currentDay = partial ? Number(today.slice(8)) : daysIn(0);
  const previousDay = partial ? Math.min(currentDay, daysIn(-1)) : daysIn(-1);

  return {
    partial,
    current: { start: `${month}-01`, end: toISODate(new Date(y, m, currentDay)) },
    previous: {
      start: toISODate(new Date(y, m - 1, 1)),
      end: toISODate(new Date(y, m - 1, previousDay)),
    },
  };
}

export function expensesIn(transactions: Transaction[], period: Period): Transaction[] {
  return transactions.filter(
    (t) => t.type === "gider" && t.date >= period.start && t.date <= period.end,
  );
}

export type Change =
  | { kind: "artti" | "azaldi"; percent: number }
  | { kind: "ayni" }
  | { kind: "yeni" };

/** İki tutar arasındaki değişim. Önceki tutar 0 ise yüzde hesaplanamaz: "yeni". */
export function changeBetween(current: number, previous: number): Change {
  if (current === previous) return { kind: "ayni" };
  if (previous === 0) return { kind: "yeni" };
  const percent = Math.round((Math.abs(current - previous) * 100) / previous);
  return { kind: current > previous ? "artti" : "azaldi", percent };
}

export type BudgetLevel = "normal" | "uyari" | "asildi";

/** %80'den itibaren uyarı (sarı), limitin üstüne çıkınca aşıldı (kırmızı). */
export function budgetLevel(spent: number, limit: number): BudgetLevel {
  if (spent > limit) return "asildi";
  if (spent * 100 >= limit * 80) return "uyari";
  return "normal";
}
