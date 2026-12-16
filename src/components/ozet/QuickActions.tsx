"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ChartPie, PiggyBank } from "lucide-react";
import { useAddTransaction } from "@/components/AppShell";

const circle =
  "grid size-12 place-items-center rounded-full bg-white text-violet-600 transition group-active:scale-95 dark:bg-zinc-900 dark:text-violet-400";
const item = "group flex min-w-0 flex-col items-center gap-1.5 text-[11px] font-medium";

/** Bakiyenin altındaki yuvarlak kısayollar. */
export function QuickActions() {
  const add = useAddTransaction();
  return (
    <div className="mt-4 grid grid-cols-4">
      <button type="button" className={item} onClick={() => add("gider")}>
        <span className={circle}>
          <ArrowUpRight className="size-[22px]" />
        </span>
        Gider ekle
      </button>
      <button type="button" className={item} onClick={() => add("gelir")}>
        <span className={circle}>
          <ArrowDownLeft className="size-[22px]" />
        </span>
        Gelir ekle
      </button>
      <button
        type="button"
        className={item}
        onClick={() =>
          document.getElementById("kumbara-baslik")?.scrollIntoView({ behavior: "smooth" })
        }
      >
        <span className={circle}>
          <PiggyBank className="size-[22px]" />
        </span>
        Birikim
      </button>
      <Link href="/analiz" className={item}>
        <span className={circle}>
          <ChartPie className="size-[22px]" />
        </span>
        Analiz
      </Link>
    </div>
  );
}
