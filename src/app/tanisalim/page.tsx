"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bus,
  Check,
  CreditCard,
  Home,
  Lightbulb,
  PiggyBank,
  Smartphone,
  Tv,
  type LucideIcon,
} from "lucide-react";
import KumbaraSplash from "@/components/KumbaraSplash";
import { CATEGORIES } from "@/lib/categories";
import { formatTL, parseAmount, sanitizeAmountInput } from "@/lib/format";
import { finishOnboarding, type Answers, type MonthlyItem } from "@/lib/onboarding";
import type { CategoryId } from "@/lib/types";

const INCOME_TYPES = ["Maaş", "Burs", "Harçlık", "Gelirim yok"] as const;
type IncomeType = (typeof INCOME_TYPES)[number];

const FIXED: { id: string; label: string; icon: LucideIcon; category: CategoryId }[] = [
  { id: "kira", label: "Kira", icon: Home, category: "faturalar" },
  { id: "faturalar", label: "Elektrik, su, doğalgaz", icon: Lightbulb, category: "faturalar" },
  { id: "telefon", label: "Telefon ve internet", icon: Smartphone, category: "faturalar" },
  { id: "abonelik", label: "Abonelikler", icon: Tv, category: "eglence" },
  { id: "ulasim", label: "Ulaşım kartı", icon: Bus, category: "ulasim" },
  { id: "taksit", label: "Kredi ya da taksit", icon: CreditCard, category: "faturalar" },
];

const SAVINGS = [100000, 250000, 500000, 1000000];

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

const inputClass =
  "h-12 w-full rounded-xl bg-zinc-100 px-4 text-base tabular-nums outline-none focus:ring-2 focus:ring-violet-600 dark:bg-zinc-800";
const choiceClass = (active: boolean) =>
  `flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left text-[15px] font-medium shadow-sm transition active:scale-[0.99] ${
    active ? "bg-violet-600 text-white" : "bg-white dark:bg-zinc-900"
  }`;

