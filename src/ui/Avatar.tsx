/** Profilbild: eigenes Foto (lokal gespeichert) oder Initialen auf ruhiger, aus dem Namen abgeleiteter Farbe. */
const TONES = ['#2B3A55', '#3A3550', '#2F4A48', '#4A3B33', '#33405A', '#44394A', '#2E4152', '#4A4436'];
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
export function Avatar({ name, src, size = 36 }: { name: string; src?: string; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (src) return <img class="avatar" src={src} alt="" width={size} height={size} style={style} />;
  return <span class="avatar" aria-hidden="true" style={{ ...style, background: TONES[hash(name || '?') % TONES.length] }}>{initials(name || '?')}</span>;
}
