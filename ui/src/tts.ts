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

/** Đọc một câu; resolve khi đọc xong hoặc khi bị huỷ (signal). Mỗi lúc chỉ một giọng: luôn cancel giọng trước. */
export function speak(who: Who, text: string, opts: { muted: boolean; speed: number; signal?: AbortSignal }): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; clearTimeout(timer); resolve(); } };
    const est = Math.max(1600, (text.length * 62) / opts.speed); // ước tính thời gian đọc
    let timer = window.setTimeout(finish, est + 2500); // canh giữ: giọng đọc treo vẫn chạy tiếp
    opts.signal?.addEventListener('abort', () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); finish(); });
    if (opts.muted || !vi || !('speechSynthesis' in window)) {
      clearTimeout(timer);
      timer = window.setTimeout(finish, est);
      return;
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = vi; u.lang = vi.lang;
    u.pitch = VOICE[who].pitch;
    u.rate = VOICE[who].rate * opts.speed;
    u.onend = finish; u.onerror = finish;
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
