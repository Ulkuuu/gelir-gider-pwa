import type { CategoryId } from "./types";

/**
 * Fiş fotoğrafından okunan düz metinden tutar, tarih, mağaza ve kategori çıkarır.
 * Saf fonksiyonlardır (tarayıcıya bağlı değil); okuma (OCR) işi receiptScan.ts'de yapılır.
 */

export interface ReceiptInfo {
  /** Kuruş cinsinden toplam tutar; bulunamazsa null */
  amount: number | null;
  /** Tutar "TOPLAM" gibi bir satırdan değil tahminle seçildiyse true */
  amountGuessed: boolean;
  /** YYYY-MM-DD; bulunamazsa ya da gelecekte kalıyorsa null */
  date: string | null;
  /** Mağaza adı; bulunamazsa null */
  merchant: string | null;
  category: CategoryId | null;
}

/** Karşılaştırma için: küçük harf, Türkçe harfler ve aksanlar düz harfe çevrilir. */
function plain(text: string): string {
  return text
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    // OCR'ın rakamların arasında 0 yerine okuduğu "o" (A1O1 -> a101)
    .replace(/(?<=\d)o(?=\d)/g, "0");
}

/** Bilinen mağazalar: [aranan kelimeler (düz harfle), görünen ad, kategori] */
const MERCHANTS: [string[], string, CategoryId][] = [
  [["migros"], "Migros", "market"],
  [["bim birlesik", "bim"], "BİM", "market"],
  [["a101"], "A101", "market"],
  [["sok market", "sok marketler", "sok"], "ŞOK", "market"],
  [["carrefour", "carrefoursa"], "CarrefourSA", "market"],
  [["metro grossmarket", "metro"], "Metro", "market"],
  [["macrocenter", "macro center"], "Macrocenter", "market"],
  [["file market", "hakmar", "tansas", "onur market", "kipa", "bizim toptan"], "Market", "market"],
  [["market", "bakkal", "manav", "kasap", "supermarket"], "Market", "market"],
  [["eczane", "eczanesi"], "Eczane", "saglik"],
  [["hastane", "poliklinik", "klinik", "optik"], "Sağlık", "saglik"],
  [["shell", "opet", "petrol ofisi", "po ", "bp ", "total", "aytemiz", "lukoil", "alpet", "akaryakit"], "Akaryakıt", "ulasim"],
  [["istanbulkart", "akbil", "otopark", "taksi", "otogar"], "Ulaşım", "ulasim"],
  [["starbucks"], "Starbucks", "yeme-icme"],
  [["burger king"], "Burger King", "yeme-icme"],
  [["mcdonald"], "McDonald's", "yeme-icme"],
  [["simit sarayi"], "Simit Sarayı", "yeme-icme"],
  [["kahve dunyasi"], "Kahve Dünyası", "yeme-icme"],
  [["domino", "pizza", "doner", "kebap", "lokanta", "restoran", "restaurant", "cafe", "kafe", "kahve", "pastane", "firin", "kofte", "lahmacun"], "Yeme-İçme", "yeme-icme"],
  [["zara"], "Zara", "giyim"],
  [["lc waikiki", "waikiki"], "LC Waikiki", "giyim"],
  [["defacto"], "DeFacto", "giyim"],
  [["koton"], "Koton", "giyim"],
  [["h&m", "h & m"], "H&M", "giyim"],
  [["boyner", "giyim", "tekstil", "ayakkabi"], "Giyim", "giyim"],
  [["sinema", "cinema", "cinemaximum", "tiyatro", "konser", "bowling"], "Eğlence", "eglence"],
  [["turk telekom", "turkcell", "vodafone", "igdas", "iski", "enerjisa", "elektrik", "dogalgaz"], "Fatura", "faturalar"],
];

const AMOUNT_RE = /(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)[.,](\d{1,2})(?![\d.,])/g;

/** Satırdaki "125,50", "1.250,50", "*125.50" gibi tutarları kuruşa çevirir. */
function amountsIn(line: string): number[] {
  const cleaned = line
    // OCR'ın rakam yerine okuduğu harfler
    .replace(/(?<=[\d,.*])[Oo]|[Oo](?=[\d,])/g, "0")
    // "125, 50" -> "125,50"
    .replace(/(\d)([.,])\s+(\d{2})(?!\d)/g, "$1$2$3");
  const found: number[] = [];
  for (const m of cleaned.matchAll(AMOUNT_RE)) {
    const whole = Number(m[1].replace(/\./g, ""));
    const fraction = Number(m[2].padEnd(2, "0"));
    const kurus = whole * 100 + fraction;
    if (kurus > 0 && kurus <= 100_000_000) found.push(kurus);
  }
  return found;
}

