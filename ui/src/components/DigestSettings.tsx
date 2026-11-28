import { useEffect, useState } from 'react';
import { IconX } from '@tabler/icons-react';
import { digestNow, getDigestSettings, saveDigestSettings } from '../digest';
import { useClass } from '../classroom';

/** Cài đặt tự động gửi tóm tắt bài mới (cron 17:00 giờ VN) + nút thử gửi sau 3 giây. */
export function DigestSettings() {
  const open = useClass((s) => s.digestOpen);
  const [bat, setBat] = useState(true);
  const [to, setTo] = useState('');
  const [msg, setMsg] = useState('');
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!open) return;
    setMsg('');
    getDigestSettings().then((s) => { if (s && typeof s.bat === 'boolean') { setBat(s.bat); setTo(s.to || ''); } }).catch(() => {});
  }, [open]);
  if (!open) return null;
  const close = () => useClass.setState({ digestOpen: false });
  const save = async () => { const e = await saveDigestSettings({ bat, to: to.trim() }); setMsg(e ? 'Lỗi: ' + e : 'Đã lưu cài đặt.'); };
  const test = () => {
    setMsg(''); setCount(3);
    let n = 3;
    const t = setInterval(async () => {
      n -= 1; setCount(n);
      if (n > 0) return;
      clearInterval(t);
      setMsg('Đang gom tóm tắt và gửi…');
      const r = await digestNow({ force: true, to: to.trim() || undefined }).catch(() => null);
      setMsg(r?.gui?.length ? `Đã gửi: ${r.gui.join(', ')}` : `Chưa gửi được: ${r?.loi || 'lỗi mạng'}`);
    }, 1000);
  };
  return (
    <div className="modal-bg" onClick={close}>
      <div className="modal narrow digest-set" onClick={(e) => e.stopPropagation()}>
        <div className="ds-head"><b>Tự động gửi tóm tắt bài mới</b><button className="icon-btn" onClick={close} aria-label="Đóng"><IconX size={16} /></button></div>
        <p className="muted">Mỗi ngày lúc 17:00 (giờ Việt Nam), máy chủ kiểm tra bài mới; có bài chưa gửi thì gom tóm tắt + sơ đồ buổi học và gửi email.</p>
        <label className="ds-row"><input type="checkbox" checked={bat} onChange={(e) => setBat(e.target.checked)} /> Bật tự động gửi</label>
        <label className="ds-row col">Email nhận
          <input type="email" value={to} placeholder="để trống = email mặc định của nhóm" onChange={(e) => setTo(e.target.value)} />
        </label>
        <div className="ds-actions">
          <button className="btn-teal" onClick={save}>Lưu</button>
          <button onClick={test} disabled={count > 0}>{count > 0 ? `Gửi sau ${count} giây…` : 'Thử: gửi sau 3 giây'}</button>
        </div>
        {msg && <div className="ds-msg">{msg}</div>}
      </div>
    </div>
  );
}
