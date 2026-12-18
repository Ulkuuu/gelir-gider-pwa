-- =====================================================================
-- Gelir-Gider Takip: Supabase şeması (tablolar + RLS + fonksiyonlar)
--
-- Kullanım: Supabase Dashboard > SQL Editor > New query > bu dosyanın
-- tamamını yapıştır > Run. Tekrar çalıştırmak güvenlidir; var olan
-- tabloları ve verileri silmez.
--
-- Tüm tutarlar KURUŞ cinsinden tam sayıdır (₺12,50 -> 1250).
-- =====================================================================

begin;

-- RLS kurallarında kullanılan yardımcılar burada durur; API'den erişilemez.
create schema if not exists private;

-- ---------------------------------------------------------------------
-- 1. Tablolar
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null default '' check (char_length(full_name) <= 120),
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.recurring_rules (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type        text   not null check (type in ('gider', 'gelir')),
  amount      bigint not null check (amount > 0),
  category    text   not null check (category in (
                'market', 'yeme-icme', 'ulasim', 'faturalar', 'giyim',
                'eglence', 'saglik', 'maas-burs', 'ek-gelir')),
  description text   not null default '' check (char_length(description) <= 120),
  start_date  date   not null,
  -- Onaylanan veya atlanan aylar: {'2026-12', '2027-01'}
  handled     text[] not null default '{}',
  import_key  text,
  created_at  timestamptz not null default now(),
  unique (user_id, import_key),
  check ((type = 'gelir') = (category in ('maas-burs', 'ek-gelir')))
);

-- Kişisel gelir ve giderler
create table if not exists public.transactions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type              text   not null check (type in ('gider', 'gelir')),
  amount            bigint not null check (amount > 0),
  category          text   not null check (category in (
                      'market', 'yeme-icme', 'ulasim', 'faturalar', 'giyim',
                      'eglence', 'saglik', 'maas-burs', 'ek-gelir')),
  date              date   not null,
  description       text   not null default '' check (char_length(description) <= 120),
  -- Tekrarlayan bir kuraldan onaylanarak oluştuysa
  recurring_rule_id uuid references public.recurring_rules (id) on delete set null,
  recurring_month   text,
  import_key        text,
  created_at        timestamptz not null default now(),
  unique (user_id, import_key),
  -- Aynı kuralın aynı ayı iki kez işlenemez
  unique (recurring_rule_id, recurring_month),
  check ((type = 'gelir') = (category in ('maas-burs', 'ek-gelir')))
);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, date desc);
create index if not exists recurring_rules_user_idx
  on public.recurring_rules (user_id);

-- Aylık kategori bütçe limitleri (kişisel)
create table if not exists public.budget_limits (
  user_id       uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  category      text   not null check (category in (
                  'market', 'yeme-icme', 'ulasim', 'faturalar', 'giyim', 'eglence', 'saglik')),
  monthly_limit bigint not null check (monthly_limit > 0),
  primary key (user_id, category)
);

-- Birikim hedefleri (Kumbara)
create table if not exists public.savings_goals (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  name       text   not null check (char_length(name) between 1 and 60),
  target     bigint not null check (target > 0),
  import_key text,
  created_at timestamptz not null default now(),
  unique (user_id, import_key)
);

create table if not exists public.savings_deposits (
  id         uuid primary key default gen_random_uuid(),
  goal_id    uuid   not null references public.savings_goals (id) on delete cascade,
  user_id    uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  amount     bigint not null check (amount > 0),
  date       date   not null,
  import_key text,
  created_at timestamptz not null default now(),
  unique (user_id, import_key)
);

create index if not exists savings_deposits_goal_idx on public.savings_deposits (goal_id);

