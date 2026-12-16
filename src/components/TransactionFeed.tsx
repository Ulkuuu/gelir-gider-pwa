import { SwipeableTransactionRow, TransactionRow } from "./TransactionRow";
import { formatDate, formatTL } from "@/lib/format";
import type { Transaction } from "@/lib/types";

/** Tarihe göre sıralı işlemleri gün başlıkları ve günlük toplamlarla listeler. */
export function TransactionFeed({
  transactions,
  swipeable = false,
  totals = true,
}: {
  transactions: Transaction[];
  swipeable?: boolean;
  /** Liste bir günün yalnızca bir kısmını içerebiliyorsa günlük toplam gösterilmez */
  totals?: boolean;
}) {
  const days = new Map<string, { net: number; items: Transaction[] }>();
  for (const t of transactions) {
    const day = days.get(t.date) ?? { net: 0, items: [] };
    day.net += t.type === "gelir" ? t.amount : -t.amount;
    day.items.push(t);
    days.set(t.date, day);
  }
  const Row = swipeable ? SwipeableTransactionRow : TransactionRow;

  return (
    <div className="space-y-4">
      {[...days].map(([date, { net, items }]) => (
        <section key={date}>
          <div className="mb-1.5 flex items-baseline justify-between px-2">
            <h3 className="text-[13px] font-semibold text-zinc-500 dark:text-zinc-400">
              {formatDate(date)}
            </h3>
            {totals && (
              <span
                className={`text-xs font-medium tabular-nums ${
                  net > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {net > 0 && "+"}
                {formatTL(net)}
              </span>
            )}
          </div>
          <ul className="overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 py-1 dark:bg-zinc-900">
            {items.map((t) => (
              <Row key={t.id} t={t} showDate={false} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
