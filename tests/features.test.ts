import { describe, expect, it } from 'vitest';
import { compute, WHEEL, CROSS_TABLES } from '../src/engine/hd';
import { resolveTz } from '../src/engine/time';
import { loadWorld, searchPlaces, exactPlace, placeHint } from '../src/lib/places';
import { streak } from '../src/pages/Journal';
import { cleanEntry, cleanProfile, importData, exportData, getState, saveEntry, deleteEntry, addProfile, deleteProfile, logSession } from '../src/lib/store';
import { meditationsFor } from '../src/data/meditations.de';
import { t } from '../src/i18n';
import de from '../src/i18n/de';

describe('Inkarnationskreuze', () => {
  it('linkswinklige Kreuze bestehen aus gegenüberliegenden Toren und decken alle 64 Tore ab', () => {
    const all = new Set<number>();
    for (const [, [a, b]] of CROSS_TABLES.LAX) {
      const ia = WHEEL.indexOf(a), ib = WHEEL.indexOf(b);
      expect((ia + 32) % 64).toBe(ib);
      all.add(a); all.add(b);
    }
    expect(all.size).toBe(64);
    expect(Object.keys(CROSS_TABLES.JXT).length).toBe(64);
  });
  it('jedes Chart bekommt einen Kreuznamen passend zum Winkel', () => {
    const seen = { rac: 0, jxt: 0, lax: 0 };
    for (let i = 0; i < 400; i++) {
      const r = compute(new Date(Date.UTC(1950, 0, 1) + i * 37.3 * 864e5 + i * 3.7e6));
      seen[r.angle]++;
      expect(r.crossName).toBeTruthy();
      if (r.angle === 'jxt') expect(r.crossName).toMatch(/^Juxtapositionskreuz /);
      if (r.angle === 'lax') expect(r.crossName).toMatch(/^Linkswinkliges Kreuz /);
      if (r.angle === 'rac') expect(r.crossName).toMatch(/^Rechtwinkliges Kreuz /);
    }
    expect(seen.jxt).toBeGreaterThan(0); expect(seen.lax).toBeGreaterThan(0);
  });
});

describe('Weltweite Ortssuche', () => {
  it('lädt den Datensatz und findet deutsche wie internationale Namen', async () => {
    const w = await loadWorld();
    expect(w.length).toBeGreaterThan(20000);
    expect(searchPlaces('Wien')[0].tz).toBe('Europe/Vienna');
    const ny = searchPlaces('New York'); expect(ny[0].tz).toBe('America/New_York');
    const ab = searchPlaces('Mödling'); expect(ab[0].tz).toBe('Europe/Vienna');
    const sp = searchPlaces('Springfield'); expect(sp.length).toBeGreaterThan(1);
    expect(sp.some((p) => p.tz === 'America/Chicago')).toBe(true);
    expect(placeHint(sp.find((p) => p.world)!)).toMatch(/·/); // USA hat mehrere Zeitzonen
    const zh = searchPlaces('Zurich'); expect(zh[0].tz).toBe('Europe/Zurich'); // ohne Umlaut
    expect((exactPlace('Kathmandu') as { tz: string }).tz).toBe('Asia/Kathmandu');
    expect(exactPlace('Córdoba')).toBe('ambiguous'); // Spanien, Argentinien, Mexiko
    expect((exactPlace('Córdoba, Spanien') as { tz: string }).tz).toBe('Europe/Madrid');
    expect((exactPlace('Wien') as { tz: string }).tz).toBe('Europe/Vienna');
    expect(searchPlaces('Gmunden')[0]?.tz).toBe('Europe/Vienna'); // kleine österreichische Stadt
  });
});

