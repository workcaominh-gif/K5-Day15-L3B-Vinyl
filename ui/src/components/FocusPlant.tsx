import { useEffect, useState } from 'react';
import { cameraState } from '../camera';

/** Chậu cây tập trung: nhìn màn hình thì cây tươi lên, không nhìn thì úa dần.
 *  Có camera → dựa vào ánh mắt (gaze = 'man_hinh'); không camera → tab đang mở và được chọn. Không gửi gì ra ngoài. */
const focusedNow = () => {
  const c = cameraState();
  if (c.on) return c.present && c.gaze === 'man_hinh';
  return document.visibilityState === 'visible' && document.hasFocus();
};

// lưới pixel 12×14: 0 trống · 1 lá đậm · 2 lá nhạt · 3 hoa · 4 nhuỵ · 5 thân · 6 chậu · 7 viền chậu · 8 đất
const PLANT = [
  '....33......',
  '...3443.....',
  '....33......',
  '.22..5..11..',
  '2112.5.1221.',
  '.22..5..11..',
  '..11.5.22...',
  '.1221512....',
  '..11.5......',
  '.....5......',
  '.7777777777.',
  '..66888866..',
  '..66666666..',
  '...666666...',
];
const PAL = (h: number): Record<string, string> => {
  const t = h / 100; // 1 tươi → 0 úa
  const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(b[i] + (v - b[i]) * t)).join(',')})`;
  return { '1': mix([46, 160, 67], [150, 120, 50]), '2': mix([120, 210, 110], [190, 160, 80]), '3': mix([255, 120, 160], [160, 120, 110]),
    '4': mix([255, 210, 70], [170, 150, 90]), '5': mix([70, 140, 60], [130, 100, 50]), '6': '#c96f3b', '7': '#a3552a', '8': '#6b4226' };
};

export function FocusPlant() {
  const [h, setH] = useState(80);
  const [f, setF] = useState(true);
  useEffect(() => {
    const t = setInterval(() => { const ok = focusedNow(); setF(ok); setH((x) => Math.max(0, Math.min(100, x + (ok ? 2 : -4)))); }, 1000);
    return () => clearInterval(t);
  }, []);
  const pal = PAL(h), droop = h < 50 ? Math.round((50 - h) / 50 * 18) : 0, flower = h >= 60;
  const label = h >= 70 ? 'Đang tập trung' : h >= 40 ? 'Hơi lơ đãng' : 'Cây úa rồi, nhìn lại bài nhé';
  return (
    <div className={'focus-plant' + (f ? ' ok' : ' away')} title={`Độ tập trung: ${h}% — ${label}`}>
      <svg width={48} height={56} viewBox="0 0 12 14" shapeRendering="crispEdges" aria-hidden>
        <g style={{ transform: `rotate(${droop}deg)`, transformOrigin: '6px 10px', transition: 'transform 1s' }}>
          {PLANT.slice(0, 10).map((row, y) => [...row].map((c, x) => (c !== '.' && (flower || (c !== '3' && c !== '4'))
            ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={pal[c]} /> : null)))}
        </g>
        {PLANT.slice(10).map((row, y) => [...row].map((c, x) => (c !== '.' ? <rect key={`p${x}-${y}`} x={x} y={y + 10} width={1} height={1} fill={pal[c]} /> : null)))}
      </svg>
      <div className="fp-bar"><i style={{ width: `${h}%` }} /></div>
      <div className="fp-label">{label}</div>
    </div>
  );
}
