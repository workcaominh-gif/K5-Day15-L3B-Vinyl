// Tổng hợp chỉ số học từ mọi phiên trong Vercel Blob — cùng cách đếm với results() trong ui/server.py.
import { list } from '@vercel/blob';
import { authorized } from './_auth.js';

export default async function handler(req, res) {
  if (!authorized(req)) return res.status(401).json({ error: 'cần mật khẩu' });
  const blobs = [];
  let cursor;
  do {
    const r = await list({ prefix: 'sessions/', cursor, limit: 1000 });
    blobs.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  const byPhien = {};
  await Promise.all(blobs.map(async (bl) => {
    const sid = bl.pathname.split('/')[1];
    const evs = await fetch(bl.url).then((r) => r.json()).catch(() => []);
    (byPhien[sid] ||= []).push(...evs);
  }));
  const agg = {};
  for (const evs of Object.values(byPhien)) {
    for (const mode of new Set(evs.map((e) => e.mode))) {
      const me = evs.filter((e) => e.mode === mode);
      const a = (agg[mode] ||= { phien: 0, loi_xen: 0, duoc_dap: 0, cau_kiem_tra: 0, dung_lan_dau: 0, giai_thich_duoc: 0, hoi_vi_sao: 0, roi_tab: 0 });
      const shown = new Set(me.filter((e) => e.type === 'xen_hien').map((e) => e.xen_id));
      const replied = new Set(me.filter((e) => e.type === 'dap_xen' && shown.has(e.xen_id)).map((e) => e.xen_id));
      const checks = me.filter((e) => e.type === 'kiem_tra' && e.lan === 1);
      a.phien += 1; a.loi_xen += shown.size; a.duoc_dap += replied.size;
      a.cau_kiem_tra += checks.length; a.dung_lan_dau += checks.filter((e) => e.dung).length;
      const why = me.filter((e) => e.type === 'giai_thich');
      a.hoi_vi_sao += why.length; a.giai_thich_duoc += why.filter((e) => e.dung).length;
      a.roi_tab += me.filter((e) => e.type === 'roi_tab').length;
    }
  }
  for (const a of Object.values(agg)) {
    a.ti_le_dap = a.loi_xen ? +(a.duoc_dap / a.loi_xen).toFixed(3) : null;
    a.ti_le_dung = a.cau_kiem_tra ? +(a.dung_lan_dau / a.cau_kiem_tra).toFixed(3) : null;
  }
  res.status(200).json({ theo_che_do: agg, nguong: { ti_le_dap: 0.3, ti_le_dung: 0.7, so_hoc_vien: 5 }, moc_cu: { ti_le_dap: 0.011, ti_le_dung: 0.56 } });
}
