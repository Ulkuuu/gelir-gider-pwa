import { getCategory } from "@/lib/categories";
import { formatTL } from "@/lib/format";
import type { CategoryId, Transaction } from "@/lib/types";

function previousMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

function daysIn(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

/** Günlük giderlerin ay başından itibaren birikerek giden toplamı; 0. eleman ayın başıdır. */
function cumulative(expenses: Transaction[], days: number): number[] {
  const totals = Array<number>(days + 1).fill(0);
  for (const t of expenses) {
    const day = Number(t.date.slice(8));
    if (day <= days) totals[day] += t.amount;
  }
  for (let i = 1; i <= days; i++) totals[i] += totals[i - 1];
  return totals;
}

/** Bu ayın harcaması: geçen ayla karşılaştırmalı çizgi ve en çok harcanan üç kategori. */
export function SpendingCard({
  transactions,
  today,
}: {
  transactions: Transaction[];
  today: string;
}) {
  const month = today.slice(0, 7);
  const last = previousMonth(month);
  const expenses = transactions.filter((t) => t.type === "gider");
  const current = expenses.filter((t) => t.date.startsWith(month));
  if (current.length === 0) return null;
  const previous = expenses.filter((t) => t.date.startsWith(last));

  const todayDay = Number(today.slice(8));
  const drawnDays = Math.max(todayDay, ...current.map((t) => Number(t.date.slice(8))));
  const line = cumulative(current, drawnDays);
  const lastLine = previous.length > 0 ? cumulative(previous, daysIn(last)) : null;

  const total = line[drawnDays];
  const difference = lastLine ? total - lastLine[Math.min(todayDay, lastLine.length - 1)] : null;

  const span = Math.max(daysIn(month), lastLine ? lastLine.length - 1 : 0);
  const top = Math.max(total, lastLine ? lastLine[lastLine.length - 1] : 0);
  const path = (values: number[]) =>
    values
      .map((v, day) => `${day ? "L" : "M"}${((day / span) * 100).toFixed(2)} ${(38 - (v / top) * 36).toFixed(2)}`)
      .join("");

  const byCategory = new Map<CategoryId, number>();
  for (const t of current) byCategory.set(t.category, (byCategory.get(t.category) ?? 0) + t.amount);
  const topCategories = [...byCategory].sort((a, b) => b[1] - a[1]).slice(0, 3);

  return (
    <section aria-labelledby="harcama-baslik" className="mt-5 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
      <h2 id="harcama-baslik" className="text-xs text-zinc-500 dark:text-zinc-400">
        Bu ay harcaman
      </h2>
      <p className="break-words text-2xl font-semibold tracking-tight tabular-nums">{formatTL(total)}</p>
      {difference !== null && (
        <p
          className={`mt-0.5 text-xs font-medium ${
            difference > 0 ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
          }`}
        >
          {difference === 0
            ? "Geçen ay bu zamanla aynı"
            : `Geçen ay bu zamana göre ${formatTL(Math.abs(difference))} daha ${difference > 0 ? "fazla" : "az"}`}
        </p>
      )}

      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="mt-3 h-20 w-full overflow-visible" aria-hidden>
        {lastLine && (
          <path
            d={path(lastLine)}
            fill="none"
            className="stroke-zinc-300 dark:stroke-zinc-600"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <path d={`${path(line)}L${((drawnDays / span) * 100).toFixed(2)} 40L0 40Z`} className="fill-marka-600/10" />
        <path
          d={path(line)}
          fill="none"
          className="stroke-marka-600 dark:stroke-marka-400"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {lastLine && (
        <div className="mt-2 flex gap-4 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-marka-600 dark:bg-marka-400" />
            Bu ay
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-zinc-300 dark:border-zinc-600" />
            Geçen ay
          </span>
        </div>
      )}

      <ul className="mt-4 space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        {topCategories.map(([id, amount]) => {
          const category = getCategory(id);
          const Icon = category.icon;
          return (
            <li key={id} className="flex items-center gap-3">
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${category.badge}`}>
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 text-[13px]">
                  <span className="truncate font-medium">{category.label}</span>
                  <span className="shrink-0 tabular-nums">{formatTL(amount)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full ${category.bar}`}
                    style={{ width: `${Math.max((amount / total) * 100, 2)}%` }}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
