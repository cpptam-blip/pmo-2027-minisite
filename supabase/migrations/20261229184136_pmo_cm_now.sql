-- Có trao đổi mới thì gọi pmo-notify ngay, không chờ lượt 5 phút. Lỗi gọi không được làm hỏng việc lưu
create function app_private.pmo_cm_now() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin perform app_private.pmo_call('{}'); exception when others then raise warning 'pmo_cm_now: %', sqlerrm; end;
  return null;
end $$;
revoke all on function app_private.pmo_cm_now() from public, anon, authenticated;
create trigger pmo_cm_now after update on public.docs for each row
  when (new.coll = 'tasks' and new.data->'cm' is distinct from old.data->'cm' and jsonb_typeof(new.data->'cm') = 'array' and new.data->'cm' <> '[]'::jsonb)
  execute function app_private.pmo_cm_now();
