"use client";

import { useState } from "react";
import { CloudUpload, Loader2 } from "lucide-react";
import { useToast } from "@/components/AppShell";
import { dismissLocalImport, importLocalData, pendingLocalRecords } from "@/lib/localImport";

/** Eski sürümden bu tarayıcıda kalan kayıtlar varsa, hesaba aktarmayı teklif eder. */
export function LocalImportCard() {
  const showToast = useToast();
  const [count, setCount] = useState(pendingLocalRecords);
  const [busy, setBusy] = useState(false);
  if (count === 0) return null;

  async function run() {
    setBusy(true);
    const ok = await importLocalData();
    setBusy(false);
    if (!ok) return;
    setCount(0);
    showToast({ message: "Kayıtların hesabına aktarıldı" });
  }

  return (
    <section className="mb-4 rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 shadow-sm ring-1 ring-marka-500/40 dark:bg-zinc-900">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-marka-100 text-marka-700 dark:bg-marka-500/15 dark:text-marka-300">
          <CloudUpload className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold">Bu cihazda {count} eski kaydın var</h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            İşlemlerin, tekrarlayanların, limitlerin ve hedeflerin hesabına aktarılabilir. Cihazdaki
            kopyaları silinmez. Eski gruplar aktarılmaz.
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-[1fr_1.5fr] gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (!window.confirm("Bu teklif bir daha gösterilmeyecek. Aktarmadan devam edilsin mi?"))
              return;
            dismissLocalImport();
            setCount(0);
          }}
          className="h-11 rounded-xl bg-zinc-100 text-sm font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
        >
          Aktarma
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={run}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-marka-600 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy && <Loader2 className="size-[18px] animate-spin" />}
          Hesabıma aktar
        </button>
      </div>
    </section>
  );
}
