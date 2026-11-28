import { IconBell, IconBroadcast, IconChartBar, IconFlask, IconHelpCircle, IconTestPipe, IconMenu2, IconMoon, IconRefresh } from '@tabler/icons-react';
import { newSession, resetHoSo, useClass, type Mode } from '../classroom';

export function Header() {
  return (
    <header className="hdr">
      <div className="hdr-l">
        <button className="icon-btn" aria-label="Mở menu"><IconMenu2 size={20} /></button>
        <span className="brand"><b>Preclass</b> Online</span>
      </div>
      <div className="hdr-r">
        <button className="icon-btn" aria-label="Thông báo"><IconBell size={18} /></button>
        <button className="icon-btn" aria-label="Giao diện tối"><IconMoon size={18} /></button>
        <span className="me"><span className="me-dot">B</span>Bạn</span>
      </div>
    </header>
  );
}

export function LiveBanner() {
  const bai = useClass((s) => s.lesson?.bai ?? 'Ngày 6');
  const phien = useClass((s) => s.phien);
  return (
    <div className="live">
      <div className="live-in">
        <span className="live-ic"><IconBroadcast size={18} /></span>
        <div>
          <div className="live-k">LỚP HỌC AI TRỰC TIẾP</div>
          <div className="live-t">{bai}</div>
        </div>
        <div className="live-pills">
          <span className="pill-dark">Phiên {phien.slice(-6)}</span>
          <span className="pill-dark"><i className="dot-green" />Bản thử nhóm Vinyl · không phải trang của khoá</span>
        </div>
      </div>
    </div>
  );
}

const MODE_TEXT: Record<Mode, { t: string; d: string }> = {
  moi: { t: 'Mới · theo từng học viên', d: 'Bộ điều phối nhìn trạng thái của BẠN (im lặng, rời tab, đang gõ, vừa sai) rồi mới quyết định có cho bạn học AI lên tiếng không, ai, kiểu gì. Không có kiểu tóm tắt.' },
  cu: { t: 'Cũ · chung cả lớp', d: 'Mô phỏng trang hiện tại: quyết định theo loại đoạn bài, mọi học viên nhận cùng một lời xen giữa đoạn (hỏi / tóm tắt), bài giảng không dừng, không ai phản hồi lại.' },
};

export function TrialBar() {
  const mode = useClass((s) => s.mode);
  const showDirector = useClass((s) => s.showDirector);
  const pick = (m: Mode) => {
    if (m !== mode) newSession(m); // đổi bộ điều phối = phiên mới (một học viên mới); phiên cũ đã ghi log
  };
  return (
    <div className="trial">
      <div className="trial-row">
        <div className="trial-label"><IconFlask size={14} /> BẢN THỬ<br /><b>Bộ điều phối</b></div>
        {(['moi', 'cu'] as Mode[]).map((m, i) => (
          <button key={m} className={'mode-card' + (m === mode ? ' on' : '')} onClick={() => pick(m)}>
            <span className="mode-key">{i ? 'B' : 'A'}</span>
            <span><b>{MODE_TEXT[m].t.split(' · ')[0]}</b><small>{MODE_TEXT[m].t.split(' · ')[1]}</small></span>
          </button>
        ))}
        <button className="btn-red" onClick={() => useClass.setState({ resultsOpen: true })}><IconChartBar size={16} /> Kết quả buổi thử</button>
        <button className="btn-outline" onClick={() => useClass.setState({ sandboxOpen: true })}><IconTestPipe size={15} /> Hộp thử giám khảo</button>
        <button className="btn-outline" onClick={() => newSession(mode)}><IconRefresh size={15} /> Phiên mới</button>
        <button className="link-btn" onClick={() => { if (confirm('Xoá lịch sử học viên trong trình duyệt này (dùng khi đổi sang học viên khác)?')) { resetHoSo(); newSession(mode); } }}>Học viên mới</button>
        <label className="chk">
          <input type="checkbox" checked={showDirector} onChange={(e) => useClass.setState({ showDirector: e.target.checked })} />
          Hiện bộ điều phối
        </label>
        <button className="link-btn" onClick={() => useClass.setState({ guideOpen: true })}><IconHelpCircle size={15} /> Hướng dẫn</button>
      </div>
      <div className="trial-desc"><b>Đang thử {mode === 'moi' ? 'A' : 'B'} · {MODE_TEXT[mode].t}:</b> {MODE_TEXT[mode].d}</div>
    </div>
  );
}
