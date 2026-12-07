begin;

create table if not exists public.compliance_review_brief (
  id text primary key check (id = 'current'),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists public.compliance_review_links (
  id uuid primary key default gen_random_uuid(),
  invite_hash text not null unique check (invite_hash ~ '^[a-f0-9]{64}$'),
  session_hash text unique check (session_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  claimed_at timestamptz,
  revoked_at timestamptz,
  check ((session_hash is null) = (claimed_at is null))
);

alter table public.compliance_review_brief enable row level security;
alter table public.compliance_review_links enable row level security;
revoke all on public.compliance_review_brief, public.compliance_review_links from public, anon, authenticated;
grant select, insert, update on public.compliance_review_brief, public.compliance_review_links to service_role;

commit;
