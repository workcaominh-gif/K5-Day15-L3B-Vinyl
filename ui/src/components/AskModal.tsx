import { useState } from 'react';
import { IconMicrophone, IconThumbUp, IconSend } from '@tabler/icons-react';
import { askAct, useClass } from '../classroom';
import { Robot } from './Avatar';

const STAGE: Record<string, string> = {
  moi: 'Thầy đang nói…', nghe: 'Thầy đang nghe em…', nghi: 'Thầy đang nghĩ…', tra_loi: 'Thầy đang trả lời', hoi_hieu: 'Em hiểu chưa?', cho: 'Em hiểu rồi thì bấm xác nhận, hoặc hỏi tiếp nhé',
};

/** Màn hình hỏi trực tiếp (giơ tay): thầy nói chuyện thẳng với học viên, lặp tới khi học viên xác nhận đã hiểu. */
export function AskModal() {
  const a = useClass((s) => s.ask1);
  const [txt, setTxt] = useState('');
  if (!a) return null;
  const mood = a.stage === 'nghe' ? 'smile' : a.stage === 'nghi' ? 'think' : 'talk';
  return (
    <div className="ask-full" role="dialog" aria-modal="true" aria-label="Hỏi trực tiếp thầy">
      <div className="ask-card">
        <div className={'ask-owl ' + a.stage}><Robot size={150} mood={mood} /></div>
        <div className="ask-stage">{STAGE[a.stage]}</div>
        {a.q && a.stage !== 'nghe' && <div className="ask-q">Em hỏi: “{a.q}”</div>}
        {a.stage === 'nghe' ? (
          <div className="ask-heard">{a.heard || '…'}<span className="ask-mic"><IconMicrophone size={22} /></span></div>
        ) : a.stage === 'nghi' ? (
          <div className="ask-answer"><span className="dots"><i /><i /><i /></span></div>
        ) : (
          <div className="ask-answer">{a.answer}</div>
        )}
        <div className="ask-actions">
          <button className="ask-yes" onClick={() => askAct({ k: 'confirm' })}><IconThumbUp size={18} /> Em hiểu rồi</button>
          <button onClick={() => askAct({ k: 'again' })}><IconMicrophone size={18} /> Hỏi tiếp bằng giọng</button>
        </div>
        <form className="ask-type" onSubmit={(e) => { e.preventDefault(); if (txt.trim()) { askAct({ k: 'text', t: txt.trim() }); setTxt(''); } }}>
          <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="…hoặc gõ câu hỏi" />
          <button type="submit" aria-label="Gửi"><IconSend size={16} /></button>
        </form>
        <div className="ask-hint">Giơ ngón cái 👍 hoặc nói “em hiểu rồi” để quay lại bài.</div>
      </div>
    </div>
  );
}
