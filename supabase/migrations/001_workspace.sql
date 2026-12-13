-- SolarSage PV Studio: companies, staff roles, project stages, history, 7-day trial.
-- Run once in Supabase: SQL Editor > New query > paste all of this > Run. Safe to run again.
-- Roles:  admin, technician, designer, sales, pm (project manager)
-- Stages: site_visit -> design -> proposal -> won | lost -> implementation -> commissioned

-- Platform owner flag (you): never locked out, sees the formulas.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  is_owner boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select using (auth.uid() = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles (id, email) select id, email from auth.users on conflict (id) do nothing;

-- A company workspace. Trial and subscription live here and are only changed by you (SQL) or the payment hook.
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default now() + interval '7 days',
  subscribed_until timestamptz
);
alter table public.companies enable row level security;

create table if not exists public.members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  roles text[] not null default '{}',
  added_at timestamptz not null default now(),
  primary key (company_id, user_id)
);
alter table public.members enable row level security;

create table if not exists public.invites (
  company_id uuid not null references public.companies(id) on delete cascade,
  email text not null,
  roles text[] not null default '{technician}',
  invited_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (company_id, email)
);
alter table public.invites enable row level security;

create or replace function public.is_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where company_id = c and user_id = auth.uid()) $$;
create or replace function public.has_role(c uuid, r text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where company_id = c and user_id = auth.uid() and (roles && r or 'admin' = any(roles))) $$;

drop policy if exists "members read company" on public.companies;
create policy "members read company" on public.companies for select using (public.is_member(id));
drop policy if exists "admin renames company" on public.companies;
create policy "admin renames company" on public.companies for update using (public.has_role(id, '{admin}'));
revoke update on public.companies from authenticated;
grant update (name) on public.companies to authenticated;

drop policy if exists "members see team" on public.members;
create policy "members see team" on public.members for select using (public.is_member(company_id));
drop policy if exists "admin changes roles" on public.members;
create policy "admin changes roles" on public.members for update using (public.has_role(company_id, '{admin}'));
drop policy if exists "admin removes staff" on public.members;
create policy "admin removes staff" on public.members for delete using (public.has_role(company_id, '{admin}') and user_id <> auth.uid());
revoke update on public.members from authenticated;
grant update (roles) on public.members to authenticated;

drop policy if exists "admin manages invites" on public.invites;
create policy "admin manages invites" on public.invites for all using (public.has_role(company_id, '{admin}')) with check (public.has_role(company_id, '{admin}'));

-- Create a company: you become its admin with every role.
create or replace function public.create_company(company_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid; em text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select email into em from auth.users where id = auth.uid();
  insert into companies (name, created_by) values (trim(company_name), auth.uid()) returning id into cid;
  insert into members (company_id, user_id, email, roles) values (cid, auth.uid(), em, '{admin,technician,designer,sales,pm}');
  return cid;
end $$;

-- Join every company that invited this email. Called by the app after sign-in.
create or replace function public.accept_invites() returns int
language plpgsql security definer set search_path = public as $$
declare em text; n int;
begin
  select lower(email) into em from auth.users where id = auth.uid();
  insert into members (company_id, user_id, email, roles)
    select company_id, auth.uid(), em, roles from invites where lower(email) = em
    on conflict (company_id, user_id) do update set roles = excluded.roles;
  get diagnostics n = row_count;
  delete from invites where lower(email) = em;
  return n;
end $$;

-- Projects: the design as JSON plus its stage. The stage only changes through set_stage().
create table if not exists public.projects (
  company_id uuid not null references public.companies(id) on delete cascade,
  id text not null,
  name text not null default '',
  stage text not null default 'site_visit' check (stage in ('site_visit','design','proposal','won','lost','implementation','commissioned')),
  data jsonb not null,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) default auth.uid(),
  deleted boolean not null default false,
  primary key (company_id, id)
);
alter table public.projects enable row level security;

-- Who may edit a project's data at each stage (admin always may).
create or replace function public.can_edit(c uuid, s text) returns boolean
language sql stable as $$
  select case s
    when 'site_visit' then public.has_role(c, '{technician,designer}')
    when 'design' then public.has_role(c, '{designer}')
    when 'proposal' then public.has_role(c, '{sales,designer}')
    when 'won' then public.has_role(c, '{pm,sales}')
    when 'implementation' then public.has_role(c, '{pm}')
    else public.has_role(c, '{admin}') end $$;

drop policy if exists "team reads projects" on public.projects;
create policy "team reads projects" on public.projects for select using (public.is_member(company_id));
drop policy if exists "start a project" on public.projects;
create policy "start a project" on public.projects for insert with check (stage = 'site_visit' and public.has_role(company_id, '{technician,designer}'));
drop policy if exists "edit at your stage" on public.projects;
create policy "edit at your stage" on public.projects for update using (public.can_edit(company_id, stage)) with check (public.can_edit(company_id, stage));
revoke update on public.projects from authenticated;
grant update (name, data, updated_at, updated_by, deleted) on public.projects to authenticated;

create table if not exists public.project_events (
  id bigserial primary key,
  company_id uuid not null,
  project_id text not null,
  at timestamptz not null default now(),
  user_id uuid default auth.uid(),
  email text,
  kind text not null check (kind in ('stage','comment')),
  stage_from text,
  stage_to text,
  body text,
  foreign key (company_id, project_id) references public.projects(company_id, id) on delete cascade
);
alter table public.project_events enable row level security;
drop policy if exists "team reads history" on public.project_events;
create policy "team reads history" on public.project_events for select using (public.is_member(company_id));
drop policy if exists "team comments" on public.project_events;
create policy "team comments" on public.project_events for insert with check (kind = 'comment' and user_id = auth.uid() and public.is_member(company_id));

-- Move a project to another stage, if your role allows that step. Logged in the history.
create or replace function public.set_stage(c uuid, pid text, to_stage text, note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare cur text; em text; ok boolean;
begin
  select stage into cur from projects where company_id = c and id = pid for update;
  if cur is null then raise exception 'Project not found'; end if;
  ok := case
    when cur = 'site_visit' and to_stage = 'design' then has_role(c, '{technician,designer}')
    when cur = 'design' and to_stage in ('site_visit','proposal') then has_role(c, '{designer}')
    when cur = 'proposal' and to_stage in ('design','won','lost') then has_role(c, '{sales}')
    when cur = 'lost' and to_stage = 'proposal' then has_role(c, '{sales}')
    when cur = 'won' and to_stage = 'implementation' then has_role(c, '{pm}')
    when cur = 'implementation' and to_stage = 'commissioned' then has_role(c, '{pm}')
    else false end;
  if not ok then raise exception 'Your role cannot move this project from % to %', cur, to_stage; end if;
  select email into em from auth.users where id = auth.uid();
  update projects set stage = to_stage, updated_at = now(), updated_by = auth.uid() where company_id = c and id = pid;
  insert into project_events (company_id, project_id, user_id, email, kind, stage_from, stage_to, body)
    values (c, pid, auth.uid(), em, 'stage', cur, to_stage, nullif(trim(coalesce(note, '')), ''));
end $$;

-- To make yourself the platform owner, run this with your sign-in email:
-- update public.profiles set is_owner = true where email = 'YOUR-EMAIL';
