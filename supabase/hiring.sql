begin;

create table if not exists public.hiring_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'pending'
    check (status in ('pending', 'reviewing', 'shortlisted', 'selected', 'rejected')),
  browser_key text not null unique check (browser_key ~ '^[a-f0-9]{64}$'),
  receipt_hash text not null unique check (receipt_hash ~ '^[a-f0-9]{64}$'),
  name text not null check (char_length(name) between 2 and 100),
  email text not null unique check (email = lower(email) and char_length(email) <= 200),
  phone text not null unique check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  track text not null check (track in ('engineering', 'design', 'marketing', 'data', 'operations', 'other')),
  engagement text not null check (engagement in ('internship', 'full_time', 'part_time', 'freelance', 'ambassador')),
  availability text not null check (char_length(availability) between 1 and 80),
  salary integer check (salary between 0 and 10000000),
  currency text not null check (currency in ('INR', 'USD', 'EUR', 'GBP', 'AED')),
  experience text not null check (char_length(experience) between 15 and 1400),
  notes text check (char_length(notes) <= 1000),
  links jsonb not null default '{}' check (jsonb_typeof(links) = 'object'),
  responses jsonb not null check (jsonb_typeof(responses) = 'array' and jsonb_array_length(responses) = 4)
);

create index if not exists hiring_applications_created_at on public.hiring_applications (created_at desc);
create index if not exists hiring_applications_status_created_at on public.hiring_applications (status, created_at desc);
alter table public.hiring_applications enable row level security;
revoke all on public.hiring_applications from public, anon, authenticated;
grant select, insert, update on public.hiring_applications to service_role;

create table if not exists public.hiring_attempts (
  usage_day date not null,
  stage text not null check (stage in ('submit', 'questions', 'status')),
  bucket text not null,
  attempts integer not null check (attempts >= 0),
  primary key (usage_day, stage, bucket)
);

alter table public.hiring_attempts enable row level security;
revoke all on public.hiring_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.hiring_attempts to service_role;

create or replace function public.reserve_hiring_attempt(stage text, browser_key text, network_key text)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  today date := (now() at time zone 'UTC')::date;
  request_stage text := stage;
  browser_bucket text := 'browser:' || browser_key;
  network_bucket text := 'network:' || network_key;
  max_global integer;
  max_browser integer;
  max_network integer;
  global_attempts integer;
begin
  if browser_key is null or browser_key !~ '^[a-f0-9]{64}$'
     or network_key is null or network_key !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  case request_stage
    when 'submit' then max_global := 180; max_browser := 5; max_network := 12;
    when 'questions' then max_global := 32; max_browser := 2; max_network := 6;
    when 'status' then max_global := 1000; max_browser := 100; max_network := 60;
    else return false;
  end case;

  -- Take the same lock before checking or changing the related buckets.
  insert into public.hiring_attempts (usage_day, stage, bucket, attempts)
  values (today, request_stage, 'global', 0)
  on conflict do nothing;

  select counter.attempts into global_attempts
  from public.hiring_attempts as counter
  where counter.usage_day = today and counter.stage = request_stage and counter.bucket = 'global'
  for update;

  if global_attempts >= max_global or exists (
    select 1 from public.hiring_attempts as counter
    where counter.usage_day = today and counter.stage = request_stage and (
      (counter.bucket = browser_bucket and counter.attempts >= max_browser)
      or (counter.bucket = network_bucket and counter.attempts >= max_network)
    )
  ) then
    return false;
  end if;

  if global_attempts = 0 then
    delete from public.hiring_attempts as counter
    where counter.usage_day < today - 2 and counter.stage = request_stage;
  end if;

  insert into public.hiring_attempts as counter (usage_day, stage, bucket, attempts)
  values (today, request_stage, 'global', 1),
         (today, request_stage, browser_bucket, 1),
         (today, request_stage, network_bucket, 1)
  on conflict on constraint hiring_attempts_pkey
  do update set attempts = counter.attempts + 1;

  return true;
end;
$$;

revoke all on function public.reserve_hiring_attempt(text, text, text) from public, anon, authenticated;
grant execute on function public.reserve_hiring_attempt(text, text, text) to service_role;

commit;
