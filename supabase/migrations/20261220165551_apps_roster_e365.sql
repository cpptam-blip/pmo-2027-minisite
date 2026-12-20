-- Dữ liệu dùng chung cho Roster F&B (một bản cho cả outlet) và English 365 (mỗi người một bản)
create table if not exists public.app_state (
  app text not null check (app in ('roster','e365')),
  scope text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (app, scope)
);

create table if not exists public.app_members (
  app text not null,
  email text not null,
  role text not null check (role in ('viewer','editor','admin')),
  primary key (app, email)
);

create or replace function public.app_role(p_app text) returns text
language sql stable security definer set search_path = public as $$
  select role from public.app_members where app = p_app and lower(email) = lower(auth.jwt() ->> 'email')
$$;
revoke execute on function public.app_role(text) from public, anon;
grant execute on function public.app_role(text) to authenticated;

alter table public.app_state enable row level security;
alter table public.app_members enable row level security;

drop policy if exists app_state_read on public.app_state;
create policy app_state_read on public.app_state for select to authenticated using (
  (app = 'e365' and scope = auth.uid()::text)
  or (app = 'roster' and public.app_role('roster') is not null)
);
drop policy if exists app_state_ins on public.app_state;
create policy app_state_ins on public.app_state for insert to authenticated with check (
  (app = 'e365' and scope = auth.uid()::text)
  or (app = 'roster' and public.app_role('roster') in ('editor','admin'))
);
drop policy if exists app_state_upd on public.app_state;
create policy app_state_upd on public.app_state for update to authenticated
  using ((app = 'e365' and scope = auth.uid()::text) or (app = 'roster' and public.app_role('roster') in ('editor','admin')))
  with check ((app = 'e365' and scope = auth.uid()::text) or (app = 'roster' and public.app_role('roster') in ('editor','admin')));
drop policy if exists app_state_del on public.app_state;
create policy app_state_del on public.app_state for delete to authenticated using (
  (app = 'e365' and scope = auth.uid()::text) or (app = 'roster' and public.app_role('roster') = 'admin')
);

drop policy if exists app_members_read on public.app_members;
create policy app_members_read on public.app_members for select to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email') or public.app_role(app) = 'admin');
drop policy if exists app_members_admin on public.app_members;
create policy app_members_admin on public.app_members for all to authenticated
  using (public.app_role(app) = 'admin') with check (public.app_role(app) = 'admin');

grant select, insert, update, delete on public.app_state to authenticated;
grant select, insert, update, delete on public.app_members to authenticated;
revoke all on public.app_state from anon;
revoke all on public.app_members from anon;

alter table public.app_state replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.app_state;
exception when duplicate_object then null; end $$;
