// Trạng thái + luồng của buổi học bản thử. Một học viên · đoạn bài Ngày 6 · bộ điều phối quyết định có cho bạn học
// AI xen không, ai, kiểu gì · câu kiểm tra sau đoạn. Mọi sự kiện được ghi để đo chỉ số học (metric thứ 4).
import { create } from 'zustand';
import { api, getToken, Locked, setOnLocked, type CheckResult, type Decision, type DirectorState, type Lesson, type Segment } from './api';
import { speak, stopSpeaking, type Who } from './tts';

export type Mode = 'moi' | 'cu';
export type Speaker = Who | 'hoc_vien';
export type Msg = { id: string; who: Speaker; text: string; kieu?: string; note?: string; t: number };
export type Phase = 'welcome' | 'playing' | 'paused' | 'check' | 'done';
type Pending = { id: string; ai: Who; kieu: string; doan: string; at: number };

export const NAMES: Record<Speaker, string> = { tro_giang: 'Trợ giảng AI', an: 'An', binh: 'Bình', chi: 'Chi', hoc_vien: 'Bạn' };
export const ROLE: Record<Speaker, string> = {
  tro_giang: 'trợ giảng', an: 'bạn học AI · hay hỏi', binh: 'bạn học AI · hay đùa', chi: 'bạn học AI · ghi chép kỹ', hoc_vien: 'học viên',
};
export const KIEU_LABEL: Record<string, string> = {
  hoi_kiem_tra: 'hỏi kiểm tra', tra_loi_sai_de_sua: 'nói sai để bạn sửa', dua_keo_chu_y: 'kéo chú ý', tom_tat: 'tóm tắt',
};
const NEEDS_REPLY = new Set(['hoi_kiem_tra', 'tra_loi_sai_de_sua']);
const REPLY_WAIT_MS = 25000;
const DECIDE_EVERY_MS = 12000;

type State = {
  lesson: Lesson | null; error: string;
  mode: Mode; phien: string; showDirector: boolean; muted: boolean; speed: number;
  phase: Phase; segIdx: number; sentIdx: number; hold: null | 'xen' | 'away';
  caption: { who: Speaker; text: string } | null;
  messages: Msg[]; pending: Pending | null; replyDeadline: number;
  // tín hiệu học viên — đo thật trên trang
  lastActionAt: number; typingAt: number; draft: string; hidden: boolean;
  lastXenAt: number; lastXenKieu: string; lastXenReplied: boolean; vuaSai: boolean;
  // bộ điều phối
  calling: boolean; lastDecideAt: number; lastDecision: (Decision & { at: number }) | null; oldDone: string[];
  // câu kiểm tra
  check: { lan: 'dau' | 'vi_sao' | 'xong'; busy: boolean; res1?: CheckResult; res2?: CheckResult; skipped?: boolean };
  resultsOpen: boolean; guideOpen: boolean; sandboxOpen: boolean; locked: boolean; hosoTick: number;
};

// ---------- lịch sử của CHÍNH học viên, lưu trong trình duyệt (không gửi tên, chỉ gửi tóm tắt khi quyết định) ----------
type HoSo = { so_phien: number; kc_sai: Record<string, number>; xen_thay: number; xen_dap: number };
const HS_KEY = 'vinyl-hoso';
const loadHoSo = (): HoSo => {
  try { return { so_phien: 0, kc_sai: {}, xen_thay: 0, xen_dap: 0, ...JSON.parse(localStorage.getItem(HS_KEY) || '{}') }; }
  catch { return { so_phien: 0, kc_sai: {}, xen_thay: 0, xen_dap: 0 }; }
};
let hoso = loadHoSo();
function saveHoSo(f: (h: HoSo) => void) { f(hoso); localStorage.setItem(HS_KEY, JSON.stringify(hoso)); useClass.setState({ hosoTick: Date.now() }); }
export const getHoSo = () => hoso;
export function resetHoSo() { localStorage.removeItem(HS_KEY); hoso = loadHoSo(); useClass.setState({ hosoTick: Date.now() }); }
const markWrong = (kc?: string) => { if (kc) saveHoSo((h) => { h.kc_sai[kc] = (h.kc_sai[kc] || 0) + 1; }); };

const newPhien = () => 'p' + new Date().toISOString().slice(5, 16).replace(/[-T:]/g, '') + Math.random().toString(36).slice(2, 6);

