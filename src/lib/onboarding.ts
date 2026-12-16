"use client";

import { fromISODate, toISODate, todayISO } from "./format";
import { mutate, refreshAll } from "./store";
import { getSupabase } from "./supabase/client";
import type { CategoryId, TransactionType } from "./types";

/**
 * İlk girişte bir kez sorulan "tanışma" soruları. Sorulduğu bilgisi ve sevilen
 * kategoriler Supabase Auth kullanıcısının user_metadata alanında tutulur.
 */

export interface MonthlyItem {
  /** Aynı cevap iki kez gönderilirse kopya oluşmasın diye kullanılan anahtar */
  key: string;
  type: TransactionType;
  category: CategoryId;
  description: string;
  /** Kuruş cinsinden */
  amount: number;
  /** Ayın kaçı, 1-31 */
  day: number;
}

export interface Answers {
  items: MonthlyItem[];
  favorites: CategoryId[];
  /** Ayda kenara konmak istenen tutar, kuruş; istenmiyorsa null */
  monthlySaving: number | null;
}

interface Metadata {
  tanisma?: { bitti?: boolean; kategoriler?: CategoryId[] };
}

/**
 * Eski sürümdeki "Geç" butonu da bitti: true yazıyordu, ama boş kategoriyle.
 * Soruları bitirmek en az bir kategori gerektirir; kategorisi olmayana tekrar sorulur.
 */
function answered(metadata: Metadata): boolean {
  return !!metadata.tanisma?.bitti && !!metadata.tanisma.kategoriler?.length;
}

function lastDayOf(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Günü bu ay geçmiş olanlar bu aya işlem olarak yazılır; günü gelmemiş olanlar
 * yalnızca kural olur ve günü gelince "Onay bekleyenler"de sorulur.
 */
function buildImport(answers: Answers, today: string) {
  const now = fromISODate(today);
  const year = now.getFullYear();
  const month = now.getMonth();
  const transactions = [];
  const recurring = [];

  for (const item of answers.items) {
    const { key, type, category, description, amount, day } = item;
    // Kuralın günü başlangıç tarihinden okunur; bu ay o gün yoksa (31 gibi) geriye git.
    let back = 0;
    while (lastDayOf(year, month - back) < day) back++;
    const handled: string[] = [];
    for (let i = back; i > 0; i--) handled.push(toISODate(new Date(year, month - i, 1)).slice(0, 7));

    const thisMonth = toISODate(new Date(year, month, Math.min(day, lastDayOf(year, month))));
    if (thisMonth <= today) {
      handled.push(thisMonth.slice(0, 7));
      transactions.push({ key, type, amount, category, description, date: thisMonth });
    }
    recurring.push({
      key,
      type,
      amount,
      category,
      description,
      start_date: toISODate(new Date(year, month - back, day)),
      handled,
    });
  }

  const goals =
    answers.monthlySaving === null
      ? []
      : [{ key: "tanisma:birikim", name: "Bir yıllık birikimim", target: answers.monthlySaving * 12 }];

  return { transactions, recurring, goals };
}

/** Cevapları kaydeder ve soruların bir daha çıkmamasını sağlar. */
export async function finishOnboarding(answers: Answers): Promise<boolean> {
  const supabase = getSupabase();
  const saved = await mutate(() =>
    supabase.rpc("import_local_data", { p_data: buildImport(answers, todayISO()) }),
  );
  if (!saved) return false;
  const ok = await mutate(() =>
    supabase.auth.updateUser({
      data: { tanisma: { bitti: true, kategoriler: answers.favorites } },
    }),
  );
  if (ok) refreshAll();
  return ok;
}

/** Sorular gösterilmeli mi? Emin olunamıyorsa (çevrimdışı gibi) gösterilmez. */
export async function needsOnboarding(): Promise<boolean> {
  const { auth } = getSupabase();
  const { data } = await auth.getSession();
  if (!data.session) return false;
  if (answered(data.session.user.user_metadata as Metadata)) return false;
  // Yerel oturum eski olabilir (sorular başka cihazda cevaplanmış olabilir): sunucuya sor.
  const { data: fresh, error } = await auth.getUser();
  if (error || !fresh.user) return false;
  return !answered(fresh.user.user_metadata as Metadata);
}

export async function favoriteCategories(): Promise<CategoryId[]> {
  const { data } = await getSupabase().auth.getSession();
  const list = (data.session?.user.user_metadata as Metadata | undefined)?.tanisma?.kategoriler;
  return Array.isArray(list) ? list : [];
}
