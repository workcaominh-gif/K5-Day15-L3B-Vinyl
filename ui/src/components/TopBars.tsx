import { digestNow } from '../digest';
import { useEffect, useRef, useState } from 'react';
import { IconChartBar, IconDots, IconHelpCircle, IconMail, IconRefresh, IconTestPipe, IconUserPlus } from '@tabler/icons-react';
import { CameraToggle } from './CameraToggle';
import { newSession, resetHoSo, useClass, type Mode } from '../classroom';

const MODE_TEXT: Record<Mode, string> = { moi: 'Mới', cu: 'Cũ' };

/** Một hàng đầu trang: tên app + bài học bên trái; bên phải chỉ có công tắc A/B và menu "⋯". */
export function Header() {
  const bai = useClass((s) => s.lesson?.bai ?? 'Ngày 6');
  const mode = useClass((s) => s.mode);
  const showDirector = useClass((s) => s.showDirector);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  const pick = (m: Mode) => {
    if (m !== mode) newSession(m); // đổi bộ điều phối = phiên mới (một học viên mới); phiên cũ đã ghi log
  };
  const act = (fn: () => void) => () => { setOpen(false); fn(); };

  return (
    <header className="hdr">
      <div className="hdr-l">
        <span className="brand">Preclass</span>
        <span className="hdr-sep" />
        <span className="hdr-title">{bai}</span>
      </div>
      <div className="hdr-r">
        <div className="seg" role="group" aria-label="Bộ điều phối">
          {(['moi', 'cu'] as Mode[]).map((m) => (
            <button key={m} className={m === mode ? 'on' : ''} aria-pressed={m === mode} onClick={() => pick(m)}>{MODE_TEXT[m]}</button>
          ))}
        </div>
        <div className="menu-wrap" ref={wrap}>
          <button className="icon-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><IconDots size={20} /></button>
          {/* luôn được gắn vào cây để camera không bị tắt khi đóng menu; chỉ ẩn bằng CSS */}
          <div className={'menu' + (open ? ' open' : '')} role="menu">
            <button role="menuitem" onClick={act(() => useClass.setState({ sandboxOpen: true }))}><IconTestPipe size={16} /> Hộp thử giám khảo</button>
            <button role="menuitem" onClick={act(() => useClass.setState({ resultsOpen: true }))}><IconChartBar size={16} /> Kết quả buổi thử</button>
            <hr />
            <button role="menuitem" onClick={act(() => newSession(mode))}><IconRefresh size={16} /> Phiên mới</button>
            <button role="menuitem" onClick={act(() => { if (confirm('Xoá lịch sử học viên trong trình duyệt này (dùng khi đổi sang học viên khác)?')) { resetHoSo(); newSession(mode); } })}><IconUserPlus size={16} /> Học viên mới</button>
            <hr />
            <div className="menu-cam"><CameraToggle /></div>
            <label className="menu-chk">
              <input type="checkbox" checked={showDirector} onChange={(e) => useClass.setState({ showDirector: e.target.checked })} />
              Hiện bộ điều phối
            </label>
            <button role="menuitem" onClick={act(async () => { const r: any = await digestNow({ force: true }).catch(() => null); alert(r?.gui?.length ? 'Đã gửi tóm tắt bài qua email.' : (r?.loi || 'Chưa gửi được (máy chủ chưa cấu hình gửi mail?).')); })}><IconMail size={16} /> Gửi tóm tắt bài qua email</button>
            <button role="menuitem" onClick={act(() => useClass.setState({ guideOpen: true }))}><IconHelpCircle size={16} /> Hướng dẫn</button>
          </div>
        </div>
      </div>
    </header>
  );
}