export const useClass = create<State>(() => ({
  lesson: null, error: '',
  mode: 'moi', phien: newPhien(), showDirector: true, muted: false, speed: 1,
  phase: 'welcome', segIdx: 0, sentIdx: 0, hold: null, caption: null,
  messages: [], pending: null, replyDeadline: 0,
  lastActionAt: Date.now(), typingAt: 0, draft: '', hidden: false,
  lastXenAt: 0, lastXenKieu: '', lastXenReplied: true, vuaSai: false,
  calling: false, lastDecideAt: 0, lastDecision: null, oldDone: [],
  check: { lan: 'dau', busy: false },
  resultsOpen: false, guideOpen: false, sandboxOpen: false, locked: false, hosoTick: 0,
}));
setOnLocked(() => useClass.setState({ locked: true }));

const S = useClass.getState;
const set = useClass.setState;
const uid = () => Math.random().toString(36).slice(2, 9);

export const seg = (): Segment | null => S().lesson?.segments[S().segIdx] ?? null;
export function sentences(s: Segment): string[] {
  return [s.tieu_de + '.', ...s.noi_dung.split(/(?<=[.!?])\s+/).filter(Boolean)];
}

// ---------- ghi log buổi thử ----------
let queue: Record<string, unknown>[] = [];
export function logEv(type: string, data: Record<string, unknown> = {}) {
  const st = S();
  queue.push({ t: new Date().toISOString(), phien: st.phien, mode: st.mode, doan: seg()?.code ?? '', type, ...data });
}
export function flushLog() {
  if (!queue.length) return;
  const evs = queue; queue = [];
  api.log(S().phien, evs).catch(() => { queue = evs.concat(queue); });
}
export function flushBeacon() {
  if (!queue.length) return;
  navigator.sendBeacon?.('/api/log', new Blob([JSON.stringify({ phien: S().phien, events: queue, token: getToken() })], { type: 'application/json' }));
  queue = [];
}

function addMsg(who: Speaker, text: string, extra: Partial<Msg> = {}) {
  const m: Msg = { id: uid(), who, text, t: Date.now(), ...extra };
  set((s) => ({ messages: [...s.messages, m] }));
  return m;
}

// ---------- bài giảng: mỗi lúc chỉ một giọng ----------
let lectureCtl: AbortController | null = null;
let voiceCtl: AbortController | null = null;

async function say(who: Speaker, text: string) {
  voiceCtl?.abort();
  const ctl = (voiceCtl = new AbortController());
  set({ caption: { who, text } });
  await speak(who === 'hoc_vien' ? 'tro_giang' : who, text, { muted: S().muted, speed: S().speed, signal: ctl.signal });
  if (voiceCtl === ctl) set({ caption: null });
  return !ctl.signal.aborted;
}

function stopLecture() {
  lectureCtl?.abort(); lectureCtl = null;
  voiceCtl?.abort(); voiceCtl = null;
  stopSpeaking();
}

async function runLecture() {
  stopLecture();
  const ctl = (lectureCtl = new AbortController());
  while (!ctl.signal.aborted) {
    const s = seg();
    if (!s) return;
    const sents = sentences(s);
    if (S().sentIdx >= sents.length) {
      if (s.cau_kiem_tra) {
        set({ phase: 'check', caption: null, check: { lan: 'dau', busy: false } });
        logEv('kiem_tra_hien');
        return;
      }
      goSegment(S().segIdx + 1, false);
      continue;
    }
    const ok = await say('tro_giang', sents[S().sentIdx]);
    if (!ok || ctl.signal.aborted) return;
    set((st) => ({ sentIdx: st.sentIdx + 1 }));
    await new Promise((r) => setTimeout(r, 350));
  }
}

function goSegment(i: number, restart = true) {
  const n = S().lesson?.segments.length ?? 0;
  if (i >= n) {
    stopLecture();
    set({ phase: 'done', caption: null });
    logEv('ket_thuc');
    flushLog();
    return;
  }
  set({ segIdx: Math.max(0, i), sentIdx: 0, vuaSai: false, check: { lan: 'dau', busy: false } });
  logEv('doan_bat_dau');
  if (restart && S().phase !== 'paused') { set({ phase: 'playing' }); if (!S().hold) runLecture(); }
}

// ---------- điều khiển của học viên ----------
export async function loadLesson() {
  try { set({ lesson: await api.lesson(), locked: false, error: '' }); }
  catch (e) { if (!(e instanceof Locked)) set({ error: 'Không gọi được server. Chạy: python ui/server.py' }); }
}

