/**
 * Wischen zwischen den Hauptseiten (Heute, Chart, Transite, Beziehungen, Mehr) – Regeln, wo die Geste NICHT gilt.
 * Übernommen aus dem Beyblade X Planer (src/lib/tabSwipe.ts); die Geste selbst: lib/swipe.ts.
 */

/** Flächen mit eigener Bedienung: Schieberegler, Zoom-Flächen und alles, was als Fenster über der Seite liegt. */
const OWN = 'input[type="range"], [role="slider"], .sheet, .sheet-backdrop, .bgwrap.full, svg[data-zoomed], .three, [aria-modal="true"], [role="dialog"]';

/** Ist gerade ein Fenster (Sheet) oder die Vollbild-Ansicht offen? */
const modalOpen = () => !!document.querySelector('.sheet') || document.documentElement.style.overflow === 'hidden';

/**
 * Darf an dieser Stelle gar kein Seitenwechsel beginnen?
 * - solange ein Fenster offen ist,
 * - auf Flächen mit eigener Bedienung,
 * - in allem, was selbst waagrecht scrollt (Chip-Leisten, breite Tabellen): Dort scrollt der Finger die Leiste.
 */
export function blocksTabSwipe(target: Element, root: Element): boolean {
  if (modalOpen() || target.closest(OWN)) return true;
  for (let n: Element | null = target; n && n !== root; n = n.parentElement) {
    if (n.scrollWidth <= n.clientWidth + 1) continue;
    const flow = getComputedStyle(n).overflowX;
    if (flow === 'auto' || flow === 'scroll') return true;
  }
  return false;
}

/** iPhone/iPad (auch iPadOS, das sich als Mac ausgibt) */
export const isIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
