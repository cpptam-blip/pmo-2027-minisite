-- Người dùng và vai trò tuỳ chỉnh cho PMO và Roster, quản lý ngay trong app
create table if not exists public.app_roles (
  app text not null check (app in ('pmo','roster')),
  id text not null,
  name text not null check (length(trim(name)) between 1 and 60),
  perms text[] not null default '{}',
  write_outlets text[] not null default '{*}',   -- chỉ PMO dùng: tên outlet được tạo và sửa việc, '*' = tất cả
  sort int not null default 100,
  primary key (app, id)
);
insert into public.app_roles(app,id,name,perms,write_outlets,sort) values
  ('pmo','admin','Quản trị','{view,create,edit,edit_own,approve,delete,settings,users}','{*}',1),
  ('pmo','bgd','Ban giám đốc','{view,create,edit,edit_own,approve,delete,settings}','{*}',2),
  ('pmo','mgmt','Management team Kala','{view,create,edit,edit_own,approve,delete}','{"KALÀ KALÀ"}',3),
  ('pmo','mgmt_1920','Management team 1920','{view,create,edit,edit_own,approve,delete}','{"The 1920''s Lounge"}',4),
  ('pmo','mgmt_otr','Management team OTR','{view,create,edit,edit_own,approve,delete}','{"On The Radio"}',5),
  ('pmo','investor','Nhà đầu tư','{view}','{*}',6),
  ('pmo','editor','Biên tập','{view,create,edit,edit_own,approve,delete}','{*}',7),
  ('pmo','pic','PIC','{view,edit_own,approve}','{*}',8),
  ('pmo','viewer','Chỉ xem','{view}','{*}',9),
  ('roster','admin','Quản trị','{view,plan,target,revenue,payroll,staff,floor,outlet,request,users}','{*}',1),
  ('roster','bgd','Ban giám đốc','{view,plan,target,revenue,payroll,staff,floor,outlet,request}','{*}',2),
  ('roster','mgmt','Management team Kala','{view,plan,target,revenue,payroll,staff,floor,request}','{*}',3),
  ('roster','investor','Nhà đầu tư','{view}','{*}',4),
  ('roster','editor','Biên tập','{view,plan,target,revenue,payroll,staff,floor,outlet,request}','{*}',5),
  ('roster','viewer','Chỉ xem','{view}','{*}',6)
on conflict do nothing;

-- Thành viên: thêm tên, trạng thái khoá; vai trò trỏ tới app_roles thay cho danh sách cố định
alter table public.members add column if not exists name text not null default '';
alter table public.members add column if not exists active boolean not null default true;
alter table public.members add column if not exists app text generated always as ('pmo') stored;
alter table public.members drop constraint if exists members_role_check;
alter table public.members add constraint members_role_fk foreign key (app, role) references public.app_roles(app, id);
alter table public.app_members add column if not exists name text not null default '';
alter table public.app_members add column if not exists active boolean not null default true;
alter table public.app_members drop constraint if exists app_members_role_check;
alter table public.app_members add constraint app_members_role_fk foreign key (app, role) references public.app_roles(app, id);
create index if not exists members_role_idx on public.members(app, role);
create index if not exists app_members_role_idx on public.app_members(app, role);

create schema if not exists app_private;
grant usage on schema app_private to authenticated;

create or replace function app_private.my_role(p_app text) returns public.app_roles
language sql stable security definer set search_path = '' as $$
  select r from public.app_roles r
  where r.app = p_app and r.id = (
    select m.role from public.members m where p_app = 'pmo' and m.active and lower(m.email) = lower(auth.jwt() ->> 'email')
    union all
    select a.role from public.app_members a where p_app <> 'pmo' and a.app = p_app and a.active and lower(a.email) = lower(auth.jwt() ->> 'email')
    limit 1)
$$;
create or replace function app_private.can(p_app text, p_perm text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_perm = any((app_private.my_role(p_app)).perms), false)
$$;
create or replace function app_private.outlet_ok(p_outlet text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select '*' = any(w) or p_outlet = any(w) from (select (app_private.my_role('pmo')).write_outlets w) x), false)
$$;
revoke all on all functions in schema app_private from public, anon;
grant execute on all functions in schema app_private to authenticated;

