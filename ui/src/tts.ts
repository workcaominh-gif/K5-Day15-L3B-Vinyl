// Giọng đọc tạm bằng Web Speech API (vi-VN). Không có giọng tiếng Việt thì chạy theo thời gian đọc ước tính,
// phụ đề vẫn hiện — buổi thử vẫn chạy được trên máy không có giọng.

export type Who = 'tro_giang' | 'an' | 'binh' | 'chi' | 'khoa' | 'linh' | 'tu' | 'mai';
const VOICE: Record<Who, { pitch: number; rate: number }> = {
  tro_giang: { pitch: 1.0, rate: 1.0 },
  an: { pitch: 1.25, rate: 1.12 },
  binh: { pitch: 0.85, rate: 1.0 },
  chi: { pitch: 1.12, rate: 0.95 },
  khoa: { pitch: 0.95, rate: 1.05 },
  linh: { pitch: 1.2, rate: 1.0 },
  tu: { pitch: 0.8, rate: 1.1 },
  mai: { pitch: 1.3, rate: 1.08 },
};

let vi: SpeechSynthesisVoice | null = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices();
  vi = vs.find((v) => v.lang?.toLowerCase().startsWith('vi')) ?? null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

export const hasVietnameseVoice = () => !!vi;

// Giọng trợ giảng đọc trước bằng VieNeu-TTS (giọng Mai Anh): ui/public/media/tts/<băm>.mp3 (scripts/tts_vieneu.py).
// Băm FNV-1a 32 bit trên chuỗi đã gộp khoảng trắng — trùng với scripts/tts_vieneu.py.
export function ttsKey(t: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(t.replace(/\s+/g, ' ').trim())) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
let vieneu: Record<string, string> = {};
fetch('/media/tts/manifest.json').then((r) => (r.ok ? r.json() : {})).then((m) => { vieneu = m || {}; }).catch(() => {});
let audio: HTMLAudioElement | null = null;
const stopAudio = () => { if (audio) { audio.pause(); audio = null; } };

// ElevenLabs qua /api/tts (mọi giọng). Lỗi/không có khoá → rơi về VieNeu (trợ giảng) rồi Web Speech.
const urlCache = new Map<string, string>(); // who|text → object URL
const inflight = new Map<string, Promise<string | null>>();
let noKey = false; // 503 "chưa có khoá" → nhớ cả phiên, khỏi gọi lại
const ck = (who: Who, text: string) => who + '|' + text.replace(/\s+/g, ' ').trim();

async function fetchEleven(who: Who, text: string, signal?: AbortSignal): Promise<string | null> {
  if (noKey) return null;
  const key = ck(who, text);
  const hit = urlCache.get(key);
  if (hit) { urlCache.delete(key); urlCache.set(key, hit); return hit; }
  let p = inflight.get(key);
  if (!p) {
    p = (async () => {
      try {
        let tok = ''; try { tok = localStorage.getItem('vinyl-token') || ''; } catch { /* không có localStorage */ }
        const r = await fetch('/api/tts', { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-token': tok }, body: JSON.stringify({ who, text }) });
        if (r.status === 503) { noKey = true; return null; }
        if (!r.ok) return null;
        const u = URL.createObjectURL(await r.blob());
        urlCache.set(key, u);
        if (urlCache.size > 80) { const old = urlCache.keys().next().value as string; URL.revokeObjectURL(urlCache.get(old)!); urlCache.delete(old); }
        return u;
      } catch { return null; } finally { inflight.delete(key); }
    })();
    inflight.set(key, p);
  }
  if (!signal) return p;
  return Promise.race([p, new Promise<null>((res) => signal.addEventListener('abort', () => res(null), { once: true }))]);
}

/** Tải trước giọng ElevenLabs của một câu (gọi cho câu bài giảng kế tiếp). */
export function prefetchTTS(who: Who, text: string) { if (!noKey && text) void fetchEleven(who, text); }

/** Đọc một câu; resolve khi đọc xong hoặc khi bị huỷ (signal). Mỗi lúc chỉ một giọng: luôn cancel giọng trước. */
export function speak(who: Who, text: string, opts: { muted: boolean; speed: number; signal?: AbortSignal }): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; clearTimeout(timer); resolve(); } };
    const est = Math.max(1600, (text.length * 62) / opts.speed); // ước tính thời gian đọc
    let timer = window.setTimeout(finish, est + 2500 + (opts.muted || noKey ? 0 : 8000)); // canh giữ (chừa thời gian tải ElevenLabs)
    opts.signal?.addEventListener('abort', () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); stopAudio(); finish(); });

    const playFile = (src: string, fallback: () => void) => {
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      stopAudio();
      const a = new Audio(src);
      audio = a; a.playbackRate = opts.speed;
      let started = false;
      a.onended = finish;
      a.onerror = () => { if (!started && !done) fallback(); else finish(); };
      a.onloadedmetadata = () => { clearTimeout(timer); timer = window.setTimeout(finish, (a.duration * 1000) / opts.speed + 1500); };
      a.play().then(() => { started = true; }).catch(() => { if (!done) { clearTimeout(timer); timer = window.setTimeout(finish, est); } });
    };
    const webSpeech = () => {
      if (done) return;
      if (opts.muted || !vi || !('speechSynthesis' in window)) { clearTimeout(timer); timer = window.setTimeout(finish, est); return; }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = vi; u.lang = vi.lang;
      u.pitch = VOICE[who].pitch;
      u.rate = VOICE[who].rate * opts.speed;
      u.onend = finish; u.onerror = finish;
      speechSynthesis.speak(u);
    };
    const vieneuOrSpeech = () => {
      if (done) return;
      const k = who === 'tro_giang' && !opts.muted ? ttsKey(text) : '';
      if (k && vieneu[k]) playFile(`/media/tts/${k}.mp3`, webSpeech); else webSpeech();
    };

    if (opts.muted) { vieneuOrSpeech(); return; }
    fetchEleven(who, text, opts.signal).then((u) => {
      if (done) return;
      if (u) playFile(u, vieneuOrSpeech); else vieneuOrSpeech();
    });
  });
}

export function stopSpeaking() {
  stopAudio();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
