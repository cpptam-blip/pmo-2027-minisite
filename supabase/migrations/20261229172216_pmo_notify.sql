-- Nhắc việc PMO qua thông báo điện thoại (Web Push) và Zalo Bot. Mọi bảng nằm trong schema riêng, chỉ vào được qua các hàm dưới đây
create table app_private.pmo_push (
  endpoint text primary key check (length(endpoint) < 1000 and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com)/'),
  email text not null references public.members(email) on update cascade on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'), auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'), at timestamptz not null default now()
);
create index on app_private.pmo_push (email);
create table app_private.pmo_zalo (
  email text primary key references public.members(email) on update cascade on delete cascade,
  chat text unique, name text, code text unique, code_at timestamptz, linked_at timestamptz
);
create table app_private.pmo_sent (key text primary key, at timestamptz not null default now());
create table app_private.pmo_test (email text primary key, at timestamptz not null default now());
create table app_private.pmo_notify_conf (
  one boolean primary key default true check (one),
  cron_key text not null default encode(extensions.gen_random_bytes(32),'hex'), hook_key text not null default encode(extensions.gen_random_bytes(32),'hex'),
  pub text, priv jsonb, zalo_token text, zalo_name text, zalo_link text, zalo_err text
);
alter table app_private.pmo_push enable row level security; alter table app_private.pmo_zalo enable row level security;
alter table app_private.pmo_sent enable row level security; alter table app_private.pmo_test enable row level security; alter table app_private.pmo_notify_conf enable row level security;
revoke all on app_private.pmo_push, app_private.pmo_zalo, app_private.pmo_sent, app_private.pmo_test, app_private.pmo_notify_conf from public, anon, authenticated, service_role;
insert into app_private.pmo_notify_conf default values;
-- Việc đã có trước khi bật tính năng thì không báo "được giao" hay "chờ duyệt" nữa
insert into app_private.pmo_sent(key) select 'giao|' || split_part(path,'/',2) || '|' || (data->>'pic') from public.docs where coll = 'tasks' and coalesce(data->>'pic','') <> '' on conflict do nothing;
insert into app_private.pmo_sent(key) select 'duyet|' || split_part(path,'/',2) || '|' || coalesce(data->>'created','') || '|' || (data->>'appr') || '|' || coalesce(data->>'dlDX','') from public.docs where coll = 'tasks' and data->>'appr' like 'Chờ%' on conflict do nothing;

create function app_private.pmo_me() returns text language sql stable security definer set search_path = '' as $$
  select m.email from public.members m where lower(m.email) = lower(coalesce(auth.jwt()->>'email','')) and m.active and app_private.can('pmo','view')
