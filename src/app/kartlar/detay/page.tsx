import { Suspense } from "react";
import { CardDetail } from "@/components/kartlar/CardDetail";

export default function KartDetayPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />}>
      <CardDetail />
    </Suspense>
  );
}
