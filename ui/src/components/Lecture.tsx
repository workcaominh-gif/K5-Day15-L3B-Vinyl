import { useState } from 'react';
import {
  IconBadgeCc, IconChevronRight, IconPlayerPauseFilled, IconPlayerPlayFilled, IconPlayerTrackNextFilled,
  IconPlayerTrackPrevFilled, IconVolume, IconVolumeOff,
} from '@tabler/icons-react';
import {
  afterCheck, askAct, NAMES, togglePin, nextSeg, pause, play, prevSeg, send, sentences, skipCheck, submitCheck, useClass,
} from '../classroom';
import { hasVietnameseVoice } from '../tts';
import { Avatar, Robot } from './Avatar';
import { SummaryModal } from './SummaryModal';

/** Chữ trên slide: bấm một từ hoặc bôi đen nhiều từ → hiện thanh nhỏ "Trích dẫn" / "Hỏi là gì" (không tự gửi). */
let selectedAt = 0;
const QUOTABLE = '.slide, .check, .ask-slide';
const clean = (w: string) => w.replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').trim();
const showPop = (text: string, rect: DOMRect) => {
  const t = clean(text);
  if (t.length < 2 || t.length > 200) return;
  useClass.setState({ pop: { x: rect.left + rect.width / 2, y: rect.top, text: t } });
};
// bôi đen: nghe ở cả trang, để kéo chuột ra ngoài dòng / qua nhiều dòng vẫn bắt được
if (typeof document !== 'undefined') {
  document.addEventListener('mouseup', (e) => {
    if ((e.target as Element | null)?.closest?.('.quote-pop')) return;
    const sel = window.getSelection();
    const t = sel?.toString().trim() ?? '';
    const node = sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement;
    if (!t || !node?.closest(QUOTABLE) || !/\s/.test(t) || !sel || !sel.rangeCount) return;
    // nở vùng chọn ra trọn từ (tránh "ài Ngày 6 v")
    const r = sel.getRangeAt(0);
    const host = (n: Node) => (n instanceof Element ? n : n.parentElement)?.closest('.ask-word');
    const a = host(r.startContainer), b = host(r.endContainer);
    const all = [...(node.closest(QUOTABLE)?.querySelectorAll('.ask-word') ?? [])];
    const i = a ? all.indexOf(a) : -1, j = b ? all.indexOf(b) : -1;
    const full = i >= 0 && j >= i ? all.slice(i, j + 1).map((x) => x.textContent ?? '').join(' ') : t;
    selectedAt = Date.now(); showPop(full, r.getBoundingClientRect());
  });
  document.addEventListener('mousedown', (e) => { if (!(e.target as Element | null)?.closest?.('.quote-pop, .ask-word')) useClass.setState({ pop: null }); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') useClass.setState({ pop: null }); });
}

/** Thanh nổi cạnh chữ đã chọn: Trích dẫn (đưa vào ô chat để tự hỏi) · Hỏi "… là gì?". */
export function QuotePop() {
  const pop = useClass((s) => s.pop);
  if (!pop) return null;
  const done = () => { window.getSelection()?.removeAllRanges(); useClass.setState({ pop: null }); };
  return (
    <div className="quote-pop" style={{ left: pop.x, top: Math.max(8, pop.y - 46) }}>
      <button onClick={() => { useClass.setState({ quote: pop.text }); done(); setTimeout(() => (document.querySelector('.composer input') as HTMLInputElement | null)?.focus(), 0); }}>Trích dẫn</button>
      <span className="qp-sep" />
      <button onClick={() => { const t = pop.text; done(); if (useClass.getState().ask1) askAct({ k: 'text', t: `"${t}" là gì?` }); else void send(`"${t}" là gì?`, { hoiTu: true }); }}>Hỏi là gì</button>
    </div>
  );
}
/** Chữ bấm / bôi đen được. `hl`: cụm cần tô sáng (bút dạ vàng) — thầy chỉ cho học viên. */
export function Words({ text, hl }: { text: string; hl?: string }) {
  const at = hl ? text.indexOf(hl) : -1;
  if (hl && at >= 0) {
    return <>{at > 0 && <Words text={text.slice(0, at)} />}<mark className="hl"><Words text={hl} /></mark>{at + hl.length < text.length && <Words text={text.slice(at + hl.length)} />}</>;
  }
  return (
    <>
      {text.split(/(\s+)/).map((w, i) => (/^\s+$/.test(w) || !w ? w : (
        <span key={i} className="ask-word" title="Bấm để trích dẫn / hỏi"
          onClick={(e) => { if (Date.now() - selectedAt > 400 && !(window.getSelection()?.toString().trim().includes(' '))) showPop(w, (e.currentTarget as HTMLElement).getBoundingClientRect()); }}>{w}</span>
      )))}
    </>
  );
}

/** 📝 cạnh dòng slide đã có ghi chú hỏi đáp với thầy; rê chuột (hoặc chạm) để xem lại cuộc trò chuyện. */
export function NoteMark({ doan, line }: { doan: string; line: number }) {
  const all = useClass((s) => s.notes);
  const [open, setOpen] = useState(false);
  const notes = all.filter((n) => n.doan === doan && n.dong === line);
  if (!notes.length) return null;
  return (
    <span className="note-mark" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className="note-dot" aria-label="Xem ghi chú hỏi đáp" onClick={(e) => { e.stopPropagation(); setOpen(!open); }}>📝</button>
      {open && (
        <span className="note-card" onClick={(e) => e.stopPropagation()}>
          {notes.map((n) => (
            <span key={n.id} className="note-qa"><span className="note-q">Em hỏi: {n.q}</span><span className="note-a"><b>Thầy:</b> {n.a}</span></span>
          ))}
        </span>
      )}
    </span>
  );
}

/** Avatar nhỏ cạnh dòng slide; bấm để mở lại lời giải thích; "Hỏi tiếp" trích lời đó vào ô chat. */
function Pins({ line }: { line: number }) {
  const segCode = useClass((s) => s.lesson?.segments[s.segIdx]?.code);
  const pins = useClass((s) => s.pins).filter((p) => p.doan === segCode && p.line === line);
  if (!pins.length) return null;
  return (
    <span className="pins">
      {pins.map((p) => (
        <span key={p.id} className="pin">
          <button className="pin-dot" title={NAMES[p.ai]} onClick={(e) => { e.stopPropagation(); togglePin(p.id); }}><Avatar who={p.ai} size={22} /></button>
          {p.open && (
            <span className="pin-bubble" onClick={(e) => e.stopPropagation()}>
              <b>{NAMES[p.ai]}</b> {p.text}
              <span className="pin-actions">
                <button onClick={() => { useClass.setState({ quote: p.text }); togglePin(p.id); setTimeout(() => (document.querySelector('.composer input') as HTMLInputElement | null)?.focus(), 0); }}>Hỏi tiếp</button>
                <button onClick={() => togglePin(p.id)}>Đóng</button>
              </span>
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

export function Lecture() {
  const lesson = useClass((s) => s.lesson);
  const segIdx = useClass((s) => s.segIdx);
  const sentIdx = useClass((s) => s.sentIdx);
  const phase = useClass((s) => s.phase);
  const hold = useClass((s) => s.hold);
  const caption = useClass((s) => s.caption);
  const muted = useClass((s) => s.muted);
  const speed = useClass((s) => s.speed);
  const [cc, setCc] = useState(true);
  if (!lesson) return <section className="lecture"><div className="stage" /></section>;
  const segs = lesson.segments;
  const s = segs[segIdx];
  const sents = sentences(s);
  const total = segs.length;
  const progress = (segIdx + Math.min(1, sentIdx / sents.length)) / total;
  const playing = phase === 'playing';

  return (
    <section className="lecture">
      <div className="lec-head">
        <button className="btn-ghost" onClick={nextSeg} disabled={phase === 'welcome' || phase === 'done'}>
          Chuyển phần tiếp theo <IconChevronRight size={16} />
        </button>
      </div>

      <div className="stage">
        <button className="vol" onClick={() => useClass.setState({ muted: !muted })} aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}>
          {muted ? <IconVolumeOff size={16} /> : <IconVolume size={16} />}
        </button>

        {phase === 'welcome' && (
          <div className="welcome">
            <div className="welcome-card">
              <Robot size={150} />
              <div className="bubble-big">Chào bạn, mình là trợ giảng AI!<small>Mình đọc bài, các bạn học AI sẽ cùng học với bạn.</small></div>
            </div>
            <button className="play-big" onClick={play} aria-label="Bắt đầu"><IconPlayerPlayFilled size={34} /></button>
                        <div className="welcome-s">5 đoạn bài · mỗi đoạn có 1 câu kiểm tra · {hasVietnameseVoice() ? 'có giọng đọc' : 'máy này chưa có giọng tiếng Việt — đọc phụ đề'}</div>
          </div>
        )}

        {phase !== 'welcome' && phase !== 'done' && (
          <div className="slide">
            <h2><Words text={s.tieu_de} /><Pins line={0} /><NoteMark doan={s.code} line={0} /></h2>
            <ul className="sents">
              {sents.slice(1).map((t, i) => (
                <li key={i} className={i + 1 === sentIdx ? 'now' : i + 1 < sentIdx ? 'past' : ''}><Words text={t} /><Pins line={i + 1} /><NoteMark doan={s.code} line={i + 1} /></li>
              ))}
            </ul>
            {hold === 'xen' && <div className="hold-tag">Trợ giảng dừng đọc để nghe bạn học</div>}
            {hold === 'away' && <div className="hold-tag">Lớp đang dừng đợi bạn quay lại</div>}
          </div>
        )}

        {phase === 'check' && <CheckCard />}
        {phase === 'done' && <DoneCard />}

        {cc && caption && phase !== 'check' && (
          <div className={'caption who-' + caption.who}>
            <Avatar who={caption.who} size={20} /> <b>{NAMES[caption.who]}:</b> {caption.text}
          </div>
        )}

        {phase !== 'welcome' && (
          <div className="controls">
            <button onClick={prevSeg} aria-label="Đoạn trước"><IconPlayerTrackPrevFilled size={15} /></button>
            <button className="pp" onClick={playing ? pause : play} aria-label={playing ? 'Dừng' : 'Phát'} disabled={phase === 'check' || phase === 'done'}>
              {playing ? <IconPlayerPauseFilled size={15} /> : <IconPlayerPlayFilled size={15} />}
            </button>
            <button onClick={nextSeg} aria-label="Đoạn sau" disabled={phase === 'done'}><IconPlayerTrackNextFilled size={15} /></button>
            <span className="time">{segIdx + 1}/{total}</span>
            <div className="bar"><i style={{ width: `${progress * 100}%` }} /></div>
            <button className="speed" onClick={() => useClass.setState({ speed: speed >= 1.5 ? 1 : speed + 0.25 })}>{speed}×</button>
            <button onClick={() => setCc(!cc)} aria-label="Phụ đề" className={cc ? 'on' : ''}><IconBadgeCc size={17} /></button>
          </div>
        )}
      </div>
    </section>
  );
}

function CheckCard() {
  const s = useClass((st) => st.lesson!.segments[st.segIdx]);
  const check = useClass((st) => st.check);
  const [text, setText] = useState('');
  const submit = () => { submitCheck(text); setText(''); };
  const res = check.res2 ?? check.res1;
  return (
    <div className="check">
      <div className="check-k">Câu kiểm tra sau đoạn · không tính điểm</div>
      <div className="check-q"><Words text={s.cau_kiem_tra} /></div>
      {check.lan !== 'xong' && (
        <>
          {check.lan === 'vi_sao' && <div className="check-why">Đúng hướng rồi! Bạn giải thích ngắn <b>vì sao</b> nhé — một hai câu thôi.</div>}
          <textarea
            value={text} autoFocus rows={3} disabled={check.busy}
            placeholder={check.lan === 'vi_sao' ? 'Vì…' : 'Câu trả lời của bạn…'}
            onChange={(e) => { setText(e.target.value); useClass.setState({ lastActionAt: Date.now() }); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}
          />
          <div className="check-act">
            {check.lan === 'dau' && <button className="link-btn" onClick={skipCheck}>Bỏ qua câu này</button>}
            <button className="btn-teal" onClick={submit} disabled={check.busy || !text.trim()}>{check.busy ? 'Đang chấm…' : 'Gửi'}</button>
          </div>
        </>
      )}
      {check.lan === 'xong' && (
        <>
          {check.skipped ? <div className="check-res">Đã bỏ qua câu này.</div> : res && (
            <div className={'check-res ' + (res.dung ? 'ok' : 'no')}>
              <b>{res.dung ? 'Đúng' : 'Chưa đúng'}</b>{check.res2 && !check.res2.dung ? ' (phần giải thích chưa đủ)' : ''} · <Words text={check.res1?.phan_hoi ?? ''} />
              {check.res2 && <div className="check-res2"><Words text={check.res2.phan_hoi} /></div>}
            </div>
          )}
          <div className="check-act"><button className="btn-teal" onClick={afterCheck}>Đoạn tiếp <IconChevronRight size={15} /></button></div>
        </>
      )}
    </div>
  );
}

function DoneCard() {
  const [open, setOpen] = useState(true);
  return (
    <>
    <SummaryModal open={open} onClose={() => setOpen(false)} />
    <div className="check done">
      <Robot size={90} />
      <div className="check-q">Xong bài Ngày 6. Cảm ơn bạn đã học thử!</div>
      <p>Người chạy buổi thử: bấm <b>Kết quả buổi thử</b> để xem chỉ số, hoặc <b>Phiên mới</b> cho học viên tiếp theo.</p>
      <button className="btn-teal" onClick={() => setOpen(true)}>Tổng kết &amp; gửi email</button>
      <button className="btn-red" onClick={() => useClass.setState({ resultsOpen: true })}>Kết quả buổi thử</button>
    </div>
    </>
  );
}
