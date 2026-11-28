import type { Speaker } from '../classroom';

const COLOR: Record<Speaker, string> = {
  tro_giang: '#0f4c63', an: '#e07a1f', binh: '#7b4fd6', chi: '#1f9b6b', hoc_vien: '#0f4c63',
  khoa: '#2a6fdb', linh: '#d6457a', tu: '#8a6d1d', mai: '#0f9bb0',
};
const INITIAL: Record<Speaker, string> = { tro_giang: '', an: 'A', binh: 'B', chi: 'C', hoc_vien: 'B', khoa: 'K', linh: 'L', tu: 'T', mai: 'M' };

export function Avatar({ who, size = 30 }: { who: Speaker; size?: number }) {
  if (who === 'tro_giang') return <Robot size={size} />;
  return (
    <span className="avatar" style={{ width: size, height: size, background: COLOR[who], fontSize: size * 0.45 }}>
      {INITIAL[who]}
    </span>
  );
}

/** Robot trợ giảng — vẽ riêng cho bản thử (không dùng hình của trang gốc). */
export function Robot({ size = 30, mood = 'smile' }: { size?: number; mood?: 'smile' | 'talk' | 'think' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="robot">
      <line x1="32" y1="4" x2="32" y2="13" stroke="#14384a" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="5" r="4" fill="#c8381f" />
      <rect x="9" y="13" width="46" height="36" rx="12" fill="#14384a" />
      <rect x="15" y="19" width="34" height="24" rx="8" fill="#e8f1f5" />
      {mood === 'think' ? (
        <>
          <line x1="21" y1="29" x2="28" y2="29" stroke="#14384a" strokeWidth="3" strokeLinecap="round" />
          <line x1="36" y1="29" x2="43" y2="29" stroke="#14384a" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M20 30 q4 -5 8 0" fill="none" stroke="#14384a" strokeWidth="3" strokeLinecap="round" />
          <path d="M36 30 q4 -5 8 0" fill="none" stroke="#14384a" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {mood === 'talk'
        ? <ellipse cx="32" cy="37" rx="4" ry="3" fill="#c8381f" />
        : <path d="M27 36 q5 4 10 0" fill="none" stroke="#c8381f" strokeWidth="3" strokeLinecap="round" />}
      <rect x="20" y="51" width="24" height="10" rx="4" fill="#14384a" />
      <circle cx="32" cy="56" r="2.5" fill="#c8381f" />
    </svg>
  );
}
