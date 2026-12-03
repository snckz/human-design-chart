/**
 * Seiten-Zoom verhindern (Doppeltippen, Zwei-Finger-Geste auf normalen Flächen).
 * iOS-Safari ignoriert `user-scalable=no` teilweise – daher zusätzlich die WebKit-Gesten abfangen.
 * Doppeltippen wird per CSS (touch-action) und Viewport unterbunden; Klicks bleiben unverzögert.
 * Bodygraph und 3D-Ansicht zoomen weiterhin über eigene Pointer-Gesten (touch-action: none).
 */
const zoomable = (t: EventTarget | null) => t instanceof Element && !!t.closest('.bgwrap, .three canvas');
const block = (e: Event) => e.preventDefault(); // WebKit-Gesten zoomen nur die Seite – eigene Zoom-Gesten laufen über Pointer-Events weiter
['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => document.addEventListener(n, block, { passive: false }));
// Zwei Finger außerhalb der Zoom-Flächen: Standardverhalten (Seiten-Zoom) unterbinden
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && !zoomable(e.target)) e.preventDefault(); }, { passive: false });
export {};
