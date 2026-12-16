import { Database } from "lucide-react";

export default function KurulumPage() {
  return (
    <div className="py-10">
      <span className="grid size-16 place-items-center rounded-3xl bg-emerald-600 text-white">
        <Database className="size-8" />
      </span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight">Supabase bağlantısı gerekiyor</h1>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        Uygulama artık verilerini Supabase’de tutuyor. Çalışması için üç adım kaldı:
      </p>
      <ol className="mt-6 space-y-3 text-sm">
        <li className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
          <strong>1. Tabloları oluştur.</strong> Supabase’de SQL Editor’ü aç,{" "}
          <code>supabase/schema.sql</code> dosyasının tamamını yapıştırıp çalıştır.
        </li>
        <li className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
          <strong>2. Anahtarları gir.</strong> Proje klasöründe <code>.env.local</code> adında bir
          dosya oluştur ve içine şunları yaz:
          <pre className="mt-3 overflow-x-auto rounded-xl bg-zinc-100 p-3 text-xs dark:bg-zinc-800">
            {`NEXT_PUBLIC_SUPABASE_URL=https://PROJE-KODUN.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`}
          </pre>
          <span className="mt-2 block text-zinc-500 dark:text-zinc-400">
            <code>secret</code> veya <code>service_role</code> anahtarını buraya asla yazma.
          </span>
        </li>
        <li className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 p-4 dark:bg-zinc-900">
          <strong>3. Uygulamayı yeniden başlat.</strong> <code>npm run dev</code> çalışıyorsa
          durdurup tekrar çalıştır.
        </li>
      </ol>
    </div>
  );
}
