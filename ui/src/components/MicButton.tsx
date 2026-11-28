import { useRef, useState } from 'react';
import { IconMicrophone, IconPlayerStopFilled } from '@tabler/icons-react';
import { listen, micSupported } from '../voiceInput';
import { noteTyping, send, useClass } from '../classroom';
import { stopSpeaking } from '../tts';

/** Bấm để hỏi bằng giọng nói: nói xong tự gửi, trợ giảng trả lời bằng giọng. */
export function MicButton() {
  const [on, setOn] = useState(false);
  const stopRef = useRef<() => void>(() => {});
  const sentRef = useRef(false);
  if (!micSupported()) return null;
  const start = () => {
    stopSpeaking(); // đang đọc thì im để nghe
    sentRef.current = false; setOn(true);
    stopRef.current = listen((t, fin) => {
      noteTyping(t);
      if (fin && t && !sentRef.current) { sentRef.current = true; noteTyping(''); // đang có bạn hỏi → tính là trả lời bạn
        void (useClass.getState().pending ? send(t) : send(t, { hoiTu: true }));
      }
    }, () => setOn(false));
  };
  return (
    <button type="button" className={'icon-btn mic' + (on ? ' on' : '')} aria-label={on ? 'Dừng nghe' : 'Hỏi bằng giọng nói'}
      title={on ? 'Đang nghe… bấm để dừng' : 'Bấm và nói câu hỏi'} onClick={() => (on ? stopRef.current() : start())}>
      {on ? <IconPlayerStopFilled size={16} /> : <IconMicrophone size={17} />}
    </button>
  );
}
