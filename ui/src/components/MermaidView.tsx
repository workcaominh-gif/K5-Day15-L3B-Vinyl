import { useEffect, useRef, useState } from 'react';
import { IconArrowsMaximize, IconX } from '@tabler/icons-react';

let seq = 0;

function useSvg(code: string) {
  const [svg, setSvg] = useState('');
  const [err, setErr] = useState(false);
  const id = useRef('mmd' + ++seq + Math.random().toString(36).slice(2, 6));
  useEffect(() => {
    let live = true;
    setSvg(''); setErr(false);
    (async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'neutral' });
        const r = await mermaid.render(id.current + '-' + ++seq, code);
        if (live) setSvg(r.svg);
      } catch { if (live) setErr(true); }
    })();
    return () => { live = false; };
  }, [code]);
  return { svg, err };
}

export function MermaidView({ code, maxHeight = 360 }: { code: string; maxHeight?: number | 'none' }) {
  const { svg, err } = useSvg(code);
  if (err) return <pre className="mmd-src">{code}</pre>;
  if (!svg) return <div className="mmd-load">Đang vẽ sơ đồ…</div>;
  return <div className="mmd-box" style={{ maxHeight: maxHeight === 'none' ? undefined : maxHeight }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function FlowMessage({ code, title = 'Sơ đồ buổi học hôm nay' }: { code: string; title?: string }) {
  const [big, setBig] = useState(false);
  return (
    <div className="mmd-card">
      <div className="mmd-head">
        <b>{title}</b>
        <button className="mmd-zoom" onClick={() => setBig(true)}><IconArrowsMaximize size={14} /> Phóng to</button>
      </div>
      <MermaidView code={code} />
      {big && (
        <div className="modal-bg" onClick={() => setBig(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-x icon-btn" onClick={() => setBig(false)} aria-label="Đóng"><IconX size={18} /></button>
            <h3>{title}</h3>
            <MermaidView code={code} maxHeight="none" />
          </div>
        </div>
      )}
    </div>
  );
}
