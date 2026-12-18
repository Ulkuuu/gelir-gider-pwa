# Kişisel Gelir-Gider Takip Uygulaması

Mobil öncelikli PWA. Next.js (App Router), TypeScript, Tailwind CSS, Lucide React, Supabase (PostgreSQL + Auth).

## Kurallar

1. Tüm arayüz metinleri, butonlar, tarihler ve kategoriler tamamen Türkçe olacak; para birimi formatı Türk Lirası (₺1.250,00) şeklinde gösterilecek.
2. Tasarım iOS/mobil uygulama hissiyatında, maksimum genişliği mobil ekrana uyumlu (ortalanmış), alt navigasyon çubuklu (Özet, İşlemler, Birikim, Analiz, Profil) ve karanlık mod destekli olacak.
3. Kod yazarken asla `// buraya kod gelecek` gibi placeholder bırakma; her bileşeni eksiksiz ve çalışır teslim et.

## Proje düzeni

- `src/app/` — sayfalar: `/` (Özet), `/islemler`, `/birikim`, `/analiz`, `/profil`, `/giris`, `/kurulum`
- `src/proxy.ts` — oturum yenileme ve girişsiz kullanıcıyı `/giris`e yönlendirme (bu Next sürümünde middleware yerine proxy)
- `supabase/schema.sql` — tablolar, RLS ve RPC fonksiyonları; şema değişikliği önce buraya yazılır, dosya tekrar çalıştırılabilir kalmalı
- `src/components/` — arayüz bileşenleri (alt menü ve işlem ekleme penceresi `AppShell.tsx` içinde)
- `src/lib/store.ts` (kişisel veriler) — Supabase ile konuşan katman; veri `localStorage`da tutulmaz
- Her yeni tabloda RLS açık olmalı
- Ortak grup özelliği 2026-12-18'de kullanıcı isteğiyle arayüzden kaldırıldı. `supabase/schema.sql` içindeki grup tabloları ve RPC'ler veritabanında duruyor, uygulama kullanmıyor
- Kartlar (Özet ekranında "Kartlarım" bölümü): kullanıcı her kartın güncel bakiyesini (banka) veya borcunu (kredi) elle girer; `src/lib/cards.ts`. Banka kartı toplamı Toplam bakiyeye, kredi kartı toplamı "Güncel borcun"a eklenir. Tutar `cards.opening` sütununda durur (`supabase/kartlar.sql`). `card_payments` tablosu ve `transactions.card_id` sütunu DB'de duruyor ama kullanılmıyor
- Tasarım dili (2026-12-18, Dribbble "Finance Mobile iOS App" örneğinden): nötr gri-beyaz zemin, kenarlıksız yumuşak kartlar (`bg-white` açık temada hafif gri), çok yuvarlak köşeler, siyah (`bg-marka-600`, koyu temada açık gri) tam yuvarlak ana düğmeler, pembe-lavanta geçişi için `.gradyan` sınıfı (globals.css), ortada yüzen hap şeklinde alt menü. Renkler ve köşe yarıçapları `globals.css` içindeki `@theme` değişkenlerinden gelir; tek tek sayfalarda renk kodu yazma
- 3D ikonlar (2026-12-18, Dribbble "Finance icons 3D" tarzında, kopya değil elle çizilmiş SVG): `src/components/Ikon3D.tsx` (`<Ikon3D ad="kese|banka-karti|kredi-karti|kumbara|banknot|para" />`). Yalnızca BÜYÜK alanlarda kullanılır: bakiye kartı (kese), Kartlarım, boş ekranlar, hedef kartları. Açılış ekranında (`KasaSplash.tsx`, `AcilisEkrani.tsx`) CSS 3B ile kurulmuş (yuvarlak köşeler için ince dilimler, `.k-s`), açılıp kapanan kasa durur; hareketler globals.css içindeki `k-` sınıflarında Menü ve kategori ikonları küçük olduğu için sade Lucide çizgi ikonu kalır
- Fiş tarama (işlem ekleme penceresi, yalnızca gider): fotoğraf TELEFONDA okunur, hiçbir yere gönderilmez. `src/lib/receiptScan.ts` (tesseract.js, görüntü ön işleme), `src/lib/receipt.ts` (metinden tutar/tarih/mağaza/kategori; saf fonksiyon, node --experimental-strip-types ile denenebilir). Okuma motoru ve Türkçe veri `public/ocr/` altında kendi sitemizden sunulur (eslint ve proxy matcher'dan hariç); yeni mağaza eklemek için receipt.ts içindeki MERCHANTS listesine bak
- `src/lib/format.ts` — para ve tarih biçimlendirme; ekranda para göstermek için `formatTL` kullan
- Tutarlar **kuruş cinsinden tam sayı** olarak saklanır (₺12,50 → `1250`)
- Tarihler yerel saatle `YYYY-MM-DD` metni olarak saklanır (`toISOString()` kullanma, UTC'ye kayar)

## Komutlar

- `npm run dev` — geliştirme sunucusu (http://localhost:3000)
- `npm run build` ve `npm run lint` — teslimden önce ikisi de geçmeli
- Service worker yalnızca production'da kaydolur (`npm run build`, sonra `npm start`)
- PWA dosyaları `public/` altında: `manifest.json`, `sw.js`, `offline.html`. `sw.js` içindeki önbellek mantığı değişirse `VERSION` artırılır; girişsiz erişilmesi gereken yeni bir dosya `proxy.ts` matcher’ına eklenir

@AGENTS.md