-- Ortak harcama grupları
create table if not exists public.expense_groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 60),
  created_by  uuid references auth.users (id) on delete set null,
  invite_code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at  timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id  uuid not null references public.expense_groups (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index if not exists group_members_user_idx on public.group_members (user_id);

-- Grup içi harcamalar: ne alındı, kim ödedi.
-- paid_by / created_by / split.user_id bilerek yabancı anahtar değildir:
-- bir üye hesabını silerse geçmiş harcamalar ve diğerlerinin bakiyeleri bozulmasın.
-- Üyelik kontrolü kayıt sırasında create_shared_expense() içinde yapılır.
create table if not exists public.shared_expenses (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid   not null references public.expense_groups (id) on delete cascade,
  description text   not null check (char_length(description) between 1 and 120),
  amount      bigint not null check (amount > 0),
  paid_by     uuid   not null,
  created_by  uuid   not null,
  date        date   not null,
  created_at  timestamptz not null default now()
);

create index if not exists shared_expenses_group_idx
  on public.shared_expenses (group_id, date desc);

-- Harcamanın kişilere nasıl bölündüğü. Bir harcamanın payları toplamı = tutarı.
create table if not exists public.expense_splits (
  expense_id uuid   not null references public.shared_expenses (id) on delete cascade,
  user_id    uuid   not null,
  amount     bigint not null check (amount > 0),
  primary key (expense_id, user_id)
);

-- ---------------------------------------------------------------------
-- 2. Yeni kullanıcı için otomatik profil
-- ---------------------------------------------------------------------

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    left(coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ), 120),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Bu dosya çalıştırılmadan önce kayıt olmuş kullanıcılar için
insert into public.profiles (id, full_name)
select id,
       left(coalesce(nullif(trim(raw_user_meta_data ->> 'full_name'), ''),
                     split_part(coalesce(email, ''), '@', 1)), 120)
from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 3. RLS yardımcıları
-- (security definer: group_members politikası kendini sorgulayıp
--  sonsuz döngüye girmesin)
-- ---------------------------------------------------------------------

create or replace function private.is_group_member(p_group uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members
    where group_id = p_group and user_id = (select auth.uid())
  );
$$;

create or replace function private.shares_group_with(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user
  );
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_group_member(uuid)   to authenticated;
grant execute on function private.shares_group_with(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 4. Tablo yetkileri: anonim hiçbir şey yapamaz, girişli kullanıcı
--    yalnızca gerekenleri yapar (hangi satırlar: aşağıdaki RLS).
-- ---------------------------------------------------------------------

revoke all on
  public.profiles, public.transactions, public.recurring_rules, public.budget_limits,
  public.savings_goals, public.savings_deposits, public.expense_groups,
  public.group_members, public.shared_expenses, public.expense_splits
from anon, authenticated;

grant usage on schema public to authenticated;

grant select                         on public.profiles to authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;

grant select, insert, update, delete on public.transactions     to authenticated;
grant select, insert, update, delete on public.recurring_rules  to authenticated;
grant select, insert, update, delete on public.budget_limits    to authenticated;
grant select, insert, update, delete on public.savings_goals    to authenticated;
grant select, insert, update, delete on public.savings_deposits to authenticated;

-- Grup tablolarına yazma yalnızca 6. bölümdeki fonksiyonlarla olur.
grant select, delete on public.expense_groups  to authenticated;
grant select         on public.group_members   to authenticated;
grant select, delete on public.shared_expenses to authenticated;
grant select         on public.expense_splits  to authenticated;

-- ---------------------------------------------------------------------
-- 5. Row Level Security
-- ---------------------------------------------------------------------

alter table public.profiles         enable row level security;
alter table public.transactions     enable row level security;
alter table public.recurring_rules  enable row level security;
alter table public.budget_limits    enable row level security;
alter table public.savings_goals    enable row level security;
alter table public.savings_deposits enable row level security;
alter table public.expense_groups   enable row level security;
alter table public.group_members    enable row level security;
alter table public.shared_expenses  enable row level security;
alter table public.expense_splits   enable row level security;

-- profiles: kendi profilin + aynı gruptaki arkadaşlarının adı
drop policy if exists "profiles: kendini ve grup arkadaslarini gor" on public.profiles;
create policy "profiles: kendini ve grup arkadaslarini gor"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_group_with(id));

drop policy if exists "profiles: kendini guncelle" on public.profiles;
create policy "profiles: kendini guncelle"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Kişisel tablolar: yalnızca sahibi
drop policy if exists "transactions: sahibi" on public.transactions;
create policy "transactions: sahibi"
  on public.transactions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "recurring_rules: sahibi" on public.recurring_rules;
