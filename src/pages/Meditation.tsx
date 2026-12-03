/** Geführte Meditationen mit Atemkreis, Schritt-Texten, optionaler Klangschale (Web Audio, lokal erzeugt) und Verlauf. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Wind, Play, Pause, RotateCcw, NotebookPen, Check, ChevronLeft } from 'lucide-preact';
import { activationsAt, type Chart } from '../engine/hd';
import { meditationsFor, type MeditationDef } from '../data/meditations.de';
import { logSession, useStore, type MedSession } from '../lib/store';
import { go } from '../lib/router';
import { Row, Section } from '../ui/kit';
import { dayKey } from './Journal';

/* Klangschale: Grundton + Obertöne mit langem Ausklingen. */
let audio: AudioContext | null = null;
export function bell(volume = 0.18) {
  try {
    audio ||= new (window.AudioContext || (window as any).webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime;
    [[220, 1], [440 * 1.003, 0.5], [660 * 0.998, 0.28], [1092, 0.14]].forEach(([f, a]) => {
      const o = audio!.createOscillator(), g = audio!.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume * a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 6);
      o.connect(g).connect(audio!.destination); o.start(t); o.stop(t + 6.2);
    });
  } catch { /* ohne Ton weiter */ }
}

export function medStats(sessions: MedSession[]) {
  const total = sessions.reduce((a, s) => a + s.sec, 0);
  const days = new Set(sessions.map((s) => dayKey(new Date(s.at))));
  const d = new Date(); let streak = 0;
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  return { minutes: Math.round(total / 60), count: sessions.length, streak };
}

