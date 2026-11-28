import type { Speaker } from '../classroom';

/* Pixel-art động vật (tự vẽ, nguyên bản). Mỗi con là lưới ký tự → <rect>; '.' = trong suốt. */

type Pal = Record<string, string>;
type Sprite = { rows: string[]; pal: Pal };

/** Thân chung (3 hàng) dưới đầu 9 hàng của mỗi con vật: b = màu thân, l = bụng. */
const TORSO = ['..obbbbbbo..', '.obbllllbbo.', '.oooooooooo.'];
const head = (rows: string[], pal: Pal): Sprite => ({ rows: [...rows, ...TORSO], pal });

const OUT = '#4a3340';
const SPRITES: Record<string, Sprite> = {
  fox: head([
    'oo........oo', 'obo......obo', 'obbo....obbo', 'obbbooooobbo', 'obbbbbbbbbbo',
    'obebbbbbbebo', 'ollbbnnbbllo', 'oolllllllloo', '..oooooooo..',
  ], { o: OUT, b: '#f29a4a', l: '#fff3e6', e: OUT, n: OUT }),
  cat: head([
    '.oo......oo.', '.obo....obo.', '.obbbbbbbbo.', 'obbbbbbbbbbo', 'obbebbbbebbo',
    'obbebbbbebbo', 'obpbbnnbbpbo', 'obbbbwwbbbbo', '..oooooooo..',
  ], { o: OUT, b: '#b9b4c8', l: '#ece9f5', e: OUT, n: '#f08aa6', p: '#f6b3c4', w: '#ece9f5' }),
  bear: head([
    '.oo......oo.', 'obbo....obbo', 'obbbbbbbbbbo', 'obbbbbbbbbbo', 'obbebbbbebbo',
    'obbbbllbbbbo', 'obbbllnnlbbo', '.obbbllllbo.', '..oooooooo..',
  ], { o: OUT, b: '#b98560', l: '#f1d9b8', e: OUT, n: OUT }),
  bunny: head([
    '.oo......oo.', '.opo....opo.', '.opo....opo.', '.obbooooobbo', 'obbbbbbbbbbo',
    'obebbbbbbebo', 'obpbbnnbbpbo', '.obbbbbbbbo.', '..oooooooo..',
  ], { o: OUT, b: '#fdf6f8', l: '#fdf6f8', e: OUT, n: '#f08aa6', p: '#f9c2d2' }),
  dog: head([
    '..oooooooo..', '.obbbbbbbbo.', 'oaobbbbbboao', 'oaabbbbbbaao', 'oaabebbebaao',
    'oaabbbbbbaao', 'oaablnnlbaao', '.obbblllbbo.', '..oooooooo..',
  ], { o: OUT, b: '#e6c08a', l: '#fff3de', a: '#9a6a42', e: OUT, n: OUT }),
  hamster: head([
    '.oo......oo.', 'opo.oooo.opo', '.ooobbbbooo.', 'obbbbbbbbbbo', 'obbebbbbebbo',
    'obppbnnbppbo', 'obbbbllbbbbo', '.obbbbbbbbo.', '..oooooooo..',
  ], { o: OUT, b: '#f1c27a', l: '#fff3de', e: OUT, n: '#d9748f', p: '#f6a9b4' }),
  penguin: head([
    '...oooooo...', '..obbbbbbo..', '.obbbbbbbbo.', 'obbbbbbbbbbo', 'obblebbelbbo',
    'obblnnnnlbbo', '.obbllllbbo.', '.obbbbbbbbo.', '..oooooooo..',
  ], { o: '#1f2a44', b: '#3d4f7a', l: '#f7f9fc', e: '#1f2a44', n: '#f5a23a' }),
  chick: head([
    '.....oo.....', '...oobboo...', '..obbbbbbo..', '.obbbbbbbbo.', 'obbebbbbebbo',
    'obbbbnnbbbbo', 'obpbbnnbbpbo', '.obbbbbbbbo.', '..oooooooo..',
  ], { o: '#8a5a2b', b: '#ffd95a', l: '#fff2b8', e: OUT, n: '#f08a3a', p: '#f9b38a' }),
};

/** Cú trợ giảng 16×16 có kính. g = gọng kính, w = lòng trắng, e = đồng tử, n = mỏ/chân, a = cánh. */
const OWL: Sprite = {
  rows: [
    '..oo........oo..', '.obbo......obbo.', '.obbbbbbbbbbbbo.', 'obbbbbbbbbbbbbbo',
    'obggggggggggggbo', 'obgweewggweewgbo', 'obgweewggweewgbo', 'obggggggggggggbo',
    'obbbbbbnnbbbbbbo', '.obbbbbnnbbbbbo.', 'obaabllllllbaabo', 'obaabllllllbaabo',
    '.obaablllllbaabo', '..obbbbbbbbbbo..', '..onnno..onnno..', '..oooo....oooo..',
  ],
  pal: { o: '#4a3340', b: '#a9794f', l: '#fff0d6', a: '#7d5434', g: '#0f4c63', w: '#ffffff', e: '#2b1d26', n: '#f5a23a' },
};

const SPRITE_OF: Record<Speaker, string> = {
  tro_giang: 'owl', an: 'fox', binh: 'dog', chi: 'cat', hoc_vien: 'chick',
  khoa: 'bear', linh: 'hamster', tu: 'penguin', mai: 'bunny',
};

type Mod = [number, number, string];

/** Gộp các ô liền nhau cùng màu thành một <rect> cho nhẹ DOM. */
function Pixels({ rows, pal, mods = [] }: Sprite & { mods?: Mod[] }) {
  const grid = rows.map((r) => r.split(''));
  mods.forEach(([x, y, k]) => { grid[y][x] = k; });
  const out: JSX.Element[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const k = row[x];
      if (k === '.' || !pal[k]) { x++; continue; }
      let x2 = x;
      while (x2 + 1 < row.length && row[x2 + 1] === k) x2++;
      out.push(<rect key={`${x}-${y}`} x={x} y={y} width={x2 - x + 1} height={1} fill={pal[k]} />);
      x = x2 + 1;
    }
  });
  return <>{out}</>;
}

export function Avatar({ who, size = 30 }: { who: Speaker; size?: number }) {
  if (who === 'tro_giang') return <Robot size={size} />;
  const s = SPRITES[SPRITE_OF[who]];
  return (
    <svg className="pxa" width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden>
      <Pixels {...s} />
    </svg>
  );
}

/** Cú trợ giảng (mascot chào). mood: talk = mỏ mở, think = mắt lim dim, smile = bình thường; có chớp mắt nhẹ. */
export function Robot({ size = 30, mood = 'smile' }: { size?: number; mood?: 'smile' | 'talk' | 'think' }) {
  const lid: Mod[] = [];
  for (const y of [5, 6]) for (const x of [3, 4, 5, 6, 9, 10, 11, 12]) lid.push([x, y, 'g']);
  const mods: Mod[] = mood === 'talk' ? [[7, 10, 'e'], [8, 10, 'e']] : mood === 'think' ? lid.filter(([, y]) => y === 5) : [];
  return (
    <svg className="robot pxa px-owl" width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
      <Pixels {...OWL} mods={mods} />
      <g className="px-blink">{lid.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={OWL.pal.g} />)}</g>
    </svg>
  );
}
