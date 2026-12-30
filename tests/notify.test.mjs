import assert from 'node:assert/strict'; import { plan } from '../supabase/functions/pmo-notify/plan.js'; import { read, text } from '../supabase/functions/pmo-notify/zalo.js'; import * as X from '../supabase/functions/pmo-notify/push.js';
const names = ['Marketing Lead', 'CEO', 'Bếp trưởng KALÀ', 'Bếp trưởng'], at = s => Date.parse(s + '+07:00');
const run = (vn, tasks, keys = [], o = {}) => plan({ names, near: 3, tasks, keys, ...o }, at(vn));
const t = (id, o) => ({ id, ten: 'Việc ' + id, pic: 'Marketing Lead', duyet: '', tt: 'Đang xử lý', dlkh: '2027-01-20', httt: '', appr: '', log: [{ by: 'CEO', msg: 'Tạo công việc' }], cm: [], ...o }), K = r => r.map(x => x.kind + ':' + x.cd);
const G = ts => ts.map(x => `giao|${x.id}|${x.pic}`);
// được giao việc: báo một lần, nhiều việc gộp một tin, tự giao thì không nhắn, đêm thì đợi 7 giờ
let r = run('2026-12-30T14:00', [t('A')]); assert.deepEqual(K(r), ['giao:Marketing Lead']); assert.equal(r[0].url, '#viec-A'); assert.match(r[0].body, /Việc A, hạn 20\/01/);
assert.deepEqual(run('2026-12-30T14:00', [t('A')], ['giao|A|Marketing Lead']), []);
r = run('2026-12-30T14:00', [1, 2, 3, 4, 5, 6, 7].map(i => t('N' + i))); assert.equal(r.length, 1); assert.equal(r[0].title, 'Bạn được giao 7 việc mới'); assert.match(r[0].body, /và 2 việc khác/); assert.equal(r[0].keys.length, 7);
r = run('2026-12-30T14:00', [t('A', { log: [{ by: 'Marketing Lead', msg: '' }] })]); assert.deepEqual([r.length, r[0].title], [1, '']);
assert.deepEqual(run('2026-12-30T23:30', [t('A')]), []); assert.equal(run('2026-12-31T07:00', [t('A')]).length, 1);
assert.deepEqual(run('2026-12-30T14:00', [t('A', { sample: true }), t('B', { tt: 'Hoàn thành' }), t('C', { tt: 'Hủy' })]), []);
// duyệt và kết quả duyệt; từ chối dời hạn vẫn ghi "Đã duyệt" nên phải lấy câu trong nhật ký
const w = t('D', { duyet: 'CEO', appr: 'Chờ duyệt dời hạn', dlDX: '2027-02-01' }); r = run('2026-12-30T14:00', [w], G([w])); assert.deepEqual(K(r), ['duyet:CEO']); assert.match(r[0].body, /xin dời từ 20\/01 sang 01\/02/);
const kq = t('D', { duyet: 'CEO', appr: 'Đã duyệt', log: [{ by: 'CEO', msg: 'Từ chối dời deadline sang 01/02/2027: chưa đủ lý do' }] }), ks = [...G([kq]), ...r[0].keys];
r = run('2026-12-30T14:00', [kq], ks); assert.deepEqual(K(r), ['kq:Marketing Lead']); assert.match(r[0].body, /Từ chối dời hạn sang 01\/02\/2027: chưa đủ lý do/); assert.deepEqual(run('2026-12-30T14:00', [kq], [...ks, ...r[0].keys]), []);
assert.deepEqual(run('2026-12-30T14:00', [t('E', { duyet: 'CEO', appr: 'Đã duyệt' })], ['giao|E|Marketing Lead']), []);
// trao đổi: báo người phụ trách và người được nhắc, không báo người viết, không nhầm chức danh có tên ngắn hơn
const c = t('F', { cm: [{ at: at('2026-12-30T13:58'), by: 'CEO', msg: 'nhờ @Bếp trưởng KALÀ xem' }] }); r = run('2026-12-30T14:00', [c], G([c])); assert.deepEqual(K(r).sort(), ['cm:Bếp trưởng KALÀ', 'cm:Marketing Lead']); assert.match(r.find(x => x.cd[0] === 'B').title, /CEO nhắc đến bạn/);
assert.deepEqual(run('2027-01-02T14:00', [c], G([c])), []);
// ban đêm: trao đổi vẫn báo ngay, việc mới giao đợi tới sáng
const c2 = t('F', { cm: [{ at: at('2026-12-30T01:37'), by: 'CEO', msg: 'x' }] }); assert.deepEqual(K(run('2026-12-30T01:38', [c2])), ['cm:Marketing Lead']); assert.deepEqual(run('2026-12-30T01:40', [c2], run('2026-12-30T01:38', [c2])[0].keys), []);
// có người trả lời thì báo người đã hỏi, không báo lại người vừa viết
const c3 = t('F', { pic: '', cm: [{ at: at('2026-12-30T01:37'), by: 'CEO', msg: '@Bếp trưởng xong chưa' }, { at: at('2026-12-30T01:50'), by: 'Bếp trưởng', msg: 'Rồi' }] }); r = run('2026-12-30T01:51', [c3]); assert.deepEqual(K(r).sort(), ['cm:Bếp trưởng', 'cm:CEO']); assert.equal(r.find(x => x.cd === 'CEO').title, 'Bếp trưởng vừa trả lời trao đổi');
// trả lời theo tin gốc: chỉ báo người trong nhóm đó, người viết tin gốc thấy "trả lời bạn"
const c4 = t('F', { pic: '', cm: [{ at: at('2026-12-30T09:00'), by: 'CEO', msg: 'a' }, { at: at('2026-12-30T09:01'), by: 'Marketing Lead', msg: 'b' }, { at: at('2026-12-30T09:02'), by: 'Bếp trưởng', msg: 'c', re: at('2026-12-30T09:00') }] }); r = run('2026-12-30T09:03', [c4], [`cm|F|${at('2026-12-30T09:01')}|CEO`]); assert.deepEqual(K(r), ['cm:CEO']); assert.equal(r[0].title, 'Bếp trưởng trả lời bạn');
// tin tổng hợp sáng, chiều
const L = [t('Q', { dlkh: '2026-12-25' }), t('H', { dlkh: '2026-12-30' }), t('S', { dlkh: '2027-01-01' }), t('X', { dlkh: '2027-03-01' }), t('Z', { dlkh: '2026-12-20', tt: 'Tạm dừng' }), t('W', { pic: '', duyet: 'Marketing Lead', appr: 'Chờ duyệt' })], done = [...G(L), 'duyet|W||Chờ duyệt|'];
r = run('2026-12-30T08:05', L, done); assert.equal(r.length, 1); assert.equal(r[0].title, 'Hôm nay: 1 quá hạn, 1 đến hạn, 1 sắp đến hạn, 1 chờ duyệt'); assert.match(r[0].body, /Việc Q: trễ 5 ngày\n- Việc H: hạn hôm nay\n- Việc S: còn 2 ngày\n- Việc W: chờ bạn duyệt/);
assert.deepEqual(run('2026-12-30T08:10', L, [...done, ...r[0].keys]), []); assert.deepEqual(run('2026-12-30T09:00', L, done), []); assert.equal(run('2026-12-30T10:00', L, done, { hour: 10 }).length, 1);
r = run('2026-12-30T16:00', L, done); assert.deepEqual([r.length, r[0].title, r[0].url], [1, 'Còn 1 việc hạn hôm nay', '#viec-H']);
// Zalo
const u = (s, o = {}) => ({ event_name: 'message.text.received', message: { from: { id: 'u1', display_name: 'An', is_bot: false }, chat: { id: 'u1', chat_type: 'PRIVATE' }, text: s, ...o } });
assert.equal(read(u('1234 5678')).code, '12345678'); assert.equal(read({ ok: true, result: u('12345678') }).chat, 'u1'); assert.equal(read(u('Dừng')).stop, true); assert.equal(read(u('123')).code, undefined); assert.equal(read(u('12345678', { chat: { id: 'g', chat_type: 'GROUP' } })), null); assert.equal(read(null), null);
assert.ok(text({ title: 'a', body: 'b'.repeat(5000), url: '#x' }, 'https://x/').length < 2000);
// Web Push: chữ ký VAPID đúng
const k = await X.newKeys(), v = await X.vapid('https://web.push.apple.com/abc', k, 'https://x.vn'), [, h, b, s] = v.match(/t=([^.]+)\.([^.]+)\.([^,]+), k=/);
assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('raw', X.un64(k.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), X.un64(s), new TextEncoder().encode(h + '.' + b)));
console.log('notify: ok');
