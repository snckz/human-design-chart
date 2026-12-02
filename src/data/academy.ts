/** Akademie: modulare Wissensdatenbank, generiert aus content.de.ts + eigenen Grundlagenartikeln. */
import { CENTER_GATES, CENTERS, CHANNELS, GATE_CENTER, PLANETS as PL } from '../engine/hd';
import * as C from './content.de';

export type Cat = 'grundlagen' | 'typen' | 'autoritaet' | 'profile' | 'zentren' | 'kanaele' | 'tore' | 'linien' | 'planeten' | 'variablen' | 'definition' | 'kreuze' | 'transite' | 'beziehungen';
export interface Article { id: string; cat: Cat; title: string; sub: string; body: string[]; related: string[] }
export const CATS: [Cat, string][] = [
  ['grundlagen', 'Grundlagen'], ['typen', 'Typen'], ['autoritaet', 'Autoritäten'], ['profile', 'Profile'], ['zentren', 'Zentren'],
  ['kanaele', 'Kanäle'], ['tore', 'Tore'], ['linien', 'Linien'], ['planeten', 'Planeten'], ['variablen', 'Variablen'],
  ['definition', 'Definition'], ['kreuze', 'Kreuze'], ['transite', 'Transite'], ['beziehungen', 'Beziehungen'],
];

