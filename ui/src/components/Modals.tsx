import { useEffect, useState } from 'react';
import { IconX } from '@tabler/icons-react';
import { api } from '../api';
import { flushLog, useClass } from '../classroom';

type Agg = {
  phien: number; loi_xen: number; duoc_dap: number; cau_kiem_tra: number; dung_lan_dau: number;
  giai_thich_duoc: number; hoi_vi_sao: number; roi_tab: number; ti_le_dap: number | null; ti_le_dung: number | null;
};
const pct = (x: number | null) => (x == null ? '—' : (x * 100).toFixed(0) + '%');

export function Results() {
  const open = useClass((s) => s.resultsOpen);
  const [data, setData] = useState<{ theo_che_do: Record<string, Agg> } | null>(null);
  useEffect(() => {
    if (!open) return;
    flushLog();
    const t = setTimeout(() => api.results().then(setData), 400);
    return () => clearTimeout(t);
  }, [open]);
  if (!open) return null;
  const rows: [string, string][] = [['moi', 'Mới · theo từng học viên'], ['cu', 'Cũ · chung cả lớp']];
  return (
    <div className="modal-bg" onClick={() => useClass.setState({ resultsOpen: false })}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x icon-btn" onClick={() => useClass.setState({ resultsOpen: false })} aria-label="Đóng"><IconX size={18} /></button>
        <h3>Kết quả buổi thử · chỉ số học</h3>
        <p className="muted">Metric <code>hoc_vien_dap_va_tra_loi_dung</code> (chốt ở CP2): đạt khi ≥ 30% lời xen được đáp và ≥ 70% đúng câu kiểm tra ngay lần đầu, với ≥ 5 học viên. Mỗi phiên = một học viên. Số lấy từ log buổi thử (trên máy: <code>validation/sessions/</code> · trên Vercel: Vercel Blob).</p>
        {!data ? <p>Đang tải…</p> : (
          <table className="res">
            <thead>
              <tr><th>Bộ điều phối</th><th>Học viên</th><th>Lời xen được đáp</th><th>Đúng câu kiểm tra lần đầu</th><th>Hỏi "vì sao" → giải thích được</th><th>Rời tab</th></tr>
            </thead>
            <tbody>
              {rows.map(([k, label]) => {
                const a = data.theo_che_do[k];
                if (!a) return <tr key={k}><td>{label}</td><td colSpan={5} className="muted">chưa có phiên</td></tr>;
                return (
                  <tr key={k}>
                    <td><b>{label}</b></td>
                    <td className={a.phien >= 5 ? 'ok' : 'no'}>{a.phien}{a.phien < 5 ? ' (cần ≥ 5)' : ''}</td>
                    <td className={(a.ti_le_dap ?? 0) >= 0.3 ? 'ok' : 'no'}>{a.duoc_dap}/{a.loi_xen} = <b>{pct(a.ti_le_dap)}</b></td>
                    <td className={(a.ti_le_dung ?? 0) >= 0.7 ? 'ok' : 'no'}>{a.dung_lan_dau}/{a.cau_kiem_tra} = <b>{pct(a.ti_le_dung)}</b></td>
                    <td>{a.giai_thich_duoc}/{a.hoi_vi_sao}</td>
                    <td>{a.roi_tab}</td>
                  </tr>
                );
              })}
              <tr className="base"><td>Mốc trang hiện tại (data BTC)</td><td>—</td><td>1,1% (89 / 8.000)</td><td>56% (câu ôn tập Ngày 6)</td><td>—</td><td>98% học viên từng rời tab</td></tr>
            </tbody>
          </table>
        )}
        <p className="muted">Chép bảng này vào <code>validation/log.md</code> sau buổi thử. Không ghi tên học viên.</p>
      </div>
    </div>
  );
}

export function Guide() {
  const open = useClass((s) => s.guideOpen);
  if (!open) return null;
  return (
    <div className="modal-bg" onClick={() => useClass.setState({ guideOpen: false })}>
      <div className="modal narrow" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x icon-btn" onClick={() => useClass.setState({ guideOpen: false })} aria-label="Đóng"><IconX size={18} /></button>
        <h3>Chạy buổi thử thế nào</h3>
        <ol>
          <li>Đổi sang học viên khác: bấm <b>Học viên mới</b> (xoá lịch sử trong trình duyệt). Cùng một học viên học tiếp: <b>Phiên mới</b> (giữ lịch sử — bộ điều phối biết ý nào người đó hay sai).</li>
          <li>Mỗi học viên = một hoặc vài <b>Phiên</b>. Chia đều: một nửa học viên dùng <b>A · Mới</b>, một nửa <b>B · Cũ</b>.</li>
          <li>Tắt <b>Hiện bộ điều phối</b> trước khi đưa máy cho học viên (để họ học như thật).</li>
          <li>Giao việc: "Học hết bài Ngày 6 trong khoảng 10 phút, trả lời các câu kiểm tra." Không hướng dẫn thêm.</li>
          <li>Quan sát, không nhắc. Ghi hành vi vào <code>validation/log.md</code>.</li>
          <li>Xong ≥ 5 học viên: mở <b>Kết quả buổi thử</b>, chép bảng vào <code>validation/log.md</code>.</li>
        </ol>
        <p className="muted">Bộ điều phối mới là đúng <code>codebase/agent.py</code> đã chấm ở <code>eval/</code> (bản hiện tại: <code>run-5.csv</code>). Server: <code>python ui/server.py</code>.</p>
      </div>
    </div>
  );
}
