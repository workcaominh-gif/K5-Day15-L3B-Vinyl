// Ghi sự kiện buổi thử vào Vercel Blob (sessions/<phiên>/...). Không lưu nội dung tin nhắn học viên, chỉ độ dài.
import { put } from '@vercel/blob';
import { authorized } from './_auth.js';

export default async function handler(req, res) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  if (!authorized(req, b.token)) return res.status(401).json({ error: 'cần mật khẩu' });
  const sid = String(b.phien || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!sid || !Array.isArray(b.events)) return res.status(400).json({ error: 'thiếu phien / events' });
  const events = b.events.slice(0, 500).map(({ noi_dung, ...e }) => e);
  await put(`sessions/${sid}/${Date.now()}.json`, JSON.stringify(events), {
    access: 'public', addRandomSuffix: true, contentType: 'application/json',
  });
  res.status(200).json({ ok: true });
}
