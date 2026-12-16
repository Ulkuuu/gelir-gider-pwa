"use client";

import { SavingsGoals } from "@/components/ozet/SavingsGoals";
import { PageHeader } from "@/components/PageHeader";
import { useSavingsGoals } from "@/lib/store";
import { useToday } from "@/lib/useToday";

export default function BirikimPage() {
  const goals = useSavingsGoals();
  const today = useToday();

  return (
    <>
      <PageHeader
        title="Birikim"
        description="Kenara koyduğun para. Harcamalarından ve bakiyenden ayrı tutulur."
      />
      {goals && today ? (
        <SavingsGoals goals={goals} today={today} />
      ) : (
        <div className="h-64 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-900" />
      )}
    </>
  );
}
