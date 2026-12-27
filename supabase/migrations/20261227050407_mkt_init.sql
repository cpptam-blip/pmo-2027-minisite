-- Ứng dụng phân tích marketing 3 outlet. Mọi bảng có tiền tố mkt_. Chỉ đọc (không sửa) bảng rev_ của app Doanh thu.
create schema if not exists mkt_private;

create function mkt_private.nums_ok(j jsonb) returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(j) = 'object' and not exists (select 1 from jsonb_each(j) e
    where jsonb_typeof(e.value) <> 'number' or (e.value#>>'{}')::numeric < 0) $$;

create table public.mkt_outlets (
  id text primary key check (id ~ '^[A-Z0-9]{2,12}$'), name text not null, short text not null, color text not null, model text not null default '',
  ads_item text not null default '', sort int not null default 0, active boolean not null default true
);
create table public.mkt_roles (
  id text primary key, name text not null, perms text[] not null default '{}', write_outlets text[] not null default '{*}', sort int not null default 0
);
create table public.mkt_members (
  email text primary key check (email = lower(email)), name text not null default '',
  role_id text not null references public.mkt_roles(id), outlets text[] not null default '{*}', active boolean not null default true
);
create table public.mkt_channels (
  id uuid primary key default gen_random_uuid(), outlets text[] not null check (cardinality(outlets) > 0),
  platform text not null, name text not null default '', url text not null default '',
  basis text not null default '', state text not null default 'pending' check (state in ('ok','pending','nolink','none')),
  active boolean not null default true, sort int not null default 0,
  check (url = '' or url ~* '^https?://'), check (state <> 'ok' or url <> '')
);
create table public.mkt_channel_daily (
  channel_id uuid not null references public.mkt_channels(id) on delete cascade, d date not null,
  span text not null default 'day' check (span in ('day','week')), src text not null default 'manual' check (src in ('auto','import','manual')),
  data jsonb not null default '{}' check (mkt_private.nums_ok(data)), imp uuid, updated_by text, updated_at timestamptz not null default now(),
  primary key (channel_id, d, span, src), check (span = 'day' or extract(isodow from d) = 1)
);
create table public.mkt_campaigns (
  id uuid primary key default gen_random_uuid(), outlets text[] not null check (cardinality(outlets) > 0), name text not null, goal text not null default '',
  d1 date not null, d2 date not null, budget numeric not null default 0 check (budget >= 0), goal_pax int not null default 0 check (goal_pax >= 0), utm text not null default '',
  status text not null default 'plan' check (status in ('plan','run','done')), updated_by text, updated_at timestamptz not null default now(), check (d2 >= d1)
);
create table public.mkt_creators (
  id uuid primary key default gen_random_uuid(), o text not null references public.mkt_outlets(id), name text not null, url text not null default '' check (url = '' or url ~* '^https?://'),
  market text not null default '', code text not null default '', active boolean not null default true, updated_by text, updated_at timestamptz not null default now()
);
create unique index on public.mkt_creators (upper(code)) where code <> '';
create table public.mkt_posts (
  id uuid primary key default gen_random_uuid(), channel_id uuid not null references public.mkt_channels(id) on delete cascade, ext text not null,
  o text references public.mkt_outlets(id), d date not null, hour int check (hour between 0 and 23), url text not null default '' check (url = '' or url ~* '^https?://'),
  title text not null default '', format text not null default '', topic text not null default '', lang text not null default '',
  campaign_id uuid references public.mkt_campaigns(id) on delete set null, creator_id uuid references public.mkt_creators(id) on delete set null,
  src text not null default 'manual', imp uuid, updated_by text, updated_at timestamptz not null default now(), unique (channel_id, ext)
);
create table public.mkt_post_snapshots (
  post_id uuid not null references public.mkt_posts(id) on delete cascade, d date not null, data jsonb not null check (mkt_private.nums_ok(data)),
  src text not null default 'manual', imp uuid, updated_by text, updated_at timestamptz not null default now(), primary key (post_id, d)
);
create table public.mkt_ads_daily (
  o text not null references public.mkt_outlets(id), platform text not null check (platform in ('meta_ads','google_ads','tiktok_ads')), campaign text not null, d date not null,
  item text not null default '', data jsonb not null default '{}' check (mkt_private.nums_ok(data)),
  src text not null default 'manual', imp uuid, updated_by text, updated_at timestamptz not null default now(), primary key (o, platform, campaign, d)
);
create table public.mkt_costs (
  id uuid primary key default gen_random_uuid(), o text not null references public.mkt_outlets(id), d date not null, item text not null, kind text not null,
  source text not null default '', amount numeric not null check (amount > 0), tax numeric not null default 0 check (tax >= 0), note text not null default '',
  campaign_id uuid references public.mkt_campaigns(id) on delete set null, creator_id uuid references public.mkt_creators(id) on delete set null,
  updated_by text, updated_at timestamptz not null default now()
);
create table public.mkt_bookings (
  id uuid primary key default gen_random_uuid(), ext text, o text not null references public.mkt_outlets(id), d date not null, pax int not null check (pax between 1 and 5000),
  source text not null default 'unknown', seg text not null default '' check (seg in ('','qt','vn')), country text not null default '',
  came int check (came between 0 and 5000), campaign_id uuid references public.mkt_campaigns(id) on delete set null, creator_id uuid references public.mkt_creators(id) on delete set null,
  src text not null default 'manual', imp uuid, updated_by text, updated_at timestamptz not null default now(), unique (o, ext)
);
-- Tiền bill tách riêng: chỉ người có quyền xem doanh thu đọc được
create table public.mkt_booking_bills (
  booking_id uuid primary key references public.mkt_bookings(id) on delete cascade, o text not null, amount numeric not null check (amount > 0)
);
create table public.mkt_reviews (
  id uuid primary key default gen_random_uuid(), o text not null references public.mkt_outlets(id), platform text not null check (platform in ('google','tripadvisor','facebook')),
  d date not null, stars int not null check (stars between 1 and 5), body text not null default '', lang text not null default '', topics text[] not null default '{}',
  replied_on date, updated_by text, updated_at timestamptz not null default now()
);
create table public.mkt_budgets (
  o text not null references public.mkt_outlets(id), y int not null, item text not null, name text not null, amount numeric not null default 0 check (amount >= 0),
  longterm boolean not null default false, sort int not null default 0, primary key (o, y, item)
);
create table public.mkt_targets ( -- ym: 'YYYY-MM' hoặc 'YYYY'
  o text not null references public.mkt_outlets(id), ym text not null check (ym ~ '^\d{4}(-(0[1-9]|1[0-2]))?$'), data jsonb not null default '{}' check (mkt_private.nums_ok(data)),
  state text not null default 'wait' check (state in ('wait','ok')), primary key (o, ym)
);
create table public.mkt_actions (
  id uuid primary key default gen_random_uuid(), o text not null references public.mkt_outlets(id), rule text not null default '', title text not null, evidence text not null default '',
  metric text not null default '', d date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date, owner text not null default '', due date,
  status text not null default 'open' check (status in ('open','doing','done','drop')), done_on date, updated_by text, updated_at timestamptz not null default now()
);
create table public.mkt_imports (
  id uuid primary key default gen_random_uuid(), file text not null, kind text not null, n int not null default 0, outlets text[] not null default '{}', before jsonb not null default '[]',
  by_email text not null, at timestamptz not null default now(), undone_at timestamptz
);
create table public.mkt_audit (
  id bigint generated always as identity primary key, at timestamptz not null default now(), email text, tbl text not null, o text, key text, op text not null, diff jsonb not null
);
create index on public.mkt_channel_daily (d); create index on public.mkt_posts (channel_id, d); create index on public.mkt_bookings (o, d);
create index on public.mkt_costs (o, d); create index on public.mkt_reviews (o, d); create index on public.mkt_audit (at desc);

-- ===== Quyền =====
create function mkt_private.email() returns text language sql stable set search_path = '' as $$ select lower(coalesce(auth.jwt() ->> 'email','')) $$;
create function mkt_private.can(p text, p_o text default null) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mkt_members m join public.mkt_roles r on r.id = m.role_id
    where m.email = mkt_private.email() and m.email <> '' and m.active and p = any(r.perms)
      and (p_o is null or '*' = any(m.outlets) or p_o = any(m.outlets))
      and (p not in ('edit','import','links','targets')
        or case when p_o is null then cardinality(r.write_outlets) > 0 else '*' = any(r.write_outlets) or p_o = any(r.write_outlets) end)) $$;
create function mkt_private.is_member() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mkt_members m where m.email = mkt_private.email() and m.email <> '' and m.active) $$;
create function mkt_private.can_any(p text, os text[]) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from unnest(os) x where mkt_private.can(p, x)) $$;
create function mkt_private.can_all(p text, os text[]) returns boolean language sql stable security definer set search_path = '' as $$
  select cardinality(os) > 0 and not exists (select 1 from unnest(os) x where not mkt_private.can(p, x)) $$;
