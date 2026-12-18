-- =====================================================================
-- Kartlarım: kartlar, kart ödemeleri ve işlemlerin karta bağlanması
--
-- Kullanım: Supabase Dashboard > SQL Editor > New query > bu dosyanın
-- tamamını yapıştır > Run. Tekrar çalıştırmak güvenlidir; var olan
-- tabloları ve verileri silmez. (Aynı bölüm schema.sql içinde de var.)
--
-- Tüm tutarlar KURUŞ cinsinden tam sayıdır.
-- =====================================================================

begin;

-- Kartlar. Bakiye/borç saklanmaz, işlemlerden hesaplanır:
--   banka kartı : opening + gelirler - giderler - karttan yapılan ödemeler
--   kredi kartı : opening + giderler - gelirler(iade) - karta yapılan ödemeler
create table if not exists public.cards (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  kind       text not null check (kind in ('banka', 'kredi')),
  color      text not null default 'adacayi'
               check (color in ('adacayi', 'mavi', 'mor', 'turuncu', 'pembe', 'siyah')),
  -- Banka kartında kartı eklediğin andaki bakiye, kredi kartında o anki borç
  opening    bigint not null default 0,
  -- Yalnızca kredi kartı
  card_limit bigint check (card_limit > 0),
  cut_day    smallint check (cut_day between 1 and 31),
  due_day    smallint check (due_day between 1 and 31),
  created_at timestamptz not null default now(),
  check (kind = 'kredi' or (card_limit is null and cut_day is null and due_day is null))
);

create index if not exists cards_user_idx on public.cards (user_id);

-- İşlem hangi karttan yapıldı (boşsa nakit / kartsız). Kart silinirse işlem kalır.
alter table public.transactions
  add column if not exists card_id uuid references public.cards (id) on delete set null;
create index if not exists transactions_card_idx on public.transactions (card_id);

-- Kart borcu ödemesi: banka kartından (veya başka yerden) kredi kartına
create table if not exists public.card_payments (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  to_card    uuid not null references public.cards (id) on delete cascade,
  from_card  uuid references public.cards (id) on delete set null,
  amount     bigint not null check (amount > 0),
  date       date not null,
  created_at timestamptz not null default now(),
  check (from_card is null or from_card <> to_card)
);

create index if not exists card_payments_user_idx on public.card_payments (user_id);

-- Yetkiler: anonim hiçbir şey yapamaz
revoke all on public.cards, public.card_payments from anon, authenticated;
grant select, insert, update, delete on public.cards         to authenticated;
grant select, insert, update, delete on public.card_payments to authenticated;

alter table public.cards         enable row level security;
alter table public.card_payments enable row level security;

drop policy if exists "cards: sahibi" on public.cards;
create policy "cards: sahibi"
  on public.cards for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Ödeme: yalnızca kendi kartların arasında
drop policy if exists "card_payments: sahibi" on public.card_payments;
create policy "card_payments: sahibi"
  on public.card_payments for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.cards c
      where c.id = to_card and c.user_id = (select auth.uid())
    )
    and (
      from_card is null
      or exists (
        select 1 from public.cards c
        where c.id = from_card and c.user_id = (select auth.uid())
      )
    )
  );

-- İşlemler: başkasının kartına işlem bağlanamaz
drop policy if exists "transactions: sahibi" on public.transactions;
create policy "transactions: sahibi"
  on public.transactions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (
      card_id is null
      or exists (
        select 1 from public.cards c
        where c.id = card_id and c.user_id = (select auth.uid())
      )
    )
  );

commit;
