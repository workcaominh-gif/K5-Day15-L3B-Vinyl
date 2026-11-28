// Gọi server Python (ui/server.py). Mọi quyết định xen đi qua codebase/agent.py — không viết lại logic ở đây.

export type Segment = {
  code: string; tieu_de: string; noi_dung: string;
  loai_doan: 'passive' | 'active' | 'constructive' | string;
  cau_kiem_tra: string; tu_khoa: string[];
};
export type Lesson = { bai: string; segments: Segment[]; ban_hoc: Record<string, string> };

export type DirectorState = {
  doan: string; vua_sai: boolean; im_lang_giay: number; nhin_man_hinh: boolean; roi_tab: boolean;
  dang_go: boolean; xen_truoc_giay: number; kieu_truoc: string; dap_xen_truoc: boolean; nhan: string;
};
export type Decision = {
  xen: boolean; ai: string; kieu: string; loi: string; ly_do: string; nguon: string; cach: string; ms?: number;
  error?: string;
};
export type CheckResult = { dung: boolean; qua_ngan: boolean; phan_hoi: string; cach: string };

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}

export const api = {
  lesson: (): Promise<Lesson> => fetch('/api/lesson').then((r) => r.json()),
  decide: (state: DirectorState) => post<Decision>('/api/decide', { state }),
  check: (doan: string, tra_loi: string, loai: 'kiem_tra' | 'sua_sai' | 'giai_thich') =>
    post<CheckResult>('/api/check', { doan, tra_loi, loai }),
  log: (phien: string, events: unknown[]) => post<{ ok: boolean }>('/api/log', { phien, events }),
  results: () => fetch('/api/results').then((r) => r.json()),
};
