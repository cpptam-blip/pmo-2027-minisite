-- Người chỉ có quyền xem vẫn trả lời được trao đổi khi liên quan tới việc: phụ trách, phê duyệt, được nhắc tên hoặc đã từng trao đổi.
-- Hàm chỉ thêm một dòng vào cm, tên người viết lấy từ tài khoản, không đổi được phần nào khác của việc
create function public.pmo_cm_add(p_id text, p_msg text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare cd text; d jsonb; c jsonb; m text := trim(p_msg);
begin
  select nullif(trim(chuc_danh),'') into cd from public.members where email = app_private.pmo_me();
  if cd is null then raise exception 'Tài khoản chưa có chức danh nên chưa trao đổi được.'; end if;
  if coalesce(m,'') = '' or length(m) > 1500 then raise exception 'Tin trống hoặc dài quá 1.500 ký tự.'; end if;
  select data into d from public.docs where path = 'tasks/' || p_id and coll = 'tasks' for update;
  if d is null then raise exception 'Không tìm thấy công việc.'; end if;
  c := case when jsonb_typeof(d->'cm') = 'array' then d->'cm' else '[]'::jsonb end;
  if not (coalesce(d->>'pic','') = cd or coalesce(d->>'duyet','') = cd
    or exists (select 1 from jsonb_array_elements(c) x where x->>'by' = cd or strpos(x->>'msg', '@' || cd) > 0)) then
    raise exception 'Bạn trả lời được khi có người nhắc tên bạn trong việc này.'; end if;
  c := c || jsonb_build_array(jsonb_build_object('at', floor(extract(epoch from clock_timestamp()) * 1000)::bigint, 'by', cd, 'msg', m));
  if jsonb_array_length(c) > 200 then c := c - 0; end if;
  update public.docs set data = jsonb_set(d, '{cm}', c), updated_at = now() where path = 'tasks/' || p_id;
  return c;
end $$;
revoke all on function public.pmo_cm_add(text, text) from public, anon;
grant execute on function public.pmo_cm_add(text, text) to authenticated;
