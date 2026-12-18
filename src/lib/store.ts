"use client";

import { useSyncExternalStore } from "react";
import { toISODate } from "./format";
import type { Occurrence } from "./recurring";
import { getSupabase } from "./supabase/client";
import type { BudgetLimit, RecurringRule, SavingsGoal, Transaction } from "./types";

/**
 * Kişisel verilerin tamamı bu dosyadan okunur ve yazılır; bileşenler
 * Supabase'i doğrudan çağırmaz. Hangi satırların görüneceğine veritabanındaki
 * RLS karar verir (bkz. supabase/schema.sql).
 */

export function describeError(error: unknown): string {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  if (code === "42P01" || code === "42883" || code === "PGRST202" || code === "PGRST205") {
    return "Veritabanı tabloları bulunamadı. supabase/schema.sql dosyasını Supabase SQL Editor’de çalıştırdın mı?";
  }
  if (code === "P0001" && message) return message; // schema.sql'deki Türkçe hata mesajları
  if (code === "PGRST301" || code === "PGRST303") {
    return "Oturumun sona ermiş. Sayfayı yenileyip tekrar giriş yap.";
  }
  return "Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.";
}

interface Snapshot<T> {
  data: T | null;
  error: string | null;
}

const resources = new Set<{ refreshIfUsed: () => void }>();

/** Sunucudan gelen tek bir veri kümesi: ilk kullanan bileşenle yüklenir, herkes aynı kopyayı görür. */
export function createResource<T>(load: () => Promise<T>) {
  let snapshot: Snapshot<T> = { data: null, error: null };
  let generation = 0;
  let started = false;
  const listeners = new Set<() => void>();

  function publish(next: Snapshot<T>) {
    snapshot = next;
    listeners.forEach((l) => l());
  }

  async function refresh(): Promise<void> {
    started = true;
    const mine = ++generation;
    try {
      const data = await load();
      if (mine === generation) publish({ data, error: null });
    } catch (error) {
      // Eldeki veri varsa ekranda kalsın; yalnızca hata bildirilsin.
      if (mine === generation) publish({ data: snapshot.data, error: describeError(error) });
    }
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    if (!started) void refresh();
    return () => {
      listeners.delete(listener);
    };
  }

  const serverSnapshot: Snapshot<T> = { data: null, error: null };
  function useSnapshot(): Snapshot<T> {
    return useSyncExternalStore(
      subscribe,
      () => snapshot,
      () => serverSnapshot,
    );
  }

  const resource = {
    refresh,
    useSnapshot,
    /** Henüz yüklenmediyse null. */
    use: (): T | null => useSnapshot().data,
    refreshIfUsed: () => {
      if (started) void refresh();
    },
  };
  resources.add(resource);
  return resource;
}

/** Uygulamaya geri dönüldüğünde (başka cihazda değişmiş olabilir) veya "Tekrar dene" ile çağrılır. */
export function refreshAll() {
  resources.forEach((r) => r.refreshIfUsed());
}

/** Bir yazma işlemini çalıştırır; başarısızsa kullanıcıya söyler ve false döner. */
export async function mutate(action: () => PromiseLike<{ error: unknown }>): Promise<boolean> {
  try {
    const { error } = await action();
    if (error) throw error;
    return true;
  } catch (error) {
    window.alert(describeError(error));
    return false;
  }
}

// ---------------------------------------------------------------------------
// İşlemler
// ---------------------------------------------------------------------------

interface TransactionRow {
  id: string;
  type: Transaction["type"];
  amount: number;
  category: Transaction["category"];
  date: string;
  description: string;
  created_at: string;
  recurring_rule_id: string | null;
  recurring_month: string | null;
  card_id: string | null;
}

const PAGE_SIZE = 1000; // Supabase tek istekte varsayılan olarak en fazla 1000 satır döner.

const transactions = createResource<Transaction[]>(async () => {
  const rows: TransactionRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await getSupabase()
      .from("transactions")
      .select("id, type, amount, category, date, description, created_at, recurring_rule_id, recurring_month, card_id")
      .order("date", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data as TransactionRow[]));
    if (data.length < PAGE_SIZE) break;
  }
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    amount: r.amount,
    category: r.category,
    date: r.date,
    description: r.description,
    createdAt: Date.parse(r.created_at),
    recurringRuleId: r.recurring_rule_id,
    recurringMonth: r.recurring_month,
    cardId: r.card_id,
  }));
});

export const useTransactions = transactions.use;
export const useTransactionsError = () => transactions.useSnapshot().error;

/** Kart silinince bağlı işlemlerin kart bilgisi değişir; kart ekranları bunu çağırır. */
export const refreshTransactions = () => transactions.refresh();

