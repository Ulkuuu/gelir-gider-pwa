"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { sanitizeAmountInput } from "@/lib/format";

/** Alttan açılan form penceresi (işlem ekleme penceresiyle aynı görünüm). */
export function Sheet({
  title,
  submitLabel,
  canSubmit,
  saving,
  onClose,
  onSubmit,
  children,
}: {
  title: string;
  submitLabel: string;
  canSubmit: boolean;
  saving: boolean;
  onClose: () => void;
  onSubmit: () => void;
  children: React.ReactNode;
}) {
  const titleId = useId();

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

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 animate-fade-in bg-black/40" onClick={onClose} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSubmit && !saving) onSubmit();
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[92dvh] w-full max-w-md animate-sheet-up flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-zinc-900"
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div className="flex items-center justify-between px-5 pt-2 pb-3">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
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
          {children}
        </div>
        <div className="border-t border-zinc-100 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-zinc-800">
          <button
            type="submit"
            disabled={!canSubmit || saving}
            className="h-13 w-full rounded-2xl bg-marka-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600"
          >
            {saving ? "Kaydediliyor…" : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

const inputClass =
  "h-12 w-full rounded-xl bg-zinc-100 px-4 text-base outline-none focus:ring-2 focus:ring-marka-600 dark:bg-zinc-800";

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        className={inputClass}
      />
    </label>
  );
}

export function MoneyField({
  label,
  value,
  onChange,
  hint,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
      <span className="flex items-center gap-2 rounded-xl bg-zinc-100 px-4 focus-within:ring-2 focus-within:ring-marka-600 dark:bg-zinc-800">
        <span className="text-lg font-semibold text-zinc-400">₺</span>
        <input
          ref={ref}
          value={value}
          onChange={(e) => onChange(sanitizeAmountInput(e.target.value))}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          placeholder="0,00"
          className="h-12 min-w-0 flex-1 bg-transparent text-lg font-semibold tabular-nums outline-none placeholder:text-zinc-300 dark:placeholder:text-zinc-600"
        />
      </span>
      {hint && <span className="mt-1.5 block text-xs text-zinc-500 dark:text-zinc-400">{hint}</span>}
    </label>
  );
}

export function DaySelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  return (
    <label className="block min-w-0 flex-1">
      <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        className={inputClass}
      >
        <option value="">Seçme</option>
        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>
            Ayın {d}. günü
          </option>
        ))}
      </select>
    </label>
  );
}
