"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useToast } from "@/components/AppShell";
import { CATEGORIES } from "@/lib/categories";
import { parseAmount, sanitizeAmountInput } from "@/lib/format";
import { saveBudgetLimits } from "@/lib/store";
import type { BudgetLimit, CategoryId } from "@/lib/types";

/** 125050 (kuruş) -> "1250,50" (giriş kutusunda düzenlenebilir biçim) */
function toInputValue(kurus: number): string {
  const whole = Math.floor(kurus / 100);
  const frac = kurus % 100;
  return frac === 0 ? String(whole) : `${whole},${String(frac).padStart(2, "0")}`;
}

export function BudgetSheet({ limits, onClose }: { limits: BudgetLimit[]; onClose: () => void }) {
  const showToast = useToast();
  const [saving, setSaving] = useState(false);
  const [values, setValues] = useState<Partial<Record<CategoryId, string>>>(() =>
    Object.fromEntries(limits.map((l) => [l.category, toInputValue(l.limit)])),
  );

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

  const fields = CATEGORIES.filter((c) => c.type === "gider").map((category) => {
    const text = values[category.id] ?? "";
    const limit = parseAmount(text);
    return { category, text, limit, invalid: text !== "" && limit === null };
  });
  const hasError = fields.some((f) => f.invalid);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (hasError || saving) return;
    setSaving(true);
    const next = fields.flatMap((f) =>
      f.limit === null ? [] : [{ category: f.category.id, limit: f.limit }],
    );
    if (!(await saveBudgetLimits(next))) {
      setSaving(false);
      return;
    }
    showToast({ message: "Bütçe limitleri kaydedildi" });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 animate-fade-in bg-black/40" onClick={onClose} />
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="butce-modal-baslik"
        className="relative flex max-h-[92dvh] w-full max-w-md animate-sheet-up flex-col rounded-t-[2rem] bg-white shadow-2xl dark:bg-zinc-900"
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div className="flex items-center justify-between px-5 pt-2 pb-1">
          <h2 id="butce-modal-baslik" className="text-lg font-semibold">
            Aylık limitler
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
        <p className="px-5 pb-3 text-xs text-zinc-500 dark:text-zinc-400">
          Limitler her ay için geçerlidir. Limit istemediğin kategoriyi boş bırak.
        </p>

        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 pb-4">
          {fields.map(({ category, text, invalid }) => {
            const Icon = category.icon;
            return (
              <div key={category.id}>
                <label className="flex items-center gap-3">
                  <span
                    className={`grid size-11 shrink-0 place-items-center rounded-xl ${category.badge}`}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="w-24 shrink-0 text-sm font-medium">{category.label}</span>
                  <span className="relative flex min-w-0 flex-1 items-center">
                    <span className="pointer-events-none absolute left-3 text-zinc-400">₺</span>
                    <input
                      value={text}
                      onChange={(e) =>
                        setValues({ ...values, [category.id]: sanitizeAmountInput(e.target.value) })
                      }
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="Limit yok"
                      aria-label={`${category.label} aylık limiti`}
                      aria-invalid={invalid}
                      className={`h-12 w-full min-w-0 rounded-xl bg-zinc-100 pl-8 pr-3 text-right text-base tabular-nums outline-none focus:ring-2 dark:bg-zinc-800 ${
                        invalid ? "ring-2 ring-red-500" : "focus:ring-marka-600"
                      }`}
                    />
                  </span>
                </label>
                {invalid && (
                  <p className="mt-1 text-right text-xs text-red-600 dark:text-red-400">
                    0’dan büyük bir tutar gir ya da boş bırak.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="border-t border-zinc-100 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-zinc-800">
          <button
            type="submit"
            disabled={hasError || saving}
            className="h-14 w-full rounded-full bg-marka-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600"
          >
            Kaydet
          </button>
        </div>
      </form>
    </div>
  );
}