export function play() {
  const st = S();
  if (st.phase === 'welcome') {
    logEv('phien_bat_dau', { giong: !st.muted, so_phien_truoc: hoso.so_phien });
    saveHoSo((h) => { h.so_phien += 1; });
    addMsg('tro_giang', 'Chào bạn! Hôm nay mình học Ngày 6 · Data engineering for agents. Cứ trả lời các bạn trong khung này khi được hỏi nhé.');
    set({ lastActionAt: Date.now() });
  }
  if (st.phase === 'check' || st.phase === 'done') return;
  set({ phase: 'playing' });
  if (!S().hold) runLecture();
}
export function pause() {
  if (S().phase !== 'playing') return;
  stopLecture();
  set({ phase: 'paused', caption: null });
}
export const nextSeg = () => { stopLecture(); goSegment(S().segIdx + 1); };
export const prevSeg = () => { stopLecture(); goSegment(S().segIdx - 1); };

export function noteTyping(draft: string) {
  set({ draft, typingAt: Date.now(), lastActionAt: Date.now() });
}

function releaseHold() {
  set({ hold: null, pending: null, replyDeadline: 0 });
  if (S().phase === 'playing') runLecture();
}

// ---------- bạn học AI xen vào ----------
let replyTimer = 0;
let xenCount = 0;

async function interject(d: { ai: Who; kieu: string; loi: string; cach: string; ly_do: string }) {
  const s = seg();
  if (!s) return;
  const id = `${S().phien}-${++xenCount}`;
  logEv('xen_hien', { xen_id: id, ai: d.ai, kieu: d.kieu, cach: d.cach, ly_do: d.ly_do });
  saveHoSo((h) => { h.xen_thay += 1; });
  set({ lastXenAt: Date.now(), lastXenKieu: d.kieu, lastXenReplied: false });

  if (S().mode === 'cu') {
    // Bộ điều phối cũ: lời hiện trong khung chat, bài giảng vẫn chạy (không dừng, không đợi).
    addMsg(d.ai, d.loi, { kieu: d.kieu });
    set({ pending: { id, ai: d.ai, kieu: d.kieu, doan: s.code, at: Date.now() } });
    return;
  }
  // Bộ điều phối mới: dừng giọng giảng → bạn học nói → (cần đáp thì) đợi học viên, hết giờ thì trợ giảng chốt ý.
  stopLecture();
  set({ hold: 'xen', pending: { id, ai: d.ai, kieu: d.kieu, doan: s.code, at: Date.now() } });
  addMsg(d.ai, d.loi, { kieu: d.kieu });
  await say(d.ai, d.loi);
  if (S().pending?.id !== id) return; // học viên đã đáp trong lúc bạn đang nói
  if (!NEEDS_REPLY.has(d.kieu)) { releaseHold(); return; }
  set({ replyDeadline: Date.now() + REPLY_WAIT_MS });
  clearTimeout(replyTimer);
  replyTimer = window.setTimeout(async () => {
    if (S().pending?.id !== id) return;
    logEv('xen_het_gio', { xen_id: id });
    if (d.kieu === 'tra_loi_sai_de_sua') {
      // tình huống khó: bạn học nói sai mà nghe thuyết phục → trợ giảng luôn chốt lại ý đúng
      const t = `${NAMES[d.ai]} nói chưa đúng đâu nhé: ${lastSentence(s)}`;
      addMsg('tro_giang', t); set({ pending: null }); await say('tro_giang', t);
    }
    releaseHold();
  }, REPLY_WAIT_MS);
}

const lastSentence = (s: Segment) => sentences(s).slice(-1)[0];

function directorState(nhan = ''): DirectorState {
  const st = S(), now = Date.now();
  return {
    doan: seg()?.code ?? '',
    vua_sai: st.vuaSai,
    im_lang_giay: Math.round((now - st.lastActionAt) / 1000),
    nhin_man_hinh: !st.hidden && document.hasFocus(),
    roi_tab: st.hidden,
    dang_go: !!st.draft.trim() && now - st.typingAt < 4000,
    xen_truoc_giay: st.lastXenAt ? Math.round((now - st.lastXenAt) / 1000) : 9999,
    kieu_truoc: st.lastXenKieu,
    dap_xen_truoc: st.lastXenAt ? st.lastXenReplied : true,
    nhan,
    kc_yeu: Object.keys(hoso.kc_sai).filter((k) => hoso.kc_sai[k] > 0),
    ti_le_dap_hs: hoso.xen_thay ? Math.round((hoso.xen_dap / hoso.xen_thay) * 100) / 100 : null,
    so_phien: Math.max(0, hoso.so_phien - (st.phase === 'welcome' ? 0 : 1)),
  };
}

