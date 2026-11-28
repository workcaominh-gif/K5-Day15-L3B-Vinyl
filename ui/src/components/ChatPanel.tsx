import { useEffect, useRef, useState } from 'react';
import { IconMessageCircle, IconMicrophone, IconNotebook, IconSend } from '@tabler/icons-react';
import { directorState, getHoSo, KIEU_LABEL, NAMES, noteTyping, ROLE, send, skipReply, useClass } from '../classroom';
import { Avatar } from './Avatar';

export function ChatPanel() {
  const [tab, setTab] = useState<'chat' | 'so'>('chat');
  return (
    <aside className="panel">
      <div className="panel-h">
        <div><b>Tương tác lớp học</b><small>Trao đổi với trợ giảng và các bạn học AI</small></div>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}><IconMessageCircle size={15} /> Trao đổi</button>
        <button role="tab" className={tab === 'so' ? 'on' : ''} onClick={() => setTab('so')}><IconNotebook size={15} /> Sổ hiểu bài</button>
      </div>
      {tab === 'chat' ? <Chat /> : (
        <div className="so-empty">Sổ hiểu bài giữ nguyên như trang gốc — nằm ngoài lát cắt của bản thử này.</div>
      )}
    </aside>
  );
}

function Chat() {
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
        {phase === 'welcome' && messages.length === 0 && <div className="msgs-empty">Bấm nút phát ở bài giảng để bắt đầu, hoặc hỏi trợ giảng ngay ở ô dưới. Lời của trợ giảng và các bạn học AI sẽ hiện ở đây.</div>}
        {messages.map((m) => m.who === 'hoc_vien' ? (
          <div key={m.id} className="msg me">
            <div className="msg-name">Bạn</div>
            <div className="bubble">{m.text}</div>
          </div>
        ) : (
          <div key={m.id} className={'msg them who-' + m.who}>
            <Avatar who={m.who} size={30} />
            <div>
              <div className="msg-name">{NAMES[m.who]} <span>{ROLE[m.who]}</span>{m.kieu && <em className={'kieu k-' + m.kieu}>{KIEU_LABEL[m.kieu] ?? m.kieu}</em>}</div>
              <div className={'bubble' + (m.note === 'chưa đúng' ? ' warn' : m.note === 'đúng' ? ' good' : '')}>{m.text}</div>
            </div>
          </div>
        ))}
      </div>
      {pending && (mode === 'moi' || pending.kieu === 'hoi_kiem_tra') && (
        <div className="reply-hint">
          <span>Trả lời <b>{NAMES[pending.ai]}</b> ngay trong ô bên dưới{left ? ` · lớp đợi bạn ${left}s` : ''}</span>
          <button className="link-btn" onClick={skipReply}>Bỏ qua</button>
        </div>
      )}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
        <button type="button" className="icon-btn" aria-label="Nhập bằng giọng nói" title="Chưa bật trong bản thử"><IconMicrophone size={17} /></button>
        <input
          value={draft} onChange={(e) => noteTyping(e.target.value)}
          placeholder={pending ? `Trả lời ${NAMES[pending.ai]}…` : 'Hỏi hoặc trao đổi… gõ @ để hỏi riêng một bạn'}
        />
        <button type="submit" className="send" aria-label="Gửi" disabled={!draft.trim()}><IconSend size={16} /></button>
      </form>
      <div className="panel-foot">Bản thử ghi lại sự kiện học (không ghi tên) để đo chỉ số học.</div>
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
      <div className="dir-h">Bộ điều phối {mode === 'moi' ? 'mới' : 'cũ'} đang thấy {calling && <span className="spin" />}</div>
      <div className="dir-sig">
        <span className={st.im_lang_giay >= 45 ? 'hot' : ''}>im lặng {st.im_lang_giay}s</span>
        <span className={st.roi_tab ? 'hot' : ''}>{st.roi_tab ? 'rời tab' : 'đang ở tab'}</span>
        <span className={st.dang_go ? 'hot' : ''}>{st.dang_go ? 'đang gõ' : 'không gõ'}</span>
        <span className={st.vua_sai ? 'hot' : ''}>{st.vua_sai ? 'vừa sai' : 'chưa sai'}</span>
        <span>xen trước {st.xen_truoc_giay >= 9999 ? '—' : st.xen_truoc_giay + 's'}</span>
      </div>
      <div className="dir-hs">
        Lịch sử (trong trình duyệt này): {st.so_phien ?? 0} phiên trước · đáp bạn học {hs.xen_dap}/{hs.xen_thay}
        {yeu.length ? <> · ý hay sai: {yeu.map((k) => k.replace(/_/g, ' ')).join(', ')}</> : null}
      </div>
      {mode === 'moi' && d && (
        <div className="dir-d">
          <b>{d.xen ? `Xen · ${NAMES[d.ai as 'an'] ?? d.ai} · ${KIEU_LABEL[d.kieu] ?? d.kieu}` : 'Không xen'}</b>
          <span className="dir-cach">{d.cach}{d.ms ? ` · ${(d.ms / 1000).toFixed(1)}s` : ''} · {ago}s trước</span>
          <div>{d.ly_do}</div>
        </div>
      )}
      {mode === 'cu' && <div className="dir-d">Không nhìn học viên: đoạn không thụ động → xen giữa đoạn, giống nhau cho mọi người.</div>}
    </div>
  );
}
