-- Phân quyền theo bộ phận: tài khoản có bo_phan chỉ sửa được việc của bộ phận đó,
-- việc của bộ phận khác chỉ xem. bo_phan để trống = không giới hạn (như trước).
alter table public.members add column if not exists bo_phan text;

create or replace function public.my_bp() returns text
language sql stable security definer set search_path = public as $$
  select nullif(trim(bo_phan), '') from public.members where lower(email) = lower(auth.jwt() ->> 'email')
$$;
revoke all on function public.my_bp() from public, anon;
grant execute on function public.my_bp() to authenticated;

drop policy if exists docs_ins on public.docs;
drop policy if exists docs_upd on public.docs;
drop policy if exists docs_del on public.docs;

create policy docs_ins on public.docs for insert to authenticated with check (
  my_role() = 'admin'
  or (my_role() = 'editor' and coll <> 'config'
      and (coll <> 'tasks' or my_bp() is null or data ->> 'bp' = my_bp()))
);

create policy docs_upd on public.docs for update to authenticated using (
  my_role() = 'admin'
  or (my_role() = 'editor' and coll <> 'config'
      and (coll <> 'tasks' or my_bp() is null or data ->> 'bp' = my_bp()))
  or (my_role() = 'pic' and coll = 'tasks' and data ->> 'pic' = my_cd()
      and (my_bp() is null or data ->> 'bp' = my_bp()))
  or (coll = 'tasks' and data ->> 'duyet' = my_cd() and my_role() <> 'viewer')
) with check (
  my_role() = 'admin'
  or (my_role() = 'editor' and coll <> 'config'
      and (coll <> 'tasks' or my_bp() is null or data ->> 'bp' = my_bp()))
  or (my_role() = 'pic' and coll = 'tasks' and data ->> 'pic' = my_cd()
      and (my_bp() is null or data ->> 'bp' = my_bp()))
  or (coll = 'tasks' and data ->> 'duyet' = my_cd() and my_role() <> 'viewer')
);

create policy docs_del on public.docs for delete to authenticated using (
  my_role() = 'admin'
  or (my_role() = 'editor' and coll <> 'config'
      and (coll <> 'tasks' or my_bp() is null or data ->> 'bp' = my_bp()))
);