create policy "recurring_rules: sahibi"
  on public.recurring_rules for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "budget_limits: sahibi" on public.budget_limits;
create policy "budget_limits: sahibi"
  on public.budget_limits for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "savings_goals: sahibi" on public.savings_goals;
create policy "savings_goals: sahibi"
  on public.savings_goals for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "savings_deposits: sahibi" on public.savings_deposits;
create policy "savings_deposits: sahibi"
  on public.savings_deposits for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    -- Başkasının hedefine para eklenemez
    and exists (
      select 1 from public.savings_goals g
      where g.id = goal_id and g.user_id = (select auth.uid())
    )
  );

-- Gruplar: yalnızca üyeler görür, yalnızca kuran siler
drop policy if exists "expense_groups: uyeler gorur" on public.expense_groups;
create policy "expense_groups: uyeler gorur"
  on public.expense_groups for select to authenticated
  using (private.is_group_member(id));

drop policy if exists "expense_groups: kuran siler" on public.expense_groups;
create policy "expense_groups: kuran siler"
  on public.expense_groups for delete to authenticated
  using (created_by = (select auth.uid()));

drop policy if exists "group_members: uyeler gorur" on public.group_members;
create policy "group_members: uyeler gorur"
  on public.group_members for select to authenticated
  using (private.is_group_member(group_id));

drop policy if exists "shared_expenses: uyeler gorur" on public.shared_expenses;
create policy "shared_expenses: uyeler gorur"
  on public.shared_expenses for select to authenticated
  using (private.is_group_member(group_id));

drop policy if exists "shared_expenses: ekleyen veya grubu kuran siler" on public.shared_expenses;
create policy "shared_expenses: ekleyen veya grubu kuran siler"
  on public.shared_expenses for delete to authenticated
  using (
    private.is_group_member(group_id)
    and (
      created_by = (select auth.uid())
      or exists (
        select 1 from public.expense_groups g
        where g.id = group_id and g.created_by = (select auth.uid())
      )
    )
  );

drop policy if exists "expense_splits: uyeler gorur" on public.expense_splits;
create policy "expense_splits: uyeler gorur"
  on public.expense_splits for select to authenticated
  using (
    exists (
      select 1 from public.shared_expenses e
      where e.id = expense_id and private.is_group_member(e.group_id)
    )
  );

-- ---------------------------------------------------------------------
-- 6. Uygulamanın çağırdığı fonksiyonlar (RPC)
-- ---------------------------------------------------------------------