export async function addTransaction(
  t: Pick<Transaction, "type" | "amount" | "category" | "date" | "description"> & {
    cardId?: string | null;
  },
): Promise<boolean> {
  const { cardId, ...fields } = t;
  const ok = await mutate(() =>
    getSupabase().from("transactions").insert({ ...fields, card_id: cardId ?? null }),
  );
  if (ok) await transactions.refresh();
  return ok;
}

export async function removeTransaction(id: string): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("transactions").delete().eq("id", id));
  if (ok) await transactions.refresh();
  return ok;
}

export async function restoreTransaction(t: Transaction): Promise<boolean> {
  const row = {
    id: t.id,
    type: t.type,
    amount: t.amount,
    category: t.category,
    date: t.date,
    description: t.description,
    created_at: new Date(t.createdAt).toISOString(),
  };
  const ok = await mutate(async () => {
    const table = getSupabase().from("transactions");
    const result = await table.insert({
      ...row,
      recurring_rule_id: t.recurringRuleId ?? null,
      recurring_month: t.recurringMonth ?? null,
      card_id: t.cardId ?? null,
    });
    // 23503: bağlı olduğu tekrar kuralı ya da kart bu arada silinmiş; işlemi bağsız geri koy.
    return result.error?.code === "23503" ? await table.insert(row) : result;
  });
  if (ok) await transactions.refresh();
  return ok;
}

export function sortTransactions(items: Transaction[]): Transaction[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

// ---------------------------------------------------------------------------
// Bütçe limitleri
// ---------------------------------------------------------------------------

const budgets = createResource<BudgetLimit[]>(async () => {
  const { data, error } = await getSupabase()
    .from("budget_limits")
    .select("category, monthly_limit");
  if (error) throw error;
  return (data as { category: BudgetLimit["category"]; monthly_limit: number }[]).map((r) => ({
    category: r.category,
    limit: r.monthly_limit,
  }));
});

export const useBudgetLimits = budgets.use;

/** Tüm limitleri verilen listeyle değiştirir; listede olmayan kategorinin limiti kalkar. */
export async function saveBudgetLimits(limits: BudgetLimit[]): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase().rpc("set_budget_limits", {
      p_limits: limits.map((l) => ({ category: l.category, monthly_limit: l.limit })),
    }),
  );
  if (ok) await budgets.refresh();
  return ok;
}

// ---------------------------------------------------------------------------
// Tekrarlayan işlemler
// ---------------------------------------------------------------------------

interface RuleRow {
  id: string;
  type: RecurringRule["type"];
  amount: number;
  category: RecurringRule["category"];
  description: string;
  start_date: string;
  handled: string[];
}

const recurring = createResource<RecurringRule[]>(async () => {
  const { data, error } = await getSupabase()
    .from("recurring_rules")
    .select("id, type, amount, category, description, start_date, handled")
    .order("created_at");
  if (error) throw error;
  return (data as RuleRow[]).map(({ start_date, ...r }) => ({ ...r, startDate: start_date }));
});

export const useRecurringRules = recurring.use;

/** Az önce elle kaydedilen işlem kuralın ilk ayıdır; o ay için ayrıca sorulmaz. */
export async function addRecurringRule(
  t: Pick<RecurringRule, "type" | "amount" | "category" | "description" | "startDate">,
): Promise<boolean> {
  const { startDate, ...fields } = t;
  const ok = await mutate(() =>
    getSupabase()
      .from("recurring_rules")
      .insert({ ...fields, start_date: startDate, handled: [startDate.slice(0, 7)] }),
  );
  if (ok) await recurring.refresh();
  return ok;
}

/**
 * Profil ekranından sabit gelir/gider ekler (`existing` null) veya günceller. Ayın günü
 * başlangıç tarihinde saklanır; başlangıç ayında o gün yoksa (31 gibi) tarih geriye
 * alınır ve aradaki aylar işlenmiş sayılır.
 */
export async function saveRecurringRule(
  existing: RecurringRule | null,
  t: Pick<RecurringRule, "type" | "amount" | "category" | "description"> & { day: number },
  today: string,
): Promise<boolean> {
  const { day, ...fields } = t;
  const base = existing?.startDate ?? today;
  const year = Number(base.slice(0, 4));
  let monthIndex = Number(base.slice(5, 7)) - 1;
  const skipped: string[] = [];
  while (new Date(year, monthIndex + 1, 0).getDate() < day) {
    monthIndex--;
    skipped.push(toISODate(new Date(year, monthIndex, 1)).slice(0, 7));
  }
  const start_date = toISODate(new Date(year, monthIndex, day));
  const handled = [...new Set([...(existing?.handled ?? []), ...skipped])];
  const ok = await mutate(() => {
    const table = getSupabase().from("recurring_rules");
    return existing
      ? table
          .update({ ...fields, start_date, ...(skipped.length > 0 ? { handled } : {}) })
          .eq("id", existing.id)
      : table.insert({ ...fields, start_date, handled });
  });
  if (ok) await recurring.refresh();
  return ok;
}

