create table public.teacher_notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  dedupe_key text not null,
  title text not null check (length(title) between 1 and 160),
  message text not null check (length(message) between 1 and 500),
  bonus_days smallint not null default 0 check (bonus_days between 0 and 365),
  created_at timestamptz not null default now(),
  shown_at timestamptz,
  unique (user_id, dedupe_key)
);
create index teacher_notices_pending_idx on public.teacher_notices(user_id, created_at) where shown_at is null;
alter table public.teacher_notices enable row level security;
revoke all on public.teacher_notices from public, anon, authenticated;
grant select on public.teacher_notices to authenticated;
grant update (shown_at) on public.teacher_notices to authenticated;
grant all on public.teacher_notices to service_role;

create policy "Teachers read only their notices" on public.teacher_notices for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Teachers acknowledge their pending notices" on public.teacher_notices for update to authenticated
  using (user_id = (select auth.uid()) and shown_at is null)
  with check (user_id = (select auth.uid()) and shown_at is not null);

create function public.claim_teacher_notice()
returns table (id uuid, title text, message text, bonus_days smallint)
language sql volatile security invoker set search_path = ''
as $$
  update public.teacher_notices as notice
  set shown_at = now()
  where notice.id = (
    select pending.id from public.teacher_notices as pending
    where pending.user_id = (select auth.uid()) and pending.shown_at is null
    order by pending.created_at, pending.id
    limit 1 for update skip locked
  )
  and notice.user_id = (select auth.uid()) and notice.shown_at is null
  returning notice.id, notice.title, notice.message, notice.bonus_days;
$$;
revoke all on function public.claim_teacher_notice() from public, anon;
grant execute on function public.claim_teacher_notice() to authenticated;
