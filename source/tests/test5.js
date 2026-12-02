globalThis.Astronomy = require('astronomy-engine'); require('./core.js');
const HD=globalThis.HD, fmt=a=>a.gate+'.'+a.line;
const expP='45.1 26.1 10.3 15.3 64.5 12.4 35.5 42.5 40.2 13.6 54.3 54.4 43.3', expD='22.3 47.3 58.3 52.3 2.5 17.4 30.1 13.3 40.3 13.1 54.3 54.4 43.5';
for(let u=Date.parse('1992-06-07T17:40Z');u<Date.parse('1992-06-07T19:00Z');u+=4*60e3){const r=HD.compute(new Date(u)); const v=r.variables;
 const ok=(r.pers.map(fmt).join(' ')===expP&&r.des.map(fmt).join(' ')===expD)?'ALL26':'     ';
 console.log(new Date(u).toISOString().slice(11,16),ok,['digestion','environment','motivation','perspective'].map(k=>v[k].color+''+v[k].tone+''+v[k].base).join(' '), r.pers.map(fmt).join(' ')===expP?'':'P:'+r.pers.map(fmt).join(' '));}