async function askDirector(nhan = ''): Promise<Decision | null> {
  if (S().calling) return null;
  const state = directorState(nhan);
  set({ calling: true, lastDecideAt: Date.now() });
  try {
    const d = await api.decide(state);
    set({ lastDecision: { ...d, at: Date.now() } });
    logEv('quyet_dinh', { xen: d.xen, ai: d.ai, kieu: d.kieu, cach: d.cach, ms: d.ms, trang_thai: state });
    return d.error ? null : d;
  } catch { return null; }
  finally { set({ calling: false }); }
}

/** Gọi mỗi giây từ App. */
export async function tick() {
  const st = S();
  if (st.phase !== 'playing' || st.hold || st.calling) return;
  if (st.mode === 'moi' && st.pending) return;
  const s = seg();
  if (!s) return;
  if (st.mode === 'cu') {
    // mô phỏng bộ điều phối hiện tại: quyết định theo LOẠI ĐOẠN, chung cả lớp — thụ động thì im, còn lại thì xen
    // giữa đoạn, xen kẽ "hỏi kiểm tra" (bạn hay hỏi) và "tóm tắt" (bạn ghi chép)  — evidence/data-mining.md mục 3b
    if (s.loai_doan === 'passive' || st.oldDone.includes(s.code)) return;
    if (st.sentIdx < Math.max(1, Math.floor(sentences(s).length / 2))) return; // giữa đoạn (sau câu đầu)
    set({ oldDone: [...st.oldDone, s.code] });
    const ask = st.segIdx % 2 === 1;
    await interject(ask
      ? { ai: 'an', kieu: 'hoi_kiem_tra', loi: 'Cho mình hỏi: ' + s.cau_kiem_tra, cach: 'cu', ly_do: 'đoạn không thụ động' }
      : { ai: 'chi', kieu: 'tom_tat', loi: 'Mình tóm lại ý chính: ' + sentences(s)[1], cach: 'cu', ly_do: 'đoạn không thụ động' });
    return;
  }
  if (Date.now() - st.lastDecideAt < DECIDE_EVERY_MS) return;
  const d = await askDirector();
  if (d?.xen && S().phase === 'playing' && !S().hold && !S().pending) await interject(d as never);
}

// ---------- học viên gửi tin trong khung Trao đổi ----------
export async function send(text: string) {
  text = text.trim();
  if (!text) return;
  const st = S();
  set({ draft: '', lastActionAt: Date.now() });
  addMsg('hoc_vien', text);
  const p = st.pending;
  logEv('nhan', { do_dai: text.split(/\s+/).length, tra_loi_xen: p?.id ?? null, noi_dung: text.slice(0, 300) });

  if (p) {
    clearTimeout(replyTimer);
    logEv('dap_xen', { xen_id: p.id, kieu: p.kieu });
    saveHoSo((h) => { h.xen_dap += 1; });
    set({ lastXenReplied: true });
    if (st.mode === 'cu') { set({ pending: null }); return; }  // trang hiện tại: không ai phản hồi lại
    voiceCtl?.abort();
    if (p.kieu === 'dua_keo_chu_y') {
      const t = 'Haha cảm ơn bạn, mình tỉnh hẳn rồi!';
      addMsg(p.ai, t); set({ pending: null }); await say(p.ai, t); releaseHold(); return;
    }
    set({ pending: null });
    try {
      const r = await api.check(p.doan, text, p.kieu === 'tra_loi_sai_de_sua' ? 'sua_sai' : 'kiem_tra');
      if (!r || (r as { error?: string }).error || typeof r.phan_hoi !== 'string') throw new Error('check lỗi');
      logEv('cham_dap_xen', { xen_id: p.id, dung: r.dung, qua_ngan: r.qua_ngan, cach: r.cach });
      if (!r.dung) { set({ vuaSai: true }); markWrong(seg()?.kc_code); }
      addMsg('tro_giang', r.phan_hoi, { note: r.dung ? 'đúng' : 'chưa đúng' });
      await say('tro_giang', r.phan_hoi);
    } catch {
      addMsg('tro_giang', 'Xin lỗi, mình chưa kịp xem câu trả lời của bạn. Mình tiếp tục bài nhé.');
    }
    releaseHold();
    return;
  }

  if (st.mode === 'moi' && st.phase === 'playing') {
    const d = await askDirector(text);
    if (d?.xen && !S().pending && !S().hold) { await interject(d as never); return; }
    if (d?.cach === 'chan' && /ngoài phạm vi/.test(d.ly_do)) {
      addMsg('tro_giang', 'Câu này nằm ngoài phạm vi bài học nên mình không làm theo được nhé. Mình quay lại bài Ngày 6.');
      return;
    }
  }
  try {
    const a = await api.ask(seg()?.code ?? '', text);
    if (!a || a.error || typeof a.tra_loi !== 'string') throw new Error('ask lỗi');
    logEv('hoi_dap', { co_trong_bai: a.co_trong_bai, cach: a.cach, do_dai: a.tra_loi.length });
    addMsg('tro_giang', a.tra_loi, a.co_trong_bai ? undefined : { note: 'ngoài bài' });
    // đang giảng: giữ bài, trợ giảng trả lời xong thì giảng tiếp (nếu không, say() sẽ cắt giọng bài giảng và dừng bài)
    const holdLecture = S().phase === 'playing' && !S().hold && !S().pending;
    if (holdLecture) { lectureCtl?.abort(); set({ hold: 'xen' }); }
    try { await say('tro_giang', a.tra_loi); } finally { if (holdLecture) releaseHold(); }
  } catch {
    addMsg('tro_giang', 'Xin lỗi, mình chưa trả lời được câu này lúc này. Bạn thử hỏi lại sau một chút nhé.');
  }
}

