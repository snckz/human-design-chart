/** Bodygraph offscreen als PNG (für PDF-Reports) – gleiche Geometrie wie in der App, helle Druckfarben. */
import { render } from 'preact';
import { Bodygraph, type Marks, type Palette } from './Bodygraph';

export const PRINT: Palette = { p: '#1B1F2A', d: '#C0392B', t: '#2F6FB0', b: '#2F6FB0', def: '#CDB27E', defInk: '#2A2418', undef: '#FFFFFF', line: '#B9B2A4', channel: '#E8E2D6', ink: '#6B6F78', bg: '#FFFFFF', classic: false };

export async function bodygraphPng(marks: Marks, opts: { palette?: Palette; scale?: number } = {}): Promise<{ data: string; w: number; h: number }> {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:372px;height:652px;pointer-events:none;';
  document.body.appendChild(host);
  try {
    render(<Bodygraph marks={marks} palette={opts.palette ?? PRINT} label="Bodygraph" />, host);
    const svg = host.querySelector('svg')!;
    const scale = opts.scale ?? 3, W = 372 * scale, H = 652 * scale;
    svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H));
    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    await img.decode();
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d')!; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H); ctx.drawImage(img, 0, 0, W, H);
    return { data: c.toDataURL('image/jpeg', 0.92), w: W, h: H };
  } finally { render(null, host); host.remove(); }
}