$$;
create function app_private.pmo_call(p_body jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(url := 'https://jfwnlbplipcjystmonwy.supabase.co/functions/v1/pmo-notify', body := p_body,
    headers := jsonb_build_object('Content-Type','application/json','x-cron-key',cron_key), timeout_milliseconds := 60000) from app_private.pmo_notify_conf;
end $$;

-- ===== Người dùng =====
create function public.pmo_nhac() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('pub', c.pub, 'bot', c.zalo_name, 'link', c.zalo_link, 'has_token', c.zalo_token is not null,
    'err', case when app_private.can('pmo','users') then c.zalo_err end, 'linked', z.chat is not null, 'zname', z.name,
    'chuc_danh', (select chuc_danh from public.members where email = app_private.pmo_me()))
  from app_private.pmo_notify_conf c left join app_private.pmo_zalo z on z.email = app_private.pmo_me() where app_private.pmo_me() is not null
$$;
create function public.pmo_push_save(p_endpoint text, p_p256dh text, p_auth text) returns void language plpgsql security definer set search_path = '' as $$
declare me text := app_private.pmo_me();
begin
  if me is null then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  insert into app_private.pmo_push(endpoint,email,p256dh,auth) values (p_endpoint, me, p_p256dh, p_auth)
  on conflict (endpoint) do update set email = excluded.email, p256dh = excluded.p256dh, auth = excluded.auth, at = now();
  delete from app_private.pmo_push where email = me and endpoint not in (select endpoint from app_private.pmo_push where email = me order by at desc limit 10);
end $$;
create function public.pmo_push_drop(p_endpoint text) returns void language sql security definer set search_path = '' as $$
  delete from app_private.pmo_push where endpoint = p_endpoint and email = app_private.pmo_me()
$$;
create function public.pmo_nhac_test(p_endpoint text default null) returns void language plpgsql security definer set search_path = '' as $$
declare me text := app_private.pmo_me();
begin
  if me is null then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  insert into app_private.pmo_test as x(email) values (me) on conflict (email) do update set at = now() where x.at < now() - interval '20 seconds';
  if not found then raise exception 'Vừa gửi thử rồi, chờ 20 giây rồi thử lại.'; end if;
  perform app_private.pmo_call(jsonb_build_object('test', me, 'endpoint', p_endpoint));
end $$;
create function public.pmo_zalo_code() returns text language plpgsql security definer set search_path = '' as $$
declare me text := app_private.pmo_me(); c text;
begin
  if me is null then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  c := lpad((('x' || encode(extensions.gen_random_bytes(6),'hex'))::bit(48)::bigint % 100000000)::text, 8, '0');
  insert into app_private.pmo_zalo(email,code,code_at) values (me,c,now()) on conflict (email) do update set code = c, code_at = now();
  return c;
end $$;
create function public.pmo_zalo_off() returns void language sql security definer set search_path = '' as $$
  delete from app_private.pmo_zalo where email = app_private.pmo_me()
$$;
-- Chỉ người quản lý người dùng được đặt bot. Token chỉ ghi vào, không đọc ra được
create function public.pmo_zalo_bot(p_token text, p_link text default null) returns void language plpgsql security definer set search_path = '' as $$
declare t text := nullif(trim(p_token),''); l text := nullif(trim(p_link),'');
begin
  if app_private.pmo_me() is null or not app_private.can('pmo','users') then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if t is not null and t !~ '^[A-Za-z0-9:_-]{20,255}$' then raise exception 'Token chưa đúng dạng. Hãy chép nguyên dòng Bot Token mà Zalo gửi.'; end if;
  if l is not null and l !~ '^https://([a-z0-9-]+\.)*(zalo\.me|zaloplatforms\.com|zapps\.me)/[^\s"<>]*$' then raise exception 'Link bot phải bắt đầu bằng https://zalo.me/'; end if;
  if t is null then update app_private.pmo_notify_conf set zalo_link = l; return; end if;
  -- đổi sang bot khác thì mã hội thoại cũ không dùng được nữa
  if t is distinct from (select zalo_token from app_private.pmo_notify_conf) then delete from app_private.pmo_zalo; end if;
  update app_private.pmo_notify_conf set zalo_token = t, zalo_link = l, zalo_name = null, zalo_err = null, hook_key = encode(extensions.gen_random_bytes(32),'hex');
  perform app_private.pmo_call('{"setup":true}');
end $$;

-- ===== Phần gửi (Edge Function pmo-notify) =====
create function public.pmo_notify_conf() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('key',cron_key,'hook',hook_key,'pub',pub,'priv',priv,'zalo',zalo_token) from app_private.pmo_notify_conf
$$;
create function public.pmo_notify_init(p_pub text, p_priv jsonb) returns void language sql security definer set search_path = '' as $$
  update app_private.pmo_notify_conf set pub = p_pub, priv = p_priv where pub is null
$$;
create function public.pmo_notify_bot(p_name text, p_err text) returns void language sql security definer set search_path = '' as $$
  update app_private.pmo_notify_conf set zalo_name = p_name, zalo_err = p_err where one
$$;
create function public.pmo_notify_err(p_err text) returns void language sql security definer set search_path = '' as $$
  update app_private.pmo_notify_conf set zalo_err = p_err where zalo_err is distinct from p_err
$$;
create function public.pmo_notify_state() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'hour', (select (data->'p'->>'nhac')::numeric::int from public.docs where path = 'config/main' and data->'p'->>'nhac' ~ '^\d{1,2}$'),
    'near', coalesce((select (data->'p'->>'nguong')::numeric from public.docs where path = 'config/main' and data->'p'->>'nguong' ~ '^\d{1,2}$'), 3),
    'names', (select coalesce(jsonb_agg(distinct chuc_danh),'[]') from public.members where active and coalesce(chuc_danh,'') <> ''),
    'tasks', (select coalesce(jsonb_agg(jsonb_build_object('id',split_part(path,'/',2),'ten',data->'ten','pic',data->'pic','duyet',data->'duyet','dlkh',data->'dlkh','dlDX',data->'dlDX','httt',data->'httt','tt',data->'tt','appr',data->'appr','created',data->'created',
        'log', jsonb_build_array(data->'log'->-1), 'cm', case when jsonb_typeof(data->'cm') = 'array' then data->'cm' else '[]' end)),'[]')
      from public.docs where coll = 'tasks' and coalesce(data->>'sample','') <> 'true'),
    'keys', (select coalesce(jsonb_agg(key),'[]') from app_private.pmo_sent))
