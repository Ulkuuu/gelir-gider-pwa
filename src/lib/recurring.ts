import { fromISODate, toISODate } from "./format";
import type { RecurringRule } from "./types";

export interface Occurrence {
  rule: RecurringRule;
  /** YYYY-MM */
  month: string;
  /** YYYY-MM-DD */
  date: string;
}

/**
 * Kuralın verilen aydaki tarihi. Ay o güne kadar sürmüyorsa son gününe çekilir
 * (31'inde ödenen kira Şubat'ta 28'ine düşer, Mart'ta yine 31'i olur).
 */
function dateInMonth(rule: RecurringRule, year: number, monthIndex: number): string {
  const day = Number(rule.startDate.slice(8));
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return toISODate(new Date(year, monthIndex, Math.min(day, lastDay)));
}

/** Günü gelmiş ama henüz onaylanmamış veya atlanmamış tüm işlemler, eskiden yeniye. */
export function dueOccurrences(rules: RecurringRule[], today: string): Occurrence[] {
  const due: Occurrence[] = [];
  for (const rule of rules) {
    const start = fromISODate(rule.startDate);
    for (let offset = 0; ; offset++) {
      const date = dateInMonth(rule, start.getFullYear(), start.getMonth() + offset);
      if (date > today) break;
      const month = date.slice(0, 7);
      if (!rule.handled.includes(month)) due.push({ rule, month, date });
    }
  }
  return due.sort((a, b) => a.date.localeCompare(b.date));
}

/** Kuralın bugünden sonraki ilk tarihi. */
export function nextDate(rule: RecurringRule, today: string): string {
  const start = fromISODate(rule.startDate);
  for (let offset = 0; ; offset++) {
    const date = dateInMonth(rule, start.getFullYear(), start.getMonth() + offset);
    if (date > today && !rule.handled.includes(date.slice(0, 7))) return date;
  }
}
