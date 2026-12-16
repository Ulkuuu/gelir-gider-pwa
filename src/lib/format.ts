const lira = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 125000 (kuruş) -> "₺1.250,00" */
export function formatTL(kurus: number): string {
  return lira.format(kurus / 100);
}

/** "1.250,5" veya "1250,50" -> 125050 (kuruş). Geçersizse null. */
export function parseAmount(input: string): number | null {
  const normalized = input.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  const [whole, frac = ""] = normalized.split(".");
  const kurus = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return kurus > 0 && Number.isSafeInteger(kurus) ? kurus : null;
}

/** Yazılan metni yalnızca rakam + tek virgül + en fazla 2 kuruş hanesine indirger. */
export function sanitizeAmountInput(raw: string): string {
  let value = raw;
  // Yapıştırılan "1.250,50" biçiminde noktalar binlik ayracıdır.
  if (value.includes(",")) value = value.replace(/\./g, "");
  value = value.replace(/\./g, ",").replace(/[^\d,]/g, "");
  const i = value.indexOf(",");
  if (i === -1) return value.slice(0, 10);
  const whole = value.slice(0, i).slice(0, 10) || "0";
  const frac = value.slice(i + 1).replace(/,/g, "").slice(0, 2);
  return `${whole},${frac}`;
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function yesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toISODate(d);
}

/** "2026-12-16" -> "Bugün" / "Dün" / "12 Aralık" / "3 Kasım 2025" */
export function formatDate(iso: string): string {
  if (iso === todayISO()) return "Bugün";
  if (iso === yesterdayISO()) return "Dün";
  const d = fromISODate(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(d);
}

/** "2026-12" -> "Aralık 2026" */
export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat("tr-TR", {
    month: "long",
    year: "numeric",
  }).format(fromISODate(`${month}-01`));
}

export function currentMonth(): string {
  return todayISO().slice(0, 7);
}
