"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { useToast } from "@/components/AppShell";
import { DatePicker } from "@/components/DatePicker";
import { splitEqually } from "@/lib/debts";
import { formatTL, parseAmount, sanitizeAmountInput, todayISO } from "@/lib/format";
import { addSharedExpense } from "@/lib/groups";
import type { GroupDetail } from "@/lib/types";

const inputClass =
  "h-12 w-full rounded-xl bg-zinc-100 px-4 text-base outline-none focus:ring-2 focus:ring-violet-600 dark:bg-zinc-800";
const labelClass = "mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400";

type Mode = "esit" | "ozel";

export function ExpenseSheet({
  group,
  userId,
  nameOf,
  onClose,
}: {
  group: GroupDetail;
  userId: string;
  nameOf: (id: string) => string;
  onClose: () => void;
}) {
  const showToast = useToast();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(userId);
  const [date, setDate] = useState(todayISO);
  const [mode, setMode] = useState<Mode>("esit");
  const [included, setIncluded] = useState<string[]>(() => group.members.map((m) => m.id));
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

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

  const total = parseAmount(amount);

  // Kaydedilecek paylar ve (varsa) kaydetmeye engel olan durum
  let splits: { user_id: string; amount: number }[] = [];
  let problem = "";
  if (description.trim() === "") problem = "Açıklama yaz";
  else if (total === null) problem = "Tutar gir";
  else if (mode === "esit") {
    if (included.length === 0) problem = "En az bir kişi seç";
    else if (total < included.length) problem = "Tutar bu kadar kişiye bölünemez";
    else splits = splitEqually(total, included);
  } else {
    splits = group.members.flatMap((m) => {
      const kurus = parseAmount(custom[m.id] ?? "");
      return kurus === null ? [] : [{ user_id: m.id, amount: kurus }];
    });
    const assigned = splits.reduce((s, x) => s + x.amount, 0);
    if (assigned < total) problem = `${formatTL(total - assigned)} daha dağıt`;
    else if (assigned > total) problem = `Paylar ${formatTL(assigned - total)} fazla`;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (problem || saving || total === null) return;
    setSaving(true);
    const ok = await addSharedExpense(group.id, {
      description: description.trim(),
      amount: total,
      paidBy,
      date,
      splits,
    });
    if (!ok) {
      setSaving(false);
      return;
    }
    showToast({ message: "Harcama eklendi" });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 animate-fade-in bg-black/40" onClick={onClose} />
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ortak-baslik"
        className="relative flex max-h-[92dvh] w-full max-w-md animate-sheet-up flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-zinc-900"
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div className="flex items-center justify-between px-5 pt-2 pb-3">
          <h2 id="ortak-baslik" className="text-lg font-semibold">
            Ortak harcama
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
          <label className="block">
            <span className={labelClass}>Açıklama</span>
            <input
              className={inputClass}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Örn. Akşam yemeği"
              maxLength={120}
              autoFocus
            />
          </label>

          <label className="block">
            <span className={labelClass}>Tutar (₺)</span>
            <input
              className={`${inputClass} text-2xl font-semibold tabular-nums`}
              value={amount}
              onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              aria-label="Tutar"
            />
          </label>

          <label className="block">
            <span className={labelClass}>Kim ödedi?</span>
            <select
              className={inputClass}
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              aria-label="Ödeyen"
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {nameOf(m.id)}
                </option>
              ))}
            </select>
          </label>

          <fieldset>
            <legend className={labelClass}>Nasıl bölünsün?</legend>
            <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
              {(["esit", "ozel"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
                    mode === m
                      ? "bg-white shadow-sm dark:bg-zinc-700"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {m === "esit" ? "Eşit" : "Özel tutarlar"}
                </button>
              ))}
            </div>

            <ul className="mt-2 space-y-2">
              {group.members.map((member) => {
                const checked = included.includes(member.id);
                const share = splits.find((s) => s.user_id === member.id);
                return (
                  <li key={member.id}>
                    {mode === "esit" ? (
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() =>
                          setIncluded(
                            checked
                              ? included.filter((id) => id !== member.id)
                              : group.members
                                  .map((m) => m.id)
                                  .filter((id) => id === member.id || included.includes(id)),
                          )
                        }
                        className="flex min-h-12 w-full items-center gap-3 rounded-xl bg-zinc-100 px-3 text-left text-sm dark:bg-zinc-800"
                      >
                        <span
                          className={`grid size-6 shrink-0 place-items-center rounded-lg ${
                            checked
                              ? "bg-violet-600 text-white"
                              : "bg-white ring-1 ring-zinc-300 dark:bg-zinc-900 dark:ring-zinc-600"
                          }`}
                        >
                          {checked && <Check className="size-4" />}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">{nameOf(member.id)}</span>
                        <span className="shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400">
                          {share ? formatTL(share.amount) : ""}
                        </span>
                      </button>
                    ) : (
                      <label className="flex items-center gap-3">
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">
                          {nameOf(member.id)}
                        </span>
                        <input
                          className={`${inputClass} !w-36 text-right tabular-nums`}
                          value={custom[member.id] ?? ""}
                          onChange={(e) =>
                            setCustom({ ...custom, [member.id]: sanitizeAmountInput(e.target.value) })
                          }
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="₺0,00"
                          aria-label={`${nameOf(member.id)} payı`}
                        />
                      </label>
                    )}
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <div>
            <p className={labelClass}>Tarih</p>
            <DatePicker value={date} onChange={setDate} />
          </div>
        </div>

        <div className="border-t border-zinc-100 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-zinc-800">
          <button
            type="submit"
            disabled={problem !== "" || saving}
            className="h-13 w-full rounded-2xl bg-violet-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600"
          >
            {saving ? "Kaydediliyor…" : problem || "Kaydet"}
          </button>
        </div>
      </form>
    </div>
  );
}