describe('Journal, Meditation, Datensicherung', () => {
  it('Streak zählt aufeinanderfolgende Tage', () => {
    const mk = (day: string) => cleanEntry({ day, text: 'x' })!;
    expect(streak([mk('2026-12-01'), mk('2026-12-02'), mk('2026-12-03')], new Date(2026, 11, 3, 10))).toBe(3);
    expect(streak([mk('2026-12-01'), mk('2026-12-02')], new Date(2026, 11, 3, 10))).toBe(2); // heute noch offen
    expect(streak([mk('2026-11-28')], new Date(2026, 11, 3, 10))).toBe(0);
  });
  it('bereinigt Einträge und Profile (Avatar nur als Bild-Daten-URL)', () => {
    expect(cleanEntry({ day: 'gestern' })).toBeNull();
    const e = cleanEntry({ day: '2026-12-03', text: 'a'.repeat(9000), mood: 9, tags: ['#arbeit', 'a,b'] })!;
    expect(e.text.length).toBe(8000); expect(e.mood).toBeNull(); expect(e.tags).toEqual(['arbeit', 'ab']);
    const p = cleanProfile({ name: 'X', y: 2000, mo: 1, d: 1, h: 1, mi: 1, tz: 'Europe/Vienna', avatar: 'javascript:alert(1)', group: ' Familie ' })!;
    expect(p.avatar).toBeUndefined(); expect(p.group).toBe('Familie');
  });
  it('Export/Import überträgt Journal und ordnet Profile neu zu', () => {
    const p = addProfile({ name: 'Test', y: 1990, mo: 5, d: 5, h: 5, mi: 5, tz: 'Europe/Vienna', place: 'Wien', noTime: false });
    saveEntry({ day: '2026-12-01', text: 'Hallo', mood: 4, energy: null, tags: ['a'], sky: { sun: '1.1', earth: '2.1', moon: '3.1' }, profileId: p.id });
    logSession('ankommen', 300);
    const dump = exportData();
    deleteEntry(getState().journal[0].id);
    deleteProfile(p.id);
    const r = importData(dump);
    expect(r.added).toBe(1); expect(r.entries).toBe(1);
    const s = getState();
    expect(s.journal[0].profileId).toBe(s.profiles.find((x) => x.name === 'Test')!.id);
    expect(s.sessions.length).toBe(1);
    expect(importData(dump).entries).toBe(0); // keine Duplikate
  });
  it('Meditationen sind für jedes Chart vollständig', () => {
    const r = compute(new Date('1992-06-07T18:06:00Z'));
    const ms = meditationsFor(r, 1);
    expect(ms.length).toBe(7);
    ms.forEach((m) => { expect(m.steps.length).toBeGreaterThan(2); expect(m.breath.reduce((a, b) => a + b, 0)).toBeGreaterThan(0); });
    expect(ms.find((m) => m.id === 'zentren')!.steps.join(' ')).toMatch(/Milz: offen/);
  });
});

describe('Zeitzonen-Aliase', () => {
  it('löst neuere und ältere IANA-Namen auf', () => {
    expect(resolveTz('Europe/Vienna')).toBe('Europe/Vienna');
    expect(resolveTz('Europe/Kyiv')).toMatch(/Europe\/Kyi?e?v/);
    expect(resolveTz('Mars/Olympus')).toBeNull();
  });
});

describe('Übersetzungsschicht', () => {
  it('liefert Texte mit Platzhaltern', () => {
    expect(t('common.version', { v: '2.1.0' })).toBe('Version 2.1.0');
    expect(Object.values(de).every((v) => typeof v === 'string' && v.length > 0)).toBe(true);
  });
});

describe('Inline-Styles (Preact 11)', async () => {
  const { pxValue } = await import('../src/lib/stylePx');
  it('ergänzt px nur bei Längenangaben', () => {
    expect(pxValue('marginTop', 14)).toBe('14px');
    expect(pxValue('opacity', 0.5)).toBe(0.5);
    expect(pxValue('fontWeight', 600)).toBe(600);
    expect(pxValue('width', 0)).toBe(0);
    expect(pxValue('padding', '0 4px')).toBe('0 4px');
  });
});

describe('Chart in Worten', async () => {
  const { keyFacts, summaryParagraphs } = await import('../src/ui/ChartReading');
  it('Eckdaten und Zusammenfassung für das Referenzchart', () => {
    const r = compute(new Date('2000-11-19T15:08:00Z'));
    const f = Object.fromEntries(keyFacts(r));
    expect(f['Energietyp']).toBe('Projektor');
    expect(f['Inkarnationskreuz']).toMatch(/Ansteckung/);
    expect(f['Kanäle']).toMatch(/16-48/);
    const s = summaryParagraphs(r).join(' ');
    expect(s).toMatch(/Strategie/); expect(s).toMatch(/4\/6/); expect(s).not.toMatch(/undefined/);
  });
});
