// Zalo Bot chính thức (bot-api.zaloplatforms.com). Mỗi lần gửi tính vào hạn mức tháng của bot
const API = 'https://bot-api.zaloplatforms.com/bot';
export async function call(token, method, body = {}) {
  try {
    const r = await fetch(`${API}${token}/${method}`, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); return { ok: r.ok && j.ok === true, code: j.error_code || r.status, result: j.result };
  } catch { return { ok: false, code: 0 }; } // không ném lỗi ra ngoài: địa chỉ gọi có chứa token
}
export const text = (m, base) => `${m.title}\n${m.body}${m.url ? `\n\n${base}${m.url}` : ''}`.slice(0, 1990);
export const why = c => c === 429 ? 'Bot đã hết hạn mức tin trong tháng.' : c === 401 || c === 403 || c === 404 ? 'Token của bot không còn đúng.' : c ? `Zalo báo lỗi ${c}.` : 'Không kết nối được Zalo.';
// Tin người dùng gửi tới bot: mã 8 số thì nối, "dừng" thì ngắt, còn lại thì hướng dẫn
export function read(u) {
  const x = u?.result || u, m = x?.message; if (!m || m.from?.is_bot || (m.chat?.chat_type && m.chat.chat_type !== 'PRIVATE')) return null;
  const chat = String(m.chat?.id || m.from?.id || ''), s = String(m.text || '').trim(); if (!/^[\w.-]{1,120}$/.test(chat)) return null;
  const code = s.replace(/[\s.-]/g, '').match(/^\d{8}$/)?.[0]; return { chat, code, stop: /^(dừng|dung|stop|huỷ|hủy|huy)$/i.test(s), name: String(m.from?.display_name || '').slice(0, 80) };
}
