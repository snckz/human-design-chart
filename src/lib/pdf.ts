/**
 * PDF-Reports, vollständig im Browser erzeugt (jsPDF, MIT). Wird nur bei Bedarf geladen.
 * Gestaltung: ruhiges Druckbild – Weiß, Mitternachtsblau, Champagner-Gold als Akzent.
 */
import { jsPDF } from 'jspdf';
import { CENTERS, PLANETS, activationsAt, type Chart, type CenterId } from '../engine/hd';
import { composite } from '../engine/relations';
import * as C from '../data/content.de';
import { personalTransit } from './analysis';
import { chartFor, type Profile } from './store';
import { bodygraphPng } from '../ui/bodygraphImage';
import { marksFrom } from '../ui/Bodygraph';
import { crossLabel } from '../ui/details';
import { KINDS } from '../pages/Relations';

const INK = '#1E2433', MUTED = '#6B7280', GOLD = '#B08D55', NAVY = '#111B32', RULE = '#E3DCCD';
const M = 18, PW = 210, PH = 297, CW = PW - 2 * M;
const pad = (n: number) => String(n).padStart(2, '0');

/** Zeichen, die die Standardschrift (WinAnsi) nicht kennt, sauber ersetzen. */
const TRANSLIT: Record<string, string> = { 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ı': 'i', 'İ': 'I', 'ħ': 'h', 'Ħ': 'H', 'ŋ': 'ng', 'ſ': 's', 'ŀ': 'l', 'Ŀ': 'L', 'ĸ': 'k', 'Œ': 'OE', 'œ': 'oe', 'ș': 's', 'Ș': 'S', 'ț': 't', 'Ț': 'T' };
/** Latin-1 bleibt erhalten, alles andere wird – wo möglich – ohne diakritische Zeichen geschrieben (Łódź → Lodz). */
const latin = (s: string) => s.replace(/[^\x00-\u00FF„“”‘’‚–—…•€™]/g, (ch) => TRANSLIT[ch] ?? ch.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
const clean = (s: string) => latin(s.replace(/→/g, '->').replace(/↔/g, '<->').replace(/≈/g, 'ca.')).replace(/[☉⊕☊☋☽☿♀♂♃♄♅♆♇︎]/g, '').replace(/[  ]/g, ' ')
  .replace(/[^\x20-\x7E -ÿ„“”‘’‚–—…•€™\n]/g, '');

class Doc {
  pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  y = M;
  constructor(public title: string) { this.pdf.setProperties({ title: clean(title), creator: 'Human Design Chart', author: 'Human Design Chart' }); this.pdf.setLineHeightFactor(1.42); }
  ensure(h: number) { if (this.y + h > PH - M - 8) { this.pdf.addPage(); this.y = M; } }
  font(size: number, style: 'normal' | 'bold' | 'italic' = 'normal', color = INK, family: 'helvetica' | 'times' = 'helvetica') { this.pdf.setFont(family, style); this.pdf.setFontSize(size); this.pdf.setTextColor(color); }
  lines(text: string, w = CW) { return this.pdf.splitTextToSize(clean(text), w) as string[]; }
  lh(size: number) { return size * 0.3528 * 1.42; }
  eyebrow(t: string) { this.ensure(8); this.font(7.5, 'bold', GOLD); this.pdf.setCharSpace(0.6); this.pdf.text(clean(t.toUpperCase()), M, this.y, { baseline: 'top' }); this.pdf.setCharSpace(0); this.y += 5; }
  h1(t: string) { this.ensure(14); this.font(22, 'normal', NAVY, 'times'); const l = this.lines(t); this.pdf.text(l, M, this.y, { baseline: 'top' }); this.y += l.length * this.lh(22) + 1; }
  h2(t: string) { this.ensure(28); this.y += 3; this.font(15, 'normal', NAVY, 'times'); this.pdf.text(clean(t), M, this.y, { baseline: 'top' }); this.y += this.lh(15) + 0.5; this.rule(); this.y += 2.5; }
  h3(t: string, right?: string) { this.ensure(10); this.font(10.5, 'bold', INK); this.pdf.text(clean(t), M, this.y, { baseline: 'top' }); if (right) { this.font(9, 'normal', MUTED); this.pdf.text(clean(right), PW - M, this.y + 0.4, { baseline: 'top', align: 'right' }); } this.y += this.lh(10.5); }
  p(t: string, o: { size?: number; color?: string; style?: 'normal' | 'italic' | 'bold'; indent?: number; gap?: number } = {}) {
    const size = o.size ?? 9.5, x = M + (o.indent ?? 0); this.font(size, o.style ?? 'normal', o.color ?? INK);
    const l = this.lines(t, CW - (o.indent ?? 0)), h = this.lh(size);
    for (const line of l) { this.ensure(h); this.pdf.text(line, x, this.y, { baseline: 'top' }); this.y += h; }
    this.y += o.gap ?? 2;
  }
  /** Höhe eines Absatzes vorab berechnen (für zusammenhängende Blöcke). */
  measure(t: string, size = 9.5, indent = 0) { this.font(size); return this.lines(t, CW - indent).length * this.lh(size) + 2; }
  keep(h: number) { this.ensure(Math.min(h, PH - 2 * M - 20)); }
  bullet(t: string) { this.font(9.5, 'normal', GOLD); this.ensure(5); this.pdf.text('•', M + 1, this.y, { baseline: 'top' }); this.p(t, { indent: 5, gap: 1 }); }
  rule(color = RULE) { this.pdf.setDrawColor(color); this.pdf.setLineWidth(0.25); this.pdf.line(M, this.y, PW - M, this.y); }
  kv(rows: [string, string][], x = M, w = CW, labelW = 34) {
    for (const [k, v] of rows) {
      this.font(8.5, 'normal', MUTED); const vl = (() => { this.font(9.5, 'bold', INK); return this.lines(v, w - labelW); })();
      const h = Math.max(1, vl.length) * this.lh(9.5) + 1.6; this.ensure(h);
      this.font(8.5, 'normal', MUTED); this.pdf.text(clean(k), x, this.y + 0.4, { baseline: 'top' });
      this.font(9.5, 'bold', INK); this.pdf.text(vl, x + labelW, this.y, { baseline: 'top' });
      this.y += h;
    }
  }
  footer(subtitle: string) {
    const n = this.pdf.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      this.pdf.setPage(i); this.pdf.setDrawColor(RULE); this.pdf.setLineWidth(0.25); this.pdf.line(M, PH - 12, PW - M, PH - 12);
      this.font(7.5, 'normal', MUTED); this.pdf.text(clean(`Human Design Chart · ${subtitle}`), M, PH - 8, { baseline: 'top' });
      this.pdf.text(`Seite ${i} von ${n}`, PW - M, PH - 8, { baseline: 'top', align: 'right' });
    }
  }
  blob() { return this.pdf.output('blob'); }
}

const nameOf = (n: string, fb = 'Ohne Namen') => clean(n).trim() || fb;
const birthLine = (p: Profile) => `${pad(p.d)}.${pad(p.mo)}.${p.y} · ${p.noTime ? 'Geburtszeit unbekannt (12:00)' : `${pad(p.h)}:${pad(p.mi)} Uhr`} · ${p.place || p.tz.replace(/_/g, ' ')}`;
const actStr = (a: { gate: number; line: number }) => `${a.gate}.${a.line}`;

function cover(d: Doc, label: string, name: string, sub: string) {
  d.font(8, 'bold', GOLD); d.pdf.setCharSpace(1.2); d.pdf.text('HUMAN DESIGN CHART', M, d.y, { baseline: 'top' }); d.pdf.setCharSpace(0);
  d.font(8, 'normal', MUTED); d.pdf.text(clean(label), PW - M, d.y, { baseline: 'top', align: 'right' }); d.y += 10;
  d.font(30, 'normal', NAVY, 'times'); const l = d.lines(nameOf(name)); d.pdf.text(l, M, d.y, { baseline: 'top' }); d.y += l.length * d.lh(30);
  d.font(10, 'normal', MUTED); d.pdf.text(clean(sub), M, d.y, { baseline: 'top' }); d.y += 7;
  d.pdf.setDrawColor(GOLD); d.pdf.setLineWidth(0.5); d.pdf.line(M, d.y, M + 24, d.y); d.y += 7;
}

async function graphBlock(d: Doc, chart: Chart, extra: { mark: 't' | 'b'; gates: number[] } | null, facts: [string, string][]) {
  const marks = marksFrom([{ mark: 'd', gates: chart.des.map((a) => a.gate) }, { mark: 'p', gates: chart.pers.map((a) => a.gate) }, ...(extra ? [extra] : [])]);
  const img = await bodygraphPng(marks);
  const w = 74, h = w * (img.h / img.w), top = d.y;
  d.pdf.addImage(img.data, 'JPEG', M, top, w, h, undefined, 'FAST');
  d.y = top + 2; d.kv(facts, M + w + 8, CW - w - 8, 30);
  d.y = Math.max(d.y, top + h) + 4;
}

function planetTable(d: Doc, chart: Chart) {
  d.ensure(PLANETS.length * 5.2 + 26); // Tabelle nicht über zwei Seiten verteilen
  d.h2('Planetenaktivierungen');
  const colW = [30, 30, 30], x0 = M; d.ensure(8);
  d.font(8, 'bold', MUTED); d.pdf.text('PLANET', x0, d.y, { baseline: 'top' }); d.pdf.setTextColor('#C0392B'); d.pdf.text('DESIGN', x0 + 42, d.y, { baseline: 'top' });
  d.pdf.setTextColor(INK); d.pdf.text('PERSÖNLICHKEIT', x0 + 42 + colW[1] + 6, d.y, { baseline: 'top' }); d.pdf.setTextColor(MUTED); d.pdf.text('TOR (PERSÖNLICHKEIT)', x0 + 120, d.y, { baseline: 'top' }); d.y += 5;
  PLANETS.forEach((pl, i) => {
    d.ensure(5.2); d.font(9, 'normal', INK); d.pdf.text(clean(pl.name), x0, d.y, { baseline: 'top' });
    d.font(9, 'bold', '#C0392B'); d.pdf.text(actStr(chart.des[i]), x0 + 42, d.y, { baseline: 'top' });
    d.font(9, 'bold', INK); d.pdf.text(actStr(chart.pers[i]), x0 + 42 + colW[1] + 6, d.y, { baseline: 'top' });
    d.font(8.5, 'normal', MUTED); d.pdf.text(clean(C.GATES[chart.pers[i].gate][0]), x0 + 120, d.y + 0.3, { baseline: 'top' });
    d.y += 5.2;
  });
  d.y += 2;
}

function basics(chart: Chart): [string, string][] {
  const T = C.TYPES[chart.type], A = C.AUTHORITIES[chart.authority];
  return [['Typ', T.name], ['Strategie', T.strategy], ['Autorität', A.name], ['Profil', `${chart.profile} · ${C.LINES[+chart.profile[0]].name} / ${C.LINES[+chart.profile[2]].name}`],
    ['Definition', C.DEFINITIONS[chart.definition][0]], ['Signatur', T.signature], ['Nicht-Selbst', T.notSelf], ['Inkarnationskreuz', `${crossLabel(chart)} (${chart.crossGates.slice(0, 2).join('/')} | ${chart.crossGates.slice(2).join('/')})`]];
}

export async function chartReport(profile: Profile, detail: boolean): Promise<Blob> {
  const { chart } = chartFor(profile), T = C.TYPES[chart.type], A = C.AUTHORITIES[chart.authority];
  const d = new Doc(`Human Design Report – ${nameOf(profile.name)}`);
  cover(d, detail ? 'Ausführlicher Report' : 'Kompakt-Report', profile.name, birthLine(profile));
  await graphBlock(d, chart, null, basics(chart));
  d.font(7.5, 'normal', MUTED); d.pdf.text('Rot = Design (unbewusst) · Schwarz = Persönlichkeit (bewusst) · Gold = definiertes Zentrum', M, d.y, { baseline: 'top' }); d.y += 6;

  d.h2(`Typ: ${T.name}`);
  d.p(T.short, { size: 10.5 });
  if (detail) T.detail.forEach((x) => d.p(x));
  d.p(`Aura: ${T.aura}. Häufigkeit: ${T.share}.`, { color: MUTED, size: 9 });
  d.h3('Im Alltag'); T.tips.forEach((x) => d.bullet(x)); d.y += 2;
  d.h2(`Autorität: ${A.name}`); d.p(A.short, { size: 10.5 }); if (detail) d.p(A.detail);
  d.h2(`Profil ${chart.profile}`); d.p(C.PROFILES[chart.profile] ?? '');
  [+chart.profile[0], +chart.profile[2]].forEach((n, i) => d.p(`${i ? 'Unbewusst' : 'Bewusst'} – Linie ${n}, ${C.LINES[n].name}: ${C.LINES[n].short}`, { indent: 0 }));
  d.h2(`Definition: ${C.DEFINITIONS[chart.definition][0]}`); d.p(C.DEFINITIONS[chart.definition][1]);
  d.h2('Inkarnationskreuz'); d.h3(crossLabel(chart), `${C.CROSS_ANGLE[chart.angle][0]} · ${chart.crossGates.slice(0, 2).join('/')} | ${chart.crossGates.slice(2).join('/')}`);
  d.p(C.CROSS_ANGLE[chart.angle][1]);
  if (detail) chart.crossGates.forEach((g, i) => d.p(`${['Persönlichkeits-Sonne', 'Persönlichkeits-Erde', 'Design-Sonne', 'Design-Erde'][i]}: Tor ${g} – ${C.GATES[g][0]}. ${C.GATES[g][1]}`, { size: 9 }));

  d.h2('Zentren');
  (CENTERS as CenterId[]).forEach((c) => {
    const def = chart.defined.includes(c), X = C.CENTERS[c];
    d.keep(d.lh(10.5) + d.measure(def ? X.def : X.undef, 9) + (!def && detail ? d.measure(X.q, 9) + 4 : 0));
    d.h3(`${X.name} – ${def ? 'definiert' : 'offen'}`, X.theme);
    d.p(def ? X.def : X.undef, { size: 9 });
    if (!def && detail) d.p(`Frage an dich: ${X.q}`, { size: 9, style: 'italic', color: MUTED });
  });

  d.h2(`Kanäle (${chart.channels.length})`);
  if (!chart.channels.length) d.p('Keine definierten Kanäle – alle Zentren sind offen.');
  chart.channels.forEach((ch) => { const [n, circ, mean] = C.CHANNELS[ch.key]; d.keep(d.lh(10.5) + d.measure(mean, 9)); d.h3(`${ch.key} · ${n}`, circ); d.p(mean, { size: 9 }); });

  if (detail) {
    d.h2('Aktivierte Tore');
    const gates = Object.keys(chart.gates).map(Number).sort((a, b) => a - b);
    gates.forEach((g) => {
      const G = C.GATES[g], st = chart.gates[g];
      const who = st.acts.map((a) => `${PLANETS.find((p) => p.id === a.planet)!.name} ${a.side === 'p' ? 'P' : 'D'} ${a.gate}.${a.line}`).join(', ');
      d.keep(d.lh(10.5) + d.measure(G[1], 9) + d.measure(`Schatten: ${G[2]} · Gabe: ${G[3]} · Siddhi: ${G[4]}`, 8.5) + d.measure(who, 8));
      d.h3(`Tor ${g} · ${G[0]}`, st.p && st.d ? 'bewusst + unbewusst' : st.p ? 'bewusst' : 'unbewusst');
      d.p(G[1], { size: 9, gap: 0.5 });
      d.p(`Schatten: ${G[2]} · Gabe: ${G[3]} · Siddhi: ${G[4]}`, { size: 8.5, color: MUTED, gap: 0.5 });
      d.p(who, { size: 8, color: MUTED });
    });
    if (chart.hanging.length) { d.h2('Hängende Tore'); d.p('Diese Tore warten auf ihr Gegenstück. Menschen oder Transite, die das Partnertor mitbringen, aktivieren den ganzen Kanal.', { size: 9 }); chart.hanging.forEach((h) => d.bullet(`Tor ${h.gate} (${C.GATES[h.gate][0]}) – Partnertor ${h.partners.join(' oder ')}`)); }
    d.h2('Variablen');
    (['digestion', 'environment', 'motivation', 'perspective'] as const).forEach((k) => {
      const v = chart.variables[k], V = C.VARIABLES[k];
      d.keep(d.lh(10.5) + d.measure(v.dir === 'L' ? V.L : V.R, 9));
      d.h3(`${V.name}: ${V.colors[v.color - 1]} · Pfeil ${v.dir === 'L' ? 'links' : 'rechts'}`, `${V.from} · Farbe ${v.color}, Ton ${v.tone}`);
      d.p(v.dir === 'L' ? V.L : V.R, { size: 9 });
    });
    planetTable(d, chart);
  }
  d.h2('Hinweis');
  d.p('Human Design ist ein spirituelles Selbstreflexionssystem und wissenschaftlich nicht belegt. Die Texte sind Denkanstöße und ersetzen keine medizinische oder psychologische Beratung. Berechnet lokal mit geozentrischen, scheinbaren Positionen und wahrem Mondknoten.', { size: 8.5, color: MUTED });
  d.footer(nameOf(profile.name, 'Report'));
  return d.blob();
}

export async function relationReport(a: Profile, b: Profile): Promise<Blob> {
  const A = chartFor(a).chart, B = chartFor(b).chart, res = composite(A, B);
  const nA = nameOf(a.name, 'Person A'), nB = nameOf(b.name, 'Person B');
  const d = new Doc(`Beziehungs-Report – ${nA} & ${nB}`);
  cover(d, 'Beziehungs-Report', `${nA} & ${nB}`, `${C.TYPES[A.type].name} ${A.profile} · ${C.TYPES[B.type].name} ${B.profile}`);
  const marks = marksFrom([{ mark: 'p', gates: res.gatesA }, { mark: 'b', gates: res.gatesB }]);
  const img = await bodygraphPng(marks);
  const w = 74, h = w * (img.h / img.w), top = d.y;
  d.pdf.addImage(img.data, 'JPEG', M, top, w, h, undefined, 'FAST');
  d.y = top + 2;
  d.kv([[nA, `${C.TYPES[A.type].name} · ${C.AUTHORITIES[A.authority].name}`], [nB, `${C.TYPES[B.type].name} · ${C.AUTHORITIES[B.authority].name}`],
    ['Gemeinsam', `${res.defined.length} von 9 Zentren definiert`], ['Verbindung', C.DEFINITIONS[res.definition][0]], ...KINDS.map(([k, n]) => [n, String(res.channels.filter((x) => x.kind === k).length)] as [string, string])], M + w + 8, CW - w - 8, 30);
  d.y = Math.max(d.y, top + h) + 2;
  d.font(7.5, 'normal', MUTED); d.pdf.text(clean(`Schwarz = ${nA} · Blau = ${nB}`), M, d.y, { baseline: 'top' }); d.y += 6;
  KINDS.forEach(([k, n, txt]) => {
    const l = res.channels.filter((x) => x.kind === k); if (!l.length) return;
    d.h2(`${n} (${l.length})`); d.p(txt, { color: MUTED, size: 9 });
    l.forEach((x) => { const [cn, , mean] = C.CHANNELS[x.key]; d.keep(d.lh(10.5) + d.measure(mean, 9)); d.h3(`${x.key} · ${cn}`, k === 'electromagnetic' ? `${nA}: Tor ${res.gatesA.has(x.a) ? x.a : x.b} · ${nB}: Tor ${res.gatesA.has(x.a) ? x.b : x.a}` : k === 'companionship' ? 'bei beiden' : `Kanal von ${x.owner === 'A' ? nA : nB}`); d.p(mean, { size: 9 }); });
  });
  d.h2('Zentren');
  if (res.sharedCenters.length) d.p(`Bei beiden definiert: ${res.sharedCenters.map((c) => C.CENTERS[c].name).join(', ')}.`);
  if (res.newCenters.length) d.p(`Erst gemeinsam definiert: ${res.newCenters.map((c) => C.CENTERS[c].name).join(', ')}. Diese Themen entstehen vor allem, wenn ihr zusammen seid.`);
  const openBoth = (CENTERS as CenterId[]).filter((c) => !res.defined.includes(c));
  if (openBoth.length) d.p(`Auch gemeinsam offen: ${openBoth.map((c) => C.CENTERS[c].name).join(', ')}. Hier nehmt ihr beide Einflüsse von außen auf.`);
  d.h2('Strategien im Miteinander');
  [[nA, A], [nB, B]].forEach(([n, ch]) => { const c = ch as Chart; d.h3(String(n), C.TYPES[c.type].name); d.p(`${C.TYPES[c.type].strategy}. ${C.AUTHORITIES[c.authority].short}`, { size: 9 }); });
  d.h2('Hinweis'); d.p('Ein Composite beschreibt Energien zwischen zwei Menschen, keine Bewertung der Beziehung. Nutze die Begriffe als Gesprächsanlass.', { size: 8.5, color: MUTED });
  d.footer(`${nA} & ${nB}`);
  return d.blob();
}

export async function transitReport(profile: Profile, when: Date): Promise<Blob> {
  const { chart } = chartFor(profile), transit = activationsAt(when), pt = personalTransit(chart, transit);
  const d = new Doc(`Transit-Report – ${nameOf(profile.name)}`);
  const day = when.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + when.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  cover(d, 'Transit-Report', profile.name, day);
  const sun = transit[0];
  await graphBlock(d, chart, { mark: 't', gates: transit.map((a) => a.gate) }, [
    ['Sonne', `${actStr(sun)} · ${C.GATES[sun.gate][0]}`], ['Erde', `${actStr(transit[1])} · ${C.GATES[transit[1].gate][0]}`], ['Mond', `${actStr(transit[4])} · ${C.GATES[transit[4].gate][0]}`],
    ['Neue Kanäle', String(pt.newChannels.length)], ['Verstärkte Tore', String(pt.echoes.length)], ['Typ', C.TYPES[chart.type].name]]);
  d.font(7.5, 'normal', MUTED); d.pdf.text('Rot/Schwarz = dein Chart · Blau = Transite', M, d.y, { baseline: 'top' }); d.y += 6;
  d.h2(`Tagesenergie: Tor ${sun.gate} · ${C.GATES[sun.gate][0]}`); d.p(C.GATES[sun.gate][1]); d.p(`Schatten: ${C.GATES[sun.gate][2]} · Gabe: ${C.GATES[sun.gate][3]} · Siddhi: ${C.GATES[sun.gate][4]}`, { color: MUTED, size: 9 });
  d.h2('Für dich');
  if (!pt.newChannels.length && !pt.echoes.length) d.p('Zu diesem Zeitpunkt vervollständigen keine Transite einen deiner Kanäle.');
  pt.newChannels.forEach((c) => { d.keep(d.lh(10.5) + d.measure(C.CHANNELS[c.key][2], 9) + 6); d.h3(`Kanal ${c.key} · ${C.CHANNELS[c.key][0]}`, c.by.join(', ')); d.p(`${c.viaTransitOnly ? 'Entsteht ganz durch Transite.' : 'Ergänzt ein hängendes Tor aus deinem Chart.'} ${C.CHANNELS[c.key][2]}`, { size: 9 }); });
  if (pt.echoes.length) { d.h3('Verstärkte Tore'); pt.echoes.forEach((a) => d.bullet(`Tor ${a.gate} (${C.GATES[a.gate][0]}) durch ${PLANETS.find((p) => p.id === a.planet)!.name}`)); }
  if (pt.newCenters.length) d.p(`Vorübergehend definiert: ${pt.newCenters.map((c) => C.CENTERS[c].name).join(', ')}.`);
  d.h2('Alle Planeten');
  PLANETS.forEach((pl, i) => { d.ensure(5.2); d.font(9, 'normal', INK); d.pdf.text(clean(pl.name), M, d.y, { baseline: 'top' }); d.font(9, 'bold', '#2F6FB0'); d.pdf.text(actStr(transit[i]), M + 34, d.y, { baseline: 'top' }); d.font(8.5, 'normal', MUTED); d.pdf.text(clean(C.GATES[transit[i].gate][0]), M + 52, d.y + 0.3, { baseline: 'top' }); d.y += 5.2; });
  d.footer(`Transite ${when.toLocaleDateString('de-DE')}`);
  return d.blob();
}

/** Kann das Gerät Dateien über das Teilen-Menü weitergeben (iPhone, iPad, Android)? */
export function canShareFile(blob: Blob, filename: string) {
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  try { return !!nav.canShare?.({ files: [new File([blob], filename, { type: 'application/pdf' })] }); } catch { return false; }
}
/** Muss direkt aus einem Tipp heraus aufgerufen werden (sonst blockiert Safari das Teilen-Menü). */
export async function sharePdf(blob: Blob, filename: string): Promise<'shared' | 'cancelled' | 'failed'> {
  try { await navigator.share({ files: [new File([blob], filename, { type: 'application/pdf' })], title: filename }); return 'shared'; }
  catch (e) { return (e as Error).name === 'AbortError' ? 'cancelled' : 'failed'; }
}
export function downloadPdf(blob: Blob, filename: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
