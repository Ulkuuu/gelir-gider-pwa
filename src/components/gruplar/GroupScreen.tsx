"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  HandCoins,
  Plus,
  Share2,
  Trash2,
  UserPlus,
} from "lucide-react";
import { ExpenseSheet } from "./ExpenseSheet";
import { useToast } from "@/components/AppShell";
import { netBalances, simplifyDebts } from "@/lib/debts";
import { formatDate, formatTL } from "@/lib/format";
import {
  deleteGroup,
  deleteSharedExpense,
  inviteLink,
  useGroupDetail,
} from "@/lib/groups";
import { getSupabase } from "@/lib/supabase/client";
import type { GroupDetail, SharedExpense } from "@/lib/types";

function useUserId(): string | null {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void getSupabase()
      .auth.getSession()
      .then(({ data }) => {
        if (active) setId(data.session?.user.id ?? null);
      });
    return () => {
      active = false;
    };
  }, []);
  return id;
}

function InviteCard({ code }: { code: string }) {
  const showToast = useToast();

  async function copy(value: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
      showToast({ message });
    } catch {
      window.prompt("Kopyalamak için seç:", value);
    }
  }

  async function share() {
    const url = inviteLink(code);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Grup daveti", url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copy(url, "Davet bağlantısı kopyalandı");
  }

  return (
    <section className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <UserPlus className="size-[18px]" />
        Arkadaşlarını davet et
      </h2>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
        Bağlantıya sahip olan herkes gruba katılıp harcamaları görebilir.
      </p>
      <div className="mt-3 flex items-center gap-2 rounded-xl bg-zinc-100 pl-3 dark:bg-zinc-800">
        <code data-testid="davet-kodu" className="min-w-0 flex-1 truncate text-xs">
          {code}
        </code>
        <button
          type="button"
          onClick={() => copy(code, "Davet kodu kopyalandı")}
          aria-label="Davet kodunu kopyala"
          className="grid size-11 shrink-0 place-items-center text-zinc-500 dark:text-zinc-400"
        >
          <Copy className="size-[18px]" />
        </button>
      </div>
      <button
        type="button"
        onClick={share}
        className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 text-sm font-semibold dark:bg-zinc-800"
      >
        <Share2 className="size-[18px]" />
        Davet bağlantısını paylaş
      </button>
    </section>
  );
}

