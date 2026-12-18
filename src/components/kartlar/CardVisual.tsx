import { colorOf, nextDay, type Card } from "@/lib/cards";
import { formatDate, formatTL } from "@/lib/format";

/** Gün sayısını "3 gün kaldı" / "Bugün" olarak yazar. */
export function daysLeft(days: number): string {
  return days === 0 ? "Bugün" : `${days} gün kaldı`;
}

/** Renkli kart görseli: banka kartında bakiye, kredi kartında borç, limit ve son ödeme günü. */
export function CardVisual({
  card,
  value,
  today,
}: {
  card: Card;
  /** Banka kartında bakiye, kredi kartında borç (kuruş) */
  value: number;
  today: string;
}) {
  const credit = card.kind === "kredi";
  const limit = card.limit ?? 0;
  const usedShare = credit && limit > 0 ? Math.min(1, Math.max(0, value / limit)) : 0;
  const due = credit && card.dueDay && value > 0 ? nextDay(card.dueDay, today) : null;

  return (
    <div
      className={`rounded-3xl bg-gradient-to-br ${colorOf(card.color).gradient} p-5 text-white shadow-sm`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-[15px] font-semibold">{card.name}</p>
        <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium">
          {credit ? "Kredi kartı" : "Banka kartı"}
        </span>
      </div>

      <p className="mt-5 text-xs text-white/75">{credit ? "Güncel borç" : "Bakiye"}</p>
      <p className="text-3xl font-bold tracking-tight tabular-nums">{formatTL(value)}</p>

      {credit && limit > 0 && (
        <div className="mt-4">
          <div
            role="img"
            aria-label={`Limitin yüzde ${Math.round(usedShare * 100)} kadarı kullanıldı`}
            className="h-1.5 overflow-hidden rounded-full bg-white/25"
          >
            <div className="h-full rounded-full bg-white" style={{ width: `${usedShare * 100}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-white/85">
            <span>
              {value > limit ? "Limit aşıldı" : `Kullanılabilir ${formatTL(limit - value)}`}
            </span>
            <span className="tabular-nums">Limit {formatTL(limit)}</span>
          </div>
        </div>
      )}

      {due && (
        <p className="mt-3 rounded-xl bg-black/15 px-3 py-2 text-xs">
          Son ödeme: {formatDate(due.date)} · <b>{daysLeft(due.days)}</b>
        </p>
      )}
      {credit && card.cutDay && !due && (
        <p className="mt-3 text-xs text-white/75">Hesap kesim: ayın {card.cutDay}. günü</p>
      )}
    </div>
  );
}
