import { useEffect, useRef, useState } from 'react';
import { IconSend, IconBook2 } from '@tabler/icons-react';
import { directorState, getHoSo, KIEU_LABEL, NAMES, noteTyping, ROLE, send, skipReply, useClass } from '../classroom';
import { Avatar } from './Avatar';
import { MicButton } from './MicButton';
import { Refs } from './ExplorePanel';
import { openTopic } from '../explore';
import { FlowMessage } from './MermaidView';
import EmailFlowButton from './EmailFlowButton';
import '../mermaid.css';

export function ChatPanel() {
  const [tab, setTab] = useState<'chat' | 'so'>('chat');
  return (
    <aside className="panel">
      <div className="panel-h" title="Bản thử ghi lại sự kiện học (không ghi tên) để đo chỉ số học."><b>Lớp học</b></div>
      <div className="tabs" role="tablist">
        <button role="tab" className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>Trao đổi</button>
        <button role="tab" className={tab === 'so' ? 'on' : ''} onClick={() => setTab('so')}>Sổ hiểu bài</button>
      </div>
      {tab === 'chat' ? <Chat /> : (
        <Notebook />
      )}
    </aside>
  );
}

function Chat() {
  const lesson = useClass((s) => s.lesson);
  const quote = useClass((s) => s.quote);
  const thinking = useClass((s) => s.thinking);
  const messages = useClass((s) => s.messages);
  const pending = useClass((s) => s.pending);
  const deadline = useClass((s) => s.replyDeadline);
  const draft = useClass((s) => s.draft);
  const mode = useClass((s) => s.mode);
  const showDirector = useClass((s) => s.showDirector);
  const phase = useClass((s) => s.phase);
  const box = useRef<HTMLDivElement>(null);
  const [, force] = useState(0);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }); }, [messages.length]);
  useEffect(() => { const t = setInterval(() => force((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const left = deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0;

  return (
    <>
      {showDirector && <DirectorView />}
      <div className="msgs" ref={box}>
        {phase === 'welcome' && messages.length === 0 && <div className="msgs-empty">Bấm phát để bắt đầu.</div>}
        {messages.map((m) => m.who === 'hoc_vien' ? (
          <div key={m.id} className="msg me">
            <div className="msg-name">Bạn</div>
            <div className="bubble">{m.text}</div>
          </div>
        ) : (
          <div key={m.id} className={'msg them who-' + m.who}>
            <Avatar who={m.who} size={24} />
            <div>
              <div className="msg-name" title={ROLE[m.who]}>{NAMES[m.who]}{m.kieu && m.kieu !== 'live' && m.kieu !== 'phan_ung' && <em className={'kieu k-' + m.kieu}>{KIEU_LABEL[m.kieu] ?? m.kieu}</em>}</div>
              {m.flow ? <div className="flow-wrap"><FlowMessage code={m.flow} title={m.text} />{lesson && <EmailFlowButton lesson={lesson} />}</div> : <div className={'bubble' + (m.note === 'chưa đúng' ? ' warn' : m.note === 'đúng' ? ' good' : '')}>{m.text}</div>}
              {(m.anh || m.links?.length) && <Refs links={m.links} anh={m.anh} />}
              {m.moRong && m.term && (
                <button className="xp-open" onClick={() => void openTopic(m.term!, m.doan ?? '')}><IconBook2 size={14} /> Mở trang tìm hiểu: {m.term}</button>
              )}
            </div>
          </div>
        ))}
        {thinking && (
          <div className="msg them typing"><Avatar who="tro_giang" size={24} /><div className="bubble"><span className="dots"><i /><i /><i /></span></div></div>
        )}
      </div>
      {pending && (mode === 'moi' || pending.kieu === 'hoi_kiem_tra') && (
        <div className="reply-hint">
          <span>Trả lời <b>{NAMES[pending.ai]}</b>{left ? ` · ${left}s` : ''}</span>
          <button className="link-btn" onClick={skipReply}>Bỏ qua</button>
        </div>
      )}
      {quote && (
        <div className="quote-chip"><span>“{quote}”</span><button type="button" aria-label="Bỏ trích dẫn" onClick={() => useClass.setState({ quote: '' })}>×</button></div>
      )}
      <form className="composer" onSubmit={(e) => {
        e.preventDefault();
        if (quote) { const q = quote; useClass.setState({ quote: '' }); send(`Về đoạn “${q}”: ${draft.trim() || 'giải thích giúp mình'}`, { hoiTu: true }); }
        else send(draft);
      }}>
        <MicButton />
        <input
          value={draft} onChange={(e) => noteTyping(e.target.value)}
          placeholder={quote ? 'Hỏi về đoạn đã trích…' : pending ? `Trả lời ${NAMES[pending.ai]}…` : 'Hỏi hoặc trao đổi… @ để gọi một bạn'}
        />
        <button type="submit" className="send" aria-label="Gửi" disabled={!draft.trim() && !quote}><IconSend size={16} /></button>
      </form>
          </>
  );
}

/** Cho người chạy buổi thử / giám khảo thấy bộ điều phối đang nhìn gì. Tắt khi cho học viên thật học. */
function DirectorView() {
  const mode = useClass((s) => s.mode);
  const calling = useClass((s) => s.calling);
  const d = useClass((s) => s.lastDecision);
  useClass((s) => s.lastActionAt);
  useClass((s) => s.hosoTick);
  const st = directorState();
  const hs = getHoSo();
  const yeu = Object.keys(hs.kc_sai);
  const ago = d ? Math.round((Date.now() - d.at) / 1000) : 0;
  return (
    <div className="dir">
      <div className="dir-h">Điều phối {mode === 'moi' ? 'mới' : 'cũ'} {calling && <span className="spin" />}</div>
      <div className="dir-sig">
        <span className={st.im_lang_giay >= 45 ? 'hot' : ''}>im lặng {st.im_lang_giay}s</span>
        <span className={st.roi_tab ? 'hot' : ''}>{st.roi_tab ? 'rời tab' : 'đang ở tab'}</span>
        <span className={st.dang_go ? 'hot' : ''}>{st.dang_go ? 'đang gõ' : 'không gõ'}</span>
        <span className={st.vua_sai ? 'hot' : ''}>{st.vua_sai ? 'vừa sai' : 'chưa sai'}</span>
        <span>xen trước {st.xen_truoc_giay >= 9999 ? '—' : st.xen_truoc_giay + 's'}</span>
      </div>
      <div className="dir-hs">
        {st.so_phien ?? 0} phiên · đáp {hs.xen_dap}/{hs.xen_thay}{yeu.length ? <> · sai: {yeu.map((k) => k.replace(/_/g, ' ')).join(', ')}</> : null}
      </div>
      {mode === 'moi' && d && (
        <div className="dir-d">
          <b>{d.xen ? `Xen · ${NAMES[d.ai as 'an'] ?? d.ai} · ${KIEU_LABEL[d.kieu] ?? d.kieu}` : 'Không xen'}</b>
          <span className="dir-cach">{d.cach}{d.ms ? ` · ${(d.ms / 1000).toFixed(1)}s` : ''} · {ago}s trước</span>
          <div>{d.ly_do}</div>
        </div>
      )}
    </div>
  );
}

/** Sổ hiểu bài: lời giải thích từng dòng slide của các bạn + câu trả lời của trợ giảng cho câu bạn hỏi, theo từng đoạn. */
function Notebook() {
  const messages = useClass((s) => s.messages);
  const lesson = useClass((s) => s.lesson);
  const notes = messages.filter((m) => m.so);
  if (!notes.length) return <div className="so-empty">Chưa có ghi chép. Lời giải thích của các bạn và câu trả lời cho câu bạn hỏi sẽ được ghi vào đây.</div>;
  const order: string[] = [];
  notes.forEach((m) => { const k = m.doan ?? ''; if (!order.includes(k)) order.push(k); });
  return (
    <div className="so-list">
      {order.map((k) => (
        <section key={k} className="so-sec">
          <h4>{lesson?.segments.find((x) => x.code === k)?.tieu_de ?? 'Bài học'}</h4>
          <ul>
            {notes.filter((m) => (m.doan ?? '') === k).map((m) => (
              <li key={m.id}>
                {m.hoi && <div className="so-q">Bạn hỏi: {m.hoi}</div>}
                <span className="so-who">{NAMES[m.who]}:</span> {m.text}
                {m.links?.length && m.term ? <button className="so-more" onClick={() => void openTopic(m.term!, m.doan ?? '')}><IconBook2 size={12} /> Tìm hiểu</button> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
