/**
 * Hauptseiten zum Blättern per Wischgeste – übernommen aus dem Beyblade X Planer (components/TabPager.tsx).
 * Die aktuelle Seite liegt normal im Dokument (scrollt mit dem Fenster), ihre Nachbarn liegen fertig gebaut links und
 * rechts daneben. Die Seite geht 1:1 mit dem Finger, die nächste kommt gleichzeitig herein, beim Loslassen rastet sie
 * mit dem Tempo des Fingers ein (lib/swipe.ts).
 */
import { Component, type ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { attachCategorySwipe } from '../lib/swipe';
import { blocksTabSwipe } from '../lib/tabSwipe';

/** Wartezeit nach dem Start bzw. einem Seitenwechsel, bevor die Nachbarseiten gebaut werden (ms) */
export const NEIGHBOR_DELAY_MS = 250;
/** So lange dürfen Nachbarseiten nach einer Änderung auf ihren neuen Stand warten (ms) */
const REFRESH_MS = 500;

/** Nachbarseiten bekommen Änderungen gesammelt und verzögert – die sichtbare Seite zeichnet immer sofort. */
class Lazily extends Component<{ live: boolean; children: ComponentChildren }> {
  private timer = 0;
  shouldComponentUpdate(next: { live: boolean }) {
    if (next.live) { window.clearTimeout(this.timer); this.timer = 0; return true; }
    if (!this.timer) this.timer = window.setTimeout(() => { this.timer = 0; this.forceUpdate(); }, REFRESH_MS);
    return false;
  }
  componentWillUnmount() { window.clearTimeout(this.timer); }
  render() { return this.props.children; }
}

interface Props<T extends string> {
  tabs: readonly T[];
  current: T;
  render: (tab: T, active: boolean) => ComponentChildren;
  onChange: (tab: T) => void;
  /** Beim Loslassen: Ziel schon in der Leiste anzeigen, `null` = wieder die aktuelle Seite */
  onPreview?: (tab: T | null) => void;
  /** Fläche, auf der gewischt werden darf (auch vom Bildschirmrand aus) */
  swipeArea?: string;
}

export function TabPager<T extends string>({ tabs, current, render, onChange, onPreview, swipeArea }: Props<T>) {
  const root = useRef<HTMLDivElement>(null);
  const index = tabs.indexOf(current);

  // Zähler je Seite: erhöht sich beim Verlassen → neuer Schlüssel → frischer Aufbau
  const leaves = useRef<Record<string, number>>({});
  const last = useRef(current);
  if (last.current !== current) { leaves.current[last.current] = (leaves.current[last.current] ?? 0) + 1; last.current = current; }

  // Nachbarn nacheinander bauen (erst in Wischrichtung, dann der andere) – so gibt es nie einen langen Block auf einmal
  const lastDir = useRef<1 | -1>(1);
  const prevIndex = useRef(index);
  if (prevIndex.current !== index) { lastDir.current = index > prevIndex.current ? 1 : -1; prevIndex.current = index; }
  const [stage, setStage] = useState<{ for: T; n: number }>({ for: current, n: 0 });
  useEffect(() => {
    const a = window.setTimeout(() => setStage({ for: current, n: 1 }), NEIGHBOR_DELAY_MS);
    const b = window.setTimeout(() => setStage({ for: current, n: 2 }), NEIGHBOR_DELAY_MS + 220);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [current]);
  const built = stage.for === current ? stage.n : 0;
  const sideReady = (dir: number) => built >= 2 || (built === 1 && dir === lastDir.current);

  const live = useRef({ index, tabs, onChange, onPreview });
  live.current = { index, tabs, onChange, onPreview };
  const pending = useRef<{ from: T | undefined; to: T } | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const here = () => live.current.tabs[live.current.index];
    const at = (step: 1 | -1) => live.current.tabs[live.current.index + step];
    const area = (swipeArea ? el.closest<HTMLElement>(swipeArea) : null) ?? el;
    // Spur schon beim Aufsetzen auf eine eigene Ebene legen – dann ruckelt der erste Bildwechsel nicht
    let active = false;
    const track = () => el.querySelector<HTMLElement>(':scope > .tab-track');
    // (nicht im Vollbild: eine Ebene auf der Spur wäre sonst Bezugspunkt für die fest positionierte Vollbild-Grafik)
    const touchOn = (e: TouchEvent) => { if (e.touches.length === 1 && document.documentElement.style.overflow !== 'hidden' && !document.querySelector('.bgwrap.full')) track()?.classList.add('is-touching'); };
    const touchOff = (e: TouchEvent) => { if (!active && e.touches.length === 0) track()?.classList.remove('is-touching'); };
    area.addEventListener('touchstart', touchOn, { passive: true });
    area.addEventListener('touchend', touchOff, { passive: true });
    area.addEventListener('touchcancel', touchOff, { passive: true });
    const detach = attachCategorySwipe(
      area,
      (step) => {
        const p = pending.current;
        pending.current = null;
        live.current.onPreview?.(null);
        const next = p ? (p.from === here() ? p.to : undefined) : at(step);
        if (next !== undefined) live.current.onChange(next);
      },
      {
        pager: {
          track: () => el.querySelector<HTMLElement>(':scope > .tab-track'),
          side: (step) => el.querySelector<HTMLElement>(`:scope > .tab-track > .tab-page[data-dir="${step}"]`),
        },
        canStep: (step) => at(step) !== undefined,
        onActive: (on) => {
          active = on;
          document.documentElement.classList.toggle('is-swiping', on);
          if (!on) track()?.classList.remove('is-touching');
        },
        onSettle: (step) => { const to = at(step); pending.current = to === undefined ? null : { from: here(), to }; live.current.onPreview?.(to ?? null); },
        ignore: (target) => blocksTabSwipe(target, area),
        idleFields: true,
        scrollTop: () => window.scrollY,
      },
    );
    return () => {
      detach();
      area.removeEventListener('touchstart', touchOn);
      area.removeEventListener('touchend', touchOff);
      area.removeEventListener('touchcancel', touchOff);
      document.documentElement.classList.remove('is-swiping');
    };
  }, []);

  // Aktuelle Seite zuerst im Dokument (Beschriftungen mit `for` treffen ihr Feld, nicht das eines Nachbarn)
  const order = [index, index - 1, index + 1].filter((i) => i >= 0 && i < tabs.length);
  return (
    <div class="tab-pager" ref={root}>
      <div class="tab-track">
        {order.map((i) => {
          const t = tabs[i], dir = i - index, side = dir !== 0;
          if (side && !sideReady(dir)) return null;
          return (
            <div key={`${t}:${leaves.current[t] ?? 0}`} class={`tab-page ${side ? 'is-side' : 'is-current'}`} data-tab={t} data-dir={side ? dir : undefined} aria-hidden={side ? 'true' : undefined} inert={side}>
              <Lazily live={!side}>{render(t, !side)}</Lazily>
            </div>
          );
        })}
      </div>
    </div>
  );
}
