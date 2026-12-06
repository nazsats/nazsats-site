begin;

create table if not exists public.intern_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  email text not null unique check (email = lower(btrim(email)) and length(email) between 3 and 254),
  full_name text not null check (length(btrim(full_name)) between 1 and 120),
  role_title text not null default '' check (length(role_title) <= 120),
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  shift_start time not null default '12:00',
  shift_end time not null default '16:00' check (shift_end > shift_start),
  enabled boolean not null default true,
  document_status jsonb not null default '{}' check (jsonb_typeof(document_status) = 'object'),
  created_at timestamptz not null default now()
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

revoke all on public.intern_profiles, public.intern_attendance, public.intern_daily_updates,
  public.intern_leave_requests, public.intern_assignments from anon, authenticated, public;
grant select on public.intern_profiles, public.intern_attendance, public.intern_daily_updates,
  public.intern_leave_requests, public.intern_assignments to authenticated;
grant all on public.intern_profiles, public.intern_attendance, public.intern_daily_updates,
  public.intern_leave_requests, public.intern_assignments to service_role;

create or replace function public.active_intern_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select p.id from public.intern_profiles p where p.auth_user_id = (select auth.uid()) and p.enabled;
$$;

create or replace function public.claim_intern_profile()
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  account_id uuid := auth.uid();
  verified_email text;
  profile_id uuid;
begin
  if account_id is null then return null; end if;
  profile_id := public.active_intern_id();
  if profile_id is not null then return profile_id; end if;

  select lower(u.email) into verified_email
    from auth.users u where u.id = account_id and u.email_confirmed_at is not null;
  if verified_email is null then return null; end if;

  update public.intern_profiles p
    set auth_user_id = account_id
    where p.enabled and p.email = verified_email and p.auth_user_id is null
      and not exists (select 1 from public.intern_profiles linked where linked.auth_user_id = account_id)
    returning p.id into profile_id;
  return coalesce(profile_id, public.active_intern_id());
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
  if local_day < profile.starts_on or local_day > profile.ends_on or extract(isodow from local_day) > 5 then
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
    or last_day > profile.ends_on or last_day < first_day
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

revoke all on function public.active_intern_id(), public.claim_intern_profile(), public.record_intern_attendance(text),
  public.record_intern_update(date,text,text,text), public.request_intern_leave(date,date,text),
  public.progress_intern_assignment(uuid,text) from public, anon, authenticated;
grant execute on function public.active_intern_id(), public.claim_intern_profile(), public.record_intern_attendance(text),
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
