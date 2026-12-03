/**
 * Seiten-Zoom verhindern (Doppeltippen, Zwei-Finger-Geste auf normalen Flächen).
 * iOS-Safari ignoriert `user-scalable=no` teilweise – daher zusätzlich die WebKit-Gesten abfangen.
 * Doppeltippen wird per CSS (touch-action) und Viewport unterbunden; Klicks bleiben unverzögert.
 * Bodygraph und 3D-Ansicht zoomen weiterhin über eigene Pointer-Gesten (touch-action: none).
 */
const block = (e: Event) => e.preventDefault(); // WebKit-Gesten zoomen nur die Seite – eigene Zoom-Gesten laufen über Pointer-Events weiter
['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => document.addEventListener(n, block, { passive: false }));
// Zwei Finger: nie Seiten-Zoom oder -Scrollen – auch über dem Bodygraph, dessen Zwei-Finger-Zoom über Pointer-Events läuft
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
export {};
