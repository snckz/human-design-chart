/** Detail-Sheets: alle Inhalte stammen aus den echten Chart-Daten und der Wissensdatenbank (regelbasiert, keine KI). */
import { BookOpen, Star } from 'lucide-preact';
import { CENTER_GATES, CHANNELS, GATE_CENTER, PLANETS, type Chart, type CenterId, type PlanetId, type Side } from '../engine/hd';
import * as C from '../data/content.de';
import { sheet } from './kit';
import { go } from '../lib/router';
import { toggleFavorite, useStore } from '../lib/store';
import type { VarKey } from './Bodygraph';

const pname = (id: PlanetId) => PLANETS.find((p) => p.id === id)!.name;
const glyph = (id: PlanetId) => PLANETS.find((p) => p.id === id)!.glyph + '︎';
const sideTxt = (s: Side) => (s === 'p' ? 'bewusst (Persönlichkeit)' : 'unbewusst (Design)');

function Actions({ article, fav }: { article: string; fav?: string }) {
  const favs = useStore((s) => s.favorites);
  return (
    <div class="grid2" style={{ marginTop: 20 }}>
      <button class="btn" type="button" onClick={() => { sheet.close(); go('akademie', article); }}><BookOpen />Akademie</button>
      {fav ? <button class="btn" type="button" aria-pressed={favs.includes(fav)} onClick={() => toggleFavorite(fav)}><Star fill={favs.includes(fav) ? 'currentColor' : 'none'} />{favs.includes(fav) ? 'Gemerkt' : 'Merken'}</button> : <span />}
    </div>
  );
}
function Spectrum({ g }: { g: number }) {
  const x = C.GATES[g];
  return <div class="spectrum" aria-label="Genschlüssel-Spektrum"><div><small>Schatten</small><b>{x[2]}</b></div><div><small>Gabe</small><b>{x[3]}</b></div><div><small>Siddhi</small><b>{x[4]}</b></div></div>;
}

/** Regelbasierte persönliche Einordnung eines Tores. */
function gateNotes(chart: Chart, g: number): string[] {
  const st = chart.gates[g], out: string[] = [];
  if (!st) { out.push('Dieses Tor ist in deinem Chart nicht aktiviert. Du erlebst sein Thema eher über andere Menschen oder Transite.'); return out; }
  const center = GATE_CENTER[g], defined = chart.defined.includes(center);
  const full = chart.channels.filter((c) => c.a === g || c.b === g);
  if (st.p && st.d) out.push('Es ist bewusst und unbewusst aktiviert – ein Thema, das dich deutlich prägt.');
  else out.push(`Es ist ${sideTxt(st.p ? 'p' : 'd')} aktiviert.`);
  if (full.length) out.push(`Es ist Teil deines definierten Kanals ${full.map((c) => `${c.key} (${C.CHANNELS[c.key][0]})`).join(', ')} – diese Energie ist dir konstant verfügbar.`);
  else {
    const partners = CHANNELS.filter((c) => c.includes(g)).map((c) => (c[0] === g ? c[1] : c[0]));
    out.push(`Es ist ein hängendes Tor. Menschen oder Transite mit Tor ${partners.join(' oder ')} vervollständigen den Kanal – das wird oft als Anziehung erlebt.`);
  }
  out.push(defined ? `Das ${C.CENTERS[center].name}-Zentrum ist bei dir definiert.` : `Das ${C.CENTERS[center].name}-Zentrum ist bei dir undefiniert – das Tor färbt, wie du dieses Thema bei anderen aufnimmst.`);
  if (chart.crossGates.includes(g)) out.push('Es gehört zu deinem Inkarnationskreuz (Sonne/Erde) und damit zu deinem Lebensthema.');
  return out;
}

