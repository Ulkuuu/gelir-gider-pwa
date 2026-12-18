"use client";

import { useEffect, useRef, useState } from "react";
import { CreditCard, Repeat, X } from "lucide-react";
import { DatePicker } from "./DatePicker";
import { colorOf, useCards } from "@/lib/cards";
import { CATEGORIES } from "@/lib/categories";
import { formatTL, parseAmount, sanitizeAmountInput, todayISO } from "@/lib/format";
import { favoriteCategories } from "@/lib/onboarding";
import { addRecurringRule, addTransaction } from "@/lib/store";
import type { CategoryId, TransactionType } from "@/lib/types";

const LAST_CARD_KEY = "gelir-gider-son-kart";

export function AddTransactionSheet({
  initialType = "gider",
  onClose,
  onSaved,
}: {
  initialType?: TransactionType;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [date, setDate] = useState(todayISO);
  const [description, setDescription] = useState("");
  const [repeat, setRepeat] = useState(false);
  const [saving, setSaving] = useState(false);
  const [favorites, setFavorites] = useState<CategoryId[]>([]);
  const cards = useCards();
  // Seçilen kart hatırlanır; kart silinmişse seçim yok sayılır.
  const [chosenCard, setChosenCard] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_CARD_KEY) || null;
    } catch {
      return null;
    }
  });
  const cardId = cards?.some((c) => c.id === chosenCard) ? chosenCard : null;
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void favoriteCategories().then(setFavorites);
  }, []);

  useEffect(() => {
    amountRef.current?.focus({ preventScroll: true });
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

  const kurus = parseAmount(amount);
  const canSave = kurus !== null && category !== null && !saving;

  function changeType(next: TransactionType) {
    if (next === type) return;
    setType(next);
    setCategory(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (kurus === null || category === null || saving) return;
    setSaving(true);
    const fields = { type, amount: kurus, category, description: description.trim() };
    if (!(await addTransaction({ ...fields, date, cardId }))) {
      setSaving(false);
      return;
    }
    try {
      if (cardId) localStorage.setItem(LAST_CARD_KEY, cardId);
      else localStorage.removeItem(LAST_CARD_KEY);
    } catch {
      // Seçimi hatırlayamamak işlemi etkilemez.
    }
    // Kural kaydedilemezse depo kullanıcıyı uyarır; işlem zaten eklendiği için pencere kapanır.
    if (!repeat || (await addRecurringRule({ ...fields, startDate: date }))) onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 animate-fade-in bg-black/40" onClick={onClose} />
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ekle-baslik"
        className="relative flex max-h-[92dvh] w-full max-w-md animate-sheet-up flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-zinc-900"
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div className="flex items-center justify-between px-5 pt-2 pb-3">
          <h2 id="ekle-baslik" className="text-lg font-semibold">
            Yeni işlem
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

        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pb-4">
          <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
            {(["gider", "gelir"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={type === t}
                onClick={() => changeType(t)}
                className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
                  type === t
                    ? t === "gider"
                      ? "bg-white text-red-600 shadow-sm dark:bg-zinc-700 dark:text-red-400"
                      : "bg-white text-emerald-600 shadow-sm dark:bg-zinc-700 dark:text-emerald-400"
                    : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {t === "gider" ? "Gider" : "Gelir"}
              </button>
            ))}
          </div>

          <label className="block text-center">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Tutar</span>
            <span className="mt-1 flex items-center justify-center gap-1">
              <span className="text-4xl font-semibold text-zinc-400">₺</span>
              <input
                ref={amountRef}
                value={amount}
                onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
                inputMode="decimal"
                enterKeyHint="done"
                autoComplete="off"
                placeholder="0,00"
                style={{ width: `${Math.max(amount.length, 4) + 0.5}ch` }}
                className="max-w-full bg-transparent text-5xl font-bold tracking-tight tabular-nums outline-none placeholder:text-zinc-300 dark:placeholder:text-zinc-700"
              />
            </span>
            <span className="mt-1 block h-5 text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
              {kurus !== null ? formatTL(kurus) : ""}
            </span>
          </label>

          <fieldset>
            <legend className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Kategori
            </legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.filter((c) => c.type === type)
                .sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)))
                .map((c) => {
                const Icon = c.icon;
                const active = category === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(c.id)}
                    className={`flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${
                      active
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

          {cards && cards.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Hangi kart?
              </legend>
              <div className="flex flex-wrap gap-2">
                {[null, ...cards].map((c) => {
                  const active = (c?.id ?? null) === cardId;
                  return (
                    <button
                      key={c?.id ?? "kartsiz"}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setChosenCard(c?.id ?? null)}
                      className={`flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${
                        active
                          ? "bg-marka-600 text-white"
                          : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                      }`}
                    >
                      {c ? (
                        <span className={`size-2.5 rounded-full ${colorOf(c.color).dot} ring-1 ring-white/60`} />
                      ) : (
                        <CreditCard className="size-[18px]" />
                      )}
                      {c ? c.name : "Kartsız / nakit"}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div>
            <p className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">Tarih</p>
            <DatePicker value={date} onChange={setDate} />
          </div>

          <label className="block">
            <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Açıklama (isteğe bağlı)
            </span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={120}
              placeholder={type === "gider" ? "Örn. haftalık alışveriş" : "Örn. aralık maaşı"}
              className="h-12 w-full rounded-xl bg-zinc-100 px-4 text-base outline-none focus:ring-2 focus:ring-marka-600 dark:bg-zinc-800"
            />
          </label>

          <button
            type="button"
            role="switch"
            aria-checked={repeat}
            onClick={() => setRepeat(!repeat)}
            className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-zinc-100 px-4 py-2 text-left dark:bg-zinc-800"
          >
            <Repeat className="size-5 shrink-0 text-zinc-500 dark:text-zinc-400" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Her ay tekrarla</span>
              <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                {!repeat
                  ? "Kira, abonelik, burs, maaş gibi"
                  : Number(date.slice(8)) > 28
                    ? `Her ayın ${Number(date.slice(8))}. günü (kısa aylarda son gün) onayına gelir`
                    : `Her ayın ${Number(date.slice(8))}. günü onayına gelir`}
              </span>
            </span>
            <span
              aria-hidden
              className={`relative h-8 w-[52px] shrink-0 rounded-full transition-colors ${
                repeat ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-600"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 size-7 rounded-full bg-white shadow transition-transform ${
                  repeat ? "translate-x-5" : ""
                }`}
              />
            </span>
          </button>
        </div>

        <div className="border-t border-zinc-100 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-zinc-800">
          <button
            type="submit"
            disabled={!canSave}
            className="h-13 w-full rounded-2xl bg-marka-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600"
          >
            {saving
              ? "Kaydediliyor…"
              : kurus === null
                ? "Tutar gir"
                : category === null
                  ? "Kategori seç"
                  : "Kaydet"}
          </button>
        </div>
      </form>
    </div>
  );
}