const A: Article[] = [
  { id: 'was-ist-hd', cat: 'grundlagen', title: 'Was ist Human Design?', sub: 'Herkunft und Bausteine', related: ['persoenlichkeit-design', 'zentren-ueberblick'], body: [
    'Human Design wurde 1987 von Ra Uru Hu (Alan Krakower) beschrieben. Es verbindet vier ältere Systeme: die Astrologie als Rechengrundlage, das chinesische I Ging (64 Hexagramme → 64 Tore mit je sechs Linien), den kabbalistischen Lebensbaum (Verbindungspfade → Kanäle) und das Chakra-System (→ neun Zentren).',
    'Das Ergebnis ist der Bodygraph: eine Karte aus Zentren, Kanälen und Toren, die beschreibt, wie du Energie aufnimmst, verarbeitest und ausdrückst.',
    'Human Design ist ein spirituelles Modell zur Selbstreflexion. Es ist wissenschaftlich nicht belegt und ersetzt keine Beratung, Therapie oder Diagnose.'] },
  { id: 'persoenlichkeit-design', cat: 'grundlagen', title: 'Persönlichkeit und Design', sub: 'Zwei Zeitpunkte, 26 Aktivierungen', related: ['planeten-ueberblick', 'was-ist-hd'], body: [
    'Für ein Chart werden zwei Zeitpunkte berechnet: die Geburt (Persönlichkeit, bewusst) und der Moment rund 88 Tage davor, als die Sonne genau 88° zurückstand (Design, unbewusst).',
    'Für beide Zeitpunkte werden 13 Himmelskörper bestimmt – zusammen 26 Aktivierungen. In klassischen Charts ist die Persönlichkeit schwarz und das Design rot dargestellt; in dieser App ist die Persönlichkeit im dunklen Modus elfenbeinfarben.',
    'Die Persönlichkeit ist das, was du an dir kennst. Das Design wirkt eher körperlich und wird oft von anderen deutlicher wahrgenommen als von dir selbst.'] },
  { id: 'zentren-ueberblick', cat: 'grundlagen', title: 'Definiert, undefiniert, offen', sub: 'Wie Zentren gelesen werden', related: ['kanaele-ueberblick'], body: [
    'Ein Zentrum ist definiert, wenn es über mindestens einen vollständigen Kanal mit einem anderen Zentrum verbunden ist. Diese Energie ist konstant verfügbar.',
    'Undefinierte Zentren (mit einzelnen Toren) nehmen die Energie anderer auf und verstärken sie. Hier liegt Lernpotenzial – und die Stelle, an der man sich am leichtesten verbiegt.',
    'Offene Zentren haben gar keine aktivierten Tore. Sie sind vollständig empfänglich.'] },
  { id: 'kanaele-ueberblick', cat: 'grundlagen', title: 'Tore und Kanäle', sub: '64 Tore, 36 Kanäle', related: ['zentren-ueberblick', 'linien-ueberblick'], body: [
    'Die 64 Tore sind die Zahlen an den Zentren. Steht ein Planet in einem Tor, ist es aktiviert. Die Zahl nach dem Punkt ist die Linie (1–6).',
    'Ein Kanal verbindet zwei Tore in zwei Zentren. Sind beide Tore aktiviert, ist der Kanal definiert, und beide Zentren werden farbig. Ist nur eine Seite aktiviert, spricht man von einem hängenden Tor.',
    'Hat ein anderer Mensch das fehlende Gegentor, entsteht zwischen euch ein vollständiger Kanal – eine elektromagnetische Verbindung.'] },
  { id: 'planeten-ueberblick', cat: 'planeten', title: 'Die 13 Himmelskörper', sub: 'Was die Planeten färben', related: ['persoenlichkeit-design'], body: [
    'Die Sonne prägt mit rund 70 % am stärksten, die Erde erdet sie. Mond, Knoten und die persönlichen Planeten (Merkur, Venus, Mars) wirken individuell; Jupiter bis Pluto bewegen sich langsam und werden von ganzen Jahrgängen geteilt.',
    ...PL.map((p) => `${p.name}: ${C.PLANETS[p.id]}.`)] },
  { id: 'linien-ueberblick', cat: 'linien', title: 'Die sechs Linien', sub: 'Feinabstimmung jedes Tores', related: ['profile-ueberblick'], body: [
    'Jedes Tor hat sechs Linien. Die Linien der beiden Sonnen ergeben das Profil.', ...Object.entries(C.LINES).map(([n, l]) => `Linie ${n} – ${l.name}: ${l.short}`)] },
  { id: 'profile-ueberblick', cat: 'profile', title: 'Die zwölf Profile', sub: 'Linie der Persönlichkeits-Sonne / Linie der Design-Sonne', related: ['linien-ueberblick', 'kreuze-ueberblick'], body: [
    'Das Profil beschreibt die Rolle, in der du durchs Leben gehst. Es gibt zwölf Profile: 1/3, 1/4, 2/4, 2/5, 3/5, 3/6, 4/6, 4/1, 5/1, 5/2, 6/2 und 6/3.'] },
  { id: 'kreuze-ueberblick', cat: 'kreuze', title: 'Inkarnationskreuze', sub: 'Das Lebensthema aus Sonne und Erde', related: ['profile-ueberblick'], body: [
    'Das Inkarnationskreuz besteht aus den vier Toren von Sonne und Erde auf Persönlichkeits- und Design-Seite. Insgesamt gibt es 192 Kreuze.',
    ...Object.values(C.CROSS_ANGLE).map(([n, t]) => `${n}: ${t}`),
    'Die App benennt derzeit die 64 rechtwinkligen Kreuze. Für Juxtaposition- und linkswinklige Kreuze zeigt sie die vier Tore ohne Eigennamen.'] },
  { id: 'variablen-ueberblick', cat: 'variablen', title: 'Variablen', sub: 'Die vier Pfeile', related: [], body: [
    'Die Variablen werden aus Farbe und Ton von Sonne und Nordknoten berechnet. Links steht die Design-Seite (Ernährung, Umgebung), rechts die Persönlichkeit (Motivation, Perspektive). Ein Pfeil nach links gilt als fokussiert/aktiv, nach rechts als empfänglich/passiv.',
    ...Object.values(C.VARIABLES).map((v) => `${v.name} (aus ${v.from}): ${v.colors.join(', ')}. Links: ${v.L}. Rechts: ${v.R}.`),
    'Die Variablen reagieren sehr empfindlich auf die Geburtszeit. Bei unsicherer Uhrzeit solltest du sie nur als grobe Orientierung sehen.'] },
  { id: 'transite-ueberblick', cat: 'transite', title: 'Transite', sub: 'Das Wetter des Tages', related: ['kanaele-ueberblick'], body: [
    'Transite sind die aktuellen Positionen der Himmelskörper. Sie aktivieren Tore für alle Menschen gleichzeitig – wie ein gemeinsames Wetter.',
    'Trifft ein Transit-Tor auf ein hängendes Tor in deinem Chart, entsteht vorübergehend ein vollständiger Kanal. Diese Themen können sich an solchen Tagen deutlicher zeigen.',
    'Die Sonne wechselt etwa alle 5,7 Tage das Tor, der Mond etwa alle 10 Stunden.'] },
  { id: 'beziehungen-ueberblick', cat: 'beziehungen', title: 'Verbindungen zwischen zwei Menschen', sub: 'Vier Arten von Kanälen', related: ['kanaele-ueberblick'], body: [
    'Elektromagnetisch: Jede Person hat ein Tor des Kanals – gemeinsam entsteht der ganze Kanal. Oft als Anziehung erlebt, manchmal auch als Reibung.',
    'Begleitung: Beide haben denselben Kanal. Das schafft Vertrautheit und Verständnis in diesem Thema.',
    'Dominanz: Nur eine Person hat den Kanal, die andere keines der beiden Tore. Die zweite erlebt das Thema über die erste.',
    'Kompromiss: Eine Person hat den ganzen Kanal, die andere nur ein Tor davon. Das kann sich so anfühlen, als müsse sich eine Seite anpassen.',
    'Diese Einordnung beschreibt Energiedynamiken. Sie sagt nichts über Qualität oder Zukunft einer Beziehung aus.'] },
];

