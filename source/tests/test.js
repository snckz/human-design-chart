globalThis.Astronomy = require('astronomy-engine');
require('./core.js');
const HD = globalThis.HD;
const fmt = a => a.gate + '.' + a.line;
const exp = { p: '14.4 8.4 53.2 54.2 40.5 44.2 58.5 48.1 16.2 8.4 13.5 41.3 5.1', d: '29.6 30.6 62.4 61.4 8.1 29.6 47.3 7.1 16.4 20.1 13.6 41.3 9.5' };
for (const mode of ['true', 'mean']) {
  const utc = HD.localToUTC(2000, 11, 19, 16, 8, 'Europe/Vienna');
  const r = HD.compute(utc, { nodes: mode });
  const P = r.pers.map(fmt).join(' '), D = r.des.map(fmt).join(' ');
  console.log(mode, utc.toISOString(), 'design', r.designUTC.toISOString());
  console.log(' P', P, P === exp.p ? 'OK' : 'DIFF');
  console.log(' D', D, D === exp.d ? 'OK' : 'DIFF');
  console.log(' ', r.type, r.authority, r.profile, r.definition, r.defined.join(','), r.channels.map(c=>c.key).join(' '), r.crossName);
  console.log(' vars', JSON.stringify(r.variables));
}
