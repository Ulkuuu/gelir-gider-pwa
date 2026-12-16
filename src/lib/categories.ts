import {
  BadgePlus,
  Bus,
  Clapperboard,
  GraduationCap,
  HeartPulse,
  ReceiptText,
  Shirt,
  ShoppingCart,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type { CategoryId, TransactionType } from "./types";

export interface Category {
  id: CategoryId;
  label: string;
  type: TransactionType;
  icon: LucideIcon;
  /** İkon rozeti için Tailwind sınıfları (açık + koyu) */
  badge: string;
  /** Analiz çubukları için Tailwind arka plan sınıfı */
  bar: string;
  /** Halka grafik dilimi için Tailwind çizgi sınıfı */
  stroke: string;
}

export const CATEGORIES: Category[] = [
  {
    id: "market",
    label: "Market",
    type: "gider",
    icon: ShoppingCart,
    badge: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-emerald-500",
    stroke: "stroke-emerald-500",
  },
  {
    id: "yeme-icme",
    label: "Yeme-İçme",
    type: "gider",
    icon: UtensilsCrossed,
    badge: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-orange-500",
    stroke: "stroke-orange-500",
  },
  {
    id: "ulasim",
    label: "Ulaşım",
    type: "gider",
    icon: Bus,
    badge: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-sky-500",
    stroke: "stroke-sky-500",
  },
  {
    id: "faturalar",
    label: "Faturalar",
    type: "gider",
    icon: ReceiptText,
    badge: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-amber-500",
    stroke: "stroke-amber-500",
  },
  {
    id: "giyim",
    label: "Giyim",
    type: "gider",
    icon: Shirt,
    badge: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-pink-500",
    stroke: "stroke-pink-500",
  },
  {
    id: "eglence",
    label: "Eğlence",
    type: "gider",
    icon: Clapperboard,
    badge: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-violet-500",
    stroke: "stroke-violet-500",
  },
  {
    id: "saglik",
    label: "Sağlık",
    type: "gider",
    icon: HeartPulse,
    badge: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-rose-500",
    stroke: "stroke-rose-500",
  },
  {
    id: "maas-burs",
    label: "Maaş/Burs",
    type: "gelir",
    icon: GraduationCap,
    badge: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-teal-500",
    stroke: "stroke-teal-500",
  },
  {
    id: "ek-gelir",
    label: "Ek Gelir",
    type: "gelir",
    icon: BadgePlus,
    badge: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-lime-500",
    stroke: "stroke-lime-500",
  },
];

export function getCategory(id: CategoryId): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}
