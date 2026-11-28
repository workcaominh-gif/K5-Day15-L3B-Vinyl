// Trạng thái + luồng của buổi học bản thử. Một học viên · đoạn bài Ngày 6 · bộ điều phối quyết định có cho bạn học
// AI xen không, ai, kiểu gì · câu kiểm tra sau đoạn. Mọi sự kiện được ghi để đo chỉ số học (metric thứ 4).
import { lessonFlow } from './flow';
import { create } from 'zustand';
import { api, getToken, type AskCtx, Locked, setOnLocked, type CheckResult, type Decision, type DirectorState, type Lesson, type RefImage, type RefLink, type Segment } from './api';
import { cameraState, onCameraEvent, snapshot, type CamEvent } from './camera';
import { roomSharingEnabled } from './components/CameraToggle';
import { listen } from './voiceInput';
import { speak, stopSpeaking, type Who, prefetchTTS } from './tts';

export type Mode = 'moi' | 'cu';
export type Speaker = Who | 'hoc_vien';
export type Msg = { flow?: string; id: string; who: Speaker; text: string; kieu?: string; note?: string; t: number; doan?: string; so?: boolean; hoi?: string;
  links?: RefLink[]; anh?: RefImage | null; moRong?: boolean; term?: string };
export type Note = { id: string; doan: string; dong: number; to_sang: string; q: string; a: string; at: number };
export type Phase = 'welcome' | 'playing' | 'paused' | 'check' | 'done';
type Pending = { id: string; ai: Who; kieu: string; doan: string; at: number };

