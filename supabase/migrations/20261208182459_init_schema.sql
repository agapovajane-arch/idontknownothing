-- «Копилка»: профили с ролью, справочник категорий и основная сущность — операции.
-- Применяется командой npx supabase db push только после одобрения студентом.

-- ============ Типы ============
create type public.app_role as enum ('user', 'admin');
create type public.operation_type as enum ('income', 'expense');

-- ============ Таблицы ============

-- Профиль пользователя: email и роль. Строка создаётся триггером при регистрации.
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  role       public.app_role not null default 'user',
  created_at timestamptz not null default now()
);

-- Справочник категорий: читают все вошедшие, меняет только администратор.
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 40),
  kind       public.operation_type not null,
  created_at timestamptz not null default now(),
  unique (name, kind)
);

-- Операция (основная сущность): доход или расход пользователя.
create table public.operations (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  amount_kopecks bigint not null check (amount_kopecks > 0 and amount_kopecks <= 100000000000),
  type           public.operation_type not null,
  category_id    uuid not null references public.categories (id) on delete restrict,
  date           date not null,
  comment        text check (comment is null or char_length(comment) <= 200),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index operations_owner_date_idx on public.operations (owner_id, date desc);
create index operations_category_idx on public.operations (category_id);

-- ============ Функции и триггеры ============

-- Профиль на каждого нового пользователя Auth, роль всегда 'user'.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Администратор ли текущий пользователь. security definer: политика на profiles,
-- которая сама читает profiles, ушла бы в бесконечную рекурсию.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- Серверная проверка операции. Срабатывает и на прямой POST/PATCH к API Supabase.
-- Коды сообщений kopilka:* интерфейс переводит в понятный текст (lib/db-errors.ts).
create function public.check_operation()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  category_kind public.operation_type;
begin
  -- Владелец — всегда тот, кто пишет. Чужой owner_id подставить нельзя, сменить — тоже.
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.owner_id := auth.uid();
    end if;
  else
    new.owner_id := old.owner_id;
    new.created_at := old.created_at;
  end if;

  select kind into category_kind from public.categories where id = new.category_id;
  if category_kind is null then
    raise exception 'kopilka:category_not_found' using errcode = 'P0001';
  end if;
  if category_kind <> new.type then
    raise exception 'kopilka:category_type_mismatch' using errcode = 'P0001';
  end if;

  if new.date > ((now() at time zone 'Europe/Moscow')::date + 1) then
    raise exception 'kopilka:date_in_future' using errcode = 'P0001';
  end if;
  if new.date < date '2000-01-01' then
    raise exception 'kopilka:date_too_old' using errcode = 'P0001';
  end if;

  if new.comment is not null then
    new.comment := nullif(btrim(new.comment), '');
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger operations_check
  before insert or update on public.operations
  for each row execute function public.check_operation();

-- Админка: email, роль и число операций каждого пользователя — без сумм.
-- Права администратора проверяются здесь, на сервере, а не скрытием кнопки.
create function public.admin_user_stats()
returns table (email text, role public.app_role, operations_count bigint, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'kopilka:admin_only' using errcode = '42501';
  end if;
  return query
    select p.email, p.role, count(o.id), p.created_at
    from public.profiles p
    left join public.operations o on o.owner_id = p.id
    group by p.id
    order by p.created_at;
end;
$$;

-- ============ RLS ============
alter table public.profiles   enable row level security;
alter table public.categories enable row level security;
alter table public.operations enable row level security;

-- profiles: свою строку читает каждый, все строки — администратор. Писать нельзя никому
-- из клиентов: grant на insert/update/delete нет, роль меняется только в SQL Editor.
create policy "profiles: читать свою строку или админ"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

-- categories: справочник, читают все вошедшие; меняет только администратор.
create policy "categories: читать всем вошедшим"
  on public.categories for select to authenticated
  using (true);
create policy "categories: добавлять только админ"
  on public.categories for insert to authenticated
  with check ((select public.is_admin()));
create policy "categories: менять только админ"
  on public.categories for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "categories: удалять только админ"
  on public.categories for delete to authenticated
  using ((select public.is_admin()));

-- operations: только свои строки, на чтение и на запись. Администратор чужих операций
-- не видит (запрет 7 в CLAUDE.md) — для админки есть admin_user_stats().
create policy "operations: читать свои"
  on public.operations for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "operations: добавлять свои"
  on public.operations for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "operations: менять свои"
  on public.operations for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "operations: удалять свои"
  on public.operations for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ============ Явные права (Supabase не открывает таблицы для REST без grant) ============
revoke all on public.profiles, public.categories, public.operations from anon, authenticated;

grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.operations to authenticated;

revoke all on function public.is_admin(), public.admin_user_stats(), public.check_operation(), public.handle_new_user() from public, anon;
grant execute on function public.is_admin(), public.admin_user_stats() to authenticated;

-- ============ Справочник категорий ============
insert into public.categories (name, kind) values
  ('Продукты', 'expense'),
  ('Транспорт', 'expense'),
  ('Жильё', 'expense'),
  ('Кафе', 'expense'),
  ('Здоровье', 'expense'),
  ('Другие расходы', 'expense'),
  ('Зарплата', 'income'),
  ('Подработка', 'income'),
  ('Другие доходы', 'income');