const PHASES = ['Einatmen', 'Halten', 'Ausatmen', 'Halten'];
function Player({ m, onExit }: { m: MeditationDef; onExit: () => void }) {
  const settings = useStore((s) => s.settings);
  const [minutes, setMinutes] = useState(m.minutes);
  const [state, setState] = useState<'ready' | 'run' | 'pause' | 'done'>('ready');
  const [elapsed, setElapsed] = useState(0);
  const base = useRef(0), startAt = useRef(0), raf = useRef(0), circle = useRef<HTMLDivElement>(null), lock = useRef<any>(null);
  const total = minutes * 60;
  const reduce = settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cycle = m.breath.reduce((a, b) => a + b, 0);

  const phaseAt = (t: number) => {
    let x = t % cycle;
    for (let i = 0; i < 4; i++) { if (x < m.breath[i]) return { i, p: m.breath[i] ? x / m.breath[i] : 1, left: Math.ceil(m.breath[i] - x) }; x -= m.breath[i]; }
    return { i: 0, p: 0, left: m.breath[0] };
  };
  const [phase, setPhase] = useState(phaseAt(0));

  const running = useRef(false), logged = useRef(false);
  const releaseLock = () => { try { lock.current?.release?.(); } catch { /* egal */ } lock.current = null; };
  const requestLock = async () => {
    try { const l = await (navigator as any).wakeLock?.request('screen'); if (running.current && !lock.current) lock.current = l; else l?.release?.(); } catch { /* nicht unterstützt */ }
  };
  const elapsedNow = () => base.current + (running.current ? (performance.now() - startAt.current) / 1000 : 0);
  const tick = () => {
    const e = base.current + (performance.now() - startAt.current) / 1000;
    if (e >= total) { setElapsed(total); finish(total); return; }
    const ph = phaseAt(e);
    if (circle.current && !reduce) {
      const s = ph.i === 0 ? 0.55 + 0.45 * ph.p : ph.i === 1 ? 1 : ph.i === 2 ? 1 - 0.45 * ph.p : 0.55;
      circle.current.style.transform = `scale(${s.toFixed(4)})`;
    }
    setPhase((old) => (old.i !== ph.i || old.left !== ph.left ? ph : old));
    setElapsed((old) => (Math.floor(old) !== Math.floor(e) ? e : old));
    raf.current = requestAnimationFrame(tick);
  };
  const start = async () => {
    if (state === 'ready' && settings.bell) bell();
    startAt.current = performance.now(); running.current = true; setState('run'); raf.current = requestAnimationFrame(tick);
    requestLock();
  };
  const pause = () => { cancelAnimationFrame(raf.current); base.current = elapsedNow(); running.current = false; setState('pause'); releaseLock(); };
  const finish = (sec: number) => {
    cancelAnimationFrame(raf.current); running.current = false; releaseLock(); setState('done');
    if (settings.bell) bell();
    if (!logged.current) { logged.current = true; logSession(m.id, sec); }
  };
  const stopEarly = () => { const sec = elapsedNow(); finish(sec); setElapsed(sec); };
  const reset = () => { cancelAnimationFrame(raf.current); base.current = 0; running.current = false; logged.current = false; setElapsed(0); setState('ready'); setPhase(phaseAt(0)); if (circle.current) circle.current.style.transform = 'scale(0.55)'; };
  // Seite verlassen (z. B. über die Tab-Leiste): laufende Sitzung trotzdem protokollieren
  useEffect(() => () => { cancelAnimationFrame(raf.current); const sec = elapsedNow(); running.current = false; releaseLock(); if (sec > 0 && !logged.current) { logged.current = true; logSession(m.id, sec); } }, []);
  // iOS gibt den Wake Lock im Hintergrund frei – beim Zurückkehren neu anfordern
  useEffect(() => { const f = () => { if (!document.hidden && running.current && !lock.current) requestLock(); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);

  const stepIdx = Math.min(m.steps.length - 1, Math.floor((elapsed / total) * m.steps.length));
  const left = Math.max(0, Math.ceil(total - elapsed));
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  return (
    <div class="med-player">
      <button type="button" class="btn ghost small" onClick={() => { if (state === 'run' || state === 'pause') stopEarly(); onExit(); }}><ChevronLeft />Übersicht</button>
      <p class="eyebrow" style={{ marginTop: 12 }}>Meditation</p>
      <h2 class="h-serif">{m.title}</h2>
      <p class="text2">{m.sub}</p>
      {state === 'ready' && (
        <div class="chips" role="group" aria-label="Dauer" style={{ margin: '12px 0' }}>
          {[...new Set([3, 5, m.minutes, 10, 15, 20])].sort((x, y) => x - y).map((n) => <button type="button" class="chip" key={n} aria-pressed={minutes === n} onClick={() => setMinutes(n)}>{n} Min.</button>)}
        </div>
      )}
      <div class="breath" aria-hidden="true">
        <div class="breath-ring" />
        <div class="breath-dot" ref={circle} style={{ transform: 'scale(0.55)' }} />
        <div class="breath-label">{state === 'done' ? <Check /> : state === 'ready' ? <span class="num">{minutes}:00</span> : <><b>{PHASES[phase.i]}</b><span class="num">{phase.left}</span></>}</div>
      </div>
      {state !== 'ready' && state !== 'done' && <p class="sr-only" aria-live="polite">{m.steps[stepIdx]}</p>}
      <p class="med-step" aria-hidden={state !== 'ready' && state !== 'done' ? 'true' : undefined}>{state === 'done' ? `Abgeschlossen · ${Math.max(1, Math.round(elapsed / 60))} Min. Schön, dass du dir die Zeit genommen hast.` : state === 'ready' ? m.steps[0] : m.steps[stepIdx]}</p>
      {state !== 'ready' && state !== 'done' && <div class="med-progress" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.floor(elapsed)} aria-valuetext={`noch ${mmss}`}><span style={{ width: `${(elapsed / total) * 100}%` }} /></div>}
      {state !== 'ready' && state !== 'done' && <p class="muted num" style={{ textAlign: 'center', fontSize: 'var(--fs-sm)' }}>noch {mmss}</p>}
      <div class="med-actions">
        {state === 'ready' && <button type="button" class="btn primary block" onClick={start}><Play />Starten</button>}
        {state === 'run' && <button type="button" class="btn primary" onClick={pause}><Pause />Pause</button>}
        {state === 'pause' && <button type="button" class="btn primary" onClick={start}><Play />Weiter</button>}
        {(state === 'run' || state === 'pause') && <button type="button" class="btn" onClick={stopEarly}>Beenden</button>}
        {state === 'done' && <>
          <button type="button" class="btn primary" onClick={() => go('journal', 'neu')}><NotebookPen />Im Journal notieren</button>
          <button type="button" class="btn" onClick={reset}><RotateCcw />Noch einmal</button>
        </>}
      </div>
    </div>
  );
}

export function Meditation({ chart, param }: { chart: Chart; param: string }) {
  const sessions = useStore((s) => s.sessions);
  const sunGate = useMemo(() => activationsAt(new Date())[0].gate, []);
  const list = useMemo(() => meditationsFor(chart, sunGate), [chart, sunGate]);
  const current = list.find((m) => m.id === param);
  const st = medStats(sessions);
  if (current) return <div class="page"><Player key={current.id} m={current} onExit={() => go('meditation')} /></div>;
  const last = [...sessions].reverse().slice(0, 5);
  return (
    <div class="page">
      <p class="text2" style={{ marginTop: 12 }}>Kurze, ruhige Übungen, die zu deinem Chart passen. Der Text ist abgestimmt auf deinen Typ, deine Autorität und die heutige Tagesenergie.</p>
      {sessions.length > 0 && <div class="stats">
        <div><b class="num">{st.minutes}</b><span>Minuten gesamt</span></div>
        <div><b class="num">{st.count}</b><span>Einheiten</span></div>
        <div><b class="num">{st.streak}</b><span>Tage in Folge</span></div>
      </div>}
      <Section title="Für dich">
        <div class="list">{list.map((m) => <Row key={m.id} icon={<Wind />} title={m.title} sub={`${m.minutes} Min. · ${m.sub}`} href={'#meditation/' + m.id} />)}</div>
      </Section>
      {last.length > 0 && <Section title="Zuletzt">
        <div class="list">{last.map((s) => <Row key={s.id} title={list.find((m) => m.id === s.kind)?.title ?? 'Meditation'} sub={`${new Date(s.at).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })} · ${Math.max(1, Math.round(s.sec / 60))} Min.`} />)}</div>
      </Section>}
      <p class="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 16 }}>Tipp: Unter Einstellungen kannst du die Klangschale ein- oder ausschalten. Bei „Animationen reduzieren“ bleibt der Atemkreis still, Phase und Sekunden werden weiter angezeigt.</p>
    </div>
  );
}