export function openGate(chart: Chart | null, g: number, ctx?: { planet?: PlanetId; side?: Side | 't'; title?: string }) {
  const x = C.GATES[g], st = chart?.gates[g];
  const ch = CHANNELS.filter((c) => c.includes(g));
  sheet.open({ eyebrow: `Tor ${g} · ${C.CENTERS[GATE_CENTER[g]].name}`, title: x[0], key: 'g' + g + (ctx?.planet ?? ''), body: () => (
    <div>
      {ctx?.planet && <p><b><span class="sym">{glyph(ctx.planet)}</span> {pname(ctx.planet)}</b> {ctx.side === 't' ? '(Transit)' : ctx.side ? `(${sideTxt(ctx.side)})` : ''}: {C.PLANETS[ctx.planet]}.</p>}
      <p class="lead">{x[1]}</p>
      <Spectrum g={g} />
      {st && <><h4>Aktiviert durch</h4><div class="tags">{st.acts.map((a) => <span class="tag" key={a.side + a.planet}><span class={`dot ${a.side}`} />{pname(a.planet)} {a.gate}.{a.line} · Linie {a.line} {C.LINES[a.line].name}</span>)}</div></>}
      <h4>Kanäle</h4>
      <div class="tags">{ch.map(([a, b]) => { const k = `${a}-${b}`, def = !!chart && chart.channels.some((c) => c.key === k); return <span class={`tag${def ? ' gold' : ''}`} key={k}>{k} {C.CHANNELS[k][0]}{def ? ' · definiert' : ''}</span>; })}</div>
      {chart && <><h4>Für dich</h4>{gateNotes(chart, g).map((t, i) => <p key={i}>{t}</p>)}</>}
      <h4>Zum Nachdenken</h4>
      <p>Wo zeigt sich in deinem Alltag gerade „{x[2]}“ – und was hilft dir, eher „{x[3]}“ zu leben?</p>
      <Actions article={'tor-' + g} fav={'tor-' + g} />
    </div>) });
}

export function openCenter(chart: Chart | null, c: CenterId) {
  const X = C.CENTERS[c];
  const st = !chart ? null : chart.defined.includes(c) ? 'definiert' : chart.openCenters.includes(c) ? 'offen' : 'undefiniert';
  const gs = chart ? CENTER_GATES[c].filter((g) => chart.gates[g]) : [];
  sheet.open({ eyebrow: `Zentrum${st ? ' · ' + st : ''}`, title: X.name, key: 'c' + c, body: () => (
    <div>
      <p class="lead">{X.theme} · {X.kind}</p>
      {st ? <p>{st === 'definiert' ? X.def : X.undef}</p> : <><p><b>Definiert:</b> {X.def}</p><p><b>Undefiniert:</b> {X.undef}</p></>}
      {st && st !== 'definiert' && <p><i>Frage für den Alltag: „{X.q}“</i></p>}
      <h4>Tore</h4>
      <div class="tags">{CENTER_GATES[c].map((g) => <button type="button" class={`tag${gs.includes(g) ? ' gold' : ''}`} key={g} onClick={() => openGate(chart, g)}>{g} {C.GATES[g][0]}</button>)}</div>
      <Actions article={'zentrum-' + c} fav={'zentrum-' + c} />
    </div>) });
}

export function openChannel(chart: Chart | null, k: string) {
  const [a, b] = k.split('-').map(Number), [n, circ, m] = C.CHANNELS[k];
  const has = (g: number) => !!chart?.gates[g];
  const status = !chart ? null : has(a) && has(b) ? 'definiert' : has(a) || has(b) ? 'halb aktiviert (hängendes Tor)' : 'nicht aktiviert';
  sheet.open({ eyebrow: `Kanal ${k}${status ? ' · ' + status : ''}`, title: n, key: 'k' + k, body: () => (
    <div>
      <p class="lead">{m}</p>
      <dl class="kv"><dt>Verbindet</dt><dd>{C.CENTERS[GATE_CENTER[a]].name} ↔ {C.CENTERS[GATE_CENTER[b]].name}</dd><dt>Schaltkreis</dt><dd>{circ}</dd></dl>
      <h4>Tore</h4>
      <div class="tags">{[a, b].map((g) => <button type="button" class={`tag${has(g) ? ' gold' : ''}`} key={g} onClick={() => openGate(chart, g)}>{g} {C.GATES[g][0]}{chart?.gates[g] ? ` · ${chart.gates[g].p && chart.gates[g].d ? 'beides' : chart.gates[g].p ? 'bewusst' : 'unbewusst'}` : ''}</button>)}</div>
      <Actions article={'kanal-' + k} fav={'kanal-' + k} />
    </div>) });
}

export function openVariable(chart: Chart, k: VarKey) {
  const v = chart.variables[k], X = C.VARIABLES[k];
  sheet.open({ eyebrow: 'Variable · fortgeschritten', title: X.name, key: 'v' + k, body: () => (
    <div>
      <p class="lead">Pfeil nach {v.dir === 'L' ? 'links' : 'rechts'}: {v.dir === 'L' ? X.L : X.R}.</p>
      <dl class="kv"><dt>Farbe</dt><dd>{v.color} · {X.colors[v.color - 1]}</dd><dt>Ton</dt><dd>{v.tone}</dd><dt>Basis</dt><dd>{v.base}</dd><dt>Quelle</dt><dd>{X.from}</dd></dl>
      <p class="note warn" style={{ marginTop: 16 }}>Variablen hängen stark an der exakten Geburtszeit – wenige Minuten können sie verändern.</p>
      <Actions article="variablen-ueberblick" />
    </div>) });
}

