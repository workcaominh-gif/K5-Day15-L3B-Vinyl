import { useEffect, useRef, useState } from 'react';
import { IconBook2, IconExternalLink, IconRefresh, IconSend, IconX } from '@tabler/icons-react';
import type { RefImage, RefLink } from '../api';
import { askFollow, closePanel, closeTopic, openTopic, retryTopic, useExplore, type Topic } from '../explore';

export const domainOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

/** Ảnh nhỏ (Wikipedia) + dòng chip "Nguồn" — dùng cả trong bong bóng chat lẫn trang tìm hiểu. */
export function Refs({ links, anh, big }: { links?: RefLink[]; anh?: RefImage | null; big?: boolean }) {
  const [bad, setBad] = useState(false);
  const ok = (u: string) => u.startsWith('https://');
  return (
    <>
      {anh && !bad && ok(anh.url) && (
        <figure className={'ref-img' + (big ? ' big' : '')}>
          <img src={anh.url} alt={anh.tieu_de} loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} />
          <figcaption>Ảnh: <a href={ok(anh.nguon) ? anh.nguon : undefined} target="_blank" rel="noopener noreferrer">Wikipedia</a></figcaption>
        </figure>
      )}
      {!!links?.length && (
        <div className="ref-src"><span>Nguồn</span>
          {links.filter((l) => ok(l.url)).map((l) => (
            <a key={l.url} className="ref-chip" href={l.url} target="_blank" rel="noopener noreferrer" title={l.title}>{domainOf(l.url)}<IconExternalLink size={11} /></a>
          ))}
        </div>
      )}
    </>
  );
}

export function ExplorePanel() {
  const { open, active, topics } = useExplore();
  const t = topics.find((x) => x.id === active);
  if (!open || !t) return null;
  return (
    <aside className="xp" role="complementary" aria-label="Tìm hiểu thêm">
      <div className="xp-h">
        <IconBook2 size={17} /><b>Tìm hiểu thêm</b>
        <button className="icon-btn" aria-label="Đóng" onClick={closePanel}><IconX size={17} /></button>
      </div>
      <div className="xp-tabs" role="tablist">
        {topics.map((x) => (
          <span key={x.id} className={'xp-tab' + (x.id === active ? ' on' : '')}>
            <button role="tab" aria-selected={x.id === active} onClick={() => void openTopic(x.term, x.doan)}>{x.term}</button>
            <button className="xp-x" aria-label={'Đóng ' + x.term} onClick={() => closeTopic(x.id)}><IconX size={12} /></button>
          </span>
        ))}
      </div>
      <TopicView key={t.id} t={t} />
    </aside>
  );
}

function TopicView({ t }: { t: Topic }) {
  const [q, setQ] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const busy = t.thread.some((f) => f.busy);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [t.thread.length, t.thread[t.thread.length - 1]?.tra_loi]);
  const p = t.page;
  return (
    <>
      <div className="xp-body">
        <h2>{p?.tieu_de || t.term}</h2>
        {t.status === 'loading' && (
          <div className="xp-skel" aria-busy="true" aria-label="Đang tải">
            <i style={{ width: '40%' }} /><i /><i style={{ width: '85%' }} /><i style={{ width: '30%', marginTop: 16 }} /><i /><i style={{ width: '70%' }} />
          </div>
        )}
        {t.status === 'error' && (
          <div className="xp-err" role="alert">{t.loi} <button className="link-btn" onClick={() => void retryTopic(t.id)}><IconRefresh size={13} /> Thử lại</button></div>
        )}
        {t.status === 'ready' && p && (
          <>
            <Refs anh={t.anh} big />
            {p.phan?.map((s, i) => (<section key={i} className="xp-sec"><h3>{s.tieu_de}</h3><p>{s.noi_dung}</p></section>))}
            <Refs links={p.links} />
            {!!p.goi_y_hoi?.length && (
              <div className="xp-sug">{p.goi_y_hoi.map((g) => (<button key={g} disabled={busy} onClick={() => void askFollow(t.id, g)}>{g}</button>))}</div>
            )}
          </>
        )}
        {t.thread.map((f) => (
          <div key={f.id} className="xp-qa">
            <div className="xp-q">{f.hoi}</div>
            {f.busy && <div className="xp-skel small" aria-busy="true"><i /><i style={{ width: '60%' }} /></div>}
            {f.tra_loi && <div className="xp-a">{f.tra_loi}<Refs links={f.links} /></div>}
            {f.loi && <div className="xp-err" role="alert">{f.loi}</div>}
          </div>
        ))}
        <div ref={end} />
      </div>
      <form className="composer xp-form" onSubmit={(e) => { e.preventDefault(); if (q.trim() && !busy && t.status === 'ready') { void askFollow(t.id, q); setQ(''); } }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} disabled={t.status !== 'ready'} placeholder={`Hỏi tiếp về “${t.term}”…`} maxLength={300} />
        <button type="submit" className="send" aria-label="Gửi" disabled={!q.trim() || busy || t.status !== 'ready'}><IconSend size={16} /></button>
      </form>
    </>
  );
}
