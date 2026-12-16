"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Link2, Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { formatTL } from "@/lib/format";
import { createGroup, extractInviteCode, useGroups } from "@/lib/groups";

const inputClass =
  "h-12 w-full rounded-xl bg-zinc-100 px-4 text-base outline-none focus:ring-2 focus:ring-marka-600 dark:bg-zinc-800";
const primaryClass =
  "h-12 w-full rounded-xl bg-marka-600 text-sm font-semibold text-white disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600";
const secondaryClass = "h-12 rounded-xl bg-zinc-100 text-sm font-semibold dark:bg-zinc-800";

function NewGroupForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = name.trim() !== "" && !busy;

  return (
    <form
      className="space-y-3 rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return;
        setBusy(true);
        const id = await createGroup(name.trim());
        setBusy(false);
        if (!id) return;
        onCancel();
        router.push(`/gruplar/detay?id=${id}`);
      }}
    >
      <h2 className="font-semibold">Yeni grup</h2>
      <input
        className={inputClass}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Grup adı (örn. Ev arkadaşları)"
        aria-label="Grup adı"
        maxLength={60}
        autoFocus
      />
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Grubu kurduktan sonra arkadaşlarını davet bağlantısıyla ekleyebilirsin.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} className={secondaryClass}>
          Vazgeç
        </button>
        <button type="submit" className={primaryClass} disabled={!valid}>
          {busy ? "Oluşturuluyor…" : "Grubu oluştur"}
        </button>
      </div>
    </form>
  );
}

function JoinForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const code = extractInviteCode(value);

  return (
    <form
      className="space-y-3 rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900"
      onSubmit={(e) => {
        e.preventDefault();
        if (code) router.push(`/davet?kod=${encodeURIComponent(code)}`);
      }}
    >
      <h2 className="font-semibold">Gruba katıl</h2>
      <input
        className={inputClass}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Davet kodu veya bağlantısı"
        aria-label="Davet kodu veya bağlantısı"
        autoCapitalize="none"
        autoComplete="off"
        autoFocus
      />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} className={secondaryClass}>
          Vazgeç
        </button>
        <button type="submit" className={primaryClass} disabled={code === ""}>
          Devam et
        </button>
      </div>
    </form>
  );
}

export default function GruplarPage() {
  const { data: groups, error } = useGroups();
  const [form, setForm] = useState<"yeni" | "katil" | null>(null);

  return (
    <>
      <Link
        href="/profil"
        className="-ml-1 flex h-9 w-fit items-center gap-0.5 text-sm font-medium text-marka-600 dark:text-marka-400"
      >
        <ChevronLeft className="size-5" />
        Profil
      </Link>
      <PageHeader title="Ortak gruplarım" description="Arkadaşlarınla ortak harcamaları paylaş." />

      {error && (
        <p role="alert" className="mb-3 px-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {!groups ? (
        !error && <div className="h-48 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />
      ) : (
        <div className="space-y-3">
          {groups.map((g) => (
            <Link
              key={g.id}
              href={`/gruplar/detay?id=${g.id}`}
              className="flex min-h-16 items-center gap-3 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 px-4 active:scale-[0.99] dark:bg-zinc-900"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-marka-100 text-marka-700 dark:bg-marka-500/15 dark:text-marka-300">
                <Users className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{g.name}</span>
                <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                  {g.member_count} üye
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {formatTL(g.total)}
              </span>
              <ChevronRight className="size-5 shrink-0 text-zinc-400" />
            </Link>
          ))}

          {form === "yeni" ? (
            <NewGroupForm onCancel={() => setForm(null)} />
          ) : form === "katil" ? (
            <JoinForm onCancel={() => setForm(null)} />
          ) : (
            <>
              {groups.length === 0 && (
                <p className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-8 text-center text-sm text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                  Ev arkadaşların ya da tatil ekibinle bir grup kur, ortak harcamaları gir; kimin
                  kime ne kadar borcu olduğunu uygulama hesaplasın.
                </p>
              )}
              <button
                type="button"
                onClick={() => setForm("yeni")}
                className={`${primaryClass} flex items-center justify-center gap-2`}
              >
                <Plus className="size-5" />
                Yeni grup oluştur
              </button>
              <button
                type="button"
                onClick={() => setForm("katil")}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold dark:bg-zinc-900"
              >
                <Link2 className="size-5" />
                Davet koduyla katıl
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
