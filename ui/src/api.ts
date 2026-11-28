// Gọi API. Trên máy: ui/server.py. Trên Vercel: api/*.py (bộ điều phối) + api/*.js (log Blob), có cổng mật khẩu.
// Mọi quyết định xen đi qua codebase/agent.py — không viết lại logic ở đây.

export type Segment = {
  code: string; tieu_de: string; noi_dung: string;
  loai_doan: 'passive' | 'active' | 'constructive' | string;
  cau_kiem_tra: string; tu_khoa: string[]; kc_code?: string;
};
export type Lesson = { bai: string; segments: Segment[]; ban_hoc: Record<string, string> };

export type DirectorState = {
  doan: string; vua_sai: boolean; im_lang_giay: number; nhin_man_hinh: boolean; roi_tab: boolean;
  dang_go: boolean; xen_truoc_giay: number; kieu_truoc: string; dap_xen_truoc: boolean; nhan: string;
  kc_yeu?: string[]; ti_le_dap_hs?: number | null; so_phien?: number;
};
export type Decision = {
  xen: boolean; ai: string; kieu: string; loi: string; ly_do: string; nguon: string; cach: string; ms?: number;
  error?: string;
};
export type CheckResult = { dung: boolean; qua_ngan: boolean; phan_hoi: string; cach: string };

export type AskCtx = {
  cau?: string; cau_stt?: number; cau_tong?: number; phase?: string; check_mo?: boolean; cau_kiem_tra?: string;
  lan_truoc?: 'dung' | 'sai'; chat?: { ai: string; text: string }[];
};
export type AskResult = {
  tra_loi: string; co_trong_bai: boolean; nguon: string[]; cach: string; error?: string;
  nguoi?: string; ban_hoc?: { ai: string; loi: string } | null;
  mo_rong?: boolean; term?: string; links?: RefLink[]; anh?: RefImage | null;
  hanh_dong?: { doan: string; to_sang: string; dong: number } | null;
};
export type RefLink = { title: string; url: string };
export type RefImage = { url: string; nguon: string; tieu_de: string };
export type ExplorePage = {
  tieu_de?: string; phan?: { tieu_de: string; noi_dung: string }[]; links?: RefLink[]; anh?: RefImage | null;
  goi_y_hoi?: string[]; cach?: string; loi?: string; error?: string;
};
export type ExploreFollow = { tra_loi?: string; links?: RefLink[]; cach?: string; loi?: string; error?: string };

const KEY = 'vinyl-token';
export const getToken = () => localStorage.getItem(KEY) ?? '';
export class Locked extends Error {}
let onLocked: () => void = () => {};
export const setOnLocked = (f: () => void) => { onLocked = f; };

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', 'x-app-token': getToken(), ...(init.headers || {}) } });
  if (r.status === 401) { localStorage.removeItem(KEY); onLocked(); throw new Locked(); }
  return r.json();
}
const post = <T,>(url: string, body: unknown) => call<T>(url, { method: 'POST', body: JSON.stringify(body) });

export async function login(password: string): Promise<boolean> {
  const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
  if (!r.ok) return false;
  const d = await r.json();
  localStorage.setItem(KEY, d.token);
  return true;
}

export const api = {
  lesson: () => call<Lesson>('/api/lesson'),
  decide: (state: DirectorState) => post<Decision>('/api/decide', { state }),
  check: (doan: string, tra_loi: string, loai: 'kiem_tra' | 'sua_sai' | 'giai_thich') =>
    post<CheckResult>('/api/check', { doan, tra_loi, loai }),
  ask: (doan: string, cau_hoi: string, ctx?: AskCtx) => post<AskResult>('/api/ask', { doan, cau_hoi, ctx }),
  explore: (term: string, doan: string, history: { hoi: string; tra_loi: string }[] = []) =>
    post<ExplorePage & ExploreFollow>('/api/explore', { term, doan, history }),
  live: (doan: string, ctx: AskCtx & { re_chuot?: string; hoat_dong?: string; camera?: string; cau_tiep?: string[]; da_giang?: string[]; da_noi?: { ai: string; text: string }[]; dong_slide?: string[] }) => post<{ dong?: { ai: string; loi: string; so?: number | string | null }[] }>('/api/live', { doan, ctx }),
  look: (image: string, ctx: { tieu_de?: string; cau?: string }) => post<{ comments?: { ai: string; loi: string }[] }>('/api/look', { image, ctx }),
  log: (phien: string, events: unknown[]) => post<{ ok: boolean }>('/api/log', { phien, events }),
  results: () => call<any>('/api/results'),
};
