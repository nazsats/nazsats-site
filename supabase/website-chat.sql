-- Count paid calls before sending any question to OpenAI.
-- No names, email addresses, IP addresses or conversation text are stored here.
create table if not exists public.website_chat_usage (
  usage_day date not null,
  bucket text not null,
  calls integer not null check (calls >= 0),
  primary key (usage_day, bucket)
);

alter table public.website_chat_usage enable row level security;
revoke all on public.website_chat_usage from public, anon, authenticated;
grant select, insert, update, delete on public.website_chat_usage to service_role;

create or replace function public.reserve_website_chat(client_key text)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  today date := (now() at time zone 'UTC')::date;
  global_calls integer;
begin
  if client_key is null or client_key !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  insert into public.website_chat_usage (usage_day, bucket, calls)
  values (today, 'global', 0)
  on conflict do nothing;

  -- Serialize reservations so parallel requests cannot exceed the daily limits.
  select calls into global_calls
  from public.website_chat_usage
  where usage_day = today and bucket = 'global'
  for update;

  if global_calls >= 60 or exists (
    select 1 from public.website_chat_usage
    where usage_day = today and bucket = client_key and calls >= 12
  ) then
    return false;
  end if;

  if global_calls = 0 then
    delete from public.website_chat_usage where usage_day < today - 2;
  end if;

  insert into public.website_chat_usage as current_usage (usage_day, bucket, calls)
  values (today, client_key, 1)
  on conflict (usage_day, bucket) do update set calls = current_usage.calls + 1;

  update public.website_chat_usage set calls = calls + 1
  where usage_day = today and bucket = 'global';

  return true;
end;
$$;

revoke all on function public.reserve_website_chat(text) from public, anon, authenticated;
grant execute on function public.reserve_website_chat(text) to service_role;
