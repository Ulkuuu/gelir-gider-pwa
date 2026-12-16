export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  /** Sayfanın ne işe yaradığını anlatan tek cümle */
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-4">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight">{title}</h1>
        {action}
      </div>
      {description && <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{description}</p>}
    </header>
  );
}