function findAmount(lines: string[]): { amount: number | null; guessed: boolean } {
  const plainLines = lines.map(plain);
  const skip = /kdv|ara\s*toplam|iskonto|indirim|puan|para\s*ustu|yuvarlama|kdv|vergi/;

  // 1) "TOPLAM" satırı (KDV, ara toplam, indirim hariç); birden çok varsa en büyüğü.
  const totalLine = /(genel\s*)?toplam|toplm|top\s*tutar|odenecek|odenen|tahsil/;
  const totals: number[] = [];
  plainLines.forEach((line, i) => {
    if (!totalLine.test(line) || skip.test(line)) return;
    let found = amountsIn(lines[i]);
    // Tutar bazen bir alt satırda yazılır.
    if (found.length === 0 && i + 1 < lines.length && !skip.test(plainLines[i + 1])) {
      found = amountsIn(lines[i + 1]);
    }
    if (found.length > 0) totals.push(found[found.length - 1]);
  });
  if (totals.length > 0) return { amount: Math.max(...totals), guessed: false };

  // 2) Ödeme satırları (nakit / kart) toplamla aynıdır; para üstü olabileceği için en küçüğü alınır.
  const payLine = /kredi\s*kart|banka\s*kart|nakit|kart\s*ile|pos\b|visa|master/;
  const pays: number[] = [];
  plainLines.forEach((line, i) => {
    if (!payLine.test(line) || skip.test(line)) return;
    const found = amountsIn(lines[i]);
    if (found.length > 0) pays.push(found[found.length - 1]);
  });
  if (pays.length > 0) return { amount: Math.min(...pays), guessed: true };

  // 3) Hiçbir ipucu yoksa fişteki en büyük tutar.
  const all = lines.flatMap((line, i) => (skip.test(plainLines[i]) ? [] : amountsIn(line)));
  return all.length > 0 ? { amount: Math.max(...all), guessed: true } : { amount: null, guessed: true };
}

function validISO(y: number, m: number, d: number): string | null {
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function findDate(text: string, today: string): string | null {
  const candidates: string[] = [];
  for (const m of text.matchAll(/(?<!\d)(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4}|\d{2})(?!\d)/g)) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    let y = Number(m[3]);
    if (m[3].length === 2) y += 2000;
    const iso = validISO(y, mo, d);
    // Gelecekteki tarih büyük ihtimalle yanlış okunmuştur.
    if (iso && iso <= today && y >= 2000) candidates.push(iso);
  }
  // Fişte birden çok tarih olabilir (örn. son kullanma); en yakın geçmiş tarih alınır.
  return candidates.length > 0 ? candidates.sort().at(-1)! : null;
}

function findMerchant(lines: string[]): { merchant: string | null; category: CategoryId | null } {
  // Mağaza adı genelde fişin üst kısmındadır; yine de tüm metne bakılır, üsttekine öncelik verilir.
  const head = plain(lines.slice(0, 8).join("\n"));
  const all = plain(lines.join("\n"));
  for (const scope of [head, all]) {
    const padded = ` ${scope.replace(/[^a-z0-9&\n]+/g, " ")} `;
    for (const [words, name, category] of MERCHANTS) {
      if (words.some((w) => padded.includes(` ${w.trim()} `) || (w.length > 4 && padded.includes(w.trim())))) {
        return { merchant: name, category };
      }
    }
  }
  // Bilinmeyen mağaza: ilk anlamlı satır (en az 3 harf içeren) açıklama olarak önerilir.
  const first = lines.find((l) => (l.match(/\p{L}/gu) ?? []).length >= 3 && !/\d{4,}/.test(l));
  return { merchant: first ? title(first) : null, category: null };
}

function title(line: string): string {
  const cleaned = line.replace(/[^\p{L}\p{N}&'’ .-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40);
  return cleaned
    .toLocaleLowerCase("tr")
    .replace(/(^|\s)(\p{L})/gu, (_, space: string, letter: string) => space + letter.toLocaleUpperCase("tr"));
}

export function parseReceipt(text: string, today: string): ReceiptInfo {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const { amount, guessed } = findAmount(lines);
  const { merchant, category } = findMerchant(lines);
  return { amount, amountGuessed: guessed, date: findDate(text, today), merchant, category };
}

/** 12550 -> "125,50" (tutar kutusunun kabul ettiği biçim) */
export function kurusToInput(kurus: number): string {
  const whole = Math.floor(kurus / 100);
  const fraction = String(kurus % 100).padStart(2, "0");
  return `${whole},${fraction}`;
}
