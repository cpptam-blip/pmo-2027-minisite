-- English 365: đăng nhập theo danh sách người dùng, vai trò giống PMO và Roster
alter table public.app_roles drop constraint app_roles_app_check;
alter table public.app_roles add constraint app_roles_app_check check (app in ('pmo','roster','e365'));

insert into public.app_roles(app,id,name,perms,sort) values
  ('e365','admin','Quản trị','{view,users}',1),
  ('e365','learner','Học viên','{view}',2)
on conflict do nothing;

-- Quản trị: người đang là quản trị Roster. Học viên: ai đã có tiến độ học thì giữ quyền vào
insert into public.app_members(app,email,role,name)
  select 'e365', lower(email), 'admin', name from public.app_members where app = 'roster' and role = 'admin' and active
on conflict do nothing;
insert into public.app_members(app,email,role)
  select distinct 'e365', lower(u.email), 'learner' from public.app_state s join auth.users u on u.id::text = s.scope
  where s.app = 'e365' and coalesce(u.email,'') <> ''
on conflict do nothing;

-- Luôn còn ít nhất một người quản lý người dùng ở mỗi app
create or replace function app_private.keep_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() ->> 'email', '') = '' then return null; end if;
  if not exists (select 1 from public.members m join public.app_roles r on r.app = 'pmo' and r.id = m.role where m.active and 'users' = any(r.perms))
     or not exists (select 1 from public.app_members m join public.app_roles r on r.app = m.app and r.id = m.role where m.app = 'roster' and m.active and 'users' = any(r.perms))
     or not exists (select 1 from public.app_members m join public.app_roles r on r.app = m.app and r.id = m.role where m.app = 'e365' and m.active and 'users' = any(r.perms)) then
    raise exception 'Phải còn ít nhất một người có quyền quản lý người dùng';
  end if;
  return null;
end $$;

-- Tiến độ học: mỗi người chỉ đọc, ghi bản của mình và phải đang được cấp quyền. Phần Roster giữ nguyên
alter policy app_state_read on public.app_state using (
  (app = 'e365' and scope = (select auth.uid())::text and (select app_private.can('e365','view')))
  or (app = 'roster' and (select app_private.can('roster','view'))));
alter policy app_state_ins on public.app_state with check (
  (app = 'e365' and scope = (select auth.uid())::text and (select app_private.can('e365','view')))
  or (app = 'roster' and scope = 'main' and (select app_private.roster_writer())));
alter policy app_state_upd on public.app_state using (
  (app = 'e365' and scope = (select auth.uid())::text and (select app_private.can('e365','view')))
  or (app = 'roster' and scope = 'main' and (select app_private.roster_writer()))
) with check (
  (app = 'e365' and scope = (select auth.uid())::text and (select app_private.can('e365','view')))
  or (app = 'roster' and scope = 'main' and (select app_private.roster_writer())));
alter policy app_state_del on public.app_state using (
  (app = 'e365' and scope = (select auth.uid())::text and (select app_private.can('e365','view')))
  or (app = 'roster' and (select app_private.can('roster','users'))));