-- Tài khoản bị khoá không còn vai trò
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.members where active and lower(email) = lower(auth.jwt() ->> 'email')
$$;
create or replace function public.app_role(p_app text) returns text
language sql stable security definer set search_path = public as $$
  select role from public.app_members where app = p_app and active and lower(email) = lower(auth.jwt() ->> 'email')
$$;

alter table public.app_roles enable row level security;
create policy app_roles_read on public.app_roles for select to authenticated using (app_private.can(app, 'view') or app_private.can(app, 'users'));
create policy app_roles_ins on public.app_roles for insert to authenticated with check (app_private.can(app, 'users'));
create policy app_roles_upd on public.app_roles for update to authenticated using (app_private.can(app, 'users')) with check (app_private.can(app, 'users'));
create policy app_roles_del on public.app_roles for delete to authenticated using (app_private.can(app, 'users'));
revoke all on public.app_roles from anon;
grant select, insert, update, delete on public.app_roles to authenticated;

alter policy members_read on public.members using (lower(email) = lower(auth.jwt() ->> 'email') or (select app_private.can('pmo','users')));
alter policy members_admin on public.members using ((select app_private.can('pmo','users'))) with check ((select app_private.can('pmo','users')));
alter policy app_members_read on public.app_members using (lower(email) = lower(auth.jwt() ->> 'email') or app_private.can(app, 'users'));
alter policy app_members_admin on public.app_members using (app_private.can(app, 'users')) with check (app_private.can(app, 'users'));

-- PMO: quyền theo vai trò, trong phạm vi outlet của vai trò và bộ phận của tài khoản
alter policy docs_read on public.docs using ((select app_private.can('pmo','view')));
alter policy docs_ins on public.docs with check (
  case coll
    when 'config' then (select app_private.can('pmo','settings'))
    when 'tasks' then (select app_private.can('pmo','create')) and app_private.outlet_ok(data ->> 'outlet')
      and ((select public.my_bp()) is null or data ->> 'bp' = (select public.my_bp()))
    else (select app_private.can('pmo','create')) end
);
alter policy docs_upd on public.docs using (
  case coll
    when 'config' then (select app_private.can('pmo','settings'))
    when 'tasks' then app_private.outlet_ok(data ->> 'outlet') and (
      (((select app_private.can('pmo','edit')) or ((select app_private.can('pmo','edit_own')) and data ->> 'pic' = (select public.my_cd())))
        and ((select public.my_bp()) is null or data ->> 'bp' = (select public.my_bp())))
      or ((select app_private.can('pmo','approve')) and data ->> 'duyet' = (select public.my_cd())))
    else (select app_private.can('pmo','create')) end
) with check (
  case coll
    when 'config' then (select app_private.can('pmo','settings'))
    when 'tasks' then app_private.outlet_ok(data ->> 'outlet') and (
      (((select app_private.can('pmo','edit')) or ((select app_private.can('pmo','edit_own')) and data ->> 'pic' = (select public.my_cd())))
        and ((select public.my_bp()) is null or data ->> 'bp' = (select public.my_bp())))
      or ((select app_private.can('pmo','approve')) and data ->> 'duyet' = (select public.my_cd())))
    else (select app_private.can('pmo','create')) end
);
alter policy docs_del on public.docs using (
  case coll
    when 'config' then (select app_private.can('pmo','settings'))
    when 'tasks' then (select app_private.can('pmo','delete')) and app_private.outlet_ok(data ->> 'outlet')
      and ((select public.my_bp()) is null or data ->> 'bp' = (select public.my_bp()))
    else (select app_private.can('pmo','settings')) end
);
create or replace function public.next_seq(p_pair text, p_min int default 0) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not app_private.can('pmo','create') then raise exception 'not allowed' using errcode = '42501'; end if;
  insert into public.docs(path, coll, data) values ('seq/' || p_pair, 'seq', jsonb_build_object('n', p_min + 1))
  on conflict (path) do update
    set data = jsonb_build_object('n', greatest((public.docs.data ->> 'n')::int, p_min) + 1), updated_at = now()
  returning (data ->> 'n')::int into n;
  return n;
