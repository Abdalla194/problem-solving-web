create table if not exists public.daily_submissions (
  id bigint generated always as identity primary key,
  member_id uuid not null,
  problem_name text not null check (char_length(btrim(problem_name)) between 1 and 120),
  submission_date date not null default (timezone('utc', now()))::date,
  submitted_at timestamptz not null default now(),
  constraint daily_submissions_one_per_member_per_day unique (member_id, submission_date)
);

create index if not exists daily_submissions_date_idx
  on public.daily_submissions (submission_date desc);

alter table public.daily_submissions enable row level security;
grant select, insert on public.daily_submissions to service_role;
grant usage, select on sequence public.daily_submissions_id_seq to service_role;

create or replace function public.get_community_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with current_day as (
    select timezone('utc', now())::date as today
  ),
  active_dates as (
    select distinct submissions.submission_date
    from public.daily_submissions as submissions
    cross join current_day
    where submissions.submission_date >= current_day.today - 370
  )
  select jsonb_build_object(
    'today', to_char(current_day.today, 'YYYY-MM-DD'),
    'problemsSolved', (select count(*) from public.daily_submissions),
    'activeToday', (
      select count(*)
      from public.daily_submissions
      where submission_date = current_day.today
    ),
    'activeDays', (
      select coalesce(
        jsonb_agg(to_char(active_dates.submission_date, 'YYYY-MM-DD') order by active_dates.submission_date desc),
        '[]'::jsonb
      )
      from active_dates
    )
  )
  from current_day;
$$;

revoke all on function public.get_community_stats() from public, anon, authenticated;
grant execute on function public.get_community_stats() to service_role;

create table if not exists public.request_rate_limits (
  identifier_hash text not null,
  window_started_at timestamptz not null,
  hit_count integer not null default 1,
  primary key (identifier_hash, window_started_at)
);

alter table public.request_rate_limits enable row level security;
grant select, insert, update, delete on public.request_rate_limits to service_role;

create or replace function public.consume_rate_limit(
  p_identifier_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window_start timestamptz;
  v_hit_count integer;
begin
  if p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Rate limit parameters must be positive';
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );

  insert into public.request_rate_limits (identifier_hash, window_started_at, hit_count)
  values (p_identifier_hash, v_window_start, 1)
  on conflict (identifier_hash, window_started_at)
  do update set hit_count = public.request_rate_limits.hit_count + 1
  returning hit_count into v_hit_count;

  delete from public.request_rate_limits
  where window_started_at < now() - interval '1 day';

  return v_hit_count <= p_limit;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
