// Nhắc việc PMO. pg_cron gọi mỗi 5 phút (khoá x-cron-key); Zalo gọi khi có người nhắn cho bot (khoá X-Bot-Api-Secret-Token)
import { newKeys, send } from './push.js';
import { plan } from './plan.js';
import { call, read, text, why } from './zalo.js';

const URL0 = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
const APP = 'https://cpptam-blip.github.io/pmo-2027-minisite/';
const rpc = async (f: string, a: unknown = {}) => {
  const r = await fetch(`${URL0}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json', ...(KEY.startsWith('eyJ') ? { Authorization: 'Bearer ' + KEY } : {}) }, body: JSON.stringify(a) });
  if (!r.ok) throw new Error(`${f} ${r.status} ${await r.text()}`); const t = await r.text(); return t ? JSON.parse(t) : null;
};
const same = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < b.length; i++) d |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i); return d === 0; };
const no = () => new Response('no', { status: 401 });

async function hook(req: Request, c: any) {
  const m = read(await req.json().catch(() => null)); if (!m) return Response.json({ ok: true });
  let s = 'Để nhận nhắc việc: mở app PMO, bấm chuông, chọn "Cài nhắc việc", rồi gửi mã 8 số cho mình. Nhắn "dừng" để ngừng nhận.';
  if (m.stop) { await rpc('pmo_notify_unlink', { p_chat: m.chat }); s = 'Đã ngừng nhắc việc qua Zalo. Muốn nhận lại, lấy mã mới trong app PMO.'; }
  else if (m.code) { const who = await rpc('pmo_notify_link', { p_code: m.code, p_chat: m.chat, p_name: m.name }); s = who ? `Đã nối Zalo này với PMO (${who}). Từ giờ mình nhắc việc cho bạn ở đây. Nhắn "dừng" nếu muốn ngừng.` : 'Mã không đúng hoặc đã hết hạn. Lấy mã mới trong app PMO rồi gửi lại nhé.'; }
  await call(c.zalo, 'sendMessage', { chat_id: m.chat, text: s }); return Response.json({ ok: true });
}

Deno.serve(async req => {
  try {
    if (req.method !== 'POST') return no();
    const cron = req.headers.get('x-cron-key') || '', hk = req.headers.get('x-bot-api-secret-token') || ''; if (cron.length !== 64 && hk.length !== 64) return no();
    let c = await rpc('pmo_notify_conf');
    if (hk) return c.zalo && same(hk, c.hook) ? await hook(req, c) : no();
    if (!same(cron, c.key)) return no();
    if (!c.pub) { const k = await newKeys(); await rpc('pmo_notify_init', { p_pub: k.pub, p_priv: k.priv }); c = await rpc('pmo_notify_conf'); }
    const q = await req.json().catch(() => ({}));
    if (q.setup) {
      const me = await call(c.zalo, 'getMe'); let err = me.ok ? '' : why(me.code), name = String(me.result?.display_name || me.result?.account_name || 'Bot Zalo').slice(0, 80);
      if (me.ok) { const w = await call(c.zalo, 'setWebhook', { url: `${URL0}/functions/v1/pmo-notify`, secret_token: c.hook }); if (!w.ok) err = why(w.code); }
      await rpc('pmo_notify_bot', { p_name: err ? null : name, p_err: err || null }); return Response.json({ ok: !err });
    }
    let list: any[];
    if (q.test) list = await rpc('pmo_notify_to', { p_email: q.test, p_endpoint: q.endpoint || null }).then((x: any) => [{ title: 'Nhắc việc đã hoạt động', body: 'Từ giờ việc mới, việc đến hạn và việc chờ duyệt sẽ báo ở đây.', url: '#cua-toi', tag: 'test', ...x }]);
    else { const s = await rpc('pmo_notify_state'), rows = plan(s, Date.now()); list = rows.length ? await rpc('pmo_notify_add', { p_rows: rows }) : []; }
    const gone: string[] = [], res: Record<string, number> = {}, bump = (k: string) => res[k] = (res[k] || 0) + 1; let zerr = '';
    const jobs = list.filter(m => m.title).flatMap(m => [
      ...m.subs.map((s: any) => async () => { const r = await send(s, { title: m.title, body: m.body, url: m.url, tag: m.tag }, c, APP); bump('may ' + r); if (r === 'gone') gone.push(s.endpoint); }),
      ...(c.zalo ? m.chats : []).map((id: string) => async () => { let r = await call(c.zalo, 'sendMessage', { chat_id: id, text: text(m, APP) }); if (!r.ok && (r.code === 0 || r.code >= 500 && r.code < 600)) r = await call(c.zalo, 'sendMessage', { chat_id: id, text: text(m, APP) }); bump(r.ok ? 'zalo ok' : 'zalo ' + r.code); if (!r.ok) zerr = why(r.code); })]);
    await Promise.all(Array.from({ length: 8 }, async () => { for (let j; j = jobs.shift();) await j(); }));
    if (gone.length) await rpc('pmo_notify_gone', { p_endpoints: gone });
    if (res['zalo ok'] || zerr) await rpc('pmo_notify_err', { p_err: zerr || null });
    if (Object.keys(res).length) console.log(JSON.stringify(res)); return Response.json({ sent: res });
  } catch (e) { console.error(String(e)); return new Response('error', { status: 500 }); }
});
