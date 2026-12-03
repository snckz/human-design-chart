import { describe, expect, it } from 'vitest';
import { compute, structureOf, gateOf, nextGateChange, CHANNELS } from '../src/engine/hd';
import { localToUTC } from '../src/engine/time';
import { composite } from '../src/engine/relations';

const fmt = (a: { gate: number; line: number }) => `${a.gate}.${a.line}`;

describe('Referenzchart A (19.11.2000, 16:08, Wien)', () => {
  const { date } = localToUTC(2000, 11, 19, 16, 8, 'Europe/Vienna');
  const r = compute(date);
  it('Geburt in UTC', () => expect(date.toISOString()).toBe('2000-11-19T15:08:00.000Z'));
  it('Design-Zeitpunkt (88° Sonnenbogen)', () => expect(r.designUTC.toISOString().slice(0, 16)).toBe('2000-08-22T09:40'));
  it('13 Persönlichkeits-Aktivierungen', () => expect(r.pers.map(fmt).join(' ')).toBe('14.4 8.4 53.2 54.2 40.5 44.2 58.5 48.1 16.2 8.4 13.5 41.3 5.1'));
  it('13 Design-Aktivierungen', () => expect(r.des.map(fmt).join(' ')).toBe('29.6 30.6 62.4 61.4 8.1 29.6 47.3 7.1 16.4 20.1 13.6 41.3 9.5'));
  it('Typ, Autorität, Profil, Definition', () => expect([r.type, r.authority, r.profile, r.definition]).toEqual(['projector', 'emotional', '4/6', 'split']));
  it('Kanäle und Kreuz', () => { expect(r.channels.map((c) => c.key)).toEqual(['16-48', '30-41']); expect(r.crossName).toBe('Rechtwinkliges Kreuz der Ansteckung'); });
  it('Variablen (3⁴ R, 4¹ L, 2⁵ R, 5⁴ R)', () => {
    const v = r.variables;
    expect([v.digestion.color, v.digestion.tone, v.digestion.dir]).toEqual([3, 4, 'R']);
    expect([v.environment.color, v.environment.tone, v.environment.dir]).toEqual([4, 1, 'L']);
    expect([v.motivation.color, v.motivation.tone, v.motivation.dir]).toEqual([2, 5, 'R']);
    expect([v.perspective.color, v.perspective.tone, v.perspective.dir]).toEqual([5, 4, 'R']);
  });
});

describe('Referenzchart B (Manifestor 1/3, inkl. Variablen)', () => {
  const r = compute(new Date('1992-06-07T18:06:00Z'));
  it('alle 26 Aktivierungen', () => {
    expect(r.pers.map(fmt).join(' ')).toBe('45.1 26.1 10.3 15.3 64.5 12.4 35.5 42.5 40.2 13.6 54.3 54.4 43.3');
    expect(r.des.map(fmt).join(' ')).toBe('22.3 47.3 58.3 52.3 2.5 17.4 30.1 13.3 40.3 13.1 54.3 54.4 43.5');
  });
  it('Typ, Autorität, Profil, Kanäle, Kreuz', () => {
    expect([r.type, r.authority, r.profile, r.definition]).toEqual(['manifestor', 'emotional', '1/3', 'split']);
    expect(r.channels.map((c) => c.key)).toEqual(['12-22', '47-64']);
    expect(r.crossName).toBe('Rechtwinkliges Kreuz der Herrschaft');
    expect(r.openCenters).toEqual(['spleen']);
  });
  it('Variablen wie Referenz (BTF 2 2 3 / 5 4 6, FTB 2 3 3 / 5 1 1)', () => {
    const v = r.variables, s = (x: typeof v.digestion) => `${x.color}${x.tone}${x.base}`;
    expect([s(v.digestion), s(v.environment), s(v.motivation), s(v.perspective)]).toEqual(['322', '645', '233', '511']);
  });
});

describe('Zeitzonen', () => {
  it('Sommerzeit Wien', () => expect(localToUTC(1992, 6, 7, 20, 5, 'Europe/Vienna').date.toISOString()).toBe('1992-06-07T18:05:00.000Z'));
  it('Umstellungslücke wird erkannt', () => { const r = localToUTC(2024, 3, 31, 2, 30, 'Europe/Berlin'); expect(r.note).toBe('gap'); expect(r.date.toISOString()).toBe('2024-03-31T01:30:00.000Z'); });
  it('Doppelte Stunde wird erkannt', () => expect(localToUTC(2021, 10, 31, 2, 30, 'Europe/Vienna').note).toBe('ambiguous'));
});

describe('Grundlagen', () => {
  it('36 Kanäle, 64 Tore im Rad', () => { expect(CHANNELS.length).toBe(36); expect(new Set(Array.from({ length: 64 }, (_, i) => gateOf(302 + i * 5.625 + 0.1).gate)).size).toBe(64); });
  it('Reflektor ohne Kanäle', () => expect(structureOf(new Set([1, 3, 5])).type).toBe('reflector'));
  it('Torwechsel der Sonne liegt in der Zukunft', () => { const n = nextGateChange('sun', new Date('2026-12-02T12:00:00Z'))!; expect(n.at.getTime()).toBeGreaterThan(Date.parse('2026-12-02T12:00:00Z')); expect(n.at.getTime() - Date.parse('2026-12-02T12:00:00Z')).toBeLessThan(7 * 864e5); });
});

describe('Beziehungen (Composite)', () => {
  const a = compute(localToUTC(2000, 11, 19, 16, 8, 'Europe/Vienna').date);
  const b = compute(new Date('1992-06-07T18:06:00Z'));
  const c = composite(a, b);
  it('elektromagnetisch: 17-62 (B hat 17, A hat 62)', () => expect(c.channels.find((x) => x.key === '17-62')?.kind).toBe('electromagnetic'));
  it('Begleitung / Dominanz / Kompromiss korrekt klassifiziert', () => {
    for (const ch of c.channels) {
      const ia = [ch.a, ch.b].filter((g) => a.gates[g]).length, ib = [ch.a, ch.b].filter((g) => b.gates[g]).length;
      const exp = ia === 2 && ib === 2 ? 'companionship' : ia === 2 || ib === 2 ? (ia + ib === 2 ? 'dominance' : 'compromise') : 'electromagnetic';
      expect(ch.kind).toBe(exp);
    }
  });
});
