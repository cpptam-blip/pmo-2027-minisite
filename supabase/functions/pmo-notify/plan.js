// Quyết định tin nhắc nào cần gửi. Hàm thuần: cùng dữ liệu và giờ thì cùng kết quả.
// Mỗi tin có danh sách key; key đã ghi thì không báo lại. Nhiều việc cùng loại cho một người thì gộp thành một tin.
const DAY = 864e5, dn = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? Date.parse(s + 'T00:00:00Z') / DAY : null, dm = s => s.slice(8, 10) + '/' + s.slice(5, 7);
const cut = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };
export const isOpen = t => t.tt !== 'Hủy' && t.tt !== 'Hoàn thành' && dn(t.httt) == null;
export const HOUR0 = 8, PM = 16, QUIET = [7, 23]; // giờ Việt Nam: nhắc sáng mặc định, nhắc chiều, khung được gửi tin tức thời (trừ trao đổi)
// Từ chối dời hạn vẫn để trạng thái "Đã duyệt", nên lấy câu trong nhật ký
const said = t => { const m = (t.log || []).at(-1)?.msg || ''; return /^(Duyệt|Phê duyệt|Từ chối)/.test(m) ? cut(m.replace(/deadline/g, 'hạn').replace(' → ', ' sang '), 160) : t.appr; };
const list = (L, f, n) => L.slice(0, n).map(f).join('\n') + (L.length > n ? `\nvà ${L.length - n} việc khác` : '');

const cm0 = (t, at) => t.cm.find(x => x.at === at)?.by;