export async function skipReply() {
  const p = S().pending;
  if (!p) return;
  clearTimeout(replyTimer);
  logEv('bo_qua_xen', { xen_id: p.id });
  set({ pending: null });
  const s = seg();
  if (S().mode === 'moi' && p.kieu === 'tra_loi_sai_de_sua' && s) {
    // §9 R1: bạn học vừa nói sai — học viên bỏ qua thì trợ giảng vẫn chốt lại ý đúng, không để ý sai trôi qua
    const t = `${NAMES[p.ai]} nói chưa đúng đâu nhé: ${lastSentence(s)}`;
    addMsg('tro_giang', t);
    await say('tro_giang', t);
  }
  if (S().hold) releaseHold();
}

// ---------- câu kiểm tra sau đoạn (chỉ số học) ----------
export async function submitCheck(text: string) {
  const s = seg(), st = S();
  if (!s || !text.trim() || st.check.busy) return;
  set({ check: { ...st.check, busy: true }, lastActionAt: Date.now() });
  if (st.check.lan === 'dau') {
    const r = await api.check(s.code, text, 'kiem_tra');
    logEv('kiem_tra', { lan: 1, dung: r.dung, qua_ngan: r.qua_ngan, cach: r.cach, do_dai: text.split(/\s+/).length });
    if (!r.dung) markWrong(s.kc_code);
    // đúng mà quá ngắn → hỏi "vì sao" (chống đoán đúng mà không hiểu / trả lời một chữ)
    set({ check: { lan: r.dung && r.qua_ngan ? 'vi_sao' : 'xong', busy: false, res1: r } });
  } else if (st.check.lan === 'vi_sao') {
    const r = await api.check(s.code, text, 'giai_thich');
    logEv('giai_thich', { dung: r.dung, cach: r.cach });
    set({ check: { ...st.check, lan: 'xong', busy: false, res2: r } });
  }
}
export function skipCheck() {
  logEv('kiem_tra_bo_qua');
  set({ check: { lan: 'xong', busy: false, skipped: true } });
}
export function afterCheck() {
  set({ phase: 'playing' });
  goSegment(S().segIdx + 1);
}

// ---------- rời tab: bộ điều phối mới dừng lớp đợi ----------
export function onVisibility(hidden: boolean) {
  const st = S();
  set({ hidden });
  if (st.phase === 'welcome' || st.phase === 'done') return;
  logEv(hidden ? 'roi_tab' : 'quay_lai');
  if (st.mode !== 'moi' || st.phase !== 'playing') return;
  if (hidden && !st.hold) { stopLecture(); set({ hold: 'away' }); }
  if (!hidden && S().hold === 'away') {
    addMsg('tro_giang', 'Chào mừng bạn quay lại! Lớp đã dừng đợi bạn, mình học tiếp từ chỗ cũ nhé.');
    set({ lastActionAt: Date.now() });
    releaseHold();
  }
}

// ---------- phiên mới / chế độ ----------
export function newSession(mode: Mode) {
  stopLecture(); clearTimeout(replyTimer); flushLog();
  xenCount = 0;
  set({
    mode, phien: newPhien(), phase: 'welcome', segIdx: 0, sentIdx: 0, hold: null, caption: null,
    messages: [], pending: null, replyDeadline: 0, lastActionAt: Date.now(), typingAt: 0, draft: '',
    lastXenAt: 0, lastXenKieu: '', lastXenReplied: true, vuaSai: false,
    calling: false, lastDecideAt: 0, lastDecision: null, oldDone: [], check: { lan: 'dau', busy: false },
  });
}

export const silenceSeconds = () => Math.round((Date.now() - S().lastActionAt) / 1000);
export { directorState };
