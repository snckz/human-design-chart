/** Wiederverwendbare UI-Bausteine – eine Designsprache für die ganze App. */
import type { ComponentChildren, VNode } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { X, ChevronRight } from 'lucide-preact';

/* ---------- Sheet (Bottom Sheet auf dem Handy, Detailpanel rechts am Desktop) ---------- */
type SheetSpec = { title: string; eyebrow?: string; body: VNode | (() => VNode); key?: string };
let push: ((s: SheetSpec | null) => void) | null = null;
export const sheet = { open: (s: SheetSpec) => push?.(s), close: () => push?.(null) };

export function SheetHost() {
  const [spec, setSpec] = useState<SheetSpec | null>(null);
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<Element | null>(null);
  const drag = useRef<{ y0: number; dy: number } | null>(null);
  const closing = useRef<number | undefined>(undefined);
  useEffect(() => {
    push = (s) => {
      clearTimeout(closing.current);
      if (s) { if (!document.querySelector('.sheet')) last.current = document.activeElement; setSpec(s); requestAnimationFrame(() => setOn(true)); }
      else { setOn(false); closing.current = window.setTimeout(() => setSpec(null), 380); }
    };
    return () => { push = null; };
  }, []);
  useEffect(() => {
    const bg = document.querySelectorAll('.shell, .tabbar');
    bg.forEach((n) => (spec ? n.setAttribute('inert', '') : n.removeAttribute('inert')));
    document.documentElement.style.overflow = spec ? 'hidden' : '';
    if (!spec && last.current) { (last.current as HTMLElement).focus?.({ preventScroll: true }); last.current = null; }
    if (spec && on) setTimeout(() => ref.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }), 60);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && spec) sheet.close(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [spec, on]);
  if (!spec) return null;
  const body = typeof spec.body === 'function' ? spec.body() : spec.body;
  const start = (e: TouchEvent) => { drag.current = { y0: e.touches[0].clientY, dy: 0 }; if (ref.current) ref.current.style.transition = 'none'; };
  const move = (e: TouchEvent) => { if (!drag.current || !ref.current) return; drag.current.dy = Math.max(0, e.touches[0].clientY - drag.current.y0); ref.current.style.transform = `translateY(${drag.current.dy}px)`; };
  const end = () => { if (!ref.current) return; ref.current.style.transition = ''; ref.current.style.transform = ''; if ((drag.current?.dy ?? 0) > 90) sheet.close(); drag.current = null; };
  return (
    <>
      <div class={`overlay${on ? ' on' : ''}`} onClick={() => sheet.close()} />
      <div class={`sheet${on ? ' on' : ''}`} ref={ref} role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div class="grab" onTouchStart={start} onTouchMove={move} onTouchEnd={end}><i /></div>
        <button class="iconbtn close" type="button" aria-label="Schließen" onClick={() => sheet.close()}><X /></button>
        {spec.eyebrow && <div class="eyebrow">{spec.eyebrow}</div>}
        <h2 id="sheet-title" tabIndex={-1}>{spec.title}</h2>
        <div key={spec.key ?? spec.title}>{body}</div>
      </div>
    </>
  );
}

/* ---------- Toast ---------- */
let showToast: ((t: string) => void) | null = null;
export const toast = (t: string) => showToast?.(t);
export function ToastHost() {
  const [txt, setTxt] = useState(''); const [on, setOn] = useState(false); const h = useRef<number | undefined>(undefined);
  useEffect(() => { showToast = (t) => { setTxt(t); setOn(true); clearTimeout(h.current); h.current = window.setTimeout(() => setOn(false), 2400); }; return () => { showToast = null; }; }, []);
  return <div class={`toast${on ? ' on' : ''}`} role="status" aria-live="polite">{txt}</div>;
}

/* ---------- Bestätigungsdialog (als Sheet) ---------- */
export function confirmSheet(title: string, text: string, label: string, onOk: () => void, danger = true) {
  sheet.open({ title, body: (
    <div>
      <p>{text}</p>
      <div class="grid2" style={{ marginTop: 16 }}>
        <button class="btn" type="button" onClick={() => sheet.close()}>Abbrechen</button>
        <button class={`btn ${danger ? 'danger' : 'primary'}`} type="button" onClick={() => { sheet.close(); onOk(); }}>{label}</button>
      </div>
    </div>) });
}

/* ---------- Kleine Bausteine ---------- */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div class="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <label class="switch"><input type="checkbox" role="switch" checked={checked} aria-label={label} onChange={(e) => onChange((e.target as HTMLInputElement).checked)} /><span /></label>;
}
export function Row({ icon, title, sub, end, onClick, href }: { icon?: VNode; title: ComponentChildren; sub?: ComponentChildren; end?: ComponentChildren; onClick?: () => void; href?: string }) {
  const inner = (<>{icon && <span class="ic">{icon}</span>}<span class="t"><b>{title}</b>{sub && <small>{sub}</small>}</span><span class="end">{end}{(onClick || href) && <ChevronRight />}</span></>);
  return href ? <a class="row" href={href}>{inner}</a> : onClick ? <button type="button" class="row" onClick={onClick}>{inner}</button> : <div class="row">{inner}</div>;
}
export function Empty({ icon, title, children }: { icon: VNode; title: string; children?: ComponentChildren }) {
  return <div class="empty">{icon}<h3>{title}</h3>{children}</div>;
}
export function Section({ title, children }: { title: string; children: ComponentChildren }) {
  return <section class="section"><h2>{title}</h2>{children}</section>;
}
