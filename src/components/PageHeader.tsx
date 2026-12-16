export function PageHeader({ title }: { title: string }) {
  return (
    <header className="mb-4 flex min-h-11 items-center">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
    </header>
  );
}
