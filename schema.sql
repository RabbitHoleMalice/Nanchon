-- Voodoo Business Ledger: central PostgreSQL schema for a NEW Supabase project.
-- Run in SQL Editor as the database owner. No public data access.
begin;
create table public.ledger_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.ledger_members enable row level security;
revoke all on public.ledger_members from anon, authenticated;
grant select on public.ledger_members to authenticated;
create policy "Members may see own membership" on public.ledger_members
  for select to authenticated using (user_id = (select auth.uid()));
create table public.payment_records (
  id uuid primary key default gen_random_uuid(),
  date date not null check (date between date '1900-01-01' and date '9999-12-24'),
  account text not null check (length(btrim(account)) between 1 and 200),
  direction text not null default 'incoming' check (direction in ('incoming','outgoing')),
  property text not null default 'n/a' check (char_length(btrim(property)) between 1 and 200),
  cost bigint not null check (cost between 0 and 999999999900),
  paid bigint not null check (paid between 0 and 999999999900),
  affiliation text not null check (affiliation in (
    'Voodoo Boys',
    'Maelstrom',
    'Valentinos',
    'Dyngos',
    'Tyger Claws',
    'Arasaka',
    'Militech',
    'Aldecaldos',
    'The Mox',
    'Scavengers',
    'Dogtown Conglomerate',
    'Wraiths',
    'Sixth Street',
    'NCPD',
    'Trauma',
    'Netwatch',
    'Edgerunners Inc',
    'Lazarus Military Ops',
    'FIA',
    'Cyburai',
    'Barghest',
    'Bakkers',
    'K9s',
    'Resonance',
    'No Affiliation'
  )),
  owed bigint generated always as (cost - paid) stored,
  due_date date not null check (due_date between date and date '9999-12-31'),
  notes text not null default '' check (char_length(notes) <= 4000),
  created_at timestamptz not null default now()
);
create function public.payment_records_default_due_date() returns trigger language plpgsql security invoker set search_path = '' as $$ begin if new.due_date is null then new.due_date := new.date + 7; end if; return new; end; $$;
revoke all on function public.payment_records_default_due_date() from public;
create trigger payment_records_default_due_date before insert or update on public.payment_records for each row execute function public.payment_records_default_due_date();
create index payment_records_created_idx on public.payment_records(created_at desc,id desc);
alter table public.payment_records enable row level security;
revoke all on public.payment_records from anon, authenticated;
grant select, delete on public.payment_records to authenticated;
grant insert (date,account,cost,paid,affiliation,due_date,notes,direction,property), update (date,account,cost,paid,affiliation,due_date,notes,direction,property) on public.payment_records to authenticated;
create policy "Only authorized ledger members may work with records" on public.payment_records
  for all to authenticated
  using (exists (select 1 from public.ledger_members where user_id = (select auth.uid())))
  with check (exists (select 1 from public.ledger_members where user_id = (select auth.uid())));
commit;

-- After creating each user in Authentication > Users, grant access using
-- their exact UUID. Run the following as database owner after replacing the UUID:
-- insert into public.ledger_members (user_id) values ('00000000-0000-0000-0000-000000000000');
-- To revoke access, delete their membership (not the accounting records):
-- delete from public.ledger_members where user_id = '00000000-0000-0000-0000-000000000000';
