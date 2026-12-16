"use client";

import { useCallback, useEffect, useState } from "react";
import { PartyPopper, PiggyBank, Plus, Trash2, X } from "lucide-react";
import { useToast } from "@/components/AppShell";
import { formatTL, parseAmount, sanitizeAmountInput } from "@/lib/format";
import { addDeposit, addSavingsGoal, removeDeposit, removeSavingsGoal } from "@/lib/store";
import type { SavingsGoal } from "@/lib/types";

const inputClass =
  "h-12 w-full rounded-xl bg-zinc-100 px-4 text-base outline-none focus:ring-2 focus:ring-marka-600 dark:bg-zinc-800";

function Sheet({
  title,
  submitLabel,
  disabled,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  submitLabel: string;
  disabled: boolean;
  onSubmit: () => Promise<void>;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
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
        onSubmit={async (e) => {
          e.preventDefault();
          if (disabled || busy) return;
          setBusy(true);
          try {
            await onSubmit();
          } finally {
            setBusy(false);
          }
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hedef-modal-baslik"
        className="relative flex max-h-[92dvh] w-full max-w-md animate-sheet-up flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-zinc-900"
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div className="flex items-center justify-between px-5 pt-2 pb-3">
          <h2 id="hedef-modal-baslik" className="min-w-0 truncate text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-100 dark:bg-zinc-800"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-4">
          {children}
        </div>
        <div className="border-t border-zinc-100 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-zinc-800">
          <button
            type="submit"
            disabled={disabled || busy}
            className="h-13 w-full rounded-2xl bg-marka-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

function NewGoalSheet({ onClose }: { onClose: () => void }) {
  const showToast = useToast();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const target = parseAmount(amount);

  return (
    <Sheet
      title="Yeni birikim hedefi"
      submitLabel="Hedefi oluştur"
      disabled={name.trim() === "" || target === null}
      onClose={onClose}
      onSubmit={async () => {
        if (target === null || !(await addSavingsGoal(name.trim(), target))) return;
        showToast({ message: "Hedef oluşturuldu" });
        onClose();
      }}
    >
      <label className="block">
        <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Hedefin adı
        </span>
        <input
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Örn. Tatil Fonu"
          maxLength={60}
          autoFocus
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Hedef tutar (₺)
        </span>
        <input
          className={`${inputClass} tabular-nums`}
          value={amount}
          onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
          inputMode="decimal"
          autoComplete="off"
          placeholder="Örn. 15000"
        />
        <span className="mt-1 block h-5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
          {target !== null ? formatTL(target) : ""}
        </span>
      </label>
    </Sheet>
  );
}

function DepositSheet({
  goal,
  today,
  onClose,
}: {
  goal: SavingsGoal;
  today: string;
  onClose: () => void;
}) {
  const showToast = useToast();
  const [amount, setAmount] = useState("");
  const kurus = parseAmount(amount);

  return (
    <Sheet
      title={`${goal.name}: para ekle`}
      submitLabel="Kumbaraya ekle"
      disabled={kurus === null}
      onClose={onClose}
      onSubmit={async () => {
        if (kurus === null) return;
        const id = await addDeposit(goal.id, kurus, today);
        if (id === null) return;
        showToast({
          message: `${formatTL(kurus)} eklendi`,
          action: { label: "Geri al", run: () => void removeDeposit(id) },
        });
        onClose();
      }}
    >
      <label className="block">
        <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Tutar (₺)
        </span>
        <input
          className={`${inputClass} tabular-nums`}
          value={amount}
          onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          autoFocus
        />
        <span className="mt-1 block h-5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
          {kurus !== null ? formatTL(kurus) : ""}
        </span>
      </label>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Kumbara ayrı takip edilir; buraya eklediğin para gider sayılmaz ve Toplam Bakiye’ni
        değiştirmez.
      </p>
    </Sheet>
  );
}

/** Aylık hedef: bu ay birikenin hedefe oranını büyük bir pasta grafiğiyle gösterir. */
function MonthlyGoalCard({
  goal,
  today,
  onDeposit,
  onRemove,
}: {
  goal: SavingsGoal;
  today: string;
  onDeposit: () => void;
  onRemove: () => void;
}) {
  const total = goal.deposits.reduce((s, d) => s + d.amount, 0);
  const saved = goal.deposits
    .filter((d) => d.date.slice(0, 7) === today.slice(0, 7))
    .reduce((s, d) => s + d.amount, 0);
  // Aşağı yuvarla: hedefe 1 kuruş kala %100 görünmesin.
  const percent = Math.floor((saved * 100) / goal.target);
  const done = saved >= goal.target;
  const slice = Math.min((saved * 100) / goal.target, 100);

  return (
    <li data-goal={goal.name} className="rounded-2xl bg-white p-4 dark:bg-zinc-900">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium">{goal.name}</p>
          <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
            Aylık hedef: {formatTL(goal.target)}
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${goal.name} hedefini sil`}
          className="-mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-zinc-400 transition-colors hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400"
        >
          <Trash2 className="size-[18px]" />
        </button>
      </div>

      <div
        role="progressbar"
        aria-label={`${goal.name} ilerlemesi`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percent, 100)}
        aria-valuetext={`%${percent}`}
        className={`relative mx-auto mt-1 size-36 rounded-full [--bos:var(--color-zinc-100)] dark:[--bos:var(--color-zinc-800)] ${
          done ? "[--dolu:#10b981]" : "[--dolu:var(--color-marka-500)]"
        }`}
        style={{ background: `conic-gradient(var(--dolu) ${slice}%, var(--bos) 0)` }}
      >
        <div className="absolute inset-[11%] flex flex-col items-center justify-center rounded-full bg-white dark:bg-zinc-900">
          {done && <PartyPopper className="size-4 text-emerald-600 dark:text-emerald-400" />}
          <span className="text-2xl font-semibold tracking-tight tabular-nums">%{percent}</span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">bu ay</span>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="min-w-0 rounded-xl bg-zinc-50 p-2 dark:bg-zinc-800/60">
          <dt className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className={`size-2.5 rounded-full ${done ? "bg-emerald-500" : "bg-marka-600"}`} />
            Biriken
          </dt>
          <dd className="mt-0.5 break-words text-sm font-semibold tabular-nums">{formatTL(saved)}</dd>
        </div>
        <div className="min-w-0 rounded-xl bg-zinc-50 p-2 dark:bg-zinc-800/60">
          <dt className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="size-2.5 rounded-full bg-zinc-200 dark:bg-zinc-700" />
            Kalan
          </dt>
          <dd className="mt-0.5 break-words text-sm font-semibold tabular-nums">
            {formatTL(Math.max(goal.target - saved, 0))}
          </dd>
        </div>
      </dl>
      {total > saved && (
        <p className="mt-2 text-center text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
          Bütün aylarda toplam {formatTL(total)}
        </p>
      )}

      <button
        type="button"
        onClick={onDeposit}
        className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-marka-600 text-sm font-semibold text-white transition active:scale-[0.99]"
      >
        <Plus className="size-[18px]" />
        Para ekle
      </button>
    </li>
  );
}

export function SavingsGoals({ goals, today }: { goals: SavingsGoal[]; today: string }) {
  const showToast = useToast();
  const [creating, setCreating] = useState(false);
  const [depositTo, setDepositTo] = useState<string | null>(null);
  const close = useCallback(() => {
    setCreating(false);
    setDepositTo(null);
  }, []);
  const depositGoal = goals.find((g) => g.id === depositTo);

  async function remove(goal: SavingsGoal) {
    if (!window.confirm(`“${goal.name}” hedefi ve içindeki birikim kayıtları silinsin mi?`)) return;
    if (await removeSavingsGoal(goal.id)) showToast({ message: "Hedef silindi" });
  }

  return (
    <section aria-labelledby="kumbara-baslik" className="mt-5">
      <div className="flex min-h-11 items-center justify-between gap-2 px-1">
        <h2 id="kumbara-baslik" className="min-w-0 text-[17px] font-semibold">
          Birikim
        </h2>
        {goals.length > 0 && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex h-11 shrink-0 items-center gap-1 text-sm font-medium text-marka-600 dark:text-marka-400"
          >
            <Plus className="size-[18px]" />
            Yeni hedef
          </button>
        )}
      </div>

      {goals.length > 0 ? (
        <ul className="space-y-3">
          {goals.map((goal) => {
            if (goal.monthly)
              return (
                <MonthlyGoalCard
                  key={goal.id}
                  goal={goal}
                  today={today}
                  onDeposit={() => setDepositTo(goal.id)}
                  onRemove={() => remove(goal)}
                />
              );
            const saved = goal.deposits.reduce((s, d) => s + d.amount, 0);
            // Aşağı yuvarla: hedefe 1 kuruş kala %100 görünmesin.
            const percent = Math.floor((saved * 100) / goal.target);
            const done = saved >= goal.target;
            return (
              <li
                key={goal.id}
                data-goal={goal.name}
                className="rounded-2xl bg-white p-4 dark:bg-zinc-900"
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-marka-100 text-marka-700 dark:bg-marka-500/15 dark:text-marka-300">
                    {done ? <PartyPopper className="size-5" /> : <PiggyBank className="size-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{goal.name}</p>
                    <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                      Hedef: {formatTL(goal.target)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-lg font-semibold tabular-nums ${
                      done ? "text-emerald-600 dark:text-emerald-400" : ""
                    }`}
                  >
                    %{percent}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(goal)}
                    aria-label={`${goal.name} hedefini sil`}
                    className="-mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-zinc-400 transition-colors hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400"
                  >
                    <Trash2 className="size-[18px]" />
                  </button>
                </div>

                <div
                  role="progressbar"
                  aria-label={`${goal.name} ilerlemesi`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(percent, 100)}
                  aria-valuetext={`%${percent}`}
                  className="mt-3 h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      done ? "bg-emerald-500" : "bg-marka-600"
                    }`}
                    style={{ width: `${Math.min((saved * 100) / goal.target, 100)}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="min-w-0 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                    <span className="block">{formatTL(saved)} birikti</span>
                    <span className="block">
                      {done ? "Hedefe ulaştın" : `${formatTL(goal.target - saved)} kaldı`}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setDepositTo(goal.id)}
                    className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-zinc-100 px-4 text-sm font-semibold dark:bg-zinc-800"
                  >
                    <Plus className="size-[18px]" />
                    Para ekle
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl bg-white p-5 text-center dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Tatil, telefon… Bir hedef koy.
          </p>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-marka-600 text-sm font-semibold text-white"
          >
            <PiggyBank className="size-5" />
            Hedef oluştur
          </button>
        </div>
      )}

      {creating && <NewGoalSheet onClose={close} />}
      {depositGoal && <DepositSheet goal={depositGoal} today={today} onClose={close} />}
    </section>
  );
}
