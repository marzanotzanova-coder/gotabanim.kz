-- Isolated order and approval workflow. Catalog controls must be verified before enabling checkout.
begin;
create table if not exists public.teacher_grade_orders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 grade smallint not null check (grade between 5 and 11),
 created_at timestamptz not null default now(),
 payment_id uuid unique references public.teacher_payments(id),
 approved_at timestamptz,
 check ((payment_id is null) = (approved_at is null))
);
alter table public.teacher_grade_orders enable row level security;
revoke all on public.teacher_grade_orders from public, anon, authenticated;
grant select on public.teacher_grade_orders to authenticated;
create policy grade_orders_self_or_admin on public.teacher_grade_orders for select to authenticated using (
 (select auth.uid())=user_id or (select auth.jwt()->>'email')='admingotab.kz@gmail.com'
);
create unique index if not exists teacher_grade_order_pending on public.teacher_grade_orders(user_id,grade) where approved_at is null;
create or replace function public.request_teacher_grade(p_grade smallint) returns uuid
language plpgsql security definer set search_path='' as $$
declare who uuid := auth.uid(); rid uuid;
begin
 if who is null then raise exception 'Login required'; end if;
 if p_grade is null or p_grade not between 5 and 11 then raise exception 'Invalid grade'; end if;
 if not exists(select 1 from public.profiles where id=who and not coalesce(is_banned,false)) then raise exception 'Account unavailable'; end if;
 insert into public.teacher_grade_orders(user_id,grade) values(who,p_grade)
 on conflict (user_id,grade) where approved_at is null do nothing returning id into rid;
 if rid is null then select id into rid from public.teacher_grade_orders where user_id=who and grade=p_grade and approved_at is null; end if;
 if rid is null then raise exception 'Please retry'; end if;
 return rid;
end $$;
create or replace function public.approve_teacher_grade(p_order uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare o public.teacher_grade_orders; pay uuid; expiry timestamptz;
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'email','')<>'admingotab.kz@gmail.com' then raise exception 'Admin only'; end if;
 select * into o from public.teacher_grade_orders where id=p_order for update;
 if not found then raise exception 'Order not found'; end if;
 if o.payment_id is not null then return o.payment_id; end if;
 perform pg_advisory_xact_lock(hashtextextended(o.user_id::text||':'||o.grade::text,0));
 select greatest(now(),max(p.expires_at))+interval '30 days' into expiry
 from public.teacher_grade_orders g join public.teacher_payments p on p.id=g.payment_id
 where g.user_id=o.user_id and g.grade=o.grade and p.refunded_amount=0;
 insert into public.teacher_payments(user_id,teacher_name,teacher_email,subject,amount,paid_at,expires_at,note)
 select id,coalesce(name,email,''),email,'math',2990,now(),expiry,format('1 сынып · %s-сынып',o.grade)
 from public.profiles where id=o.user_id and not coalesce(is_banned,false)
 returning id into pay;
 if pay is null then raise exception 'Account unavailable'; end if;
 update public.teacher_grade_orders set payment_id=pay, approved_at=now() where id=o.id;
 return pay;
end $$;
create or replace function public.get_my_teacher_grades() returns table(grade smallint, expires_at timestamptz)
language sql stable security definer set search_path='' as $$
 select g.grade,max(p.expires_at)
 from public.teacher_grade_orders g
 join public.teacher_payments p on p.id=g.payment_id and p.refunded_amount=0 and p.expires_at>now()
 join public.profiles u on u.id=g.user_id and not coalesce(u.is_banned,false)
 where auth.uid() is not null and u.id=auth.uid()
 group by g.grade
$$;
revoke all on function public.request_teacher_grade(smallint),public.approve_teacher_grade(uuid),public.get_my_teacher_grades() from public,anon;
grant execute on function public.request_teacher_grade(smallint),public.approve_teacher_grade(uuid),public.get_my_teacher_grades() to authenticated;
create or replace function public.admin_teacher_grade_orders() returns table(id uuid, grade smallint, created_at timestamptz, approved_at timestamptz, teacher_name text, teacher_email text)
language sql stable security definer set search_path='' as $$
 select o.id,o.grade,o.created_at,o.approved_at,p.name,p.email
 from public.teacher_grade_orders o join public.profiles p on p.id=o.user_id
 where auth.uid() is not null and auth.jwt()->>'email'='admingotab.kz@gmail.com'
 order by o.created_at desc limit 250
$$;
revoke all on function public.admin_teacher_grade_orders() from public,anon;
grant execute on function public.admin_teacher_grade_orders() to authenticated;
-- Shared animation resources remain available to existing subscriptions.
create policy grade_shared_animation_rows on public.animation_library for select to authenticated
 using (exists (select 1 from public.get_my_teacher_grades()));
create policy grade_shared_animation_files on storage.objects for select to authenticated
 using (bucket_id='animation-library' and exists (select 1 from public.get_my_teacher_grades()));
create policy grade_lesson_extras on storage.objects for select to authenticated using (
 bucket_id='lesson-extras'
 and (storage.foldername(name))[2] in ('math','algebra','geometry','algebra_emn','geometry_emn')
 and exists(select 1 from public.get_my_teacher_grades() g where (storage.foldername(name))[1]='grade'||g.grade)
);
create or replace function public.admin_grant_teacher_grade(p_user uuid,p_grade smallint) returns uuid
language plpgsql security definer set search_path='' as $$
declare oid uuid; previous uuid;
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'email','')<>'admingotab.kz@gmail.com' then raise exception 'Admin only'; end if;
 if p_grade is null or p_grade not between 5 and 11 then raise exception 'Invalid grade'; end if;
 if not exists(select 1 from public.profiles where id=p_user and not coalesce(is_banned,false)) then raise exception 'Account unavailable'; end if;
 perform pg_advisory_xact_lock(hashtextextended('manual:'||p_user::text||':'||p_grade::text,0));
 select id into oid from public.teacher_grade_orders where user_id=p_user and grade=p_grade and approved_at is null;
 if oid is null then
  select payment_id into previous from public.teacher_grade_orders where user_id=p_user and grade=p_grade and approved_at>now()-interval '60 seconds' order by approved_at desc limit 1;
  if previous is not null then return previous; end if;
  insert into public.teacher_grade_orders(user_id,grade) values(p_user,p_grade)
   on conflict (user_id,grade) where approved_at is null do nothing returning id into oid;
  if oid is null then select id into oid from public.teacher_grade_orders where user_id=p_user and grade=p_grade and approved_at is null; end if;
 end if;
 if oid is null then raise exception 'Please retry'; end if;
 return public.approve_teacher_grade(oid);
end $$;
revoke all on function public.admin_grant_teacher_grade(uuid,smallint) from public,anon;
grant execute on function public.admin_grant_teacher_grade(uuid,smallint) to authenticated;
commit;