function AmountAndDay({
  name,
  amount,
  day,
  onAmount,
  onDay,
  dayLabel,
}: {
  name: string;
  amount: string;
  day: number;
  onAmount: (value: string) => void;
  onDay: (value: number) => void;
  dayLabel: string;
}) {
  return (
    <div className="grid grid-cols-[1.4fr_1fr] gap-2">
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Ayda kaç ₺?
        </span>
        <input
          className={inputClass}
          value={amount}
          onChange={(e) => onAmount(sanitizeAmountInput(e.target.value))}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          aria-label={`${name} tutarı`}
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {dayLabel}
        </span>
        <select
          className={inputClass}
          value={day}
          onChange={(e) => onDay(Number(e.target.value))}
          aria-label={`${name} günü`}
        >
          {DAYS.map((d) => (
            <option key={d} value={d}>
              {d}. gün
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

const STEPS = [
  { emoji: "💰", title: "Aylık gelirin ne?", text: "Yaklaşık yazman yeterli." },
  { emoji: "🏠", title: "Sabit giderlerin neler?", text: "Sende olanlara dokun. Hiçbiri yoksa en alttakini seç." },
  { emoji: "🛍️", title: "En çok neye para harcarsın?", text: "Birden fazla seçebilirsin. Bunlar “Ekle” derken en başta çıkar." },
  { emoji: "🐷", title: "Ayda ne kadar biriktirmek istersin?", text: "Seçersen sana bir yıllık birikim hedefi açarım." },
];

export default function TanisalimPage() {
  const router = useRouter();
  const [splash, setSplash] = useState(true);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [incomeType, setIncomeType] = useState<IncomeType | null>(null);
  const [income, setIncome] = useState({ amount: "", day: 1 });
  const [fixed, setFixed] = useState<Record<string, { amount: string; day: number }>>({});
  const [noFixed, setNoFixed] = useState(false);
  const [favorites, setFavorites] = useState<CategoryId[]>([]);
  const [saving, setSaving] = useState<number | "yok" | null>(null);

  const canContinue = [
    incomeType === "Gelirim yok" || (incomeType !== null && parseAmount(income.amount) !== null),
    noFixed ||
      (Object.keys(fixed).length > 0 &&
        Object.values(fixed).every((f) => parseAmount(f.amount) !== null)),
    favorites.length > 0,
    saving !== null,
  ][step];

  function answers(): Answers {
    const items: MonthlyItem[] = [];
    const incomeAmount = parseAmount(income.amount);
    if (incomeType && incomeType !== "Gelirim yok" && incomeAmount !== null) {
      items.push({
        key: "tanisma:gelir",
        type: "gelir",
        category: incomeType === "Harçlık" ? "ek-gelir" : "maas-burs",
        description: incomeType,
        amount: incomeAmount,
        day: income.day,
      });
    }
    for (const option of FIXED) {
      const value = fixed[option.id];
      const amount = value ? parseAmount(value.amount) : null;
      if (!value || amount === null) continue;
      items.push({
        key: `tanisma:${option.id}`,
        type: "gider",
        category: option.category,
        description: option.label,
        amount,
        day: value.day,
      });
    }
    return { items, favorites, monthlySaving: typeof saving === "number" ? saving : null };
  }

  async function finish(result: Answers) {
    if (busy) return;
    setBusy(true);
    if (await finishOnboarding(result)) router.replace("/");
    else setBusy(false);
  }

  function next() {
    if (!canContinue || busy) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      window.scrollTo(0, 0);
    } else {
      void finish(answers());
    }
  }

  function toggleFixed(id: string) {
    setNoFixed(false);
    setFixed((current) => {
      if (!(id in current)) return { ...current, [id]: { amount: "", day: 1 } };
      const rest = { ...current };
      delete rest[id];
      return rest;
    });
  }

  if (splash) return <KumbaraSplash onStart={() => setSplash(false)} />;

  const { emoji, title, text } = STEPS[step];

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col pb-[env(safe-area-inset-bottom)]">
      <div className="flex h-11 items-center justify-between">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            disabled={busy}
            aria-label="Önceki soru"
            className="grid size-11 place-items-center rounded-full bg-white shadow-sm dark:bg-zinc-900"
          >
            <ArrowLeft className="size-5" />
          </button>
        ) : (
          <span className="size-11" />
        )}
        <div className="flex gap-2" aria-label={`Soru ${step + 1} / ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <span
              key={s.title}
              className={`h-2 rounded-full transition-all ${
                i === step ? "w-7 bg-violet-600" : i < step ? "w-2 bg-violet-400" : "w-2 bg-zinc-200 dark:bg-zinc-800"
              }`}
            />
          ))}
        </div>
        <span className="size-11" />
      </div>

      <div className="mt-4 rounded-3xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-500 p-6 text-center text-white shadow-lg shadow-fuchsia-600/25">
        <div className="text-5xl" aria-hidden>
          {emoji}
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1.5 text-sm text-white/90">{text}</p>
      </div>

      <div className="mt-5 flex-1 space-y-3">
        {step === 0 && (
          <>
            {INCOME_TYPES.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={incomeType === option}
                onClick={() => setIncomeType(option)}
                className={choiceClass(incomeType === option)}
              >
                <span className="flex-1">{option}</span>
                {incomeType === option && <Check className="size-5" />}
              </button>
            ))}
            {incomeType !== null && incomeType !== "Gelirim yok" && (
              <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-zinc-900">
                <AmountAndDay
                  name={incomeType}
                  amount={income.amount}
                  day={income.day}
                  dayLabel="Ne zaman yatıyor?"
                  onAmount={(amount) => setIncome({ ...income, amount })}
                  onDay={(day) => setIncome({ ...income, day })}
                />
              </div>
            )}
          </>
        )}

        {step === 1 &&
          [...FIXED.map(({ id, label, icon: Icon }) => {
            const value = fixed[id];
            return (
              <div key={id} className="rounded-2xl bg-white shadow-sm dark:bg-zinc-900">
                <button
                  type="button"
                  aria-pressed={!!value}
                  onClick={() => toggleFixed(id)}
                  className={choiceClass(!!value)}
                >
                  <Icon className="size-5 shrink-0" />
                  <span className="flex-1">{label}</span>
                  {value && <Check className="size-5" />}
                </button>
                {value && (
                  <div className="p-3">
                    <AmountAndDay
                      name={label}
                      amount={value.amount}
                      day={value.day}
                      dayLabel="Ne zaman ödersin?"
                      onAmount={(amount) => setFixed({ ...fixed, [id]: { ...value, amount } })}
                      onDay={(day) => setFixed({ ...fixed, [id]: { ...value, day } })}
                    />
                  </div>
                )}
              </div>
            );
          }),
          <button
            key="yok"
            type="button"
            aria-pressed={noFixed}
            onClick={() => {
              setFixed({});
              setNoFixed(true);
            }}
            className={choiceClass(noFixed)}
          >
            <span className="flex-1">Sabit giderim yok</span>
            {noFixed && <Check className="size-5" />}
          </button>,
          ]}

        {step === 2 &&
          CATEGORIES.filter((c) => c.type === "gider").map((c) => {
            const Icon = c.icon;
            const active = favorites.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setFavorites(active ? favorites.filter((id) => id !== c.id) : [...favorites, c.id])
                }
                className={choiceClass(active)}
              >
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${c.badge}`}>
                  <Icon className="size-5" />
                </span>
                <span className="flex-1">{c.label}</span>
                {active && <Check className="size-5" />}
              </button>
            );
          })}

        {step === 3 && (
          <>
            {SAVINGS.map((amount) => (
              <button
                key={amount}
                type="button"
                aria-pressed={saving === amount}
                onClick={() => setSaving(amount)}
                className={choiceClass(saving === amount)}
              >
                <PiggyBank className="size-5 shrink-0" />
                <span className="flex-1">
                  Ayda {formatTL(amount)}
                  <span className={`block text-xs font-normal ${saving === amount ? "text-white/80" : "text-zinc-500 dark:text-zinc-400"}`}>
                    Bir yılda {formatTL(amount * 12)}
                  </span>
                </span>
                {saving === amount && <Check className="size-5" />}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={saving === "yok"}
              onClick={() => setSaving("yok")}
              className={choiceClass(saving === "yok")}
            >
              <span className="flex-1">Şimdilik istemiyorum</span>
              {saving === "yok" && <Check className="size-5" />}
            </button>
          </>
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-6 bg-zinc-50/95 px-4 pt-3 pb-4 backdrop-blur dark:bg-zinc-950/95">
        <button
          type="button"
          onClick={next}
          disabled={!canContinue || busy}
          className="h-13 w-full rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:from-zinc-200 disabled:to-zinc-200 disabled:text-zinc-400 dark:disabled:from-zinc-800 dark:disabled:to-zinc-800 dark:disabled:text-zinc-600"
        >
          {busy ? "Kaydediliyor…" : step < STEPS.length - 1 ? "Devam et" : "Bitir"}
        </button>
      </div>
    </div>
  );
}
