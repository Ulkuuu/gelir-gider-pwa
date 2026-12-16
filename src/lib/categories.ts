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
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    bar: "bg-emerald-500",
    stroke: "stroke-emerald-500",
  },
  {
    id: "yeme-icme",
    label: "Yeme-İçme",
    type: "gider",
    icon: UtensilsCrossed,
    badge: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
    bar: "bg-orange-500",
    stroke: "stroke-orange-500",
  },
  {
    id: "ulasim",
    label: "Ulaşım",
    type: "gider",
    icon: Bus,
    badge: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    bar: "bg-sky-500",
    stroke: "stroke-sky-500",
  },
  {
    id: "faturalar",
    label: "Faturalar",
    type: "gider",
    icon: ReceiptText,
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    bar: "bg-amber-500",
    stroke: "stroke-amber-500",
  },
  {
    id: "giyim",
    label: "Giyim",
    type: "gider",
    icon: Shirt,
    badge: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
    bar: "bg-pink-500",
    stroke: "stroke-pink-500",
  },
  {
    id: "eglence",
    label: "Eğlence",
    type: "gider",
    icon: Clapperboard,
    badge: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    bar: "bg-violet-500",
    stroke: "stroke-violet-500",
  },
  {
    id: "saglik",
    label: "Sağlık",
    type: "gider",
    icon: HeartPulse,
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    bar: "bg-rose-500",
    stroke: "stroke-rose-500",
  },
  {
    id: "maas-burs",
    label: "Maaş/Burs",
    type: "gelir",
    icon: GraduationCap,
    badge: "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
    bar: "bg-teal-500",
    stroke: "stroke-teal-500",
  },
  {
    id: "ek-gelir",
    label: "Ek Gelir",
    type: "gelir",
    icon: BadgePlus,
    badge: "bg-lime-100 text-lime-700 dark:bg-lime-500/15 dark:text-lime-300",
    bar: "bg-lime-500",
    stroke: "stroke-lime-500",
  },
];

export function getCategory(id: CategoryId): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}
