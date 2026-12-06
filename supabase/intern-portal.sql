begin;

create table if not exists public.intern_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  email text not null unique check (email = lower(btrim(email)) and length(email) between 3 and 254),
  full_name text not null check (length(btrim(full_name)) between 1 and 120),
  role_title text not null default '' check (length(role_title) <= 120),
  starts_on date not null,
  ends_on date check (ends_on >= starts_on),
  shift_start time not null default '12:00',
  shift_end time not null default '16:00' check (shift_end > shift_start),
  enabled boolean not null default true,
  document_status jsonb not null default '{}' check (jsonb_typeof(document_status) = 'object'),
  created_at timestamptz not null default now()
);

alter table public.intern_profiles
  alter column ends_on drop not null,
  add column if not exists worker_type text not null default 'intern' check (worker_type in ('intern','employee','hr_intern')),
  add column if not exists access_approved_at timestamptz,
  add column if not exists access_approved_by uuid references auth.users(id) on delete set null;

create table if not exists public.portal_browsers (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references public.intern_profiles(id) on delete cascade,
  browser_proof text not null check (browser_proof ~ '^[0-9a-f]{64}$'),
  label text not null check (length(btrim(label)) between 1 and 100),
  browser_details text not null default '' check (length(browser_details) <= 300),
  status text not null default 'pending' check (status in ('pending','approved','revoked')),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  last_used_at timestamptz,
  unique (intern_id, browser_proof)
);

create table if not exists public.intern_attendance (
  intern_id uuid not null references public.intern_profiles(id) on delete cascade,
  work_date date not null,
  checked_in_at timestamptz not null,
  checked_out_at timestamptz check (checked_out_at >= checked_in_at),
  scheduled_start time not null,
  scheduled_end time not null,
  primary key (intern_id, work_date)
);
create unique index if not exists intern_one_open_shift
  on public.intern_attendance (intern_id) where checked_out_at is null;
create index if not exists intern_attendance_date on public.intern_attendance (work_date);

create table if not exists public.intern_daily_updates (
  intern_id uuid not null references public.intern_profiles(id) on delete cascade,
  work_date date not null,
  completed text not null check (length(btrim(completed)) between 1 and 3000),
  blockers text not null default '' check (length(blockers) <= 2000),
  next_steps text not null default '' check (length(next_steps) <= 2000),
  source text not null default 'portal' check (source in ('portal','whatsapp')),
  updated_at timestamptz not null default now(),
  primary key (intern_id, work_date)
);

