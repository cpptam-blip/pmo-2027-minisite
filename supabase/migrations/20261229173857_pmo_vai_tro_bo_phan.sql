-- PMO: vai trò trưởng bộ phận và nhân viên cho từng bộ phận khối văn phòng. Vai trò có bo_phan thì người dùng luôn thuộc bộ phận đó
alter table public.app_roles add column bo_phan text;
create function app_private.member_bp() returns trigger language plpgsql security definer set search_path = '' as $$
declare b text;
begin
  select r.bo_phan into b from public.app_roles r where r.app = 'pmo' and r.id = new.role;
  if b is not null then new.bo_phan := b; end if;
  return new;
end $$;
revoke all on function app_private.member_bp() from public, anon, authenticated;
create trigger member_bp before insert or update on public.members for each row execute function app_private.member_bp();
update public.app_roles set sort = 40 where app = 'pmo' and id = 'editor';
update public.app_roles set sort = 41 where app = 'pmo' and id = 'pic';
update public.app_roles set sort = 42 where app = 'pmo' and id = 'viewer';
insert into public.app_roles(app, id, name, perms, write_outlets, sort, bo_phan)
select 'pmo', x.loai || '_' || b.ma, x.ten || b.ten, x.perms, '{*}', 8 + b.stt * 2 + x.o, b.ten
from (values
  (1, 'pur', 'Mua hàng'),
  (2, 'acc', 'Kế toán'),
  (3, 'hr', 'Nhân sự'),
  (4, 'mkt', 'Marketing'),
  (5, 'evt', 'Event'),
  (6, 'ent', 'Giải trí'),
  (7, 'mnt', 'Bảo trì'),
  (8, 'b2b', 'Sales B2B'),
  (9, 'trn', 'Training'),
  (10, 'gsn', 'Giám sát nội bộ')
) b(stt, ma, ten)
cross join (values
  (0, 'tbp', 'Trưởng BP ', '{view,create,edit,edit_own,approve,delete}'::text[]),
  (1, 'nv', 'Nhân viên ', '{view,edit_own}'::text[])
) x(o, loai, ten, perms);
