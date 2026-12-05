-- Install once on an existing Nanchon ledger. Generate a new high-entropy
-- invitation code offline; store its lowercase SHA-256 hash, never the code.
create table public.ledger_invitation (
  singleton boolean primary key default true check(singleton),
  code_hash text not null check(code_hash ~ '^[0-9a-f]{64}$')
);
alter table public.ledger_invitation enable row level security;
revoke all on public.ledger_invitation from public, anon, authenticated;
grant select on public.ledger_invitation to service_role;
grant insert on public.ledger_members to service_role;
-- Insert or rotate the hash using the Supabase SQL Editor:
-- insert into public.ledger_invitation(singleton, code_hash)
-- values(true, 'YOUR_64_HEX_SHA256_HASH')
-- on conflict(singleton) do update set code_hash = excluded.code_hash;