export function openType(chart: Chart) {
  const T = C.TYPES[chart.type];
  sheet.open({ eyebrow: 'Energietyp', title: T.name, key: 'type', body: () => (
    <div>
      <p class="lead">{T.short}</p>
      {T.detail.map((p, i) => <p key={i}>{p}</p>)}
      <dl class="kv"><dt>Strategie</dt><dd>{T.strategy}</dd><dt>Aura</dt><dd>{T.aura}</dd><dt>Signatur</dt><dd>{T.signature}</dd><dt>Nicht-Selbst</dt><dd>{T.notSelf}</dd><dt>Häufigkeit</dt><dd>{T.share}</dd></dl>
      <h4>Im Alltag</h4>{T.tips.map((t, i) => <p key={i}>• {t}</p>)}
      <Actions article={'typ-' + chart.type} />
    </div>) });
}
export function openAuthority(chart: Chart) {
  const A = C.AUTHORITIES[chart.authority];
  sheet.open({ eyebrow: 'Innere Autorität', title: A.name, key: 'auth', body: () => (<div><p class="lead">{A.short}</p><p>{A.detail}</p><Actions article={'autoritaet-' + chart.authority} /></div>) });
}
export function openProfile(chart: Chart) {
  const [a, b] = chart.profile.split('/').map(Number);
  sheet.open({ eyebrow: 'Profil', title: `${chart.profile} · ${C.LINES[a].name} / ${C.LINES[b].name}`, key: 'prof', body: () => (
    <div><p class="lead">{C.PROFILES[chart.profile]}</p><p><b>Linie {a} – bewusst:</b> {C.LINES[a].short}</p><p><b>Linie {b} – unbewusst:</b> {C.LINES[b].short}</p>
      <p class="muted">Abgeleitet aus Persönlichkeits-Sonne {chart.pers[0].gate}.{chart.pers[0].line} und Design-Sonne {chart.des[0].gate}.{chart.des[0].line}.</p>
      <Actions article={'profil-' + chart.profile.replace('/', '-')} /></div>) });
}
export function crossLabel(chart: Chart) { return chart.crossName || { rac: 'Rechtwinkliges Kreuz', jxt: 'Juxtapositionskreuz', lax: 'Linkswinkliges Kreuz' }[chart.angle]; }
export function openCross(chart: Chart) {
  const cg = chart.crossGates;
  sheet.open({ eyebrow: 'Inkarnationskreuz', title: crossLabel(chart), key: 'cross', body: () => (
    <div><p class="lead">{C.CROSS_ANGLE[chart.angle][1]}</p>
      {[['Persönlichkeit · Sonne', cg[0]], ['Persönlichkeit · Erde', cg[1]], ['Design · Sonne', cg[2]], ['Design · Erde', cg[3]]].map(([k, g]) => (
        <button type="button" class="row" key={k as string} onClick={() => openGate(chart, g as number)} style={{ paddingLeft: 0, paddingRight: 0 }}>
          <span class="gatebadge sm num">{g}</span><span class="t"><b>{C.GATES[g as number][0]}</b><small>{k} · Gabe: {C.GATES[g as number][3]}</small></span></button>))}
      {!chart.crossName && <p class="note" style={{ marginTop: 12 }}>Diese Tor-Kombination passt zu keinem der klassischen Kreuznamen – angezeigt werden Winkel und Tore.</p>}
      <Actions article="kreuze-ueberblick" /></div>) });
}
export function openDefinition(chart: Chart) {
  const D = C.DEFINITIONS[chart.definition];
  const br = [...new Set(chart.bridges.filter((b) => b.have).map((b) => b.need as number))];
  sheet.open({ eyebrow: 'Definition', title: D[0], key: 'def', body: () => (
    <div><p class="lead">{D[1]}</p>
      {chart.components.map((cp, i) => <p key={i}><b>Bereich {i + 1}:</b> {cp.map((c) => C.CENTERS[c].name).join(' + ')}</p>)}
      {br.length > 0 && <p class="note">Menschen mit Tor {br.join(', ')} verbinden deine getrennten Bereiche.</p>}
      <Actions article={'definition-' + chart.definition} /></div>) });
}
export function openPlanetMeaning(id: PlanetId) {
  sheet.open({ eyebrow: 'Planet', title: pname(id), key: 'pl' + id, body: () => <div><p class="lead">{C.PLANETS[id]}.</p><Actions article="planeten-ueberblick" /></div> });
}