function GroupContent({ group, userId }: { group: GroupDetail; userId: string }) {
  const router = useRouter();
  const showToast = useToast();
  const [adding, setAdding] = useState(false);

  const nameOf = (id: string) => {
    const member = group.members.find((m) => m.id === id);
    const name = member?.full_name?.trim() || "Silinmiş üye";
    return id === userId ? "Sen" : name;
  };

  const net = netBalances(
    group.members.map((m) => m.id),
    group.expenses,
  );
  const transfers = simplifyDebts(net);
  const isOwner = group.created_by === userId;

  async function removeExpense(expense: SharedExpense) {
    if (!window.confirm(`“${expense.description}” harcaması herkes için silinsin mi?`)) return;
    if (await deleteSharedExpense(group.id, expense.id)) showToast({ message: "Harcama silindi" });
  }

  async function removeGroup() {
    if (!window.confirm(`“${group.name}” grubu ve tüm harcamaları herkes için silinsin mi?`)) return;
    if (await deleteGroup(group.id)) {
      showToast({ message: "Grup silindi" });
      router.replace("/gruplar");
    }
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="borc-baslik"
        className="rounded-3xl bg-marka-600 p-5 text-white"
      >
        <h2 id="borc-baslik" className="flex items-center gap-2 text-sm font-semibold">
          <HandCoins className="size-5" />
          Kimin Kime Ne Kadar Borcu Var?
        </h2>
        <p className="mt-1 text-xs text-white/80">Soldaki kişi, sağdaki kişiye bu parayı verecek.</p>
        {transfers.length > 0 ? (
          <>
            <ul className="mt-4 space-y-2">
              {transfers.map((t) => (
                <li
                  key={`${t.from}-${t.to}`}
                  data-testid="transfer"
                  className="flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2.5"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{nameOf(t.from)}</span>
                  <ArrowRight className="size-4 shrink-0 text-white/70" aria-label="öder:" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{nameOf(t.to)}</span>
                  <span className="shrink-0 text-sm font-bold tabular-nums">{formatTL(t.amount)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-white/80">
              {transfers.length === 1
                ? "Bu tek ödemeyle herkes ödeşir."
                : `Bu ${transfers.length} ödemeyle herkes ödeşir.`}
            </p>
          </>
        ) : (
          <p className="mt-4 flex items-center gap-2 text-sm text-white/90">
            <CheckCircle2 className="size-5" />
            {group.expenses.length === 0
              ? "Henüz ortak harcama yok."
              : "Herkes ödeşmiş, kimsenin borcu yok."}
          </p>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-lg font-semibold">Harcamalar</h2>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex h-11 items-center gap-1 text-sm font-medium text-marka-600 dark:text-marka-400"
          >
            <Plus className="size-[18px]" />
            Harcama ekle
          </button>
        </div>
        {group.expenses.length > 0 ? (
          <ul className="divide-y divide-zinc-100 rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 shadow-sm dark:divide-zinc-800 dark:bg-zinc-900">
            {group.expenses.map((e) => (
              <li key={e.id} data-testid="harcama" className="flex min-h-16 items-center gap-2 py-2 pl-4 pr-1">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{e.description}</span>
                  <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                    {e.paid_by === userId ? "Sen ödedin" : `${nameOf(e.paid_by)} ödedi`} ·{" "}
                    {formatDate(e.date)}
                  </span>
                  <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                    {e.splits.map((s) => `${nameOf(s.user_id)} ${formatTL(s.amount)}`).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">{formatTL(e.amount)}</span>
                {e.created_by === userId || isOwner ? (
                  <button
                    type="button"
                    onClick={() => removeExpense(e)}
                    aria-label={`${e.description} harcamasını sil`}
                    className="grid size-11 shrink-0 place-items-center rounded-xl text-zinc-400 transition-colors hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400"
                  >
                    <Trash2 className="size-[18px]" />
                  </button>
                ) : (
                  <span className="w-3 shrink-0" />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-6 text-center text-sm text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            İlk ortak harcamayı “Harcama ekle” ile gir.
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-2 px-1 text-lg font-semibold">Üyeler</h2>
        <ul className="divide-y divide-zinc-100 rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 px-4 shadow-sm dark:divide-zinc-800 dark:bg-zinc-900">
          {group.members.map((m) => {
            const value = net.get(m.id) ?? 0;
            return (
              <li key={m.id} className="flex min-h-12 items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-marka-100 text-xs font-semibold text-marka-700 dark:bg-marka-500/15 dark:text-marka-300">
                    {(m.full_name?.trim() || "?").charAt(0).toLocaleUpperCase("tr-TR")}
                  </span>
                  <span className="truncate font-medium">{nameOf(m.id)}</span>
                </span>
                <span
                  className={`flex shrink-0 items-center gap-1 font-medium tabular-nums ${
                    value > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : value < 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {value > 0 ? (
                    `${formatTL(value)} alacaklı`
                  ) : value < 0 ? (
                    `${formatTL(-value)} borçlu`
                  ) : (
                    <>
                      <Check className="size-4" /> Ödeşik
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <InviteCard code={group.invite_code} />

      {isOwner && (
        <button
          type="button"
          onClick={removeGroup}
          className="h-11 w-full text-sm font-medium text-red-600 dark:text-red-400"
        >
          Grubu sil
        </button>
      )}

      {adding && (
        <ExpenseSheet group={group} userId={userId} nameOf={nameOf} onClose={() => setAdding(false)} />
      )}
    </div>
  );
}

export function GroupScreen() {
  const id = useSearchParams().get("id") ?? "";
  const { data, error } = useGroupDetail(id);
  const userId = useUserId();
  const loaded = data !== null && data !== "yok";

  return (
    <>
      <header className="mb-4 flex items-center gap-2">
        <Link
          href="/gruplar"
          aria-label="Gruplara dön"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="min-w-0 truncate text-2xl font-bold tracking-tight">
          {loaded ? data.name : "Grup"}
        </h1>
      </header>

      {error && (
        <p role="alert" className="mb-3 px-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {data === "yok" ? (
        <p className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-8 text-center text-sm text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
          Bu grup bulunamadı. Silinmiş olabilir ya da üyesi değilsin.
        </p>
      ) : loaded && userId ? (
        <GroupContent group={data} userId={userId} />
      ) : (
        !error && <div className="h-48 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
      )}
    </>
  );
}
