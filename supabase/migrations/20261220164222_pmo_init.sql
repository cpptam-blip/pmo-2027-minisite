-- PMO 2027 – Supabase tự chạy qua GitHub integration; chạy lại nhiều lần vẫn an toàn
-- Mỗi tài liệu của app là 1 dòng: path = 'tasks/MKT-KALA-0001', 'config/main', 'seq/MKT-KALA'

create table if not exists public.docs (
  path text primary key,
  coll text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists docs_coll_idx on public.docs (coll);

-- Thành viên và vai trò:
--   viewer = chỉ xem · pic = chỉ sửa việc mà mình là PIC · editor = tạo/sửa/xoá mọi việc · admin = thêm cả sửa cài đặt, danh mục
create table if not exists public.members (
  email text primary key,
  role text not null check (role in ('viewer','pic','editor','admin')),
  chuc_danh text            -- trùng đúng tên trong danh mục PIC / người phê duyệt, vd 'GM KALÀ KALÀ'
);

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.members where lower(email) = lower(auth.jwt() ->> 'email')
$$;
create or replace function public.my_cd() returns text
language sql stable security definer set search_path = public as $$
  select chuc_danh from public.members where lower(email) = lower(auth.jwt() ->> 'email')
$$;

alter table public.docs enable row level security;
alter table public.members enable row level security;

drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select to authenticated using (public.my_role() is not null);

drop policy if exists docs_ins on public.docs;
create policy docs_ins on public.docs for insert to authenticated
  with check (public.my_role() = 'admin' or (public.my_role() = 'editor' and coll <> 'config'));

drop policy if exists docs_upd on public.docs;
create policy docs_upd on public.docs for update to authenticated
  using (
    public.my_role() = 'admin'
    or (public.my_role() = 'editor' and coll <> 'config')
    or (public.my_role() = 'pic' and coll = 'tasks' and data ->> 'pic' = public.my_cd())
    or (coll = 'tasks' and data ->> 'duyet' = public.my_cd() and public.my_role() <> 'viewer')
  )
  with check (
    public.my_role() = 'admin'
    or (public.my_role() = 'editor' and coll <> 'config')
    or (public.my_role() = 'pic' and coll = 'tasks' and data ->> 'pic' = public.my_cd())
    or (coll = 'tasks' and data ->> 'duyet' = public.my_cd() and public.my_role() <> 'viewer')
  );

drop policy if exists docs_del on public.docs;
create policy docs_del on public.docs for delete to authenticated
  using (public.my_role() = 'admin' or (public.my_role() = 'editor' and coll <> 'config'));

drop policy if exists members_read on public.members;
create policy members_read on public.members for select to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email') or public.my_role() = 'admin');
drop policy if exists members_admin on public.members;
create policy members_admin on public.members for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- Cấp số thứ tự Mã CV, không bao giờ trùng và không tái sử dụng
create or replace function public.next_seq(p_pair text, p_min int default 0) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if coalesce(public.my_role(), '') not in ('editor','admin') then raise exception 'not allowed' using errcode = '42501'; end if;
  insert into public.docs(path, coll, data) values ('seq/' || p_pair, 'seq', jsonb_build_object('n', p_min + 1))
  on conflict (path) do update
    set data = jsonb_build_object('n', greatest((public.docs.data ->> 'n')::int, p_min) + 1), updated_at = now()
  returning (data ->> 'n')::int into n;
  return n;
end $$;
revoke execute on function public.next_seq(text, int) from public, anon;
grant execute on function public.next_seq(text, int) to authenticated;
revoke execute on function public.my_role() from public, anon;
revoke execute on function public.my_cd() from public, anon;
grant execute on function public.my_role() to authenticated;
grant execute on function public.my_cd() to authenticated;

-- Cập nhật trực tiếp cho mọi người đang mở app
alter table public.docs replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- QUAN TRỌNG: sau khi chạy, thêm tài khoản quản trị đầu tiên trong SQL Editor (đổi email):
-- insert into public.members(email, role, chuc_danh) values ('email-cua-anh@congty.vn', 'admin', 'CEO');
