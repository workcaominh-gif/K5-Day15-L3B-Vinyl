// Sơ đồ buổi học (Mermaid) dựng cứng từ bài — không gọi model.
import type { Lesson } from './api';

const esc = (s: string, max = 38) => {
  const t = String(s || '').replace(/["`<>\[\](){}|#;&\\]/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).trim() + '…' : t;
};

export function lessonFlow(lesson: Lesson): string {
  const L: string[] = ['flowchart TD', `  S(["${esc(lesson.bai, 60)}"])`];
  let prev = 'S';
  lesson.segments.forEach((sg, i) => {
    const n = `D${i}`;
    L.push(`  ${n}["${i + 1}. ${esc(sg.tieu_de)}"]`);
    L.push(`  ${prev} --> ${n}`);
    const terms = (sg.tu_khoa || []).slice(0, 3).map((t) => esc(t, 24)).filter(Boolean);
    if (terms.length) {
      L.push(`  ${n}K["${terms.join(' · ')}"]`);
      L.push(`  ${n} -.- ${n}K`);
    }
    prev = n;
    if (i > 0) {
      L.push(`  ${n}Q{{"Câu kiểm tra"}}`);
      L.push(`  ${n} --> ${n}Q`);
      prev = `${n}Q`;
    }
  });
  L.push('  E(["Tổng kết"])', `  ${prev} --> E`);
  L.push('  classDef term fill:#eef5f7,stroke:#9bb,color:#345', '  classDef q fill:#fff4e0,stroke:#e0a040,color:#7a4a00');
  lesson.segments.forEach((sg, i) => {
    if ((sg.tu_khoa || []).length) L.push(`  class D${i}K term`);
    if (i > 0) L.push(`  class D${i}Q q`);
  });
  return L.join('\n');
}
