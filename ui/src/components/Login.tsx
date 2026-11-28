import { useState } from 'react';
import { IconLock } from '@tabler/icons-react';
import { login } from '../api';
import { loadLesson, useClass } from '../classroom';
import { Robot } from './Avatar';

/** Cổng mật khẩu (chỉ hiện trên bản Vercel — server trả 401). Mật khẩu do nhóm đặt ở biến APP_PASSWORD. */
export function Login() {
  const locked = useClass((s) => s.locked);
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!locked) return null;
  const go = async () => {
    if (!pw.trim()) return;
    setBusy(true); setErr('');
    const ok = await login(pw.trim()).catch(() => false);
    setBusy(false);
    if (!ok) { setErr('Sai mật khẩu. Hỏi người chạy buổi thử nhé.'); return; }
    useClass.setState({ locked: false });
    loadLesson();
  };
  return (
    <div className="modal-bg login-bg">
      <form className="modal narrow login" onSubmit={(e) => { e.preventDefault(); go(); }}>
        <Robot size={72} />
        <h3>Lớp học AI · bản thử nhóm Vinyl</h3>
        <p className="muted">Nhập mật khẩu buổi thử để bắt đầu học. Bản thử gọi AI thật nên cần mật khẩu.</p>
        <label className="login-field">
          <IconLock size={16} />
          <input type="password" value={pw} autoFocus placeholder="Mật khẩu" onChange={(e) => setPw(e.target.value)} />
        </label>
        {err && <div className="login-err">{err}</div>}
        <button className="btn-teal" type="submit" disabled={busy || !pw.trim()}>{busy ? 'Đang kiểm…' : 'Vào lớp'}</button>
      </form>
    </div>
  );
}