end $$;

-- Roster: dữ liệu là một bản ghi chung. Phần nào vai trò không được sửa thì máy chủ giữ nguyên giá trị cũ
create or replace function app_private.roster_writer() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((app_private.my_role('roster')).perms && '{plan,target,revenue,payroll,staff,floor,outlet,request}'::text[], false)
$$;
revoke all on function app_private.roster_writer() from public, anon;
grant execute on function app_private.roster_writer() to authenticated;
alter policy app_state_read on public.app_state using (
  (app = 'e365' and scope = auth.uid()::text) or (app = 'roster' and (select app_private.can('roster','view'))));
alter policy app_state_ins on public.app_state with check (
  (app = 'e365' and scope = auth.uid()::text) or (app = 'roster' and scope = 'main' and (select app_private.roster_writer())));
alter policy app_state_upd on public.app_state using (
  (app = 'e365' and scope = auth.uid()::text) or (app = 'roster' and scope = 'main' and (select app_private.roster_writer()))
) with check (
  (app = 'e365' and scope = auth.uid()::text) or (app = 'roster' and scope = 'main' and (select app_private.roster_writer())));
alter policy app_state_del on public.app_state using (
  (app = 'e365' and scope = auth.uid()::text) or (app = 'roster' and (select app_private.can('roster','users'))));

create or replace function app_private.roster_keep() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p text[]; k text; need text[];
begin
  if coalesce(auth.jwt() ->> 'email', '') = '' then return new; end if;
  p := coalesce((app_private.my_role('roster')).perms, '{}');
  for k, need in select * from (values
    ('roster', '{plan,outlet}'::text[]), ('leave', '{plan}'), ('cut', '{plan,outlet}'), ('pub', '{plan}'), ('req', '{plan,request}'),
    ('assign', '{target,floor}'), ('zoneW', '{target,floor,outlet}'), ('up', '{target,outlet}'), ('rev', '{revenue}'), ('att', '{payroll}'),
    ('staff', '{staff}'), ('tables', '{floor,outlet}'), ('zones', '{floor}'), ('ttypes', '{outlet}'), ('tpl', '{outlet}'),
    ('parts', '{outlet}'), ('levels', '{outlet}'), ('outlet', '{outlet}')) v(a, b)
  loop
    if not p && need then
      if old.data ? k then new.data := jsonb_set(new.data, array[k], old.data -> k); else new.data := new.data - k; end if;
    end if;
  end loop;
  return new;
end $$;
revoke all on function app_private.roster_keep() from public, anon, authenticated;
create or replace trigger roster_keep before update on public.app_state for each row when (old.app = 'roster') execute function app_private.roster_keep();

-- Mỗi app luôn còn ít nhất một người quản lý người dùng (bỏ qua khi chạy trong SQL Editor)
create or replace function app_private.keep_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() ->> 'email', '') = '' then return null; end if;
  if not exists (select 1 from public.members m join public.app_roles r on r.app = 'pmo' and r.id = m.role where m.active and 'users' = any(r.perms))
     or not exists (select 1 from public.app_members m join public.app_roles r on r.app = m.app and r.id = m.role where m.app = 'roster' and m.active and 'users' = any(r.perms)) then
    raise exception 'Phải còn ít nhất một người có quyền quản lý người dùng';
  end if;
  return null;
end $$;
revoke all on function app_private.keep_admin() from public, anon, authenticated;
create or replace trigger keep_admin after update or delete on public.members for each statement execute function app_private.keep_admin();
create or replace trigger keep_admin after update or delete on public.app_members for each statement execute function app_private.keep_admin();
create or replace trigger keep_admin after update or delete on public.app_roles for each statement execute function app_private.keep_admin();
