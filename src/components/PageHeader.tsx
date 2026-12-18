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
    <header className="mb-5">
      <div className="flex min-h-14 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[32px] leading-tight font-bold tracking-tight">{title}</h1>
          {description && (
            <p className="text-[14px] leading-snug text-zinc-500 dark:text-zinc-400">{description}</p>
          )}
        </div>
        {action}
      </div>
    </header>
  );
}
