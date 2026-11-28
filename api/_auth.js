// Cổng mật khẩu cho hàm Node (cùng cách tính token với api/_common.py).
import crypto from 'node:crypto';
export function authorized(req, bodyToken) {
  const pw = process.env.APP_PASSWORD || '';
  if (!pw) return false;
  const want = crypto.createHash('sha256').update('vinyl:' + pw).digest('hex');
  const got = String(req.headers['x-app-token'] || bodyToken || '');
  return got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
