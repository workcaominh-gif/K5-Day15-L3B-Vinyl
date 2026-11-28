import { useEffect } from 'react';
import { flushBeacon, flushLog, liveTick, loadLesson, onVisibility, tick, trackMouse, trackScroll, useClass } from './classroom';
import { ChatPanel } from './components/ChatPanel';
import { ExplorePanel } from './components/ExplorePanel';
import { Lecture, QuotePop } from './components/Lecture';
import { Guide, Results } from './components/Modals';
import { Sandbox } from './components/Sandbox';
import { Login } from './components/Login';
import { Header } from './components/TopBars';
import { DigestSettings } from './components/DigestSettings';
import { PetBuddy } from './components/PetBuddy';
import { FocusPlant } from './components/FocusPlant';
import { AskModal } from './components/AskModal';

export default function App() {
  const error = useClass((s) => s.error);
  useEffect(() => {
    loadLesson();
    const t1 = setInterval(() => { tick(); }, 1000);
    const t2 = setInterval(flushLog, 3000);
    const t3 = setInterval(liveTick, 1000);
    let mm = 0;
    const mv = (e: MouseEvent) => { const n = Date.now(); if (n - mm > 150) { mm = n; trackMouse(e); } };
    document.addEventListener('mousemove', mv);
    document.addEventListener('scroll', trackScroll, true);
    const vis = () => onVisibility(document.hidden);
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('pagehide', flushBeacon);
    return () => {
      clearInterval(t1); clearInterval(t2); clearInterval(t3);
      document.removeEventListener('mousemove', mv); document.removeEventListener('scroll', trackScroll, true);
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('pagehide', flushBeacon);
    };
  }, []);
  return (
    <div className="app">
      <Header />
      {error && <div className="err">{error}</div>}
      <main className="main">
        <Lecture />
        <ChatPanel />
      </main>
      <ExplorePanel />
      <QuotePop />
      <DigestSettings />
      <PetBuddy />
      <FocusPlant />
      <AskModal />
      <Results />
      <Guide />
      <Sandbox />
      <Login />
    </div>
  );
}
