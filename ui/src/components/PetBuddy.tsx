import { useEffect, useRef, useState } from 'react';
import { Robot } from './Avatar';
import { listen, micSupported } from '../voiceInput';
import { openAsk, send, useClass } from '../classroom';
import { stopSpeaking } from '../tts';

/** Thú cưng AI chạy ở đáy trang: bấm vào → nói câu hỏi → tự gửi → trợ giảng trả lời bằng giọng (bong bóng chữ trên đầu). */
export function PetBuddy() {
  const [state, setState] = useState<'idle' | 'nghe' | 'nghi'>('idle');
  const [heard, setHeard] = useState('');
  const [bubble, setBubble] = useState('');
  const stopRef = useRef<() => void>(() => {});
  const askedAt = useRef(0);
  const thinking = useClass((s) => s.thinking);
  const last = useClass((s) => s.messages[s.messages.length - 1]);

  // câu trả lời mới sau khi hỏi qua thú cưng → hiện trong bong bóng ~8 s
  useEffect(() => {
    if (!askedAt.current || !last || last.who === 'hoc_vien' || last.t < askedAt.current || last.flow) return;
    setState('idle'); setBubble(last.text.length > 160 ? last.text.slice(0, 157) + '…' : last.text);
    const t = setTimeout(() => setBubble(''), 8000);
    return () => clearTimeout(t);
  }, [last]);
  useEffect(() => { if (thinking && state === 'nghi') setBubble('Để mình nghĩ chút…'); }, [thinking, state]);
  // tới câu hỏi mà học viên chưa trả lời: thú cưng cũng nhắc (lời nhắc của các bạn hiện trong bong bóng)
  const phase = useClass((s) => s.phase);
  const pending = useClass((s) => s.pending);
  useEffect(() => {
    if (state !== 'idle' || !last || last.kieu !== 'live' || !(phase === 'check' || pending)) return;
    setBubble(last.text.length > 140 ? last.text.slice(0, 137) + '…' : last.text);
    const t = setTimeout(() => setBubble(''), 7000);
    return () => clearTimeout(t);
  }, [last, phase, pending, state]);

  const click = () => {
    if (useClass.getState().phase !== 'welcome' && useClass.getState().phase !== 'done') { openAsk(); return; } // trong giờ học: mở màn hình hỏi trực tiếp
    if (state === 'nghe') { stopRef.current(); return; }
    if (!micSupported()) { setBubble('Trình duyệt này chưa nghe được giọng nói. Thử Chrome nhé!'); return; }
    stopSpeaking(); setHeard(''); setBubble('Mình đang nghe nè…'); setState('nghe');
    let done = false;
    stopRef.current = listen((t, fin) => {
      setHeard(t);
      if (fin && t && !done) {
        done = true; askedAt.current = Date.now(); setState('nghi'); setBubble(`“${t}”`);
        void (useClass.getState().pending ? send(t) : send(t, { hoiTu: true }));
      }
    }, () => { if (!done) { setState('idle'); setBubble(''); } });
  };

  return (
    <div className={'pet-track' + (state !== 'idle' ? ' stop' : '')} aria-live="polite">
      <div className="pet">
        {(bubble || heard) && <div className="pet-bubble">{state === 'nghe' && heard ? heard : bubble}</div>}
        <button className={'pet-body ' + state} onClick={click} title="Bấm để hỏi bằng giọng nói" aria-label="Hỏi thú cưng AI bằng giọng nói">
          <Robot size={56} mood={state === 'nghe' ? 'talk' : state === 'nghi' ? 'think' : 'smile'} />
          {state === 'nghe' && <span className="pet-ring" />}
        </button>
      </div>
    </div>
  );
}