-- Grup kur ve kuranı üye yap (tek işlemde).
create or replace function public.create_group(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id   uuid;
begin
  if v_user is null then
    raise exception 'Giriş yapmalısın.';
  end if;
  insert into public.expense_groups (name, created_by)
  values (trim(p_name), v_user)
  returning id into v_id;
  insert into public.group_members (group_id, user_id) values (v_id, v_user);
  return v_id;
end;
$$;

-- Katılmadan önce davetin hangi gruba ait olduğunu göster.
create or replace function public.preview_group(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'member_count', (select count(*) from public.group_members m where m.group_id = g.id),
    'is_member', private.is_group_member(g.id)
  )
  from public.expense_groups g
  where g.invite_code = p_code and auth.uid() is not null;
$$;

-- Davet koduyla gruba katıl.
create or replace function public.join_group(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id   uuid;
begin
  if v_user is null then
    raise exception 'Giriş yapmalısın.';
  end if;
  select id into v_id from public.expense_groups where invite_code = p_code;
  if v_id is null then
    raise exception 'Davet kodu geçersiz.';
  end if;
  insert into public.group_members (group_id, user_id)
  values (v_id, v_user)
  on conflict do nothing;
  return v_id;
end;
$$;

-- Ortak harcama + paylarını tek işlemde kaydet ve doğrula.
-- p_splits: [{"user_id": "...", "amount": 3334}, ...]
create or replace function public.create_shared_expense(
  p_group       uuid,
  p_description text,
  p_amount      bigint,
  p_paid_by     uuid,
  p_date        date,
  p_splits      jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id   uuid;
begin
  if v_user is null or not private.is_group_member(p_group) then
    raise exception 'Bu grubun üyesi değilsin.';
  end if;
  if not exists (
    select 1 from public.group_members where group_id = p_group and user_id = p_paid_by
  ) then
    raise exception 'Ödeyen kişi bu grubun üyesi değil.';
  end if;
  if p_splits is null or jsonb_typeof(p_splits) <> 'array' or jsonb_array_length(p_splits) = 0 then
    raise exception 'Harcama en az bir kişiye bölünmeli.';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_splits) as s(user_id uuid, amount bigint)
    where s.amount is null or s.amount <= 0
       or not exists (
         select 1 from public.group_members m
         where m.group_id = p_group and m.user_id = s.user_id
       )
  ) then
    raise exception 'Paylar yalnızca grup üyelerine ve sıfırdan büyük olabilir.';
  end if;
  if (select sum(s.amount) from jsonb_to_recordset(p_splits) as s(amount bigint)) <> p_amount then
    raise exception 'Payların toplamı harcama tutarına eşit olmalı.';
  end if;

  insert into public.shared_expenses (group_id, description, amount, paid_by, created_by, date)
  values (p_group, trim(p_description), p_amount, p_paid_by, v_user, p_date)
  returning id into v_id;

  -- Aynı kişi iki kez gönderilirse birincil anahtar hata verir ve her şey geri alınır.
  insert into public.expense_splits (expense_id, user_id, amount)
  select v_id, s.user_id, s.amount
  from jsonb_to_recordset(p_splits) as s(user_id uuid, amount bigint);

  return v_id;
end;
$$;

-- Grup listesi (RLS çağıran kullanıcıya göre uygulanır).
create or replace function public.my_groups()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'member_count', (select count(*) from public.group_members m where m.group_id = g.id),
    'total', (select coalesce(sum(e.amount), 0) from public.shared_expenses e where e.group_id = g.id)
  ) order by g.created_at desc), '[]'::jsonb)
  from public.expense_groups g;
$$;

-- Bir grubun ekranı için gereken her şey. Üye değilse null döner.
create or replace function public.group_detail(p_group uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'created_by', g.created_by,
    'invite_code', g.invite_code,
    'members', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.user_id, 'full_name', p.full_name, 'avatar_url', p.avatar_url
      ) order by m.joined_at, m.user_id), '[]'::jsonb)
      from public.group_members m
      left join public.profiles p on p.id = m.user_id
      where m.group_id = g.id
    ),
    'expenses', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', e.id, 'description', e.description, 'amount', e.amount,
        'paid_by', e.paid_by, 'created_by', e.created_by, 'date', e.date,
        'splits', (
          select coalesce(jsonb_agg(jsonb_build_object('user_id', s.user_id, 'amount', s.amount)), '[]'::jsonb)
          from public.expense_splits s where s.expense_id = e.id
        )
      ) order by e.date desc, e.created_at desc), '[]'::jsonb)
      from public.shared_expenses e
      where e.group_id = g.id
    )
  )
  from public.expense_groups g
  where g.id = p_group;
$$;

