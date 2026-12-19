-- SolarSage PV Studio: subscription payments (Paystack). Run once in the Supabase SQL Editor after 001 and 002.
-- Only the payment function (service role) writes here; members can read their company's payments.
create table if not exists public.payments (
  reference text primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  amount_kes numeric not null,
  seats int not null,
  months int not null,
  paid_by text,
  paid_at timestamptz not null default now(),
  subscribed_until timestamptz
);
alter table public.payments enable row level security;
drop policy if exists "members read payments" on public.payments;
create policy "members read payments" on public.payments for select using (public.is_member(company_id));
revoke insert, update, delete on public.payments from authenticated, anon;
