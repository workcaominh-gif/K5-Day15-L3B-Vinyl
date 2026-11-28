// "Gửi tóm tắt bài mới ngay": chạy tay bản tóm tắt tiền-buổi-học (cùng việc cron 17:00 làm).
export type DigestResult = { moi: number; gui: string[]; bo_qua: number; loi?: string; error?: string };

async function post(b: unknown) {
  const r = await fetch('/api/digest_now', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-app-token': localStorage.getItem('vinyl-token') ?? '' }, body: JSON.stringify(b) });
  return { ok: r.ok, j: await r.json().catch(() => ({})) };
}
export type DigestSettings = { bat: boolean; to: string };
export const getDigestSettings = async (): Promise<DigestSettings> => (await post({ action: 'settings_get' })).j;
export async function saveDigestSettings(s: DigestSettings) { const r = await post({ action: 'settings_save', ...s }); return r.ok ? null : (r.j.loi || 'lỗi'); }

export async function digestNow(opts: { force?: boolean; to?: string } = {}): Promise<DigestResult> {
  const to = opts.to || localStorage.getItem('vinyl-email') || undefined;
  const r = await fetch('/api/digest_now', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-app-token': localStorage.getItem('vinyl-token') ?? '' },
    body: JSON.stringify({ force: !!opts.force, to }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { moi: 0, gui: [], bo_qua: 0, loi: j.loi || j.error || `lỗi ${r.status}` };
  return j;
}
