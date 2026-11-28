// Gửi sơ đồ buổi học qua email (POST /api/email). Không hardcode địa chỉ nào.
import type { Lesson } from './api';
import { lessonFlow } from './flow';

export type EmailFlowResult = { ok: boolean; cach: string; loi?: string };

const b64url = (s: string) =>
  btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_');

export const mermaidImg = (src: string) => `https://mermaid.ink/img/${b64url(src)}`;

function resolveTo(): string | null {
  const saved = localStorage.getItem('vinyl-email');
  if (saved) return saved;
  return ''; // để trống → máy chủ gửi tới email mặc định của nhóm (DIGEST_EMAIL)
}

function openMailto(to: string, subject: string, mermaid: string) {
  const body = `${subject}\n\nXem hình: ${mermaidImg(mermaid)}\n\nMã Mermaid (dán vào https://mermaid.live):\n${mermaid.slice(0, 1500)}`;
  window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function emailFlow(lesson: Lesson): Promise<EmailFlowResult> {
  const to = resolveTo();
  if (!to) return { ok: false, cach: 'none', loi: 'chưa nhập email' };
  const mermaid = lessonFlow(lesson);
  const tieu_de = `Sơ đồ buổi học · ${lesson.bai}`;
  const summary = { tieu_de, mermaid, tom_tat: lesson.segments.map((s, i) => `${i + 1}. ${s.tieu_de}`) };
  let out: EmailFlowResult;
  try {
    const r = await fetch('/api/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-app-token': localStorage.getItem('vinyl-token') ?? '' },
      body: JSON.stringify({ to, summary }),
    });
    const j = await r.json().catch(() => ({}));
    out = r.ok ? j : { ok: false, cach: 'none', loi: j.loi || j.error || `lỗi ${r.status}` };
  } catch {
    out = { ok: false, cach: 'none', loi: 'không kết nối được máy chủ' };
  }
  if (!out.ok && out.cach === 'none' && !out.loi) openMailto(to, tieu_de, mermaid); // máy chủ chưa cấu hình gửi mail
  return out;
}