-- Bütçe limitlerinin tamamını tek işlemde değiştir.
-- p_limits: [{"category": "market", "monthly_limit": 500000}, ...]
create or replace function public.set_budget_limits(p_limits jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.budget_limits where user_id = auth.uid();
  insert into public.budget_limits (user_id, category, monthly_limit)
  select auth.uid(), l.category, l.monthly_limit
  from jsonb_to_recordset(p_limits) as l(category text, monthly_limit bigint);
end;
$$;

-- Tekrarlayan işlemin bir ayını onayla: işlem + "bu ay tamam" tek seferde.
create or replace function public.confirm_recurring(p_rule uuid, p_month text, p_date date)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.recurring_rules;
begin
  select * into r from public.recurring_rules where id = p_rule for update;
  if not found then
    raise exception 'Tekrarlayan işlem bulunamadı.';
  end if;
  if to_char(p_date, 'YYYY-MM') <> p_month then
    raise exception 'Tarih ve ay uyuşmuyor.';
  end if;
  if p_month = any (r.handled) then
    return; -- başka bir cihazda zaten onaylanmış veya atlanmış
  end if;
  insert into public.transactions
    (type, amount, category, date, description, recurring_rule_id, recurring_month)
  values (r.type, r.amount, r.category, p_date, r.description, r.id, p_month)
  on conflict (recurring_rule_id, recurring_month) do nothing;
  update public.recurring_rules set handled = array_append(handled, p_month) where id = p_rule;
end;
$$;

create or replace function public.skip_recurring(p_rule uuid, p_month text)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.recurring_rules
  set handled = array_append(handled, p_month)
  where id = p_rule and not (p_month = any (handled));
$$;

create or replace function public.undo_recurring(p_rule uuid, p_month text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.transactions where recurring_rule_id = p_rule and recurring_month = p_month;
  update public.recurring_rules set handled = array_remove(handled, p_month) where id = p_rule;
end;
$$;

-- Eski (localStorage) verileri hesaba aktar. Tekrar çağrılırsa kopya oluşturmaz.
create or replace function public.import_local_data(p_data jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  g jsonb;
  v_goal uuid;
begin
  insert into public.transactions (type, amount, category, date, description, import_key)
  select t.type, t.amount, t.category, t.date, left(t.description, 120), t.key
  from jsonb_to_recordset(coalesce(p_data -> 'transactions', '[]'))
    as t(key text, type text, amount bigint, category text, date date, description text)
  on conflict (user_id, import_key) do nothing;

  insert into public.recurring_rules (type, amount, category, description, start_date, handled, import_key)
  select r.type, r.amount, r.category, left(r.description, 120), r.start_date,
         array(select jsonb_array_elements_text(coalesce(r.handled, '[]'))), r.key
  from jsonb_to_recordset(coalesce(p_data -> 'recurring', '[]'))
    as r(key text, type text, amount bigint, category text, description text, start_date date, handled jsonb)
  on conflict (user_id, import_key) do nothing;

  -- Hesapta zaten limit varsa o kategoriye dokunma.
  insert into public.budget_limits (category, monthly_limit)
  select l.category, l.monthly_limit
  from jsonb_to_recordset(coalesce(p_data -> 'limits', '[]')) as l(category text, monthly_limit bigint)
  on conflict (user_id, category) do nothing;

  for g in select * from jsonb_array_elements(coalesce(p_data -> 'goals', '[]')) loop
    insert into public.savings_goals (name, target, import_key)
    values (left(g ->> 'name', 60), (g ->> 'target')::bigint, g ->> 'key')
    on conflict (user_id, import_key) do nothing;

    select id into v_goal from public.savings_goals
    where user_id = auth.uid() and import_key = g ->> 'key';

    insert into public.savings_deposits (goal_id, amount, date, import_key)
    select v_goal, d.amount, d.date, d.key
    from jsonb_to_recordset(coalesce(g -> 'deposits', '[]')) as d(key text, amount bigint, date date)
    on conflict (user_id, import_key) do nothing;
  end loop;
end;
$$;

-- Fonksiyonları yalnızca girişli kullanıcılar çağırabilir.
revoke execute on function
  public.create_group(text), public.preview_group(text), public.join_group(text),
  public.create_shared_expense(uuid, text, bigint, uuid, date, jsonb),
  public.my_groups(), public.group_detail(uuid), public.set_budget_limits(jsonb),
  public.confirm_recurring(uuid, text, date), public.skip_recurring(uuid, text),
  public.undo_recurring(uuid, text), public.import_local_data(jsonb)
from public, anon;

grant execute on function
  public.create_group(text), public.preview_group(text), public.join_group(text),
  public.create_shared_expense(uuid, text, bigint, uuid, date, jsonb),
  public.my_groups(), public.group_detail(uuid), public.set_budget_limits(jsonb),
  public.confirm_recurring(uuid, text, date), public.skip_recurring(uuid, text),
  public.undo_recurring(uuid, text), public.import_local_data(jsonb)
to authenticated;

-- ---------------------------------------------------------------------
-- 8. Kartlarım (ayrıca supabase/kartlar.sql olarak da var)
-- ---------------------------------------------------------------------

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
