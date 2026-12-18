# Kişisel Gelir-Gider ve Kart Takip Uygulaması

Mobil öncelikli PWA. Next.js (App Router), TypeScript, Tailwind CSS, Lucide React, Supabase (PostgreSQL + Auth).

## Kurallar

1. Tüm arayüz metinleri, butonlar, tarihler ve kategoriler tamamen Türkçe olacak; para birimi formatı Türk Lirası (₺1.250,00) şeklinde gösterilecek.
2. Tasarım iOS/mobil uygulama hissiyatında, maksimum genişliği mobil ekrana uyumlu (ortalanmış), alt navigasyon çubuklu (Kartlar, Özet, İşlemler, Birikim, Analiz, Profil) ve karanlık mod destekli olacak.
3. Kod yazarken asla `// buraya kod gelecek` gibi placeholder bırakma; her bileşeni eksiksiz ve çalışır teslim et.

## Proje düzeni

- `src/app/` — sayfalar: `/kartlar` (Kartlarım: kartların toplam para/borç özeti), `/kartlar/detay?id=`, `/` (Özet), `/islemler`, `/birikim`, `/analiz`, `/profil`, `/giris`, `/kurulum`
- `src/proxy.ts` — oturum yenileme ve girişsiz kullanıcıyı `/giris`e yönlendirme (bu Next sürümünde middleware yerine proxy)
- `supabase/schema.sql` — tablolar, RLS ve RPC fonksiyonları; şema değişikliği önce buraya yazılır, dosya tekrar çalıştırılabilir kalmalı
- `src/components/` — arayüz bileşenleri (alt menü ve işlem ekleme penceresi `AppShell.tsx` içinde)
- `src/lib/store.ts` (kişisel veriler) ve `src/lib/cards.ts` (kartlar, kart ödemeleri, bakiye/borç hesabı) — Supabase ile konuşan katman; veri `localStorage`da tutulmaz
- Kartlar: bakiye/borç saklanmaz, `cards.opening` + karta bağlı işlemler (`transactions.card_id`) + `card_payments` üzerinden `cardValue` ile hesaplanır. Banka kartı bakiyesi elle girilir (otomatik banka bağlantısı yok). Şema `supabase/kartlar.sql` (schema.sql içinde de var)
- Her yeni tabloda RLS açık olmalı
- Ortak grup özelliği 2026-12-18'de kullanıcı isteğiyle arayüzden kaldırıldı. `supabase/schema.sql` içindeki grup tabloları ve RPC'ler veritabanında duruyor, uygulama kullanmıyor
- `src/lib/format.ts` — para ve tarih biçimlendirme; ekranda para göstermek için `formatTL` kullan
- Tutarlar **kuruş cinsinden tam sayı** olarak saklanır (₺12,50 → `1250`)
- Tarihler yerel saatle `YYYY-MM-DD` metni olarak saklanır (`toISOString()` kullanma, UTC'ye kayar)

## Komutlar

- `npm run dev` — geliştirme sunucusu (http://localhost:3000)
- `npm run build` ve `npm run lint` — teslimden önce ikisi de geçmeli
- Service worker yalnızca production'da kaydolur (`npm run build`, sonra `npm start`)
- PWA dosyaları `public/` altında: `manifest.json`, `sw.js`, `offline.html`. `sw.js` içindeki önbellek mantığı değişirse `VERSION` artırılır; girişsiz erişilmesi gereken yeni bir dosya `proxy.ts` matcher’ına eklenir

@AGENTS.md