export async function removeRecurringRule(id: string): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("recurring_rules").delete().eq("id", id));
  if (ok) await Promise.all([recurring.refresh(), transactions.refresh()]);
  return ok;
}

/** Vadesi gelen tekrarı gerçek bir işleme çevirir. İki kez çağrılsa da tek işlem oluşur. */
export async function confirmOccurrence({ rule, month, date }: Occurrence): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase().rpc("confirm_recurring", { p_rule: rule.id, p_month: month, p_date: date }),
  );
  if (ok) await Promise.all([recurring.refresh(), transactions.refresh()]);
  return ok;
}

export async function skipOccurrence({ rule, month }: Occurrence): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase().rpc("skip_recurring", { p_rule: rule.id, p_month: month }),
  );
  if (ok) await recurring.refresh();
  return ok;
}

/** Onaylamayı veya atlamayı geri alır; kart yeniden görünür. */
export async function undoOccurrence({ rule, month }: Occurrence): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase().rpc("undo_recurring", { p_rule: rule.id, p_month: month }),
  );
  if (ok) await Promise.all([recurring.refresh(), transactions.refresh()]);
  return ok;
}

// ---------------------------------------------------------------------------
// Profil
// ---------------------------------------------------------------------------

export interface Profile {
  id: string;
  name: string;
  email: string;
}

const profile = createResource<Profile>(async () => {
  const supabase = getSupabase();
  const { data: auth, error: authError } = await supabase.auth.getSession();
  if (authError) throw authError;
  const user = auth.session?.user;
  if (!user) throw { code: "PGRST301" };
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;
  return {
    id: user.id,
    name: (data as { full_name: string } | null)?.full_name ?? "",
    email: user.email ?? "",
  };
});

export const useProfile = profile.use;

export async function updateProfileName(id: string, name: string): Promise<boolean> {
  const ok = await mutate(() =>
    getSupabase().from("profiles").update({ full_name: name }).eq("id", id),
  );
  if (ok) await profile.refresh();
  return ok;
}

// ---------------------------------------------------------------------------
// Birikim hedefleri
// ---------------------------------------------------------------------------

const goals = createResource<SavingsGoal[]>(async () => {
  const supabase = getSupabase();
  const [goalResult, depositResult] = await Promise.all([
    supabase.from("savings_goals").select("id, name, target, import_key").order("created_at"),
    supabase.from("savings_deposits").select("id, goal_id, amount, date").order("created_at"),
  ]);
  if (goalResult.error) throw goalResult.error;
  if (depositResult.error) throw depositResult.error;
  const deposits = depositResult.data as {
    id: string;
    goal_id: string;
    amount: number;
    date: string;
  }[];
  const rows = goalResult.data as {
    id: string;
    name: string;
    target: number;
    import_key: string | null;
  }[];
  return rows.map(({ id: goalId, name, target, import_key }) => {
    // Tanışma sorularının ilk sürümü hedefi yıllık (aylık tutar x 12) kaydediyordu.
    const yearly = import_key === "tanisma:birikim";
    return {
      id: goalId,
      name: yearly && name === "Bir yıllık birikimim" ? "Aylık birikimim" : name,
      target: yearly ? Math.round(target / 12) : target,
      monthly: yearly || import_key === "tanisma:aylik-birikim",
      deposits: deposits
        .filter((d) => d.goal_id === goalId)
        .map(({ id, amount, date }) => ({ id, amount, date })),
    };
  });
});

export const useSavingsGoals = goals.use;

export async function addSavingsGoal(name: string, target: number): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("savings_goals").insert({ name, target }));
  if (ok) await goals.refresh();
  return ok;
}

export async function removeSavingsGoal(id: string): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("savings_goals").delete().eq("id", id));
  if (ok) await goals.refresh();
  return ok;
}

/** Hedefe para ekler; geri alabilmek için eklenen kaydın kimliğini döner. */
export async function addDeposit(
  goalId: string,
  amount: number,
  date: string,
): Promise<string | null> {
  const inserted: { id: string | null } = { id: null };
  const ok = await mutate(async () => {
    const result = await getSupabase()
      .from("savings_deposits")
      .insert({ goal_id: goalId, amount, date })
      .select("id")
      .single();
    inserted.id = (result.data as { id: string } | null)?.id ?? null;
    return result;
  });
  if (ok) await goals.refresh();
  return inserted.id;
}

export async function removeDeposit(depositId: string): Promise<boolean> {
  const ok = await mutate(() => getSupabase().from("savings_deposits").delete().eq("id", depositId));
  if (ok) await goals.refresh();
  return ok;
}
