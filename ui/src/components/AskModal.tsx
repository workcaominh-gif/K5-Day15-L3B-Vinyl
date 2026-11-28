import { useEffect, useRef, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconMicrophone, IconThumbUp, IconSend } from '@tabler/icons-react';
import { askAct, askView, sentences, useClass } from '../classroom';
import { Robot } from './Avatar';
import { NoteMark, Words } from './Lecture';

const STAGE: Record<string, string> = {
  moi: 'Thầy đang nói…', nghe: 'Thầy đang nghe em…', nghi: 'Thầy đang nghĩ…', tra_loi: 'Thầy đang trả lời', hoi_hieu: 'Em hiểu chưa?', cho: 'Em hiểu rồi thì bấm xác nhận, hoặc hỏi tiếp nhé',
};

/** Slide thu nhỏ trong màn hình hỏi: thầy lật tới đoạn liên quan và tô sáng cụm đang giải thích; ghi chú 📝 hiện cạnh dòng. */
function SlideViewer() {
  const lesson = useClass((s) => s.lesson);
  const view = useClass((s) => s.ask1?.viewSeg ?? 0);
  const hl = useClass((s) => s.ask1?.hl ?? null);
  const dir = useRef(1);
  const prev = useRef(view);
  if (prev.current !== view) { dir.current = view > prev.current ? 1 : -1; prev.current = view; }
  const hlRef = useRef<HTMLLIElement | null>(null);
  useEffect(() => { hlRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }, [hl, view]);
  if (!lesson) return null;
  const s = lesson.segments[view];
  if (!s) return null;
  const sents = sentences(s);
  const on = (line: number) => (hl && hl.doan === s.code && hl.dong === line ? hl.to_sang : undefined);
  return (
    <div className="ask-viewer">
      <div className="av-nav">
        <button onClick={() => askView(-1)} disabled={view <= 0} aria-label="Slide trước"><IconChevronLeft size={18} /></button>
        <span>Slide {view + 1}/{lesson.segments.length}</span>
        <button onClick={() => askView(1)} disabled={view >= lesson.segments.length - 1} aria-label="Slide sau"><IconChevronRight size={18} /></button>
      </div>
      <div key={s.code} className={'ask-slide ' + (dir.current > 0 ? 'in-r' : 'in-l')}>
        <h2><Words text={s.tieu_de} hl={on(0)} /><NoteMark doan={s.code} line={0} /></h2>
        <ul className="sents">
          {sents.slice(1).map((t, i) => (
            <li key={i} ref={on(i + 1) ? hlRef : undefined} className="past"><Words text={t} hl={on(i + 1)} /><NoteMark doan={s.code} line={i + 1} /></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Màn hình hỏi trực tiếp (giơ tay): slide bên trái, thầy bên phải; lặp tới khi học viên xác nhận đã hiểu. */
export function AskModal() {
  const a = useClass((s) => s.ask1);
  const quote = useClass((s) => s.quote);
  const [txt, setTxt] = useState('');
  useEffect(() => { if (a && quote) { setTxt(`"${quote}" `); useClass.setState({ quote: '' }); } }, [a, quote]);
  if (!a) return null;
  const mood = a.stage === 'nghe' ? 'smile' : a.stage === 'nghi' ? 'think' : 'talk';
  return (
    <div className="ask-full" role="dialog" aria-modal="true" aria-label="Hỏi trực tiếp thầy">
      <div className="ask-split">
        <SlideViewer />
        <div className="ask-card">
          <div className={'ask-owl ' + a.stage}><Robot size={120} mood={mood} /></div>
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
    </div>
  );
}
