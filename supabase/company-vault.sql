create table if not exists public.company_vault_browsers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  proof_hash text not null check (proof_hash ~ '^[0-9a-f]{64}$'),
  ip inet not null,
  label text not null,
  agent text not null,
  requested_at timestamptz not null default now(),
  unique (user_id, proof_hash, ip)
);

create table if not exists public.company_vault_access (
  id int primary key check (id = 1),
  reviewer_id uuid not null,
  reviewer_email text not null,
  approved_browser_id uuid references public.company_vault_browsers(id)
);

create table if not exists public.company_vault_documents (
  id uuid primary key,
  title text not null check (char_length(title) between 1 and 180),
  current_version uuid not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.company_vault_versions (
  id uuid primary key,
  document_id uuid not null references public.company_vault_documents(id),
  filename text not null,
  size_bytes integer not null check (size_bytes between 1 and 3145728),
  uploaded_by uuid not null,
  created_at timestamptz not null default now()
);
create index if not exists company_vault_version_history on public.company_vault_versions (document_id, created_at desc);

alter table public.company_vault_access enable row level security;
alter table public.company_vault_browsers enable row level security;
alter table public.company_vault_documents enable row level security;
alter table public.company_vault_versions enable row level security;
revoke all on public.company_vault_access, public.company_vault_browsers, public.company_vault_documents,
  public.company_vault_versions from public, anon, authenticated;
grant select, insert, update on public.company_vault_access, public.company_vault_browsers to service_role;
grant select, insert, update on public.company_vault_documents, public.company_vault_versions to service_role;

insert into storage.buckets (id, name, public, file_size_limit)
values ('company-vault', 'company-vault', false, 3145728)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists company_vault_server_only on storage.objects;
create policy company_vault_server_only on storage.objects as restrictive for all to anon, authenticated
using (bucket_id <> 'company-vault') with check (bucket_id <> 'company-vault');

create or replace function public.commit_company_vault_version(
  doc uuid, version uuid, previous_version uuid, doc_title text,
  file_name text, file_size integer, actor uuid, browser uuid
) returns boolean language plpgsql set search_path = '' as $$
begin
  if browser is not null then
    perform 1 from public.company_vault_access
    where id = 1 and reviewer_id = actor and approved_browser_id = browser for share;
    if not found then return false; end if;
  end if;

  if previous_version is null then
    insert into public.company_vault_documents (id, title, current_version)
    values (doc, doc_title, version) on conflict do nothing;
  else
    update public.company_vault_documents set title = doc_title, current_version = version, updated_at = now()
    where id = doc and current_version = previous_version;
  end if;
  if not found then return false; end if;

  insert into public.company_vault_versions (id, document_id, filename, size_bytes, uploaded_by)
  values (version, doc, file_name, file_size, actor);
  return true;
end;
$$;
revoke all on function public.commit_company_vault_version(uuid, uuid, uuid, text, text, integer, uuid, uuid) from public, anon, authenticated;
grant execute on function public.commit_company_vault_version(uuid, uuid, uuid, text, text, integer, uuid, uuid) to service_role;