create function mkt_private.ch_read(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mkt_channels c where c.id = p and mkt_private.can_any('view', c.outlets)) $$;
create function mkt_private.ch_can(a text, p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mkt_channels c where c.id = p and mkt_private.can_all(a, c.outlets)) $$;
create function mkt_private.post_read(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mkt_posts x where x.id = p and mkt_private.ch_read(x.channel_id)) $$;
create function mkt_private.post_edit(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mkt_posts x where x.id = p and mkt_private.ch_can('edit', x.channel_id)) $$;
revoke all on schema mkt_private from public;
revoke all on all functions in schema mkt_private from public, anon, authenticated;
grant usage on schema mkt_private to authenticated;
grant execute on function mkt_private.nums_ok(jsonb), mkt_private.email(), mkt_private.can(text,text), mkt_private.is_member(), mkt_private.can_any(text,text[]), mkt_private.can_all(text,text[]),
  mkt_private.ch_read(uuid), mkt_private.ch_can(text,uuid), mkt_private.post_read(uuid), mkt_private.post_edit(uuid) to authenticated;

do $$ declare t text; begin
  foreach t in array array['mkt_outlets','mkt_roles','mkt_members','mkt_channels','mkt_channel_daily','mkt_campaigns','mkt_creators','mkt_posts','mkt_post_snapshots','mkt_ads_daily','mkt_costs','mkt_bookings','mkt_booking_bills','mkt_reviews','mkt_budgets','mkt_targets','mkt_actions','mkt_imports','mkt_audit'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
  foreach t in array array['mkt_outlets','mkt_roles','mkt_members','mkt_channels','mkt_channel_daily','mkt_campaigns','mkt_creators','mkt_posts','mkt_post_snapshots','mkt_ads_daily','mkt_costs','mkt_reviews','mkt_budgets','mkt_targets','mkt_actions'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;
  grant delete on public.mkt_bookings to authenticated;
end $$;

-- r: điều kiện đọc, w: điều kiện ghi
create function pg_temp.pol(t text, r text, w text) returns void language plpgsql as $$ begin
  execute format('create policy r on public.%I for select to authenticated using (%s)', t, r);
  if w is null then return; end if;
  execute format('create policy i on public.%I for insert to authenticated with check (%s)', t, w);
  execute format('create policy u on public.%I for update to authenticated using (%s) with check (%s)', t, w, w);
  execute format('create policy d on public.%I for delete to authenticated using (%s)', t, w);
end $$;
select pg_temp.pol('mkt_outlets', $q$mkt_private.can('view', id)$q$, $q$mkt_private.can('targets', id)$q$);
select pg_temp.pol('mkt_roles', 'mkt_private.is_member()', $q$mkt_private.can('users')$q$);
select pg_temp.pol('mkt_members', $q$email = mkt_private.email() or mkt_private.can('users')$q$, $q$mkt_private.can('users')$q$);
select pg_temp.pol('mkt_channels', $q$mkt_private.can_any('view', outlets)$q$, $q$mkt_private.can_all('links', outlets)$q$);
select pg_temp.pol('mkt_channel_daily', 'mkt_private.ch_read(channel_id)', $q$mkt_private.ch_can('edit', channel_id)$q$);
select pg_temp.pol('mkt_campaigns', $q$mkt_private.can_any('view', outlets)$q$, $q$mkt_private.can_all('edit', outlets)$q$);
select pg_temp.pol('mkt_creators', $q$mkt_private.can('view', o)$q$, $q$mkt_private.can('edit', o)$q$);
select pg_temp.pol('mkt_posts', 'mkt_private.ch_read(channel_id)', $q$mkt_private.ch_can('edit', channel_id)$q$);
select pg_temp.pol('mkt_post_snapshots', 'mkt_private.post_read(post_id)', 'mkt_private.post_edit(post_id)');
select pg_temp.pol('mkt_ads_daily', $q$mkt_private.can('view_cost', o)$q$, $q$mkt_private.can('edit', o) and mkt_private.can('view_cost', o)$q$);
select pg_temp.pol('mkt_costs', $q$mkt_private.can('view_cost', o)$q$, $q$mkt_private.can('edit', o) and mkt_private.can('view_cost', o)$q$);
select pg_temp.pol('mkt_bookings', $q$mkt_private.can('view', o)$q$, null);
create policy d on public.mkt_bookings for delete to authenticated using (mkt_private.can('edit', o));
select pg_temp.pol('mkt_booking_bills', $q$mkt_private.can('view_revenue', o)$q$, null);
select pg_temp.pol('mkt_reviews', $q$mkt_private.can('view', o)$q$, $q$mkt_private.can('edit', o)$q$);
select pg_temp.pol('mkt_budgets', $q$mkt_private.can('view_cost', o)$q$, $q$mkt_private.can('targets', o) and mkt_private.can('view_cost', o)$q$);
select pg_temp.pol('mkt_targets', $q$mkt_private.can('view_cost', o)$q$, $q$mkt_private.can('targets', o) and mkt_private.can('view_cost', o)$q$);
select pg_temp.pol('mkt_actions', $q$mkt_private.can('view', o)$q$, $q$mkt_private.can('edit', o)$q$);
create policy r on public.mkt_imports for select to authenticated using (mkt_private.can_all('import', outlets));
create policy r on public.mkt_audit for select to authenticated using (mkt_private.can('audit', o));

-- ===== Dấu vết và nhật ký =====
create function mkt_private.touch() returns trigger language plpgsql set search_path = '' as $$
declare im text := nullif(current_setting('mkt.imp', true), '');
begin
  if coalesce(current_setting('mkt.raw', true),'') = '1' then return new; end if; -- hoàn tác: trả nguyên dòng cũ
  new.updated_by := lower(coalesce(auth.jwt() ->> 'email','')); new.updated_at := now();
  if tg_argv[0] = 'src' then
    new.imp := im::uuid;
    if im is not null then new.src := 'import'; elsif tg_op = 'INSERT' then new.src := 'manual'; else new.src := old.src; end if;
  end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['mkt_channel_daily','mkt_posts','mkt_post_snapshots','mkt_ads_daily','mkt_bookings'] loop
    execute format('create trigger touch before insert or update on public.%I for each row execute function mkt_private.touch(''src'')', t);
  end loop;
  foreach t in array array['mkt_campaigns','mkt_creators','mkt_costs','mkt_reviews','mkt_actions'] loop
    execute format('create trigger touch before insert or update on public.%I for each row execute function mkt_private.touch(''by'')', t);
  end loop;
end $$;
create function mkt_private.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare a jsonb := '{}'; b jsonb := '{}'; j jsonb; df jsonb;
begin
  if tg_op <> 'INSERT' then a := to_jsonb(old); end if; if tg_op <> 'DELETE' then b := to_jsonb(new); end if;
  select coalesce(jsonb_object_agg(q.key, jsonb_build_array(a->q.key, b->q.key)),'{}') into df
    from (select jsonb_object_keys(a) as key union select jsonb_object_keys(b)) q
    where (a->q.key) is distinct from (b->q.key) and q.key not in ('updated_at','updated_by','imp','id');
  if df = '{}' then return null; end if;
  j := case when tg_op = 'DELETE' then a else b end;
  insert into public.mkt_audit(email,tbl,o,key,op,diff) values (mkt_private.email(), tg_table_name,
    case when tg_table_name = 'mkt_outlets' then j->>'id' when jsonb_typeof(j->'outlets') = 'array' and jsonb_array_length(j->'outlets') = 1 and tg_table_name <> 'mkt_members' then j->'outlets'->>0 else j->>'o' end,
    coalesce(j->>'email', j->>'name', j->>'title', j->>'ym', j->>'d', j->>'id'), tg_op, df);
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['mkt_outlets','mkt_roles','mkt_members','mkt_channels','mkt_channel_daily','mkt_campaigns','mkt_creators','mkt_ads_daily','mkt_costs','mkt_bookings','mkt_reviews','mkt_budgets','mkt_targets','mkt_actions'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function mkt_private.audit()', t);
  end loop;
end $$;
create function mkt_private.keep_admin() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.mkt_members m join public.mkt_roles r on r.id=m.role_id where m.active and 'users' = any(r.perms)) then
    raise exception 'Phải còn ít nhất một người có quyền quản lý người dùng'; end if;
  return null;
end $$;
create trigger keep_admin after update or delete on public.mkt_members for each statement execute function mkt_private.keep_admin();
create trigger keep_admin after update or delete on public.mkt_roles for each statement execute function mkt_private.keep_admin();

-- ===== Đặt bàn =====
create function mkt_private.put_booking(r jsonb, p_id uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid; bill numeric := nullif(r->>'bill','')::numeric;
begin
  if p_id is null then
    insert into public.mkt_bookings(ext,o,d,pax,source,seg,country,came,campaign_id,creator_id)
    values (nullif(r->>'ext',''), r->>'o', (r->>'d')::date, (r->>'pax')::int, coalesce(nullif(r->>'source',''),'unknown'), coalesce(r->>'seg',''), left(coalesce(r->>'country',''),40),
      nullif(r->>'came','')::int, nullif(r->>'campaign_id','')::uuid, nullif(r->>'creator_id','')::uuid) returning id into v;
  else
    update public.mkt_bookings set d = (r->>'d')::date, pax = (r->>'pax')::int, source = coalesce(nullif(r->>'source',''),'unknown'), seg = coalesce(r->>'seg',''), country = left(coalesce(r->>'country',''),40),
      came = nullif(r->>'came','')::int, campaign_id = nullif(r->>'campaign_id','')::uuid, creator_id = nullif(r->>'creator_id','')::uuid where id = p_id returning id into v;
  end if;
  if r ? 'bill' then
    if bill > 0 then insert into public.mkt_booking_bills(booking_id,o,amount) values (v, r->>'o', bill) on conflict (booking_id) do update set amount = excluded.amount;
    else delete from public.mkt_booking_bills where booking_id = v; end if;
  end if;
  return v;
end $$;
create function public.mkt_save_booking(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare cur public.mkt_bookings; v uuid := nullif(p->>'id','')::uuid;
begin
  if not coalesce(mkt_private.can('edit', p->>'o'), false) then raise exception 'Không có quyền nhập liệu cho %', p->>'o'; end if;
  if (p->>'d')::date not between date '2020-01-01' and (now() at time zone 'Asia/Ho_Chi_Minh')::date + 400 then raise exception 'Ngày không hợp lệ'; end if;
  if v is not null then
    select * into cur from public.mkt_bookings where id = v for update;
    if not found or cur.o <> p->>'o' then raise exception 'Đặt bàn này không còn, hãy tải lại'; end if;
  end if;
  return mkt_private.put_booking(p, v);
end $$;

-- ===== Import nguyên khối, hoàn tác được =====
create function public.mkt_import(p_file text, p_kind text, p_rows jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; imp uuid := gen_random_uuid(); bef jsonb := '[]'; outs text[] := '{}'; os text[]; n int := 0; old jsonb; pid uuid; pnew boolean; td date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; ch uuid;
begin
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 5000 then raise exception 'File phải có từ 1 đến 5.000 dòng'; end if;
  if p_kind not in ('channel','posts','ads','bookings') then raise exception 'Loại dữ liệu không hợp lệ'; end if;
  perform set_config('mkt.imp', imp::text, true);
  for r in select * from jsonb_array_elements(p_rows) loop
    if p_kind in ('channel','posts') then
      ch := (r->>'channel_id')::uuid; select outlets into os from public.mkt_channels where id = ch;
      if os is null or not mkt_private.can_all('import', os) then raise exception 'Không có quyền import cho kênh này'; end if;
    else
      os := array[r->>'o'];
      if not coalesce(mkt_private.can('import', r->>'o'), false) then raise exception 'Không có quyền import cho %', r->>'o'; end if;
      if p_kind = 'ads' and not coalesce(mkt_private.can('view_cost', r->>'o'), false) then raise exception 'Không có quyền xem chi phí của %', r->>'o'; end if;
    end if;
    if (r->>'d')::date < date '2020-01-01' or (p_kind <> 'bookings' and (r->>'d')::date > td) then raise exception 'Ngày % không hợp lệ', r->>'d'; end if;
    select array(select distinct x from unnest(outs || os) x) into outs;
    if p_kind = 'channel' then
      select to_jsonb(t) into old from public.mkt_channel_daily t where channel_id = ch and d = (r->>'d')::date and span = coalesce(r->>'span','day') and src = 'import';
      insert into public.mkt_channel_daily(channel_id,d,span,src,data) values (ch,(r->>'d')::date,coalesce(r->>'span','day'),'import',r->'data')
        on conflict (channel_id,d,span,src) do update set data = public.mkt_channel_daily.data || excluded.data;
      bef := bef || jsonb_build_object('t','channel','k',jsonb_build_object('channel_id',ch,'d',r->>'d','span',coalesce(r->>'span','day')),'old',old);
    elsif p_kind = 'ads' then
      select to_jsonb(t) into old from public.mkt_ads_daily t where o = r->>'o' and platform = r->>'platform' and campaign = r->>'campaign' and d = (r->>'d')::date;
      insert into public.mkt_ads_daily(o,platform,campaign,d,data) values (r->>'o',r->>'platform',r->>'campaign',(r->>'d')::date,r->'data')
        on conflict (o,platform,campaign,d) do update set data = public.mkt_ads_daily.data || excluded.data;
      bef := bef || jsonb_build_object('t','ads','k',jsonb_build_object('o',r->>'o','platform',r->>'platform','campaign',r->>'campaign','d',r->>'d'),'old',old);
    elsif p_kind = 'posts' then
      if coalesce(r->>'ext','') = '' then raise exception 'Bài thiếu link hoặc mã'; end if;
      select id into pid from public.mkt_posts where channel_id = ch and ext = r->>'ext'; pnew := pid is null;
      if pnew then
        insert into public.mkt_posts(channel_id,ext,o,d,hour,url,title,format,topic,lang) values (ch,r->>'ext',case when cardinality(os) = 1 then os[1] else nullif(r->>'o','') end,(r->>'d')::date,nullif(r->>'hour','')::int,
          coalesce(r->>'url',''),left(coalesce(r->>'title',''),500),coalesce(r->>'format',''),coalesce(r->>'topic',''),coalesce(r->>'lang','')) returning id into pid;
        bef := bef || jsonb_build_object('t','post','k',jsonb_build_object('id',pid),'old',null);
      end if;
      select to_jsonb(t) into old from public.mkt_post_snapshots t where post_id = pid and d = td;
      insert into public.mkt_post_snapshots(post_id,d,data) values (pid,td,r->'data') on conflict (post_id,d) do update set data = public.mkt_post_snapshots.data || excluded.data;
      if not pnew then bef := bef || jsonb_build_object('t','snap','k',jsonb_build_object('post_id',pid,'d',td),'old',old); end if;
    else
      if coalesce(r->>'ext','') = '' then raise exception 'Đặt bàn thiếu mã'; end if;
      select id into pid from public.mkt_bookings where o = r->>'o' and ext = r->>'ext'; old := null;
      if pid is not null then select to_jsonb(t) || jsonb_build_object('bill',(select amount from public.mkt_booking_bills where booking_id = pid)) into old from public.mkt_bookings t where id = pid; end if;
      pid := mkt_private.put_booking(r, pid);
      bef := bef || jsonb_build_object('t','booking','k',jsonb_build_object('id',pid),'old',old);
    end if;
    n := n + 1; old := null;
  end loop;
  insert into public.mkt_imports(id,file,kind,n,outlets,before,by_email) values (imp,left(p_file,200),p_kind,n,outs,bef,mkt_private.email());
  perform set_config('mkt.imp', '', true);
  return jsonb_build_object('id',imp,'n',n);
end $$;

create function public.mkt_undo_import(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare im public.mkt_imports; b jsonb; k jsonb; old jsonb; done int := 0; c int; total int := 0;
begin
  select * into im from public.mkt_imports where id = p_id for update;
  if not found or im.undone_at is not null then raise exception 'Lần import này không còn hoàn tác được'; end if;
  if not mkt_private.can_all('import', im.outlets) then raise exception 'Không có quyền hoàn tác'; end if;
  perform set_config('mkt.raw', '1', true);
  for b in select value from jsonb_array_elements(im.before) with ordinality order by ordinality desc loop
    k := b->'k'; old := b->'old'; total := total + 1; c := 0;
    if b->>'t' = 'channel' then
      if jsonb_typeof(old) = 'object' then update public.mkt_channel_daily t set data = old->'data', imp = (old->>'imp')::uuid, updated_by = old->>'updated_by', updated_at = (old->>'updated_at')::timestamptz where channel_id = (k->>'channel_id')::uuid and d = (k->>'d')::date and span = k->>'span' and src = 'import' and imp = p_id;
      else delete from public.mkt_channel_daily where channel_id = (k->>'channel_id')::uuid and d = (k->>'d')::date and span = k->>'span' and src = 'import' and imp = p_id; end if;
    elsif b->>'t' = 'ads' then
      if jsonb_typeof(old) = 'object' then update public.mkt_ads_daily t set data = old->'data', src = old->>'src', imp = (old->>'imp')::uuid, updated_by = old->>'updated_by', updated_at = (old->>'updated_at')::timestamptz where o = k->>'o' and platform = k->>'platform' and campaign = k->>'campaign' and d = (k->>'d')::date and imp = p_id;
      else delete from public.mkt_ads_daily where o = k->>'o' and platform = k->>'platform' and campaign = k->>'campaign' and d = (k->>'d')::date and imp = p_id; end if;
    elsif b->>'t' = 'post' then delete from public.mkt_posts p where id = (k->>'id')::uuid and imp = p_id and not exists (select 1 from public.mkt_post_snapshots s where s.post_id = p.id and s.imp is distinct from p_id);
    elsif b->>'t' = 'snap' then
      if jsonb_typeof(old) = 'object' then update public.mkt_post_snapshots t set data = old->'data', src = old->>'src', imp = (old->>'imp')::uuid, updated_by = old->>'updated_by', updated_at = (old->>'updated_at')::timestamptz where post_id = (k->>'post_id')::uuid and d = (k->>'d')::date and imp = p_id;
      else delete from public.mkt_post_snapshots where post_id = (k->>'post_id')::uuid and d = (k->>'d')::date and imp = p_id; end if;
    else
      if jsonb_typeof(old) = 'object' then
        update public.mkt_bookings t set d = (old->>'d')::date, pax = (old->>'pax')::int, source = old->>'source', seg = old->>'seg', country = old->>'country', came = (old->>'came')::int, campaign_id = (old->>'campaign_id')::uuid, creator_id = (old->>'creator_id')::uuid,
          src = old->>'src', imp = (old->>'imp')::uuid, updated_by = old->>'updated_by', updated_at = (old->>'updated_at')::timestamptz where id = (k->>'id')::uuid and imp = p_id;
        get diagnostics c = row_count;
        if c > 0 then
          delete from public.mkt_booking_bills where booking_id = (k->>'id')::uuid;
          if (old->>'bill') is not null then insert into public.mkt_booking_bills values ((k->>'id')::uuid, old->>'o', (old->>'bill')::numeric); end if;
        end if;
        done := done + c; continue;
      else delete from public.mkt_bookings where id = (k->>'id')::uuid and imp = p_id; end if;
    end if;
    get diagnostics c = row_count; done := done + c;
  end loop;
  perform set_config('mkt.raw', '', true);
  update public.mkt_imports set undone_at = now() where id = p_id;
  return jsonb_build_object('done',done,'skipped',total - done);
end $$;

-- ===== Doanh thu chỉ đọc, cùng công thức với js/calc.js của app Doanh thu =====
create function mkt_private.rev_num(j jsonb, k text) returns numeric language sql immutable set search_path = '' as $$ select case when jsonb_typeof(j->k) = 'number' then (j->>k)::numeric else 0 end $$;
create function public.mkt_revenue() returns jsonb language sql stable security definer set search_path = '' as $$
  with os as (select r.* from public.rev_outlets r where mkt_private.can('view_revenue', r.id)),
  a as (select t.o, t.d, t.status, t.data, os.svc_rate r, os.svc_incl incl,
      (select coalesce(sum(mkt_private.rev_num(t.data->'g', k)),0) from unnest(array['beer','cocktail','mocktail','spirit','sparkling','wine','coffee','soft','cbeer','crum','cct','food','souvenir','other']) k) g
    from public.rev_daily t join os on os.id = t.o where t.status <> 'draft'),
  b as (select *, g - mkt_private.rev_num(data,'disc') - mkt_private.rev_num(data,'foc') base, mkt_private.rev_num(data,'sur') sur, mkt_private.rev_num(data,'vat') vat, mkt_private.rev_num(data,'svc') s0, mkt_private.rev_num(data,'pos') pos, mkt_private.rev_num(data,'pax') pax from a where g > 0),
  c as (select *, case when s0 > 0 then s0 when incl then round(base * r / (1 + r)) else round((base + sur) * r) end svc from b),
  e as (select *, base + sur - case when incl then svc else 0 end net from c)
  select jsonb_build_object(
    'days', coalesce((select jsonb_agg(jsonb_build_object('o',o,'d',d,'net',net,'dt',case when pos > 0 then pos else net + svc + vat end,'pax',pax,'ok',status = 'approved') order by o,d) from e),'[]'),
    'outlets', coalesce((select jsonb_agg(jsonb_build_object('id',id,'svc_rate',svc_rate,'vat_eff',vat_eff,'coef',coef)) from os),'[]'),
    'targets', coalesce((select jsonb_agg(jsonb_build_object('o',t.o,'ym',t.ym,'data',t.data)) from public.rev_targets t join os on os.id = t.o),'[]')) $$;

revoke all on function mkt_private.put_booking(jsonb,uuid), mkt_private.touch(), mkt_private.audit(), mkt_private.keep_admin(), mkt_private.rev_num(jsonb,text) from public, anon, authenticated;
revoke all on function public.mkt_save_booking(jsonb), public.mkt_import(text,text,jsonb), public.mkt_undo_import(uuid), public.mkt_revenue() from public, anon;
grant execute on function public.mkt_save_booking(jsonb), public.mkt_import(text,text,jsonb), public.mkt_undo_import(uuid), public.mkt_revenue() to authenticated;

-- ===== Khởi tạo: outlet, vai trò, danh mục link công khai. Ngân sách và mục tiêu không nằm trong kho mã. =====
insert into public.mkt_outlets(id,name,short,color,model,ads_item,sort) values
  ('KALA','KALÀ KALÀ Beach Club','KALA','#0f9d94','Beach club','content',1), ('1920','The 1920''s Lounge','1920','#c48a0a','Jazz và cocktail lounge','content',2), ('OTR','On The Radio','OTR','#b03fc4','Live music bar','content',3);
insert into public.mkt_roles(id,name,perms,write_outlets,sort) values
  ('admin','Quản trị','{view,view_cost,view_revenue,edit,import,export,targets,links,users,audit}','{*}',1),
  ('bgd','Ban giám đốc','{view,view_cost,view_revenue,edit,import,export,targets,links,audit}','{*}',2),
  ('mkt','Marketing','{view,view_cost,edit,import,export,links}','{*}',3),
  ('mgmt_kala','Management team Kala','{view,view_cost,view_revenue,edit,import,export}','{KALA}',4),
  ('mgmt_1920','Management team 1920','{view,view_cost,view_revenue,edit,import,export}','{1920}',5),
  ('mgmt_otr','Management team OTR','{view,view_cost,view_revenue,edit,import,export}','{OTR}',6);
insert into public.mkt_channels(outlets,platform,name,url,basis,state,sort)
select string_to_array(o,','), p, nm, u, b, s, row_number() over () from (values
  ('KALA','website','Website','https://kalakalabeachclub.com/','Website chính thức','pending'),
  ('KALA','booking','Trang đặt bàn','https://booking.kalakalabeachclub.com/','Website chính thức','pending'),
  ('KALA','facebook','','https://www.facebook.com/KalaKalaBeachClub','Website chính thức','pending'),
  ('KALA','instagram','','https://www.instagram.com/kalakalabeachclub','Website chính thức','pending'),
  ('KALA','tiktok','','https://www.tiktok.com/@kalakalabeachclub','Website chính thức','pending'),
  ('KALA','google','','https://www.google.com/maps/search/?api=1&query=Kala+Kala+Beach+Club&query_place_id=ChIJUb3Uj78XQjERQSotr6F5HwE','Website chính thức','pending'),
  ('KALA','tripadvisor','','https://www.tripadvisor.com/Restaurant_Review-g298085-d33287098-Reviews-Kala_Kala_Beach_Club-Da_Nang.html','Tìm thấy công khai','pending'),
  ('KALA','youtube','','','','nolink'),
  ('1920','website','Website','https://the1920s.vn/en/','Website chính thức','pending'),
  ('1920','booking','Trang đặt bàn','https://the1920s.vn/en/booking/','Website chính thức','pending'),
  ('1920','facebook','','https://www.facebook.com/the1920slounge','Website chính thức','pending'),
  ('1920','instagram','','https://www.instagram.com/the1920slounge/','Website chính thức','pending'),
  ('1920','tiktok','','https://www.tiktok.com/@the1920slounge','Website chính thức','pending'),
  ('1920','google','','https://www.google.com/maps/search/?api=1&query=The+1920s+Lounge&query_place_id=ChIJp5h-DjMYQjERTMBHOnlub0o','Ban giám đốc','ok'),
  ('1920','tripadvisor','','https://www.tripadvisor.com/Restaurant_Review-g298085-d13480577-Reviews-The_1920_s_Lounge-Da_Nang.html','Tìm thấy công khai','pending'),
  ('OTR','facebook','','https://www.facebook.com/ontheradio.bar/','Ban giám đốc','ok'),
  ('OTR','instagram','','https://www.instagram.com/ontheradio.bar','Tìm thấy công khai','pending'),
  ('OTR','tiktok','','https://www.tiktok.com/@ontheradiodanang','Tìm thấy công khai','pending'),
  ('OTR','google','','https://www.google.com/maps/search/?api=1&query=On+The+Radio+Bar&query_place_id=ChIJkZi7gkcYQjERPd87DaNuhW0','Ban giám đốc','ok'),
  ('OTR','tripadvisor','','https://www.tripadvisor.com/Restaurant_Review-g298085-d6452095-Reviews-On_The_Radio_Live_Music_Bar-Da_Nang.html','Tìm thấy công khai','pending'),
  ('OTR','website','Website','http://www.ontheradio.vn/','Tìm thấy công khai','pending'),
  ('OTR','booking','Trang đặt bàn','','','nolink'),
  ('1920,OTR','youtube','Kênh chung','https://www.youtube.com/@RadioGroup','Tìm thấy công khai','pending'),
  ('KALA','zalo','','','Ban giám đốc','none'), ('1920','zalo','','','Ban giám đốc','none'), ('OTR','zalo','','','Ban giám đốc','none'),
  ('KALA','meta_ads','','','','nolink'), ('1920','meta_ads','','','','nolink'), ('OTR','meta_ads','','','','nolink'),
  ('KALA','google_ads','','','','nolink'), ('1920','google_ads','','','','nolink'), ('OTR','google_ads','','','','nolink'),
  ('KALA','tiktok_ads','','','','nolink'), ('1920','tiktok_ads','','','','nolink'), ('OTR','tiktok_ads','','','','nolink')
) v(o,p,nm,u,b,s);
