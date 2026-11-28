import { useEffect } from 'react';
import { flushBeacon, flushLog, loadLesson, onVisibility, tick, useClass } from './classroom';
import { ChatPanel } from './components/ChatPanel';
import { Lecture } from './components/Lecture';
import { Guide, Results } from './components/Modals';
import { Sandbox } from './components/Sandbox';
import { Login } from './components/Login';
import { Header, LiveBanner, TrialBar } from './components/TopBars';

export default function App() {
  const error = useClass((s) => s.error);
  useEffect(() => {
    loadLesson();
    const t1 = setInterval(() => { tick(); }, 1000);
    const t2 = setInterval(flushLog, 3000);
    const vis = () => onVisibility(document.hidden);
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('pagehide', flushBeacon);
    return () => {
      clearInterval(t1); clearInterval(t2);
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('pagehide', flushBeacon);
    };
  }, []);
  return (
    <div className="app">
      <Header />
      <LiveBanner />
      <TrialBar />
      {error && <div className="err">{error}</div>}
      <main className="main">
        <Lecture />
        <ChatPanel />
      </main>
      <Results />
      <Guide />
      <Sandbox />
      <Login />
    </div>
  );
}