for (const [id, t] of Object.entries(C.TYPES)) A.push({ id: 'typ-' + id, cat: 'typen', title: t.name, sub: `${t.share} · Strategie: ${t.strategy}`, related: ['autoritaet-ueberblick'], body: [t.short, ...t.detail, `Aura: ${t.aura}.`, `Signatur: ${t.signature}. Nicht-Selbst: ${t.notSelf}.`, ...t.tips.map((x) => '• ' + x)] });
A.push({ id: 'autoritaet-ueberblick', cat: 'autoritaet', title: 'Rangfolge der Autoritäten', sub: 'Wie entschieden wird', related: [], body: ['Die Autorität ist das innere Entscheidungsinstrument. Es gilt eine feste Rangfolge: Solarplexus → Sakral → Milz → Herz → G-Zentrum → Umfeld (mental) → Mondzyklus. Das erste definierte Zentrum dieser Liste bestimmt die Autorität.'] });
for (const [id, a] of Object.entries(C.AUTHORITIES)) A.push({ id: 'autoritaet-' + id, cat: 'autoritaet', title: a.name, sub: a.short, related: ['autoritaet-ueberblick'], body: [a.short, a.detail] });
for (const [p, t] of Object.entries(C.PROFILES)) { const [a, b] = p.split('/').map(Number); A.push({ id: 'profil-' + p.replace('/', '-'), cat: 'profile', title: `Profil ${p}`, sub: `${C.LINES[a].name} / ${C.LINES[b].name}`, related: ['profile-ueberblick', 'linien-ueberblick'], body: [t, `Linie ${a} (bewusst): ${C.LINES[a].short}`, `Linie ${b} (unbewusst): ${C.LINES[b].short}`] }); }
for (const c of CENTERS) { const x = C.CENTERS[c]; A.push({ id: 'zentrum-' + c, cat: 'zentren', title: x.name, sub: `${x.theme} · ${x.kind}`, related: ['zentren-ueberblick'], body: [`Definiert: ${x.def}`, `Undefiniert: ${x.undef}`, `Nicht-Selbst-Frage: „${x.q}“`, `Tore: ${CENTER_GATES[c].join(', ')}.`] }); }
for (const [a, b] of CHANNELS) { const k = `${a}-${b}`, [n, circ, m] = C.CHANNELS[k]; A.push({ id: 'kanal-' + k, cat: 'kanaele', title: `${k} · ${n}`, sub: `${C.CENTERS[GATE_CENTER[a]].name} ↔ ${C.CENTERS[GATE_CENTER[b]].name} · ${circ}`, related: ['tor-' + a, 'tor-' + b], body: [m, `Verbindet Tor ${a} (${C.GATES[a][0]}) im ${C.CENTERS[GATE_CENTER[a]].name} mit Tor ${b} (${C.GATES[b][0]}) im ${C.CENTERS[GATE_CENTER[b]].name}. Schaltkreis: ${circ}.`] }); }
for (let g = 1; g <= 64; g++) { const x = C.GATES[g], ch = CHANNELS.filter((c) => c.includes(g)); A.push({ id: 'tor-' + g, cat: 'tore', title: `Tor ${g} · ${x[0]}`, sub: `${C.CENTERS[GATE_CENTER[g]].name} · Gabe: ${x[3]}`, related: ch.map(([a, b]) => `kanal-${a}-${b}`), body: [x[1], `Genschlüssel-Spektrum: Schatten „${x[2]}“ → Gabe „${x[3]}“ → Siddhi „${x[4]}“.`, `Zentrum: ${C.CENTERS[GATE_CENTER[g]].name}. Kanäle: ${ch.map(([a, b]) => `${a}-${b} ${C.CHANNELS[`${a}-${b}`][0]}`).join(', ')}.`] }); }
for (const [id, [n, t]] of Object.entries(C.DEFINITIONS)) A.push({ id: 'definition-' + id, cat: 'definition', title: n, sub: 'Definition', related: ['zentren-ueberblick'], body: [t] });

export const ARTICLES = A;
export const ARTICLE = Object.fromEntries(A.map((a) => [a.id, a])) as Record<string, Article>;
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const INDEX = A.map((a) => ({ a, k: norm([a.title, a.sub, ...a.body].join(' ')) }));
export function searchArticles(q: string, cat?: Cat | null): Article[] {
  const n = norm(q.trim());
  return INDEX.filter(({ a, k }) => (!cat || a.cat === cat) && (!n || n.split(/\s+/).every((w) => k.includes(w)))).map(({ a }) => a);
}
