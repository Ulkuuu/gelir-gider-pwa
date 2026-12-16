"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Plus, X } from "lucide-react";
import { useToast } from "@/components/AppShell";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { formatTL, parseAmount, sanitizeAmountInput } from "@/lib/format";
import { removeRecurringRule, saveRecurringRule } from "@/lib/store";
import type { CategoryId, RecurringRule, TransactionType } from "@/lib/types";

const TEXT = {
  gelir: {
    title: "Sabit gelirlerim",
    description: "Maaş, burs gibi her ay gelen paran.",
    add: "Sabit gelir ekle",
    edit: "Sabit geliri düzenle",
    placeholder: "Örn. Maaş",
  },
  gider: {
    title: "Sabit giderlerim",
    description: "Kira, fatura, abonelik gibi her ay ödediklerin.",
    add: "Sabit gider ekle",
    edit: "Sabit gideri düzenle",
    placeholder: "Örn. Kira",
  },
};

const title = (rule: RecurringRule) => rule.description || getCategory(rule.category).label;

const inputClass =
  "h-12 w-full rounded-xl bg-zinc-100 px-4 text-base outline-none focus:ring-2 focus:ring-marka-600 dark:bg-zinc-800";
const labelClass = "mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400";

function RuleSheet({
  type,
  rule,
  today,
  onClose,
}: {
  type: TransactionType;
  /** null ise yeni kayıt */
  rule: RecurringRule | null;
  today: string;
  onClose: () => void;
}) {
  const showToast = useToast();
  const categories = CATEGORIES.filter((c) => c.type === type);
  const [name, setName] = useState(rule?.description ?? "");
  const [amount, setAmount] = useState(
    rule ? sanitizeAmountInput((rule.amount / 100).toFixed(2).replace(".", ",")) : "",
  );
  const [category, setCategory] = useState<CategoryId>(
    rule?.category ?? (type === "gelir" ? "maas-burs" : "faturalar"),
  );
  const [day, setDay] = useState(Number((rule?.startDate ?? today).slice(8)));
  const [busy, setBusy] = useState(false);
  const kurus = parseAmount(amount);
  const canSave = kurus !== null && !busy;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (kurus === null || busy) return;
    setBusy(true);
    const ok = await saveRecurringRule(
      rule,
      { type, amount: kurus, category, description: name.trim(), day },
      today,
    );
    setBusy(false);
    if (!ok) return;
    showToast({ message: "Kaydedildi" });
    onClose();
  }

  async function remove() {
    if (!rule || busy) return;
    if (!window.confirm(`“${title(rule)}” silinsin mi? Daha önce eklenen işlemler silinmez.`)) return;
    setBusy(true);
    const ok = await removeRecurringRule(rule.id);
    setBusy(false);
    if (!ok) return;
    showToast({ message: "Silindi" });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 animate-fade-in bg-black/40" onClick={onClose} />
      <form
        onSubmit={save}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sabit-baslik"
        className="relative flex max-h-[92dvh] w-full max-w-md animate-sheet-up flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-zinc-900"
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div className="flex items-center justify-between px-5 pt-2 pb-3">
          <h2 id="sabit-baslik" className="text-lg font-semibold">
            {rule ? TEXT[type].edit : TEXT[type].add}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="grid size-10 place-items-center rounded-full bg-zinc-100 dark:bg-zinc-800"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-4">
          <label className="block">
            <span className={labelClass}>Adı</span>
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={TEXT[type].placeholder}
              maxLength={120}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Aylık tutar (₺)</span>
            <input
              className={`${inputClass} tabular-nums`}
              value={amount}
              onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
            />
          </label>
          <fieldset>
            <legend className={labelClass}>Kategori</legend>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const Icon = c.icon;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={category === c.id}
                    onClick={() => setCategory(c.id)}
                    className={`flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${
                      category === c.id
                        ? "bg-marka-600 text-white"
                        : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    <Icon className="size-[18px]" />
                    {c.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="block">
            <span className={labelClass}>Her ayın kaçında?</span>
            <select className={inputClass} value={day} onChange={(e) => setDay(Number(e.target.value))}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  Ayın {d}. günü
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Günü gelince Özet ekranında sana sorulur. Onaylarsan bakiyene işlenir.
          </p>
          {rule && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="h-12 w-full rounded-xl text-sm font-semibold text-red-600 active:bg-red-50 dark:text-red-400 dark:active:bg-red-500/10"
            >
              Sil
            </button>
          )}
        </div>

        <div className="border-t border-zinc-100 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-zinc-800">
          <button
            type="submit"
            disabled={!canSave}
            className="h-13 w-full rounded-2xl bg-marka-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600"
          >
            {kurus === null ? "Tutar gir" : "Kaydet"}
          </button>
        </div>
      </form>
    </div>
  );
}

/** Bir türdeki (gelir veya gider) sabit kalemlerin listesi; dokununca düzenlenir. */
export function FixedItems({
  type,
  rules,
  today,
}: {
  type: TransactionType;
  rules: RecurringRule[];
  today: string;
}) {
  const [editing, setEditing] = useState<RecurringRule | "yeni" | null>(null);
  const close = useCallback(() => setEditing(null), []);
  const items = rules.filter((r) => r.type === type);
  const total = items.reduce((s, r) => s + r.amount, 0);

  return (
    <section aria-label={TEXT[type].title} className="mt-6">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 className="text-[17px] font-semibold">{TEXT[type].title}</h2>
        {items.length > 0 && (
          <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
            Ayda {formatTL(total)}
          </span>
        )}
      </div>
      <p className="mt-0.5 mb-2 px-1 text-xs text-zinc-500 dark:text-zinc-400">
        {TEXT[type].description}
      </p>
      <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:divide-zinc-800 dark:bg-zinc-900">
        {items.map((rule) => {
          const category = getCategory(rule.category);
          const Icon = category.icon;
          return (
            <li key={rule.id}>
              <button
                type="button"
                onClick={() => setEditing(rule)}
                className="flex min-h-16 w-full items-center gap-3 px-3 text-left transition-colors active:bg-zinc-50 dark:active:bg-zinc-800"
              >
                <span className={`grid size-10 shrink-0 place-items-center rounded-full ${category.badge}`}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{title(rule)}</span>
                  <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                    Her ayın {Number(rule.startDate.slice(8))}. günü
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  {formatTL(rule.amount)}
                </span>
                <ChevronRight className="size-[18px] shrink-0 text-zinc-400" />
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => setEditing("yeni")}
            className="flex min-h-12 w-full items-center gap-2 px-4 text-sm font-semibold text-marka-600 dark:text-marka-400"
          >
            <Plus className="size-[18px]" />
            {TEXT[type].add}
          </button>
        </li>
      </ul>

      {editing && (
        <RuleSheet
          type={type}
          rule={editing === "yeni" ? null : editing}
          today={today}
          onClose={close}
        />
      )}
    </section>
  );
}
