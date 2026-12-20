-- Project Supabase mới không tự cấp quyền bảng cho role authenticated; RLS vẫn quyết định ai đọc/ghi dòng nào
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select, insert, update, delete on public.members to authenticated;
revoke all on public.docs from anon;
revoke all on public.members from anon;
