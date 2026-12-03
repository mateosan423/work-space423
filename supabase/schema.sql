-- Esquema de la base de datos de work-space423 (La Taberna) en Supabase.
-- Cómo usarlo: en tu proyecto de Supabase → SQL Editor → New query → pega todo esto → Run.
-- Se puede ejecutar varias veces sin romper nada.

-- Perfil público de cada jugador: apodo y datos de la tabla de clasificación (todos pueden leerlo).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 3 and 16 and nickname ~ '^[A-Za-z0-9_-]+$'),
  mastered integer not null default 0,
  played_seconds integer not null default 0,
  wins integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_nickname_lower on public.profiles (lower(nickname));
create index if not exists profiles_ranking on public.profiles (mastered desc, played_seconds desc);

-- Partida guardada de cada jugador (progreso de práctica, tiempo, dificultad…). Solo la ve su dueño.
create table if not exists public.saves (
  id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.saves enable row level security;

drop policy if exists "perfiles visibles para todos" on public.profiles;
create policy "perfiles visibles para todos" on public.profiles for select using (true);
drop policy if exists "cada uno actualiza su perfil" on public.profiles;
create policy "cada uno actualiza su perfil" on public.profiles for update
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "cada uno ve su partida" on public.saves;
create policy "cada uno ve su partida" on public.saves for select using (auth.uid() = id);
drop policy if exists "cada uno crea su partida" on public.saves;
create policy "cada uno crea su partida" on public.saves for insert with check (auth.uid() = id);
drop policy if exists "cada uno guarda su partida" on public.saves;
create policy "cada uno guarda su partida" on public.saves for update
  using (auth.uid() = id) with check (auth.uid() = id);

-- El apodo no se puede cambiar desde el juego: solo las cifras de la tabla.
revoke update on public.profiles from authenticated, anon;
grant update (mastered, played_seconds, wins, updated_at) on public.profiles to authenticated;

-- Al registrarse, se crean automáticamente el perfil (con el apodo elegido) y una partida vacía.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nickname) values (new.id, new.raw_user_meta_data ->> 'nickname');
  insert into public.saves (id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
