/** App-Zeichen: abstrakter Bodygraph in feiner Champagner-Geometrie. Dieselbe Form wie das App-Icon. */
export function Logo({ size = 32, animate = false }: { size?: number; animate?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="var(--c-gold)" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
      <circle class={animate ? 'ring' : undefined} cx="32" cy="32" r="29" pathLength={100} opacity=".55" />
      <g class={animate ? 'glyph' : undefined}>
        <path d="M32 11 38 20H26Z" />
        <path d="M26 23H38L32 32Z" />
        <rect x="27" y="35" width="10" height="9" rx="1.5" />
        <path d="M32 46.5 36 50.5 32 54.5 28 50.5Z" />
        <path d="M32 20v3M32 32v3M32 44v2.5" opacity=".7" />
      </g>
    </svg>
  );
}
