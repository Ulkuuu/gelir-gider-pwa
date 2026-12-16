import { getCategory } from "./categories";
import type { Transaction } from "./types";

// Türkçe Excel'de ondalık ayracı virgül olduğu için sütun ayracı noktalı virgüldür.
const SEPARATOR = ";";
const HEADERS = ["Tarih", "Tür", "Kategori", "Açıklama", "Tutar"];

function textCell(value: string): string {
  // =, +, -, @ ile başlayan metni Excel formül sanıp çalıştırmasın.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[;"\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function transactionsToCSV(transactions: Transaction[]): string {
  const rows = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((t) => {
      const [y, m, d] = t.date.split("-");
      const amount = `${Math.floor(t.amount / 100)},${String(t.amount % 100).padStart(2, "0")}`;
      return [
        `${d}.${m}.${y}`,
        t.type === "gelir" ? "Gelir" : "Gider",
        textCell(getCategory(t.category).label),
        textCell(t.description),
        amount,
      ].join(SEPARATOR);
    });
  return [HEADERS.join(SEPARATOR), ...rows].join("\r\n") + "\r\n";
}

export function downloadCSV(filename: string, csv: string) {
  // Baştaki BOM, Excel'in dosyayı UTF-8 olarak açmasını (ş, ğ, İ bozulmamasını) sağlar.
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Bazı tarayıcılar indirmeyi tıklamadan sonra başlatır; adresi hemen bırakma.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