$$;
create function app_private.pmo_dest(p_email text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'subs', (select coalesce(jsonb_agg(jsonb_build_object('endpoint',endpoint,'p256dh',p256dh,'auth',auth)),'[]') from app_private.pmo_push where email = p_email),
    'chats', (select coalesce(jsonb_agg(chat),'[]') from app_private.pmo_zalo where email = p_email and chat is not null))
$$;
-- Ghi nhớ tin (mỗi key một lần) và trả về nơi nhận: mọi người dùng đang mang chức danh đó
create function public.pmo_notify_add(p_rows jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; m record; n int; out jsonb := '[]';
begin
  delete from app_private.pmo_sent where at < now() - interval '3 days' and (key like 'cm|%' or key like 'sang|%' or key like 'chieu|%');
  for r in select * from jsonb_array_elements(p_rows) loop
    insert into app_private.pmo_sent(key) select jsonb_array_elements_text(r->'keys') on conflict do nothing; get diagnostics n = row_count;
    continue when n = 0 or r->>'title' = '';
    for m in select x.email from public.members x join public.app_roles a on a.app = 'pmo' and a.id = x.role where x.active and x.chuc_danh = r->>'cd' and 'view' = any(a.perms) loop
      out := out || jsonb_build_array(jsonb_build_object('title',r->'title','body',r->'body','url',r->'url','tag',r->'keys'->0) || app_private.pmo_dest(m.email));
    end loop;
  end loop;
  return out;
end $$;
create function public.pmo_notify_to(p_email text, p_endpoint text) returns jsonb language sql stable security definer set search_path = '' as $$
  select case when p_endpoint is null then jsonb_build_object('subs','[]'::jsonb,'chats',d->'chats')
    else jsonb_build_object('chats','[]'::jsonb,'subs',(select coalesce(jsonb_agg(s),'[]') from jsonb_array_elements(d->'subs') s where s->>'endpoint' = p_endpoint)) end from (select app_private.pmo_dest(p_email) d) x
$$;
create function public.pmo_notify_gone(p_endpoints text[]) returns void language sql security definer set search_path = '' as $$
  delete from app_private.pmo_push where endpoint = any(p_endpoints)
$$;
create function public.pmo_notify_link(p_code text, p_chat text, p_name text) returns text language plpgsql security definer set search_path = '' as $$
declare e text;
begin
  select z.email into e from app_private.pmo_zalo z join public.members m on m.email = z.email and m.active where z.code = p_code and z.code_at > now() - interval '15 minutes';
  if e is null then return null; end if;
  update app_private.pmo_zalo set chat = null, linked_at = null where chat = p_chat and email <> e;
  update app_private.pmo_zalo set chat = p_chat, name = p_name, code = null, code_at = null, linked_at = now() where email = e;
  return (select coalesce(nullif(chuc_danh,''), nullif(name,''), 'tài khoản của bạn') from public.members where email = e);
end $$;
create function public.pmo_notify_unlink(p_chat text) returns void language sql security definer set search_path = '' as $$
  delete from app_private.pmo_zalo where chat = p_chat
$$;

revoke all on function app_private.pmo_me(), app_private.pmo_call(jsonb), app_private.pmo_dest(text) from public, anon, authenticated, service_role;
revoke all on function public.pmo_nhac(), public.pmo_push_save(text,text,text), public.pmo_push_drop(text), public.pmo_nhac_test(text), public.pmo_zalo_code(), public.pmo_zalo_off(), public.pmo_zalo_bot(text,text) from public, anon, service_role;
grant execute on function public.pmo_nhac(), public.pmo_push_save(text,text,text), public.pmo_push_drop(text), public.pmo_nhac_test(text), public.pmo_zalo_code(), public.pmo_zalo_off(), public.pmo_zalo_bot(text,text) to authenticated;
revoke all on function public.pmo_notify_conf(), public.pmo_notify_init(text,jsonb), public.pmo_notify_bot(text,text), public.pmo_notify_err(text), public.pmo_notify_state(), public.pmo_notify_add(jsonb), public.pmo_notify_to(text,text), public.pmo_notify_gone(text[]), public.pmo_notify_link(text,text,text), public.pmo_notify_unlink(text) from public, anon, authenticated;
grant execute on function public.pmo_notify_conf(), public.pmo_notify_init(text,jsonb), public.pmo_notify_bot(text,text), public.pmo_notify_err(text), public.pmo_notify_state(), public.pmo_notify_add(jsonb), public.pmo_notify_to(text,text), public.pmo_notify_gone(text[]), public.pmo_notify_link(text,text,text), public.pmo_notify_unlink(text) to service_role;

select cron.schedule('pmo-notify', '*/5 * * * *', $$select app_private.pmo_call('{}')$$);
