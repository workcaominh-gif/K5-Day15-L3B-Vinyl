import { useEffect, useState } from 'react';
import { IconX } from '@tabler/icons-react';
import { getToken } from '../api';
import { useClass } from '../classroom';
import { lessonFlow } from '../flow';
import { MermaidView } from './MermaidView';
import '../mermaid.css';

type Summary = {
  tieu_de: string; tom_tat: string[]; khai_niem: { ten: string; giai_thich: string }[];
  cau_hoi_da_hoi: { hoi: string; tra_loi_ngan: string }[]; cau_kiem_tra: { doan?: string; cau: string; ket_qua: string }[];
  can_on_lai: string[]; mermaid: string;
};
const KQ: Record<string, string> = { dung: 'đúng', sai: 'chưa đúng', bo_qua: 'bỏ qua' };

export function buildSummaryPayload() {
  const { messages, lesson } = useClass.getState();
  const cauOf = (doan?: string) => lesson?.segments.find((s) => s.code === doan)?.cau_kiem_tra || '';
  const notes = messages.filter((m) => m.so).map((m) => ({ doan: m.doan || '', who: m.who, text: m.text, hoi: m.hoi || '' }));
  const checks = messages.filter((m) => m.who === 'tro_giang' && (m.note === 'đúng' || m.note === 'chưa đúng'))
    .map((m) => ({ doan: m.doan || '', cau: cauOf(m.doan), ket_qua: m.note === 'đúng' ? 'dung' : 'sai' }));
  return { lesson_code: lesson?.segments[0]?.code || '', notes, checks, flow: lesson ? lessonFlow(lesson) : '' };
}

const auth = () => ({ 'Content-Type': 'application/json', 'x-app-token': getToken() });
const readEmail = () => { try { return localStorage.getItem('vinyl-email') || ''; } catch { return ''; } };

function plainText(s: Summary): string {
  const L = [s.tieu_de, '', ...s.tom_tat.map((x) => '- ' + x)];
  if (s.khai_niem.length) L.push('', 'Khái niệm:', ...s.khai_niem.map((k) => `- ${k.ten}: ${k.giai_thich}`));
  if (s.cau_hoi_da_hoi.length) L.push('', 'Câu đã hỏi:', ...s.cau_hoi_da_hoi.map((q) => `- ${q.hoi} -> ${q.tra_loi_ngan}`));
  if (s.cau_kiem_tra.length) L.push('', 'Câu kiểm tra:', ...s.cau_kiem_tra.map((c) => `- ${c.cau} (${KQ[c.ket_qua] || ''})`));
  if (s.can_on_lai.length) L.push('', 'Cần ôn lại:', ...s.can_on_lai.map((x) => '- ' + x));
  if (s.mermaid) L.push('', 'Sơ đồ (dán vào https://mermaid.live):', s.mermaid);
  return L.join('\n');
}

export function SummaryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [sum, setSum] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [email, setEmail] = useState(() => readEmail() || ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_DEFAULT_EMAIL) || '');
  const [msg, setMsg] = useState('');
  const [noServer, setNoServer] = useState(false);

  useEffect(() => {
    if (!open) return;
    let live = true;
    setSum(null); setErr(''); setMsg(''); setNoServer(false);
    (async () => {
      try {
        const r = await fetch('/api/summary', { method: 'POST', headers: auth(), body: JSON.stringify(buildSummaryPayload()) });
        const d = await r.json();
        if (!r.ok || d.error) throw new Error(d.error || 'lỗi');
        if (live) setSum(d);
      } catch (e) { if (live) setErr('Chưa tạo được bản tổng kết: ' + (e as Error).message); }
    })();
    return () => { live = false; };
  }, [open]);

  if (!open) return null;

  const send = async () => {
    if (!sum) return;
    setBusy(true); setMsg(''); setNoServer(false);
    try {
      const r = await fetch('/api/email', { method: 'POST', headers: auth(), body: JSON.stringify({ to: email.trim(), summary: sum }) });
      const d = await r.json();
      if (d.ok) { try { localStorage.setItem('vinyl-email', email.trim()); } catch { /* bỏ qua */ } setMsg('Đã gửi email.'); }
      else if (d.cach === 'none' && !d.loi) { setNoServer(true); setMsg('Chưa cấu hình gửi mail trên máy chủ'); }
      else setMsg(d.loi || 'Gửi thất bại');
    } catch { setMsg('Gửi thất bại (mạng)'); }
    setBusy(false);
  };
  const mailto = () => {
    if (!sum) return;
    const body = plainText(sum).slice(0, 1800);
    window.location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(sum.tieu_de)}&body=${encodeURIComponent(body)}`;
  };
  const download = () => {
    if (!sum) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([plainText(sum)], { type: 'text/markdown;charset=utf-8' }));
    a.download = 'tong-ket-buoi-hoc.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal sum" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x icon-btn" onClick={onClose} aria-label="Đóng"><IconX size={18} /></button>
        <h3>Tổng kết buổi học</h3>
        {err && <p className="sum-msg err">{err}</p>}
        {!sum && !err && <p className="sum-msg">Đang tổng hợp…</p>}
        {sum && (<>
          <h4>{sum.tieu_de}</h4>
          <ul>{sum.tom_tat.map((x, i) => <li key={i}>{x}</li>)}</ul>
          {sum.khai_niem.length > 0 && (<><h4>Khái niệm</h4><table><tbody>{sum.khai_niem.map((k, i) => <tr key={i}><td><b>{k.ten}</b></td><td>{k.giai_thich}</td></tr>)}</tbody></table></>)}
          {sum.cau_hoi_da_hoi.length > 0 && (<><h4>Câu bạn đã hỏi</h4><ul>{sum.cau_hoi_da_hoi.map((q, i) => <li key={i}><b>{q.hoi}</b><br />{q.tra_loi_ngan}</li>)}</ul></>)}
          {sum.cau_kiem_tra.length > 0 && (<><h4>Câu kiểm tra</h4><ul>{sum.cau_kiem_tra.map((c, i) => <li key={i}>{c.cau || c.doan} — <i>{KQ[c.ket_qua] || ''}</i></li>)}</ul></>)}
          {sum.can_on_lai.length > 0 && (<><h4>Cần ôn lại</h4><ul>{sum.can_on_lai.map((x, i) => <li key={i}>{x}</li>)}</ul></>)}
          {sum.mermaid && (<><h4>Sơ đồ buổi học</h4><MermaidView code={sum.mermaid} /></>)}
          <div className="sum-actions">
            <input type="email" placeholder="email nhận bản tổng kết" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button onClick={send} disabled={busy || !email.trim()}>{busy ? 'Đang gửi…' : 'Gửi email'}</button>
          </div>
          {msg && <p className={'sum-msg' + (/thất bại|không hợp lệ|tối đa|Chưa/.test(msg) ? ' err' : '')}>{msg}</p>}
          {noServer && (
            <div className="sum-actions">
              <button onClick={mailto}>Mở trong ứng dụng mail</button>
              <button onClick={download}>Tải về .md</button>
            </div>
          )}
        </>)}
      </div>
    </div>
  );
}
