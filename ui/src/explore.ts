// "Tìm hiểu thêm": trang bên phải kiểu artifact — mỗi chủ đề một tab, có hộp hỏi tiếp riêng (lịch sử giữ trong trang).
import { create } from 'zustand';
import { api, type ExplorePage, type RefImage, type RefLink } from './api';

export type Follow = { id: string; hoi: string; tra_loi?: string; links?: RefLink[]; loi?: string; busy: boolean };
export type Topic = {
  id: string; term: string; doan: string; status: 'loading' | 'ready' | 'error';
  page?: ExplorePage; anh?: RefImage | null; loi?: string; thread: Follow[];
};
type ExploreState = { open: boolean; active: string; topics: Topic[] };

export const useExplore = create<ExploreState>(() => ({ open: false, active: '', topics: [] }));
const set = useExplore.setState;
const uid = () => Math.random().toString(36).slice(2, 9);
const patch = (id: string, f: (t: Topic) => Topic) => set((s) => ({ topics: s.topics.map((t) => (t.id === id ? f(t) : t)) }));
const key = (term: string, doan: string) => term.trim().toLowerCase() + '|' + doan;
const ERR = 'Chưa tải được trang tìm hiểu lúc này. Bạn thử lại sau một chút nhé.';

export async function openTopic(term: string, doan: string) {
  const term2 = term.trim().slice(0, 60);
  if (!term2) return;
  const have = useExplore.getState().topics.find((t) => key(t.term, t.doan) === key(term2, doan));
  if (have) { set({ open: true, active: have.id }); if (have.status === 'error') void load(have.id); return; }
  const t: Topic = { id: uid(), term: term2, doan, status: 'loading', thread: [] };
  set((s) => ({ open: true, active: t.id, topics: [...s.topics, t] }));
  await load(t.id);
}

async function load(id: string) {
  const t = useExplore.getState().topics.find((x) => x.id === id);
  if (!t) return;
  patch(id, (x) => ({ ...x, status: 'loading', loi: undefined }));
  try {
    const p = await api.explore(t.term, t.doan);
    if (!p || p.error || !p.phan?.length) throw new Error(p?.loi || p?.error || ERR);
    patch(id, (x) => ({ ...x, status: 'ready', page: p, anh: p.anh ?? null }));
  } catch {
    patch(id, (x) => ({ ...x, status: 'error', loi: ERR }));
  }
}

export const retryTopic = (id: string) => load(id);

export async function askFollow(id: string, hoi: string) {
  const q = hoi.trim().slice(0, 300);
  const t = useExplore.getState().topics.find((x) => x.id === id);
  if (!q || !t || t.thread.some((f) => f.busy)) return;
  const f: Follow = { id: uid(), hoi: q, busy: true };
  const history = [...t.thread.filter((x) => x.tra_loi).map((x) => ({ hoi: x.hoi, tra_loi: x.tra_loi! })), { hoi: q, tra_loi: '' }];
  patch(id, (x) => ({ ...x, thread: [...x.thread, f] }));
  const upd = (g: Partial<Follow>) => patch(id, (x) => ({ ...x, thread: x.thread.map((y) => (y.id === f.id ? { ...y, ...g, busy: false } : y)) }));
  try {
    const r = await api.explore(t.term, t.doan, history);
    if (!r || r.error || !r.tra_loi) throw new Error('lỗi');
    upd({ tra_loi: r.tra_loi, links: r.links?.length ? r.links : undefined });
  } catch {
    upd({ loi: 'Chưa trả lời được lúc này. Bạn thử hỏi lại nhé.' });
  }
}

export function closeTopic(id: string) {
  set((s) => {
    const topics = s.topics.filter((t) => t.id !== id);
    return { topics, open: topics.length > 0 && s.open, active: s.active === id ? (topics[topics.length - 1]?.id ?? '') : s.active };
  });
}
export const closePanel = () => set({ open: false });
