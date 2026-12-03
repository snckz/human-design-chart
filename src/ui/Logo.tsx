/** App-Zeichen: Ring + Bodygraph-Glyphe in Champagner-Gold – dieselbe Form wie App-Icon und Startbildschirm. */
let n = 0;
export function Logo({ size = 32, animate = false }: { size?: number; animate?: boolean }) {
  const id = `lg${++n}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" class="logo">
      <defs>
        <linearGradient id={id + 'g'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3E0B6" /><stop offset=".55" stop-color="#C9A66B" /><stop offset="1" stop-color="#A9844A" /></linearGradient>
        <linearGradient id={id + 'r'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3E0B6" stop-opacity=".95" /><stop offset=".5" stop-color="#C9A66B" stop-opacity=".4" /><stop offset="1" stop-color="#E7C98F" stop-opacity=".85" /></linearGradient>
      </defs>
      <circle class={animate ? 'ring' : undefined} cx="32" cy="32" r="28" pathLength={100} stroke={`url(#${id}r)`} stroke-width="2" />
      <g class={animate ? 'glyph' : undefined} fill={`url(#${id}g)`} stroke-linejoin="round">
        <path d="M32 11 38 20H26Z" />
        <path d="M26 23H38L32 32Z" />
        <rect x="27" y="35" width="10" height="9" rx="1.5" />
        <path d="M32 46.5 36 50.5 32 54.5 28 50.5Z" />
        <path d="M32 20v3M32 32v3M32 44v2.5" stroke="#E7C98F" stroke-width="1.4" stroke-linecap="round" />
      </g>
    </svg>
  );
}
