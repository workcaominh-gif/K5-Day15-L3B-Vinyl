// Hỏi bằng giọng nói: Web Speech Recognition (vi-VN) của trình duyệt → nói xong tự gửi; trợ giảng trả lời bằng giọng (speak()).
type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: any) => void) | null; onend: (() => void) | null; onerror: ((e: any) => void) | null };

export const micSupported = () => typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

let cur: Rec | null = null;
/** Bắt đầu nghe; onText(partial, final) gọi liên tục; trả hàm dừng. */
export function listen(onText: (t: string, final: boolean) => void, onEnd: () => void): () => void {
  const C = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!C) { onEnd(); return () => {}; }
  cur?.abort();
  const r: Rec = new C();
  r.lang = 'vi-VN'; r.interimResults = true; r.continuous = false;
  r.onresult = (e: any) => {
    let t = '', fin = false;
    for (let i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) fin = true; }
    onText(t.trim(), fin);
  };
  r.onerror = () => onEnd();
  r.onend = () => { cur = null; onEnd(); };
  cur = r;
  try { r.start(); } catch { onEnd(); }
  return () => r.stop();
}
