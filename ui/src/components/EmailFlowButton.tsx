import { useState } from 'react';
import { IconAlertTriangle, IconCheck, IconMail } from '@tabler/icons-react';
import type { Lesson } from '../api';
import { emailFlow } from '../emailFlow';

type S = 'idle' | 'busy' | 'sent' | 'error';

export default function EmailFlowButton({ lesson, className }: { lesson: Lesson; className?: string }) {
  const [s, setS] = useState<S>('idle');
  const [msg, setMsg] = useState('');
  const click = async () => {
    setS('busy'); setMsg('');
    const r = await emailFlow(lesson);
    setS(r.ok ? 'sent' : 'error');
    setMsg(r.ok ? 'Đã gửi' : r.loi || 'Đã mở thư nháp trong ứng dụng email');
    setTimeout(() => setS('idle'), 4000);
  };
  const Icon = s === 'sent' ? IconCheck : s === 'error' ? IconAlertTriangle : IconMail;
  const label = s === 'idle' || s === 'busy' ? 'Gửi sơ đồ qua email' : msg;
  return (
    <button type="button" className={className} onClick={click} disabled={s === 'busy'}
      title={label} aria-label="Gửi sơ đồ qua email">
      <Icon size={18} stroke={1.75} />
    </button>
  );
}