create table if not exists public.intern_leave_requests (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references public.intern_profiles(id) on delete cascade,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  reason text not null check (length(btrim(reason)) between 1 and 1000),
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists intern_leave_profile_dates on public.intern_leave_requests (intern_id, start_date, end_date);

create table if not exists public.intern_assignments (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references public.intern_profiles(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 160),
  details text not null default '' check (length(details) <= 3000),
  due_on date,
  status text not null default 'todo' check (status in ('todo','doing','submitted','done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists intern_assignments_profile on public.intern_assignments (intern_id, created_at desc);

alter table public.intern_profiles enable row level security;
alter table public.intern_attendance enable row level security;
alter table public.intern_daily_updates enable row level security;
alter table public.intern_leave_requests enable row level security;
alter table public.intern_assignments enable row level security;
alter table public.portal_browsers enable row level security;

revoke all on public.intern_profiles, public.intern_attendance, public.intern_daily_updates,
  public.intern_leave_requests, public.intern_assignments from anon, authenticated, public;
grant select on public.intern_profiles, public.intern_attendance, public.intern_daily_updates,
  public.intern_leave_requests, public.intern_assignments to authenticated;
grant all on public.intern_profiles, public.intern_attendance, public.intern_daily_updates,
  public.intern_leave_requests, public.intern_assignments to service_role;
revoke all on public.portal_browsers from public, anon, authenticated;
grant select on public.portal_browsers to service_role;

create or replace function public.portal_browser_proof()
returns text language sql stable set search_path = '' as $$
  select nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-nazsats-portal-browser';
$$;

create or replace function public.is_portal_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
      and lower(btrim(u.email)) = 'nazsats@gmail.com'
  );
$$;

create or replace function public.active_intern_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select p.id
  from public.intern_profiles p
  join auth.users u on u.id = p.auth_user_id
  join public.portal_browsers b on b.intern_id = p.id
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null
    and lower(btrim(u.email)) = p.email
    and p.enabled and p.access_approved_at is not null
    and b.status = 'approved' and b.browser_proof = public.portal_browser_proof();
$$;

drop function if exists public.claim_intern_profile();

create or replace function public.portal_browser_status()
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  profile public.intern_profiles%rowtype;
  browser_status text;
begin
  select p.* into profile
  from public.intern_profiles p
  join auth.users u on lower(btrim(u.email)) = p.email
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null
    and p.enabled and (p.auth_user_id is null or p.auth_user_id = u.id);
  if not found then return 'unavailable'; end if;

  select b.status into browser_status from public.portal_browsers b
    where b.intern_id = profile.id and b.browser_proof = public.portal_browser_proof();
  if browser_status is null then return 'request_browser'; end if;
  if browser_status = 'revoked' then return 'revoked'; end if;
  if profile.access_approved_at is null then return 'pending_account'; end if;
  if browser_status = 'pending' then return 'pending_browser'; end if;
  return 'approved';
end;
$$;

create or replace function public.register_portal_browser(device_label text, device_details text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  profile public.intern_profiles%rowtype;
  proof text := public.portal_browser_proof();
  account_id uuid := auth.uid();
begin
  if proof is null or proof !~ '^[0-9a-f]{64}$' then return 'unavailable'; end if;
  select p.* into profile
  from public.intern_profiles p
  join auth.users u on lower(btrim(u.email)) = p.email
  where u.id = account_id and u.email_confirmed_at is not null and p.enabled
    and (p.auth_user_id is null or p.auth_user_id = account_id)
  for update of p;
  if not found then return 'unavailable'; end if;
  if profile.auth_user_id is null then
    update public.intern_profiles
      set auth_user_id = account_id, access_approved_at = null, access_approved_by = null
      where id = profile.id
        and not exists (select 1 from public.intern_profiles linked where linked.auth_user_id = account_id);
    if not found then return 'unavailable'; end if;
  end if;
  insert into public.portal_browsers (intern_id, browser_proof, label, browser_details)
    values (profile.id, proof, coalesce(nullif(left(btrim(device_label), 100), ''), 'Browser'), coalesce(left(device_details, 300), ''))
    on conflict (intern_id, browser_proof) do nothing;
  return public.portal_browser_status();
end;
$$;

create or replace function public.record_portal_browser_use()
returns void language sql security definer set search_path = '' as $$
  update public.portal_browsers b set last_used_at = now()
  where b.intern_id = public.active_intern_id() and b.browser_proof = public.portal_browser_proof()
    and (b.last_used_at is null or b.last_used_at < now() - interval '10 minutes');
$$;

create or replace function public.review_portal_account(target_intern uuid, allow_access boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_portal_owner() or allow_access is null then return false; end if;
  update public.intern_profiles
    set access_approved_at = case when allow_access then now() end,
        access_approved_by = case when allow_access then auth.uid() end
    where id = target_intern and (not allow_access or (enabled and auth_user_id is not null));
  if not found then return false; end if;
  if not allow_access then
    update public.portal_browsers set status = 'revoked', reviewed_at = now(), reviewed_by = auth.uid()
      where intern_id = target_intern and status <> 'revoked';
  end if;
  return true;
end;
$$;

create or replace function public.review_portal_browser(target_intern uuid, target_browser uuid, decision text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_portal_owner() or decision is null or decision not in ('approved','revoked') then
    return false;
  end if;
  perform 1 from public.intern_profiles where id = target_intern and enabled for update;
  if not found then return false; end if;
  update public.portal_browsers
    set status = decision, reviewed_at = now(), reviewed_by = auth.uid()
    where id = target_browser and intern_id = target_intern
      and (status = 'pending' or (decision = 'revoked' and status = 'approved'));
  return found;
end;
$$;

create or replace function public.record_intern_attendance(event text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  profile public.intern_profiles%rowtype;
  event_time timestamptz;
  local_day date;
begin
  select * into profile from public.intern_profiles where id = public.active_intern_id() and enabled for update;
  if not found then return 'no_access'; end if;
  event_time := clock_timestamp();
  local_day := (event_time at time zone 'Asia/Kolkata')::date;
  if event = 'out' then
    update public.intern_attendance set checked_out_at = greatest(event_time, checked_in_at)
      where intern_id = profile.id and checked_out_at is null;
    if found then return 'checked_out'; end if;
    return 'no_open_shift';
  end if;
  if event is distinct from 'in' then return 'invalid'; end if;
  if local_day < profile.starts_on or (profile.ends_on is not null and local_day > profile.ends_on)
    or extract(isodow from local_day) > 5 then
    return 'outside_schedule';
  end if;
  if exists (select 1 from public.intern_attendance where intern_id = profile.id and checked_out_at is null) then
    return 'already_open';
  end if;
  if exists (select 1 from public.intern_leave_requests where intern_id = profile.id and status = 'approved'
    and local_day between start_date and end_date) then return 'on_leave'; end if;
  insert into public.intern_attendance (intern_id, work_date, checked_in_at, scheduled_start, scheduled_end)
    values (profile.id, local_day, event_time, profile.shift_start, profile.shift_end)
    on conflict (intern_id, work_date) do nothing;
  if found then return 'checked_in'; end if;
  return 'already_done';
end;
$$;

create or replace function public.record_intern_update(day date, work_done text, work_blockers text, work_next text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare profile_id uuid := public.active_intern_id();
begin
  if profile_id is null or not exists (
    select 1 from public.intern_attendance a where a.intern_id = profile_id and a.work_date = day
  ) then return false; end if;
  insert into public.intern_daily_updates (intern_id, work_date, completed, blockers, next_steps)
    values (profile_id, day, btrim(work_done), btrim(work_blockers), btrim(work_next))
  on conflict (intern_id, work_date) do update set completed = excluded.completed,
    blockers = excluded.blockers, next_steps = excluded.next_steps, updated_at = now()
    where public.intern_daily_updates.source = 'portal';
  return found;
end;
$$;

create or replace function public.request_intern_leave(first_day date, last_day date, explanation text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare profile public.intern_profiles%rowtype;
begin
  select * into profile from public.intern_profiles where id = public.active_intern_id() and enabled for update;
  if not found or first_day < (now() at time zone 'Asia/Kolkata')::date or first_day < profile.starts_on
    or (profile.ends_on is not null and last_day > profile.ends_on) or last_day < first_day
    or exists (select 1 from public.intern_leave_requests where intern_id = profile.id
      and status in ('pending','approved') and start_date <= last_day and end_date >= first_day)
  then return false; end if;
  insert into public.intern_leave_requests (intern_id, start_date, end_date, reason)
    values (profile.id, first_day, last_day, btrim(explanation));
  return true;
end;
$$;

create or replace function public.progress_intern_assignment(assignment_id uuid, progress text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if progress not in ('doing','submitted') then return false; end if;
  update public.intern_assignments
    set status = progress, updated_at = now()
    where id = assignment_id and intern_id = public.active_intern_id() and status in ('todo','doing');
  return found;
end;
$$;

revoke all on function public.portal_browser_proof(), public.is_portal_owner() from public, anon, authenticated;
revoke all on function public.active_intern_id(), public.portal_browser_status(), public.register_portal_browser(text,text),
  public.record_portal_browser_use(), public.review_portal_account(uuid,boolean), public.review_portal_browser(uuid,uuid,text),
  public.record_intern_attendance(text),
  public.record_intern_update(date,text,text,text), public.request_intern_leave(date,date,text),
  public.progress_intern_assignment(uuid,text) from public, anon, authenticated;
grant execute on function public.active_intern_id(), public.portal_browser_status(), public.register_portal_browser(text,text),
  public.record_portal_browser_use(), public.review_portal_account(uuid,boolean), public.review_portal_browser(uuid,uuid,text),
  public.record_intern_attendance(text),
  public.record_intern_update(date,text,text,text), public.request_intern_leave(date,date,text),
  public.progress_intern_assignment(uuid,text) to authenticated;

drop policy if exists intern_own_profile on public.intern_profiles;
create policy intern_own_profile on public.intern_profiles for select to authenticated
  using (id = (select public.active_intern_id()));
drop policy if exists intern_own_attendance on public.intern_attendance;
create policy intern_own_attendance on public.intern_attendance for select to authenticated
  using (intern_id = (select public.active_intern_id()));
drop policy if exists intern_own_updates on public.intern_daily_updates;
create policy intern_own_updates on public.intern_daily_updates for select to authenticated
  using (intern_id = (select public.active_intern_id()));
drop policy if exists intern_own_leave on public.intern_leave_requests;
create policy intern_own_leave on public.intern_leave_requests for select to authenticated
  using (intern_id = (select public.active_intern_id()));
drop policy if exists intern_own_assignments on public.intern_assignments;
create policy intern_own_assignments on public.intern_assignments for select to authenticated
  using (intern_id = (select public.active_intern_id()));

commit;
