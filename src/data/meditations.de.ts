/**
 * Geführte Meditationen (eigene Texte). Personalisierung erfolgt regelbasiert aus dem Chart – ohne KI.
 * Jede Meditation: Atemrhythmus in Sekunden [ein, halten, aus, halten] und Schritte, die gleichmäßig über die Dauer verteilt angezeigt werden.
 */
import type { Chart, CenterId, TypeId, AuthorityId } from '../engine/hd';
import { CENTERS as CENTER_ORDER } from '../engine/hd';
import * as C from './content.de';

export interface MeditationDef { id: string; title: string; sub: string; minutes: number; breath: [number, number, number, number]; steps: string[] }

const TYPE_STEPS: Record<TypeId, string[]> = {
  generator: [
    'Lege eine Hand auf den Unterbauch – dort sitzt dein Sakralzentrum.',
    'Spür die Wärme unter deiner Hand. Diese Energie ist da, auch wenn du gerade nichts tust.',
    'Stell dir eine einfache Frage, die mit Ja oder Nein beantwortet werden kann. Denk nicht nach – lausche.',
    'Ein Ziehen nach vorne, ein „ah-hah“? Oder ein Zurückweichen, ein „hm-mh“? Beides ist richtig.',
    'Erinnere dich an einen Moment, in dem du wirklich zufrieden müde warst. So fühlt sich richtig eingesetzte Energie an.',
    'Wo hast du zuletzt etwas angefangen, ohne dass dein Bauch reagiert hat? Nimm es einfach wahr.',
    'Du musst heute nichts erzwingen. Das Leben wird dir etwas zum Reagieren bringen.',
  ],
  mg: [
    'Lege eine Hand auf den Unterbauch und spür deine schnelle, vielseitige Energie.',
    'Du darfst Schritte überspringen. Lass zu, dass dein Weg nicht geradlinig ist.',
    'Stell dir eine Ja/Nein-Frage und warte auf die Bauchreaktion, bevor du losläufst.',
    'Wenn du handelst: Wen könnte das betreffen? Stell dir vor, du informierst diese Person kurz.',
    'Spür den Unterschied zwischen Frust (Kopf-Start) und Zufriedenheit (Reaktion).',
    'Atme in die Ungeduld hinein. Sie darf da sein – sie muss nicht entscheiden.',
  ],
  manifestor: [
    'Spür deine Aura als geschlossenen, kraftvollen Raum um dich herum.',
    'Lass einen Impuls auftauchen – etwas, das du anstoßen möchtest.',
    'Wer ist davon betroffen? Stell dir vor, wie du diese Menschen informierst – ruhig und klar.',
    'Spür, wie sich der Widerstand im Raum löst, wenn andere Bescheid wissen.',
    'Deine Energie kommt in Schüben. Erlaube dir auch die Ruhe danach.',
    'Frieden ist dein Zeichen. Wo fühlst du ihn gerade im Körper?',
  ],
  projector: [
    'Lass deinen Körper schwer werden. Du musst nichts leisten, um wertvoll zu sein.',
    'Deine Gabe ist, andere zu sehen. Richte diesen Blick jetzt sanft auf dich selbst.',
    'Wo hast du zuletzt Energie in etwas gegeben, wofür du nicht eingeladen warst? Nimm es wahr, ohne zu urteilen.',
    'Erinnere dich an eine Einladung, die sich richtig angefühlt hat. Wie war die Anerkennung spürbar?',
    'Bitterkeit ist ein Signal, kein Fehler. Atme sie aus.',
    'Erlaube dir, früher als andere zu ruhen. Ruhe ist Teil deiner Strategie.',
  ],
  reflector: [
    'Spür, wie durchlässig du bist. Du nimmst dein Umfeld wahr wie ein Spiegel.',
    'Wie fühlt sich dieser Ort gerade an? Bist du hier richtig?',
    'Welche Menschen tun dir gut – und bei wem fühlst du dich fremd?',
    'Der Mond wandert in 28 Tagen durch alle Tore. Du darfst dir für große Entscheidungen Zeit lassen.',
    'Überraschung und Staunen sind dein Zeichen. Was hat dich zuletzt überrascht?',
    'Atme alles aus, was heute nicht zu dir gehört.',
  ],
};
const AUTH_STEPS: Record<AuthorityId, string[]> = {
  emotional: ['Leg eine Hand auf den Solarplexus, unterhalb des Brustbeins.', 'Welche Stimmung ist gerade da? Benenne sie, ohne sie zu ändern.', 'Stell dir vor, wie diese Welle steigt und wieder fällt.', 'Eine offene Entscheidung: Wie fühlt sie sich heute an – und wie gestern?', 'Klarheit entsteht mit der Zeit. Du darfst noch einmal darüber schlafen.'],
  sacral: ['Leg eine Hand auf den Bauch.', 'Lass eine Frage auftauchen und spür die Antwort im Körper.', 'Ist es ein Ja, ein Nein oder noch nichts?', 'Vertrau dem ersten Laut, nicht dem zweiten Gedanken.', 'Wo hat dich dein Bauch zuletzt richtig geführt?'],
  splenic: ['Werde ganz still. Die Milz spricht leise und nur einmal.', 'Spür die rechte Körperseite, den Bereich unter den Rippen.', 'Gibt es gerade ein feines „sicher“ oder „nicht gut“?', 'Nimm den ersten Impuls ernst, auch wenn der Kopf widerspricht.', 'Danke deinem Körper für seine Wachsamkeit.'],
  'ego-manifested': ['Leg eine Hand auf die Brust.', 'Was willst du wirklich? Sag es innerlich in einem einzigen Satz.', 'Bist du bereit, das auch zu tun?', 'Wille braucht Ruhe. Wo darfst du heute weniger versprechen?'],
  'ego-projected': ['Leg eine Hand auf die Brust.', 'Was ist dir wirklich wichtig?', 'Stell dir vor, du sprichst es laut aus. Was hörst du in deiner Stimme?', 'Dein Wert hängt nicht von deiner Leistung ab.'],
  self: ['Spür die Mitte deiner Brust, dein G-Zentrum.', 'Stell dir vor, du erzählst einem vertrauten Menschen von einer Entscheidung.', 'Hör dir selbst zu: Welche Richtung klingt in deinen Worten an?', 'Wo fühlst du dich gerade richtig verortet?'],
  mental: ['Spür, wie der Raum um dich herum auf dich wirkt.', 'Bist du am richtigen Ort, bei den richtigen Menschen?', 'Stell dir vor, du sprichst eine Entscheidung mit verschiedenen Vertrauten durch.', 'Klarheit entsteht im Gespräch, nicht im Grübeln.'],
  lunar: ['Spür, wie du dich heute fühlst – ganz ohne Bewertung.', 'Wie war es vor einer Woche? Vor zwei?', 'Eine große Entscheidung darf einen ganzen Mondzyklus reifen.', 'Was bleibt über die Zeit gleich?'],
};

