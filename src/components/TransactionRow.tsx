"use client";

import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { useToast } from "./AppShell";
import { getCategory } from "@/lib/categories";
import { useCards } from "@/lib/cards";
import { formatDate, formatTL } from "@/lib/format";
import { removeTransaction, restoreTransaction } from "@/lib/store";
import type { Transaction } from "@/lib/types";

const DELETE_THRESHOLD = 110;

function RowContent({ t, showDate = true }: { t: Transaction; showDate?: boolean }) {
  const category = getCategory(t.category);
  const Icon = category.icon;
  const cardName = useCards()?.find((c) => c.id === t.cardId)?.name;
  return (
    <>
      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${category.badge}`}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">
          {t.description || category.label}
        </span>
        <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
          {category.label}
          {showDate && ` · ${formatDate(t.date)}`}
          {cardName && ` · ${cardName}`}
        </span>
      </span>
      <span
        className={`shrink-0 text-sm font-semibold tabular-nums ${
          t.type === "gelir" ? "text-emerald-600 dark:text-emerald-400" : ""
        }`}
      >
        {t.type === "gelir" ? "+" : "-"}
        {formatTL(t.amount)}
      </span>
    </>
  );
}

/** Silinemeyen, sade satır (Özet ekranı için). */
export function TransactionRow({ t, showDate = true }: { t: Transaction; showDate?: boolean }) {
  return (
    <li className="flex min-h-16 items-center gap-3 px-3">
      <RowContent t={t} showDate={showDate} />
    </li>
  );
}

/** Sağa/sola kaydırarak veya çöp kutusu butonuyla silinebilen satır. */
export function SwipeableTransactionRow({
  t,
  showDate = true,
}: {
  t: Transaction;
  showDate?: boolean;
}) {
  const showToast = useToast();
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);

  async function remove() {
    if (!(await removeTransaction(t.id))) return;
    showToast({
      message: "İşlem silindi",
      action: { label: "Geri al", run: () => restoreTransaction(t) },
    });
  }

  function reset() {
    start.current = null;
    setDragging(false);
    setDx(0);
  }

  function onPointerDown(e: React.PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  }

  function onPointerMove(e: React.PointerEvent) {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const moveX = e.clientX - s.x;
    if (!dragging) {
      if (Math.abs(moveX) < 8 || Math.abs(moveX) < Math.abs(e.clientY - s.y)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    setDx(moveX);
  }

  function onPointerUp(e: React.PointerEvent) {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const shouldDelete = dragging && Math.abs(e.clientX - s.x) >= DELETE_THRESHOLD;
    reset();
    if (shouldDelete) void remove();
  }

  const armed = Math.abs(dx) >= DELETE_THRESHOLD;

  return (
    <li className="relative overflow-hidden">
      {dx !== 0 && (
        <div
          aria-hidden
          className={`absolute inset-0 flex items-center px-5 text-sm font-semibold text-white transition-colors ${
            armed ? "bg-red-600" : "bg-red-400 dark:bg-red-900"
          } ${dx > 0 ? "justify-start" : "justify-end"}`}
        >
          <span className="flex items-center gap-2">
            <Trash2 className="size-5" />
            {armed ? "Bırak ve sil" : "Sil"}
          </span>
        </div>
      )}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={reset}
        style={{ transform: `translateX(${dx}px)` }}
        className={`relative flex min-h-16 touch-pan-y select-none items-center gap-3 bg-white pl-3 pr-1 dark:bg-zinc-900 ${
          dragging ? "" : "transition-transform duration-200"
        }`}
      >
        <RowContent t={t} showDate={showDate} />
        <button
          type="button"
          onClick={remove}
          aria-label={`${t.description || getCategory(t.category).label} işlemini sil`}
          className="grid size-11 shrink-0 place-items-center rounded-xl text-zinc-400 transition-colors hover:text-red-600 active:bg-red-50 dark:text-zinc-500 dark:hover:text-red-400 dark:active:bg-red-500/10"
        >
          <Trash2 className="size-[18px]" />
        </button>
      </div>
    </li>
  );
}
