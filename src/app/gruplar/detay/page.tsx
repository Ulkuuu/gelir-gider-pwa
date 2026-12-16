import { Suspense } from "react";
import { GroupScreen } from "@/components/gruplar/GroupScreen";

export default function GrupDetayPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-900" />}>
      <GroupScreen />
    </Suspense>
  );
}
