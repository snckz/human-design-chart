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

  const [readyFor, setReadyFor] = useState<T | null>(null);
  useEffect(() => { const timer = window.setTimeout(() => setReadyFor(current), NEIGHBOR_DELAY_MS); return () => window.clearTimeout(timer); }, [current]);
  const ready = readyFor === current;

  const live = useRef({ index, tabs, onChange, onPreview });
  live.current = { index, tabs, onChange, onPreview };
  const pending = useRef<{ from: T | undefined; to: T } | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const here = () => live.current.tabs[live.current.index];
    const at = (step: 1 | -1) => live.current.tabs[live.current.index + step];
    const area = (swipeArea ? el.closest<HTMLElement>(swipeArea) : null) ?? el;
    return attachCategorySwipe(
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
        onSettle: (step) => { const to = at(step); pending.current = to === undefined ? null : { from: here(), to }; live.current.onPreview?.(to ?? null); },
        ignore: (target) => blocksTabSwipe(target, area),
        idleFields: true,
        scrollTop: () => window.scrollY,
      },
    );
  }, []);

  // Aktuelle Seite zuerst im Dokument (Beschriftungen mit `for` treffen ihr Feld, nicht das eines Nachbarn)
  const order = [index, index - 1, index + 1].filter((i) => i >= 0 && i < tabs.length);
  return (
    <div class="tab-pager" ref={root}>
      <div class="tab-track">
        {order.map((i) => {
          const t = tabs[i], dir = i - index, side = dir !== 0;
          if (side && !ready) return null;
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
