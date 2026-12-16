"use client";

import { useCallback, useEffect, useState } from "react";
import { PartyPopper, PiggyBank, Plus, Trash2, X } from "lucide-react";
import { useToast } from "@/components/AppShell";
import { formatTL, parseAmount, sanitizeAmountInput } from "@/lib/format";
import { addDeposit, addSavingsGoal, removeDeposit, removeSavingsGoal } from "@/lib/store";
import type { SavingsGoal } from "@/lib/types";

const inputClass =
  "h-12 w-full rounded-xl bg-zinc-100 px-4 text-base outline-none focus:ring-2 focus:ring-violet-600 dark:bg-zinc-800";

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
            className="h-13 w-full rounded-2xl bg-violet-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600"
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
    <section aria-labelledby="kumbara-baslik" className="mt-6">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <h2 id="kumbara-baslik" className="text-lg font-semibold">
            Birikim Hedefleri
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Bir şey için biriktirdiğin para. Bakiyenden düşmez.
          </p>
        </div>
        {goals.length > 0 && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex h-11 shrink-0 items-center gap-1 text-sm font-medium text-violet-600 dark:text-violet-400"
          >
            <Plus className="size-[18px]" />
            Yeni hedef
          </button>
        )}
      </div>

      {goals.length > 0 ? (
        <ul className="space-y-3">
          {goals.map((goal) => {
            const total = goal.deposits.reduce((s, d) => s + d.amount, 0);
            const saved = goal.monthly
              ? goal.deposits
                  .filter((d) => d.date.slice(0, 7) === today.slice(0, 7))
                  .reduce((s, d) => s + d.amount, 0)
              : total;
            // Aşağı yuvarla: hedefe 1 kuruş kala %100 görünmesin.
            const percent = Math.floor((saved * 100) / goal.target);
            const done = saved >= goal.target;
            return (
              <li
                key={goal.id}
                data-goal={goal.name}
                className="rounded-3xl bg-white p-4 shadow-sm dark:bg-zinc-900"
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                    {done ? <PartyPopper className="size-5" /> : <PiggyBank className="size-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{goal.name}</p>
                    <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                      {goal.monthly ? "Aylık hedef" : "Hedef"}: {formatTL(goal.target)}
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
                      done ? "bg-emerald-500" : "bg-violet-600"
                    }`}
                    style={{ width: `${Math.min((saved * 100) / goal.target, 100)}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="min-w-0 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                    <span className="block">
                      {goal.monthly && "Bu ay "}
                      {formatTL(saved)} birikti
                    </span>
                    <span className="block">
                      {done
                        ? goal.monthly
                          ? "Bu ayki hedefe ulaştın"
                          : "Hedefe ulaştın"
                        : `${formatTL(goal.target - saved)} kaldı`}
                    </span>
                    {goal.monthly && total > saved && (
                      <span className="block">Toplam {formatTL(total)}</span>
                    )}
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
        <div className="rounded-3xl bg-white p-6 text-center shadow-sm dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Tatil, yeni telefon, acil durum fonu… Bir hedef koy ve ne kadar yaklaştığını gör.
          </p>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-semibold text-white"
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