export function plan(st, now) {
  const vn = new Date(+now + 7 * 36e5), today = vn.toISOString().slice(0, 10), D = dn(today), h = vn.getUTCHours(), seen = new Set(st.keys), out = [];
  const T = st.tasks.filter(t => !t.sample && t.ten), box = new Map();
  const add = (kind, cd, key, t, x) => { if (!cd || seen.has(key)) return; seen.add(key); const k = kind + '|' + cd; if (!box.has(k)) box.set(k, { kind, cd, items: [] }); box.get(k).items.push({ key, t, ...x }); };
  const last = t => (t.log || []).at(-1)?.by;
  for (const t of T) {
    const wait = (t.appr || '').startsWith('Chờ');
    if (isOpen(t) && t.pic) add('giao', t.pic, `giao|${t.id}|${t.pic}`, t, { own: last(t) === t.pic });
    if (wait && t.duyet) add('duyet', t.duyet, `duyet|${t.id}|${t.created || ''}|${t.appr}|${t.dlDX || ''}`, t, { own: last(t) === t.duyet && t.pic === t.duyet });
    // chỉ báo kết quả cho việc đã từng được gửi đi duyệt
    if (!wait && /^(Đã duyệt|Từ chối)/.test(t.appr || '') && t.pic && t.pic !== t.duyet && (st.keys.some(k => k.startsWith(`duyet|${t.id}|`)))) add('kq', t.pic, `kq|${t.id}|${st.keys.filter(k => k.startsWith(`duyet|${t.id}|`)).length}`, t);
    for (const c of t.cm || []) {
      if (!(c.at > +now - DAY)) continue;
      const names = st.names.filter(n => c.msg.includes('@' + n)), to = new Set(names.filter(n => !names.some(m => m !== n && m.startsWith(n) && !c.msg.replaceAll('@' + m, '').includes('@' + n)))); // "@Bếp trưởng KALÀ" không báo nhầm "Bếp trưởng"
      if (t.pic) to.add(t.pic);
      for (const p of t.cm) if (p.at < c.at && (!c.re || p.at === c.re || p.re === c.re) && st.names.includes(p.by)) to.add(p.by); // người đã trao đổi trước đó; câu trả lời thì chỉ báo người trong nhóm đó
      to.delete(c.by);
      for (const cd of to) add('cm', cd, `cm|${t.id}|${c.at}|${cd}`, t, { c, tag: names.includes(cd), re: c.re ? cm0(t, c.re) === cd ? 2 : 1 : cd !== t.pic });
    }
  }
  const quiet = h < QUIET[0] || h >= QUIET[1];
  for (const { kind, cd, items } of box.values()) {
    if (quiet && kind !== 'cm') continue; // trao đổi báo ngay cả ban đêm (Bryan chốt 30/12/2026), tin khác đợi tới sáng
    const keys = items.map(x => x.key), L = items.filter(x => !x.own), n = L.length, one = L[0], url = n === 1 ? '#viec-' + one.t.id : kind === 'duyet' ? '#phe-duyet' : '#cua-toi';
    if (!n) { out.push({ keys, cd, kind, title: '', body: '', url: '' }); continue; } // tự giao cho mình: chỉ ghi nhớ, không nhắn
    const due = t => t.dlkh ? `, hạn ${dm(t.dlkh)}` : '', nm = x => '- ' + cut(x.t.ten, 80) + due(x.t);
    const [title, body] = {
      giao: () => n === 1 ? ['Bạn được giao việc mới', `${cut(one.t.ten, 140)}${due(one.t)}`] : [`Bạn được giao ${n} việc mới`, list(L, nm, 5)],
      duyet: () => n === 1 ? [one.t.appr === 'Chờ duyệt dời hạn' ? 'Có việc xin dời hạn' : 'Có việc chờ bạn duyệt', `${cut(one.t.ten, 140)}${one.t.appr === 'Chờ duyệt dời hạn' && one.t.dlDX ? `, xin dời ${one.t.dlkh ? 'từ ' + dm(one.t.dlkh) + ' ' : ''}sang ${dm(one.t.dlDX)}` : due(one.t)}`] : [`${n} việc chờ bạn duyệt`, list(L, nm, 5)],
      kq: () => n === 1 ? ['Có kết quả duyệt', `${cut(one.t.ten, 140)}\n${said(one.t)}`] : [`${n} việc có kết quả duyệt`, list(L, x => `- ${cut(x.t.ten, 80)}: ${said(x.t)}`, 5)],
      cm: () => n === 1 ? [`${cut(one.c.by, 50)} ${one.tag ? 'nhắc đến bạn' : one.re === 2 ? 'trả lời bạn' : one.re ? 'vừa trả lời trao đổi' : 'trao đổi về việc của bạn'}`, `${cut(one.t.ten, 80)}\n${cut(one.c.msg, 200)}`] : [`${n} trao đổi mới`, list(L, x => `- ${cut(x.c.by, 30)}: ${cut(x.c.msg, 80)}`, 5)]
    }[kind]();
    out.push({ keys, cd, kind, title, body, url });
  }
  // Tin tổng hợp: sáng gồm việc trễ, đến hạn, sắp đến hạn, chờ duyệt; chiều chỉ nhắc việc hạn hôm nay chưa xong
  const am = Number.isInteger(st.hour) && st.hour >= 5 && st.hour <= 12 ? st.hour : HOUR0;
  if (h === am || h === PM) for (const cd of st.names) {
    const key = `${h === am ? 'sang' : 'chieu'}|${cd}|${today}`; if (seen.has(key)) continue;
    const mine = T.filter(t => t.pic === cd && isOpen(t) && dn(t.dlkh) != null && t.tt !== 'Tạm dừng').map(t => ({ t, k: D - dn(t.dlkh) })).sort((a, b) => b.k - a.k);
    const late = mine.filter(x => x.k > 0), now0 = mine.filter(x => x.k === 0), soon = mine.filter(x => x.k < 0 && x.k >= -(st.near ?? 3)), ap = T.filter(t => t.duyet === cd && isOpen(t) && (t.appr || '').startsWith('Chờ'));
    if (h === PM) { if (now0.length) out.push({ keys: [key], cd, kind: 'chieu', title: now0.length === 1 ? 'Còn 1 việc hạn hôm nay' : `Còn ${now0.length} việc hạn hôm nay`, body: list(now0, x => '- ' + cut(x.t.ten, 90), 6), url: now0.length === 1 ? '#viec-' + now0[0].t.id : '#cua-toi' }); continue; }
    const L = [...late.map(x => [x.t, `trễ ${x.k} ngày`]), ...now0.map(x => [x.t, 'hạn hôm nay']), ...soon.map(x => [x.t, `còn ${-x.k} ngày`]), ...ap.map(t => [t, 'chờ bạn duyệt'])];
    if (!L.length) continue;
    const s = [late.length && `${late.length} quá hạn`, now0.length && `${now0.length} đến hạn`, soon.length && `${soon.length} sắp đến hạn`, ap.length && `${ap.length} chờ duyệt`].filter(Boolean).join(', ');
    out.push({ keys: [key], cd, kind: 'sang', title: `Hôm nay: ${s}`, body: list(L, ([t, x]) => `- ${cut(t.ten, 80)}: ${x}`, 6), url: '#cua-toi' });
  }
  return out;
}