export const NAMES: Record<Speaker, string> = { tro_giang: 'Trợ giảng AI', an: 'An', binh: 'Bình', chi: 'Chi', khoa: 'Khoa', linh: 'Linh', tu: 'Tú', mai: 'Mai', hoc_vien: 'Bạn' };
export const ROLE: Record<Speaker, string> = {
  tro_giang: 'trợ giảng', an: 'bạn học AI · giải thích bằng ví dụ', binh: 'bạn học AI', chi: 'bạn học AI · giải thích định nghĩa', hoc_vien: 'học viên',
  khoa: 'bạn học AI · giải thích tình huống thực tế', linh: 'bạn học AI', tu: 'bạn học AI', mai: 'bạn học AI · tóm gọn, so sánh',
};
export const KIEU_LABEL: Record<string, string> = {
  hoi_kiem_tra: 'hỏi kiểm tra', tra_loi_sai_de_sua: 'nói sai để bạn sửa', dua_keo_chu_y: 'kéo chú ý', tom_tat: 'tóm tắt',
};
const NEEDS_REPLY = new Set(['hoi_kiem_tra', 'tra_loi_sai_de_sua']);
const REPLY_WAIT_MS = 45000; // đủ chỗ cho bạn học nhắc dần (sau 5 s im lặng)
const NOTES_KEY = 'vinyl-notes';
function loadNotes(): Note[] { try { const v = JSON.parse(localStorage.getItem(NOTES_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
function saveNote(n: Omit<Note, 'id' | 'at'>) {
  const note: Note = { ...n, id: uid(), at: Date.now() };
  set((st) => ({ notes: [...st.notes, note] }));
  try { localStorage.setItem(NOTES_KEY, JSON.stringify(S().notes)); } catch { /* không lưu được thì thôi */ }
}
const DECIDE_EVERY_MS = 30000; // hỏi bộ điều phối 30 s một lần (trước 12 s) để tiết kiệm token

type State = {
  lesson: Lesson | null; error: string;
  mode: Mode; phien: string; showDirector: boolean; muted: boolean; speed: number;
  phase: Phase; segIdx: number; sentIdx: number; hold: null | 'xen' | 'away';
  caption: { who: Speaker; text: string } | null;
  messages: Msg[]; pending: Pending | null; replyDeadline: number;
  // tín hiệu học viên — đo thật trên trang
  lastActionAt: number; typingAt: number; draft: string; hidden: boolean;
  quote: string; pop: { x: number; y: number; text: string } | null; thinking: boolean;
  pins: { id: string; ai: Who; text: string; doan: string; line: number; open: boolean }[]; digestOpen: boolean;
  ask1: { stage: AskStage; heard: string; q: string; answer: string; viewSeg: number; hl: { doan: string; dong: number; to_sang: string } | null } | null;
  notes: Note[];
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
  mode: 'moi', phien: newPhien(), showDirector: false, muted: false, speed: 1,
  phase: 'welcome', segIdx: 0, sentIdx: 0, hold: null, caption: null,
  messages: [], pending: null, replyDeadline: 0,
  lastActionAt: Date.now(), typingAt: 0, draft: '', hidden: false, quote: '', pop: null, thinking: false, pins: [], digestOpen: false, ask1: null, notes: loadNotes(),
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
  const m: Msg = { id: uid(), who, text, t: Date.now(), doan: seg()?.code, ...extra };
  set((s) => ({ messages: [...s.messages, m], ...(who !== 'hoc_vien' ? { thinking: false } : {}) }));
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

const sleep = (ms: number, sig: AbortSignal) => new Promise<void>((r) => { const t = setTimeout(r, ms); sig.addEventListener('abort', () => { clearTimeout(t); r(); }); });
/** Chế độ Mới: trợ giảng đọc xong dòng k thì bạn học giải thích đúng dòng k (bong bóng cạnh dòng + chat), rồi mới đọc tiếp. */
async function explainLine(k: number, last: boolean, sig: AbortSignal) {
  if (S().mode !== 'moi' || k < 1) return;
  const key = S().phien + ':' + S().segIdx;
  if (slideKey !== key && !liveBusy) { slideKey = key; liveQ = []; void liveModel(); }
  for (let w = 0; w < 10 && liveBusy && !sig.aborted; w++) await sleep(150, sig); // chờ lời giải thích nhiều nhất ~1,5 s (chỉ dòng đầu)
  // dòng k và mọi dòng trước còn sót (lời tới muộn) → hiện luôn; so = 0 (so sánh) chỉ sau dòng cuối
  const take = (so: number) => { const hit = (x: { so?: number }) => (so === 0 ? x.so === 0 : x.so !== undefined && x.so >= 1 && x.so <= so); const xs = liveQ.filter(hit); liveQ = liveQ.filter((x) => !hit(x)); return xs; };
  // hiện song song, KHÔNG dừng giọng đọc chính: các lời của cùng một dòng cách nhau ~3 s
  [...take(k), ...(last ? take(0) : [])].forEach((x, n) => window.setTimeout(() => {
    if (sig.aborted || S().pending) return;
    liveSay(x.ai, x.loi, 'giai_thich_slide');
    pinOnSlide(x.ai, x.loi, x.so ?? 0);
  }, n * 3000));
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
    const pSay = say('tro_giang', sents[S().sentIdx]);
    if (sents[S().sentIdx + 1]) prefetchTTS('tro_giang', sents[S().sentIdx + 1]); // tải trước giọng câu sau (ElevenLabs)
    const ok = await pSay;
    if (!ok || ctl.signal.aborted) return;
    await explainLine(S().sentIdx, S().sentIdx === sents.length - 1, ctl.signal); // bạn học giải thích ngay dòng vừa đọc
    if (ctl.signal.aborted) return;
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
  if (i > 0) liveEvent('doan');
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
    if (st.lesson) addMsg('tro_giang', 'Sơ đồ buổi học hôm nay', { flow: lessonFlow(st.lesson) });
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
  liveEvent('pause');
}
export const nextSeg = () => { stopLecture(); goSegment(S().segIdx + 1); };
export const prevSeg = () => { stopLecture(); goSegment(S().segIdx - 1); };

export function noteTyping(draft: string) {
  act.typing = Date.now();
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
  if (!slideExplained()) return; // chưa giải thích xong slide → chưa hỏi
  if (Date.now() - st.lastDecideAt < DECIDE_EVERY_MS) return;
  if (!st.vuaSai && silenceSeconds() < 30) return; // dưới mọi ngưỡng xen (30 / 45 / 150 s) → không gọi mô hình
  const d = await askDirector();
  if (d?.xen && S().phase === 'playing' && !S().hold && !S().pending) await interject(d as never);
}

// ---------- học viên gửi tin trong khung Trao đổi ----------
/** Gửi tin trong khung chat; hiện "đang soạn…" tới khi có câu trả lời đầu tiên. */
export async function send(text: string, opts: { hoiTu?: boolean } = {}) {
  if (!text.trim()) return;
  set({ thinking: true });
  try { await sendInner(text, opts); } finally { set({ thinking: false }); }
}

async function sendInner(text: string, opts: { hoiTu?: boolean } = {}) {
  text = text.trim();
  if (!text) return;
  const st = S();
  set({ draft: '', lastActionAt: Date.now() });
  addMsg('hoc_vien', text);
  const p = st.pending;
  logEv('nhan', { do_dai: text.split(/\s+/).length, tra_loi_xen: p?.id ?? null, noi_dung: text.slice(0, 300) });

  if (p && !opts.hoiTu) { // bấm chữ để hỏi không tính là trả lời bạn học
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

  const mentioned = st.mode === 'moi' && MENTION_UI.test(norm(text));
  if (st.mode === 'moi' && st.phase === 'playing' && !mentioned && !opts.hoiTu) { // bấm chữ trên slide → hỏi thẳng trợ giảng
    const d = await askDirector(text);
    if (d?.xen && !S().pending && !S().hold) { await interject(d as never); return; }
    if (d?.cach === 'chan' && /ngoài phạm vi/.test(d.ly_do)) {
      addMsg('tro_giang', 'Câu này nằm ngoài phạm vi bài học nên mình không làm theo được nhé. Mình quay lại bài Ngày 6.');
      return;
    }
  }
  let holdLecture = false;
  try {
    const a = await api.ask(seg()?.code ?? '', text, st.mode === 'moi' ? buildCtx(text) : undefined);
    if (!a || a.error || typeof a.tra_loi !== 'string') throw new Error('ask lỗi');
    const moi = st.mode === 'moi';
    const nguoi: Speaker = moi && a.nguoi && a.nguoi !== 'tro_giang' && a.nguoi in NAMES ? (a.nguoi as Speaker) : 'tro_giang';
    const react = moi && nguoi === 'tro_giang' ? a.ban_hoc : null;
    logEv('hoi_dap', { co_trong_bai: a.co_trong_bai, cach: a.cach, do_dai: a.tra_loi.length, nguoi, phan_ung: react?.ai ?? null });
    addMsg(nguoi, a.tra_loi, {
      ...(a.co_trong_bai ? { so: true, hoi: text } : { note: 'ngoài bài' }),
      ...(a.links?.length ? { links: a.links } : {}), ...(a.anh ? { anh: a.anh } : {}),
      ...(a.mo_rong && a.term ? { moRong: true } : {}), ...(a.term ? { term: a.term } : {}),
    });
    // đang giảng: giữ bài, trợ giảng trả lời xong thì giảng tiếp (nếu không, say() sẽ cắt giọng bài giảng và dừng bài)
    holdLecture = S().phase === 'playing' && !S().hold && !S().pending;
    if (holdLecture) { lectureCtl?.abort(); set({ hold: 'xen' }); }
    await say(nguoi, a.tra_loi);
    if (react && !S().pending) {
      await new Promise((r) => setTimeout(r, 600 + Math.random() * 300));
      const ra = (react.ai in NAMES ? react.ai : 'binh') as Speaker;
      logEv('ban_phan_ung', { nguon: 'mo_hinh', ai: ra });
      addMsg(ra, react.loi, { kieu: 'phan_ung' });
      await say(ra, react.loi);
    }
  } catch {
    addMsg('tro_giang', 'Xin lỗi, mình chưa trả lời được câu này lúc này. Bạn thử hỏi lại sau một chút nhé.');
  } finally { if (holdLecture) releaseHold(); }
}

const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const MENTION_UI = /(^|[^\w@])@\s*(an|binh|chi)\b/;

/** Ngữ cảnh gửi kèm mỗi tin hỏi: trợ giảng biết đang ở đâu, câu kiểm tra nào. */
function buildCtx(_text: string): AskCtx {
  const st = S(), s = seg();
  const ctx: AskCtx = { phase: st.phase };
  if (s) {
    const ss = sentences(s);
    ctx.cau = ss[Math.min(st.sentIdx, ss.length - 1)];
    ctx.cau_stt = Math.min(st.sentIdx, ss.length - 1) + 1;
    ctx.cau_tong = ss.length;
    if (askingNow()) { ctx.check_mo = true; ctx.cau_kiem_tra = questionNow(); }
    else if (st.phase === 'check' && st.check.lan !== 'xong') { ctx.check_mo = true; ctx.cau_kiem_tra = s.cau_kiem_tra; }
    const r = st.check.res1;
    if (r && st.phase === 'check') ctx.lan_truoc = r.dung ? 'dung' : 'sai';
  }
  ctx.chat = st.messages.slice(-7, -1).map((m) => ({ ai: m.who, text: m.text.slice(0, 160) }));
  return ctx;
}

// ---------- phản ứng nhẹ của bạn học (mẫu, không gọi mô hình, không đòi trả lời) ----------
const REACT: Record<string, { ai: Who; loi: string }[]> = { dung: [], sai: [], doan: [] }; // tắt: bạn học chỉ giải thích, không khen / an ủi
let lastReactAi = '';
async function reactTemplate(kind: 'dung' | 'sai' | 'doan', speakIt = true) {
  const st = S();
  if (st.mode !== 'moi' || st.pending || st.phase === 'done' || st.phase === 'welcome') return;
  if (!REACT[kind].length) return;
  const pool = REACT[kind].filter((r) => r.ai !== lastReactAi);
  const r = (pool.length ? pool : REACT[kind])[Math.floor(Math.random() * (pool.length || REACT[kind].length))];
  lastReactAi = r.ai;
  logEv('ban_phan_ung', { nguon: 'mau', ai: r.ai, kieu: kind });
  await new Promise((x) => setTimeout(x, 700 + Math.random() * 200));
  if (S().mode !== 'moi' || S().pending) return;
  addMsg(r.ai, r.loi, { kieu: 'phan_ung' });
  if (speakIt && S().phase === 'check') { try { await say(r.ai, r.loi); } catch { /* im lặng */ } }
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
    if (!(r.dung && r.qua_ngan)) void reactTemplate(r.dung ? 'dung' : 'sai');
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
  if (S().phase !== 'done' && Math.random() < 0.5) void reactTemplate('doan', false);
}

// ---------- rời tab: bộ điều phối mới dừng lớp đợi ----------
export function onVisibility(hidden: boolean) {
  const st = S();
  set({ hidden });
  if (hidden) liveEvent('blur');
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

// ---------- lớp "trực tiếp": các bạn xem cùng bình luận theo thao tác của học viên (chỉ chữ, không giọng) ----------
const LIVE_ALL: Who[] = ['an', 'chi', 'khoa', 'mai'];
const LIVE_GAP_MS = 4000, LIVE_MODEL_EVERY_MS = 20000, LOOK_EVERY_MS = 60000;
const dripGap = () => 5000 + Math.random() * 2000; // bình luận nhỏ giọt mỗi 5–7 s
let curGap = dripGap(), lastLookAt = Date.now(), lastNudgeAt = 0, nudgeN = 0, nudgeKey = '';
const act = { x: 0, y: 0, moveAt: Date.now(), zone: 'ngoai', hover: '', hoverSince: 0, hoverDone: '', scrollAt: 0, typing: 0, idleDone: false };
let lastLiveAt = 0, lastModelAt = 0, liveBusy = false, lastLiveAi = '';
let slideKey = '', slideDone = '', ladderAsked = false;
/** Chế độ Mới: chỉ cho bạn học hỏi khi khung chat đã giải thích xong mọi dòng của slide hiện tại (học viên đủ thông tin để trả lời). */
export const slideExplained = () => S().mode !== 'moi' || slideDone === S().phien + ':' + S().segIdx;
let liveQ: { ai: Who; loi: string; idx?: number; so?: number }[] = [];
let lastLiveSent = -1;

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const short = (t: string, n = 80) => (t.length > n ? t.slice(0, n - 1).trim() + '…' : t);
const pickAi = (prefer?: Who[]) => { const pool = (prefer ?? LIVE_ALL).filter((a) => a !== lastLiveAi); return pick(pool.length ? pool : LIVE_ALL); };

function liveOk(gap = curGap) {
  const st = S();
  return st.mode === 'moi' && !st.pending && st.hold !== 'xen' && st.phase !== 'welcome' && st.phase !== 'done' && Date.now() - lastLiveAt >= gap;
}
/** Bong bóng trên slide cạnh dòng được giải thích (line: 1 = dòng đầu, 0 = tiêu đề / so sánh): mở ~6 s rồi thu lại thành avatar. */
function pinOnSlide(ai: Who, text: string, line: number) {
  const doan = seg()?.code ?? '', id = uid();
  set((s) => ({ pins: [...s.pins.map((p) => ({ ...p, open: false })), { id, ai, text, doan, line, open: true }] }));
  window.setTimeout(() => set((s) => ({ pins: s.pins.map((p) => (p.id === id ? { ...p, open: false } : p)) })), 6000);
}
export const togglePin = (id: string) => set((s) => ({ pins: s.pins.map((p) => ({ ...p, open: p.id === id ? !p.open : false })) }));

function liveSay(ai: Who, loi: string, nguon: string) {
  lastLiveAt = Date.now(); lastLiveAi = ai; curGap = dripGap();
  logEv('live', { nguon, ai });
  addMsg(ai, loi, { kieu: 'live', so: nguon === 'giai_thich_slide' }); // lời giải thích dòng slide → vào Sổ hiểu bài
}

type Line = { ai: Who; loi: string };
// Mẫu tức thì: không bịa kiến thức, chỉ dựng khung giải thích quanh câu đang giảng; lời giải thích thật đến từ mô hình.
const LIVE_T: Record<string, ((p: string) => Line | Line[])[]> = {
  hover: [],  // tắt: câu mẫu chung chung; lời giải thích cụ thể đến từ mô hình (/api/live)
  doan: [],  // tắt: câu mẫu chung chung; lời giải thích cụ thể đến từ mô hình (/api/live)
  cau: [],  // tắt: câu mẫu chung chung; lời giải thích cụ thể đến từ mô hình (/api/live)
  idle: [],  // tắt: bạn học chỉ giải thích từng dòng slide
  blur: [],  // tắt: bạn học chỉ giải thích từng dòng slide
  pause: [],  // tắt: bạn học chỉ giải thích từng dòng slide
  // nhắc làm câu kiểm tra (p = câu kiểm tra); tuyệt đối không có đáp án
  nudge: [
    (p) => ({ ai: 'chi', loi: `Mình hiểu câu hỏi là: "${short(p, 90)}" — bạn thấy phần giảng vừa rồi trả lời ý đó thế nào?` }),
    () => ({ ai: 'an', loi: 'Thử nhớ lại câu giảng gần cuối đoạn xem, ý đó dính tới câu hỏi lắm đó.' }),
        () => ({ ai: 'chi', loi: 'Gợi ý nhỏ: trong đoạn vừa giảng có đúng một câu nói thẳng về chuyện này. Câu nào nhỉ?' }),
  ],
  // camera (opt-in): trêu nhẹ theo nét mặt/ánh mắt
  look_away: [() => ({ ai: 'an', loi: 'Ơ, bạn đang nhìn đi đâu đó? Bài đang tới chỗ hay nè.' }), () => ({ ai: 'khoa', loi: 'Mình thấy bạn quay đi, chỗ này quan trọng đó, nhìn lại slide nhé.' })],
  smile: [() => ({ ai: 'an', loi: 'Thấy bạn cười rồi! Chắc chỗ này dễ hiểu ha.' }), () => ({ ai: 'mai', loi: 'Bạn cười tươi ghê, học vui là nhớ lâu đó.' })],
  yawn: [() => ({ ai: 'chi', loi: 'Mình thấy bạn ngáp, đứng dậy vươn vai 10 giây rồi học tiếp nhé.' }), () => ({ ai: 'khoa', loi: 'Ngáp rồi kìa, uống ngụm nước cho tỉnh nha.' })],
  frown: [() => ({ ai: 'chi', loi: 'Bạn nhíu mày, chỗ nào chưa rõ? Bôi đen chữ trên slide để hỏi mình nhé.' }), () => ({ ai: 'an', loi: 'Trông bạn đang suy nghĩ dữ lắm, cần mình giải thích lại không?' })],
  eyes_closed: [() => ({ ai: 'khoa', loi: 'Bạn nhắm mắt lâu quá, buồn ngủ rồi hả? Nghỉ một chút cũng được.' })],
  absent: [() => ({ ai: 'mai', loi: 'Không thấy bạn trước camera nữa, lớp chờ bạn nha.' })],
  present: [() => ({ ai: 'an', loi: 'Chào bạn, mình thấy bạn rồi nè! Học cùng nhau nhé.' })],
  look_back: [() => ({ ai: 'an', loi: 'A, bạn quay lại rồi! Mình học tiếp nhé.' })],
};
function sayTemplate(kind: string, p: string, gap: number) {
  if (!LIVE_T[kind]?.length || !liveOk(gap) || S().hold === 'xen') return false;
  const r = pick(LIVE_T[kind])(short(p, 50));
  const ls = Array.isArray(r) ? r : [r];
  liveSay(ls[0].ai, ls[0].loi, 'mau_' + kind);
  if (ls.length > 1) liveQ = ls.slice(1).concat(liveQ);
  return true;
}
export function liveEvent(kind: keyof typeof LIVE_T, p = '') { sayTemplate(kind, p, LIVE_GAP_MS); }

// sự kiện camera → phản ứng tức thì (camera.ts đã giới hạn tần suất; đây giới hạn thêm theo nhịp chung)
const CAM_KIND: Record<string, string> = { present: 'present', look_away: 'look_away', smile: 'smile', yawn: 'yawn', frown: 'frown', eyes_closed: 'eyes_closed', absent: 'absent', look_back: 'look_back' };
onCameraEvent((e: CamEvent) => { const k = CAM_KIND[e.type]; if (k) sayTemplate(k, '', LIVE_GAP_MS); });

// ---------- giơ tay để hỏi / giơ ngón cái khi đã hiểu (camera, cục bộ) ----------
let handBusy = false;
// ---------- giơ tay → màn hình hỏi trực tiếp (vòng lặp tới khi học viên xác nhận "em hiểu rồi") ----------
export type AskStage = 'moi' | 'nghe' | 'nghi' | 'tra_loi' | 'hoi_hieu' | 'cho';
type AskAct = { k: 'confirm' } | { k: 'again' } | { k: 'text'; t: string };
let actResolve: ((a: AskAct) => void) | null = null;
/** Nút trong màn hình hỏi: xác nhận hiểu / hỏi tiếp bằng giọng / gõ câu hỏi. */
let queuedAct: AskAct | null = null; // bấm lúc thầy đang nói → giữ lại, xử lý ngay khi thầy nói xong
export const askAct = (a: AskAct) => { const r = actResolve; actResolve = null; if (r) r(a); else queuedAct = a; if (a.k === 'confirm') stopSpeakingNow(); };
const waitAct = () => new Promise<AskAct>((r) => { if (queuedAct) { const q = queuedAct; queuedAct = null; r(q); } else actResolve = r; });
const setAsk = (p: Partial<NonNullable<ReturnType<typeof S>['ask1']>>) => set((st) => ({ ask1: { ...(st.ask1 ?? { stage: 'moi', heard: '', q: '', answer: '', viewSeg: st.segIdx, hl: null }), ...p } }));
/** ◀ ▶ trong màn hình hỏi: chỉ đổi slide trong cửa sổ, không đổi bài giảng. */
export const askView = (d: number) => set((st) => st.ask1 && st.lesson ? ({ ask1: { ...st.ask1, hl: null, viewSeg: Math.max(0, Math.min(st.lesson.segments.length - 1, st.ask1.viewSeg + d)) } }) : {});
const YES = /(hiểu rồi|hieu roi|^rồi|^roi|vâng|vang|dạ|^da\b|ok|okay|có ạ|co a|em hiểu|hiểu)/i;
const NO = /(chưa|chua|không|khong)/i;
let stopListen: () => void = () => {};
/** Nghe một câu (tối đa ms); nút bấm trong lúc nghe thắng. */
function listenOrAct(ms: number): Promise<{ t: string } | AskAct> {
  return new Promise((resolve) => {
    let got = '', settled = false;
    const done = (v: { t: string } | AskAct) => { if (settled) return; settled = true; clearTimeout(to); stopListen(); resolve(v); };
    const to = window.setTimeout(() => done({ t: got }), ms);
    waitAct().then((a) => done(a));
    stopListen = listen((t, fin) => { got = t; setAsk({ heard: t }); if (fin) done({ t }); }, () => done({ t: got }));
  });
}
async function teacher(text: string, stage: AskStage) { setAsk({ stage, answer: text }); if (queuedAct?.k === 'confirm') return; await say('tro_giang', text); }
const stopSpeakingNow = () => { voiceCtl?.abort(); };

async function raiseHandFlow() {
  const st = S();
  if (handBusy || st.phase === 'welcome' || st.phase === 'done') return;
  handBusy = true;
  logEv('gio_tay', { phase: st.phase, co_xen: !!st.pending });
  const ownHold = st.phase === 'playing' && !st.hold;
  if (ownHold) { stopLecture(); set({ hold: 'xen' }); } else voiceCtl?.abort();
  set({ ask1: { stage: 'moi', heard: '', q: '', answer: '', viewSeg: st.segIdx, hl: null } });
  queuedAct = null; actResolve = null;
  try {
    await teacher('Mời em, em muốn hỏi gì?', 'moi');
    let q = '', empty = 0;
    for (;;) {
      if ((queuedAct as AskAct | null)?.k === 'confirm') { queuedAct = null; break; }
      // 1) nghe câu hỏi (hoặc đợi nút / gõ chữ)
      if (!q) {
        setAsk({ stage: 'nghe', heard: '' });
        const r = await listenOrAct(12000);
        if ('k' in r) {
          if (r.k === 'confirm') break;
          if (r.k === 'text') q = r.t.trim();
          continue;
        }
        q = r.t.trim();
        if (!q) {
          empty += 1;
          if (empty >= 2) { setAsk({ stage: 'cho' }); const a = await waitAct(); if (a.k === 'confirm') break; if (a.k === 'text') q = a.t.trim(); empty = 0; continue; }
          await teacher('Em cứ nói câu hỏi nhé, thầy đang nghe.', 'moi');
          continue;
        }
      }
      // 2) trả lời
      setAsk({ stage: 'nghi', q, heard: q, answer: '' });
      addMsg('hoc_vien', q);
      let ans = 'Xin lỗi, thầy chưa trả lời được câu này. Em hỏi lại nhé.';
      let act: { doan: string; to_sang: string; dong: number } | null = null;
      try {
        const a = await api.ask(seg()?.code ?? '', q, buildCtx(q));
        if (a && typeof a.tra_loi === 'string') ans = a.tra_loi;
        const h = a?.hanh_dong;
        if (h && S().lesson?.segments.some((x) => x.code === h.doan)) act = h;
      } catch { /* giữ câu xin lỗi */ }
      if (act) {
        // thầy tự lật slide tới đoạn liên quan, tô sáng cụm đang giải thích, rồi ghi chú vào đúng dòng đó
        const segs = S().lesson!.segments, to = segs.findIndex((x) => x.code === act!.doan);
        if (to !== S().ask1?.viewSeg) {
          setAsk({ viewSeg: to, hl: null });
          await teacher(`Mình cùng xem lại slide “${segs[to].tieu_de}” nhé.`, 'tra_loi');
          if ((queuedAct as AskAct | null)?.k === 'confirm') { queuedAct = null; break; }
        }
        setAsk({ hl: { doan: act.doan, dong: act.dong, to_sang: act.to_sang } });
        saveNote({ doan: act.doan, dong: act.dong, to_sang: act.to_sang, q, a: ans });
      } else setAsk({ hl: null });
      addMsg('tro_giang', ans, { so: true, hoi: q, ...(act ? { doan: act.doan } : {}) });
      await teacher(ans, 'tra_loi');
      if ((queuedAct as AskAct | null)?.k === 'confirm') { queuedAct = null; break; }
      // 3) hỏi "em hiểu chưa?" — chỉ đóng khi học viên xác nhận
      q = '';
      for (;;) {
        await teacher('Em hiểu chưa?', 'hoi_hieu');
        const r = await listenOrAct(9000);
        if ('k' in r) {
          if (r.k === 'confirm') { q = '\u0000ok'; break; }
          if (r.k === 'text') { q = r.t.trim(); break; }
          break; // 'again' → hỏi câu mới
        }
        const t = r.t.trim();
        if (t && YES.test(t) && !NO.test(t)) { q = '\u0000ok'; break; }
        if (t && !NO.test(t.slice(0, 6))) { q = t; break; } // nói câu khác → coi là câu hỏi tiếp
        if (t) { await teacher('Không sao, em hỏi chỗ nào chưa rõ nhé.', 'moi'); break; }
        setAsk({ stage: 'cho' }); // im lặng → đợi nút / ngón cái
        const a = await waitAct();
        if (a.k === 'confirm') { q = '\u0000ok'; break; }
        if (a.k === 'text') { q = a.t.trim(); break; }
        break;
      }
      if (q === '\u0000ok') break;
    }
    await teacher('Tuyệt, mình học tiếp nhé!', 'tra_loi');
    logEv('hieu_roi', { tu: 'man_hinh_hoi' });
  } catch { /* bỏ qua */ }
  stopListen();
  set({ ask1: null, draft: '' });
  handBusy = false;
  if (ownHold && S().hold === 'xen' && !S().pending) releaseHold();
}
/** Mở màn hình hỏi trực tiếp không cần camera (nút / thú cưng). */
export const openAsk = () => { void raiseHandFlow(); };
async function thumbsUpFlow() {
  const st = S();
  if (st.ask1) { askAct({ k: 'confirm' }); return; } // đang ở màn hình hỏi: ngón cái = em hiểu rồi
  if (st.phase === 'welcome' || st.phase === 'done' || handBusy) return;
  logEv('hieu_roi', { phase: st.phase, co_xen: !!st.pending });
  const p = st.pending;
  if (p) {
    if (p.kieu === 'tra_loi_sai_de_sua') { await skipReply(); return; } // đừng gật đầu theo ý sai
    clearTimeout(replyTimer);
    set({ pending: null, lastXenReplied: true });
    const t = 'Tuyệt, bạn hiểu rồi thì mình đi tiếp nhé!';
    addMsg('tro_giang', t); await say('tro_giang', t);
    if (S().hold) releaseHold();
    return;
  }
  if (st.phase === 'check' && st.check.lan !== 'xong') {
    const t = 'Bạn hiểu rồi thì thử trả lời câu này bằng lời của mình nhé!';
    addMsg('tro_giang', t); await say('tro_giang', t);
    return;
  }
  const title = seg()?.tieu_de ?? 'đoạn này';
  addMsg('an', 'Bạn ra dấu hiểu rồi 👍 — mình ghi vào Sổ hiểu bài nhé.', { kieu: 'phan_ung' });
  addMsg('hoc_vien', `Đã hiểu: ${title} 👍`, { so: true });
}
onCameraEvent((e: CamEvent) => {
  if (e.type === 'raise_hand') void raiseHandFlow();
  else if (e.type === 'thumbs_up') void thumbsUpFlow();
  else if (e.type === 'peace') { // dấu chữ V → chuyển slide tiếp theo
    const st = S();
    if (st.phase !== 'welcome' && st.phase !== 'done' && !st.pending) { logEv('chu_v', {}); nextSeg(); }
  }
});

function cameraSummary() {
  const c = cameraState();
  if (!c.on) return '';
  const bits = [c.present ? (c.gaze === 'man_hinh' ? 'nhìn màn hình' : 'đang nhìn ' + c.gaze) : 'không thấy người'];
  if (c.smiling) bits.push('đang cười'); if (c.yawning) bits.push('đang ngáp');
  return bits.join(', ');
}

export function trackMouse(e: MouseEvent) {
  const t = e.target as HTMLElement | null;
  if (!t || !t.closest) return;
  act.x = e.clientX; act.y = e.clientY; act.moveAt = Date.now(); act.idleDone = false;
  act.zone = t.closest('.panel') ? 'khung chat' : t.closest('.check') ? 'câu kiểm tra' : t.closest('.sents') ? 'lời giảng' : t.closest('.stage') ? 'bài giảng' : 'ngoài';
  const el = t.closest('li,p,.check-q,h1,h2') as HTMLElement | null;
  const txt = el && act.zone !== 'khung chat' ? (el.textContent || '').trim().replace(/\s+/g, ' ') : '';
  const h = txt.length > 8 && txt.length < 400 ? short(txt) : '';
  if (h !== act.hover) { act.hover = h; act.hoverSince = Date.now(); }
}
export function trackScroll() { act.scrollAt = Date.now(); }

function activitySummary() {
  const now = Date.now(), bits: string[] = [];
  bits.push(`chuột ở ${act.zone}, đứng yên ${Math.round((now - act.moveAt) / 1000)}s`);
  if (now - act.scrollAt < 5000) bits.push('đang cuộn');
  if (now - act.typing < 4000) bits.push('đang gõ');
  bits.push(S().phase === 'paused' ? 'đang tạm dừng' : S().phase === 'check' ? 'đang ở câu kiểm tra' : 'đang nghe giảng');
  return bits.join('; ');
}

const askingNow = () => { const st = S(); return !!st.pending && NEEDS_REPLY.has(st.pending.kieu) && st.replyDeadline > 0; };
const nudging = () => { const st = S(); return st.mode === 'moi' && ((st.phase === 'check' && st.check.lan === 'dau' && !st.check.busy) || askingNow()); };
/** Câu đang chờ học viên trả lời: câu bạn học vừa hỏi (đang chờ đáp) hoặc câu kiểm tra cuối đoạn. */
function questionNow(): string {
  const st = S(), p = st.pending;
  if (p && askingNow()) {
    const m = [...st.messages].reverse().find((x) => x.who === p.ai);
    const q = m?.text ?? '';
    return p.kieu === 'tra_loi_sai_de_sua' ? `${NAMES[p.ai]} vừa nói: "${q}" — câu này đúng hay sai, sửa lại thế nào?` : q;
  }
  return seg()?.cau_kiem_tra ?? '';
}

async function liveModel() {
  const st = S(), s = seg();
  if (!s || liveBusy) return;
  liveBusy = true; lastModelAt = Date.now();
  const ph = st.phase, nud = nudging(), sent0 = st.sentIdx;
  try {
    const c = buildCtx('');
    const ss = sentences(s), i = Math.min(S().sentIdx, ss.length - 1);
    const da_noi = S().messages.slice(-10).map((m) => ({ ai: m.who, text: m.text.slice(0, 160) }));
    lastLiveSent = S().sentIdx;
    const r = await api.live(s.code, { ...c, re_chuot: act.hover, hoat_dong: activitySummary(), camera: cameraSummary() || undefined,
      cau_tiep: ss.slice(i + 1, i + 3), da_giang: ss.slice(Math.max(0, i - 6), i), da_noi,
      dong_slide: ss.slice(1) });
    const lines = (r.dong || []).filter((x) => LIVE_ALL.includes(x.ai as Who) && x.loi).slice(0, 5);
    // bỏ kết quả cũ nếu phiên đổi, hoặc đã rời giai đoạn lúc gọi / học viên đã nộp bài
    if (S().phien === st.phien && S().phase === ph && (!nud || nudging()) && lines.length) {
      liveQ = (nud ? [] : liveQ).concat(lines.map((x) => ({ ai: x.ai as Who, loi: x.loi, idx: nud ? undefined : sent0, so: typeof x.so === 'number' ? x.so : x.so === 'so_sanh' ? 0 : undefined }))).slice(-8);
      logEv('live_lo', { n: lines.length, nhac: nud });
    }
  } catch { /* không có bình luận mô hình thì vẫn còn mẫu */ }
  finally { liveBusy = false; }
}

async function liveLook() {
  const s = seg();
  if (!s || !roomSharingEnabled() || !cameraState().on) return;
  const img = snapshot(); // chỉ gửi khi người học đã đồng ý chia sẻ phòng; không log ảnh
  if (!img) return;
  const phien = S().phien;
  try {
    const c = buildCtx('');
    const r = await api.look(img, { tieu_de: s.tieu_de, cau: c.cau });
    const lines = (r.comments || []).filter((x) => LIVE_ALL.includes(x.ai as Who) && x.loi).slice(0, 3);
    if (S().phien === phien && lines.length) { liveQ = liveQ.concat(lines.map((x) => ({ ai: x.ai as Who, loi: x.loi }))).slice(-8); logEv('live_phong', { n: lines.length }); }
  } catch { /* ảnh lỗi thì bỏ qua */ }
}

/** Gọi mỗi giây từ App. */
export function liveTick() {
  const st = S(), now = Date.now();
  if (st.mode !== 'moi' || st.phase === 'welcome' || st.phase === 'done' || st.hidden) return;
  if (cameraState().on && roomSharingEnabled() && now - lastLookAt > LOOK_EVERY_MS) { lastLookAt = now; void liveLook(); } // bình luận khung cảnh (khi đã đồng ý)
  if ((st.hold === 'xen' || st.pending) && !nudging()) return;

  // Câu kiểm tra đang mở / bạn học đang chờ đáp: chuyển sang nhắc làm bài, dừng ngay khi học viên nộp.
  const key = st.phien + ':' + st.segIdx;
  if (nudging()) {
    const nk = key + ':' + (askingNow() ? st.pending!.id : 'check');
    if (nudgeKey !== nk) { nudgeKey = nk; nudgeN = 0; lastNudgeAt = now; liveQ = []; lastModelAt = 0; ladderAsked = false; }
    if (!liveBusy && !ladderAsked) { ladderAsked = true; void liveModel(); } // thang gợi ý: gọi MỘT lần cho mỗi câu hỏi, không gọi lặp
    const typing = !!st.draft.trim() && now - st.typingAt < 4000;
    const gap = nudgeN === 0 ? 2000 : nudgeN < 6 ? 12000 + Math.random() * 3000 : 30000; // im 2 s thì bắt đầu nhắc
    if (!typing && now - Math.max(lastNudgeAt, st.lastActionAt) >= gap && liveOk(LIVE_GAP_MS)) {
      lastNudgeAt = now; nudgeN++;
      if (liveQ.length) { const x = liveQ.shift()!; liveSay(x.ai, x.loi, 'nhac_mo_hinh'); }
      else if (!liveBusy && nudgeN === 1) sayTemplate('nudge', questionNow(), LIVE_GAP_MS); // mô hình lỗi: một câu nhắc mẫu, rồi thôi
    }
    return;
  }
  if (nudgeKey.startsWith(key + ':') && st.phase === 'check') { liveQ = []; return; } // đã nộp: im lặng
  if (st.hold === 'xen' || st.pending) return;

  // Đang giảng: mỗi slide gọi mô hình MỘT lần → các bạn giải thích lần lượt từng dòng slide theo thứ tự, rồi một bạn so sánh.
  if (st.phase === 'playing' && slideKey !== key && !liveBusy) { slideKey = key; liveQ = []; void liveModel(); return; }
  const loose = liveQ.findIndex((x) => x.so === undefined); // lời không gắn dòng nào: nhỏ giọt như cũ (lời gắn dòng do bài giảng đọc tới đâu hiện tới đó)
  if (loose >= 0 && liveOk(10000)) { const [x] = liveQ.splice(loose, 1); liveSay(x.ai, x.loi, 'giai_thich_slide'); return; }
  if (!liveQ.length && !liveBusy && slideKey === key) slideDone = key;
}

export const silenceSeconds = () => Math.round((Date.now() - S().lastActionAt) / 1000);
export { directorState };
