"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Users } from "lucide-react";
import { joinGroup, previewInvite, type InvitePreview } from "@/lib/groups";
import { describeError } from "@/lib/store";

type State =
  | { kind: "yukleniyor" }
  | { kind: "gecersiz" }
  | { kind: "hata"; message: string }
  | { kind: "hazir"; preview: InvitePreview };

function Invite({ code }: { code: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>(code ? { kind: "yukleniyor" } : { kind: "gecersiz" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!code) return;
    let active = true;
    previewInvite(code)
      .then((preview) => {
        if (active) setState(preview ? { kind: "hazir", preview } : { kind: "gecersiz" });
      })
      .catch((error: unknown) => {
        if (active) setState({ kind: "hata", message: describeError(error) });
      });
    return () => {
      active = false;
    };
  }, [code]);

  if (state.kind === "yukleniyor") {
    return <Loader2 className="mx-auto size-8 animate-spin text-zinc-400" />;
  }

  if (state.kind !== "hazir") {
    return (
      <div className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-8 text-center dark:bg-zinc-900">
        <h1 className="text-lg font-semibold">
          {state.kind === "gecersiz" ? "Davet bulunamadı" : "Davet açılamadı"}
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          {state.kind === "gecersiz"
            ? "Kod hatalı ya da grup silinmiş. Arkadaşından bağlantıyı yeniden iste."
            : state.message}
        </p>
        <Link
          href="/gruplar"
          className="mt-6 flex h-12 items-center justify-center rounded-2xl bg-zinc-100 text-sm font-semibold dark:bg-zinc-800"
        >
          Gruplara dön
        </Link>
      </div>
    );
  }

  const { preview } = state;
  async function join() {
    setBusy(true);
    const id = await joinGroup(code);
    if (id) router.replace(`/gruplar/detay?id=${id}`);
    else setBusy(false);
  }

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-8 text-center dark:bg-zinc-900">
      <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-marka-100 text-marka-700 dark:bg-marka-500/15 dark:text-marka-300">
        <Users className="size-8" />
      </span>
      <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
        {preview.is_member ? "Zaten bu grubun üyesisin" : "Bu gruba davet edildin"}
      </p>
      <h1 className="mt-1 text-2xl font-bold break-words">{preview.name}</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{preview.member_count} üye</p>
      <div className="mt-6 space-y-2">
        {preview.is_member ? (
          <Link
            href={`/gruplar/detay?id=${preview.id}`}
            className="flex h-13 items-center justify-center rounded-2xl bg-marka-600 text-base font-semibold text-white"
          >
            Gruba git
          </Link>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={join}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-marka-600 text-base font-semibold text-white disabled:opacity-60"
          >
            {busy && <Loader2 className="size-5 animate-spin" />}
            Gruba katıl
          </button>
        )}
        <Link
          href="/gruplar"
          className="flex h-12 items-center justify-center rounded-2xl bg-zinc-100 text-sm font-semibold dark:bg-zinc-800"
        >
          Vazgeç
        </Link>
      </div>
    </div>
  );
}

function InviteFromUrl() {
  const code = useSearchParams().get("kod") ?? "";
  return <Invite key={code} code={code} />;
}

export default function DavetPage() {
  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col justify-center py-8">
      <Suspense fallback={<Loader2 className="mx-auto size-8 animate-spin text-zinc-400" />}>
        <InviteFromUrl />
      </Suspense>
    </div>
  );
}
