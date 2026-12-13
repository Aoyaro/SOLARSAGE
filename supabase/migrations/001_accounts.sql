-- SolarSage PV Studio: accounts, 7-day trial and cloud projects.
-- Run once in Supabase: SQL Editor > New query > paste all of this > Run. Safe to run again.

-- One row per user. Trial and subscription dates are set here, never by the app.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default now() + interval '7 days',
  subscribed_until timestamptz,
  is_owner boolean not null default false
);
alter table public.profiles enable row level security;
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select using (auth.uid() = id);
-- No insert/update/delete policies: users cannot extend their own trial or mark themselves paid.

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
-- Users who signed up before this script ran:
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

-- Projects: the whole design as JSON, one row per project per user.
create table if not exists public.projects (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  id text not null,
  name text not null default '',
  data jsonb not null,
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, id)
);
alter table public.projects enable row level security;
drop policy if exists "own projects" on public.projects;
create policy "own projects" on public.projects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- To make yourself the owner (never locked out), run this with your sign-in email:
-- update public.profiles set is_owner = true where id = (select id from auth.users where email = 'YOUR-EMAIL');
