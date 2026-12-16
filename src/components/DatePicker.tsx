"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDate, formatMonth, fromISODate, todayISO, toISODate, yesterdayISO } from "@/lib/format";

const WEEKDAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

/**
 * Türkçe takvim. Yerel <input type="date"> tarayıcının diliyle açıldığı için
 * (ör. İngilizce Chrome'da ay adları İngilizce) kendi takvimimizi çiziyoruz.
 */
export function DatePicker({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(value.slice(0, 7));
  const today = todayISO();
  const yesterday = yesterdayISO();

  const first = fromISODate(`${month}-01`);
  const year = first.getFullYear();
  const monthIndex = first.getMonth();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // Hafta pazartesi başlar

  function shift(delta: number) {
    setMonth(toISODate(new Date(year, monthIndex + delta, 1)).slice(0, 7));
  }

  function pick(iso: string) {
    onChange(iso);
    setMonth(iso.slice(0, 7));
    setOpen(false);
  }

  const chip = (active: boolean) =>
    `flex h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${
      active
        ? "bg-violet-600 text-white"
        : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
    }`;
  const custom = value !== today && value !== yesterday;

  return (
    <div>
      <div className="grid grid-cols-[1fr_1fr_1.5fr] gap-2">
        <button type="button" className={chip(value === today)} onClick={() => pick(today)}>
          Bugün
        </button>
        <button type="button" className={chip(value === yesterday)} onClick={() => pick(yesterday)}>
          Dün
        </button>
        <button
          type="button"
          className={chip(custom || open)}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <CalendarDays className="size-4 shrink-0" />
          <span className="truncate">{custom ? formatDate(value) : "Tarih seç"}</span>
        </button>
      </div>

      {open && (
        <div className="mt-2 rounded-2xl bg-zinc-100 p-3 dark:bg-zinc-800">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shift(-1)}
              aria-label="Önceki ay"
              className="grid size-10 place-items-center rounded-full active:bg-zinc-200 dark:active:bg-zinc-700"
            >
              <ChevronLeft className="size-5" />
            </button>
            <span className="text-sm font-semibold">{formatMonth(month)}</span>
            <button
              type="button"
              onClick={() => shift(1)}
              disabled={month >= today.slice(0, 7)}
              aria-label="Sonraki ay"
              className="grid size-10 place-items-center rounded-full active:bg-zinc-200 disabled:opacity-30 dark:active:bg-zinc-700"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((d) => (
              <span key={d} className="py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {d}
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`bos-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const iso = `${month}-${String(i + 1).padStart(2, "0")}`;
              const selected = iso === value;
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={iso > today}
                  onClick={() => pick(iso)}
                  aria-pressed={selected}
                  className={`h-10 rounded-xl text-sm tabular-nums transition-colors disabled:opacity-25 ${
                    selected
                      ? "bg-violet-600 font-semibold text-white"
                      : iso === today
                        ? "font-semibold text-violet-600 dark:text-violet-400"
                        : "active:bg-zinc-200 dark:active:bg-zinc-700"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