const startSteps = ['Setz dich bequem hin. Lass die Schultern sinken.', 'Folge dem Kreis mit deinem Atem.'];
const endSteps = ['Komm langsam zurück. Spür den Boden unter dir.'];

export function meditationsFor(chart: Chart, sunGate: number): MeditationDef[] {
  const T = C.TYPES[chart.type], A = C.AUTHORITIES[chart.authority], G = C.GATES[sunGate];
  const centers = (CENTER_ORDER as CenterId[]).map((c) => {
    const def = chart.defined.includes(c), X = C.CENTERS[c];
    return def ? `${X.name}: definiert – ${X.theme}. Das ist beständig deins.` : `${X.name}: offen – hier nimmst du auf. ${X.q}`;
  });
  return [
    { id: 'ankommen', title: 'Ankommen', sub: 'Ruhiger Atem zum Runterkommen', minutes: 5, breath: [4, 1, 6, 1], steps: [...startSteps, 'Atme länger aus als ein. Mit jedem Ausatmen wird der Körper weicher.', 'Gedanken dürfen kommen und gehen wie Wolken.', 'Kehre immer wieder zum Kreis zurück.', ...endSteps] },
    { id: 'typ', title: `Für deinen Typ: ${T.name}`, sub: T.strategy, minutes: 8, breath: [4, 2, 6, 0], steps: [...startSteps, ...TYPE_STEPS[chart.type], `Dein Zeichen ist ${T.signature}. Wo ist heute schon ein wenig davon?`, ...endSteps] },
    { id: 'autoritaet', title: `Deine Autorität: ${A.name}`, sub: A.short, minutes: 6, breath: [4, 2, 6, 0], steps: [...startSteps, ...AUTH_STEPS[chart.authority], ...endSteps] },
    { id: 'zentren', title: 'Reise durch die Zentren', sub: 'Vom Kopf bis zur Wurzel – definiert und offen', minutes: 10, breath: [4, 1, 5, 1], steps: [...startSteps, ...centers, ...endSteps] },
    { id: 'tagestor', title: `Tagestor ${sunGate}: ${G[0]}`, sub: `Vom Schatten „${G[2]}“ zur Gabe „${G[3]}“`, minutes: 7, breath: [4, 2, 6, 0], steps: [...startSteps, `Die Sonne steht heute in Tor ${sunGate} – ${G[0]}.`, G[1], `Schatten: ${G[2]}. Wo zeigt sich das heute bei dir?`, `Gabe: ${G[3]}. Wie würde sich das anfühlen?`, `Siddhi: ${G[4]}. Lass das Wort einfach nachklingen.`, ...endSteps] },
    { id: 'abend', title: 'Tagesrückblick', sub: `${T.notSelf} oder ${T.signature}? Ehrlich hinschauen`, minutes: 6, breath: [4, 0, 7, 0], steps: [...startSteps, 'Lass den Tag wie einen Film vorbeiziehen.', `Wo hast du heute ${T.notSelf} gespürt? Nur bemerken, nicht bewerten.`, `Wo war ein Moment von ${T.signature}?`, `Deine Strategie: ${T.strategy}. Wo ist sie dir gelungen?`, 'Was darfst du heute loslassen?', ...endSteps] },
    { id: 'box', title: 'Box-Atmung', sub: 'Gleichmäßig 4 – 4 – 4 – 4 für Fokus', minutes: 4, breath: [4, 4, 4, 4], steps: [...startSteps, 'Einatmen, halten, ausatmen, halten – jeweils vier Sekunden.', 'Wenn dir das Halten schwerfällt, mach es kürzer. Nichts muss perfekt sein.', ...endSteps] },
  ];
}
