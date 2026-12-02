/* Human Design – Berechnungskern (keine DOM-Abhängigkeit). Benötigt globalThis.Astronomy (astronomy-engine). */
(function (G) {
  'use strict';
  const A = () => G.Astronomy;

  // Reihenfolge der Tore im Rad, beginnend bei Tor 41 (302° tropisch)
  const WHEEL = [41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53,
    62, 56, 31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60];
  const WHEEL_START = 302; // Grad
  const GATE_SPAN = 360 / 64;

  const PLANETS = [
    { id: 'sun', name: 'Sonne', glyph: '☉' },
    { id: 'earth', name: 'Erde', glyph: '⊕' },
    { id: 'nnode', name: 'Nordknoten', glyph: '☊' },
    { id: 'snode', name: 'Südknoten', glyph: '☋' },
    { id: 'moon', name: 'Mond', glyph: '☽' },
    { id: 'mercury', name: 'Merkur', glyph: '☿' },
    { id: 'venus', name: 'Venus', glyph: '♀' },
    { id: 'mars', name: 'Mars', glyph: '♂' },
    { id: 'jupiter', name: 'Jupiter', glyph: '♃' },
    { id: 'saturn', name: 'Saturn', glyph: '♄' },
    { id: 'uranus', name: 'Uranus', glyph: '♅' },
    { id: 'neptune', name: 'Neptun', glyph: '♆' },
    { id: 'pluto', name: 'Pluto', glyph: '♇' },
  ];

  const CENTERS = ['head', 'ajna', 'throat', 'g', 'heart', 'spleen', 'sacral', 'solar', 'root'];
  const MOTORS = ['heart', 'sacral', 'solar', 'root'];

  const GATE_CENTER = {};
  const CG = {
    head: [64, 61, 63], ajna: [47, 24, 4, 17, 43, 11], throat: [62, 23, 56, 35, 12, 45, 33, 8, 31, 20, 16],
    g: [1, 13, 25, 46, 2, 15, 10, 7], heart: [21, 40, 26, 51], spleen: [48, 57, 44, 50, 32, 28, 18],
    sacral: [5, 14, 29, 59, 9, 3, 42, 27, 34], solar: [6, 37, 22, 36, 49, 55, 30], root: [53, 60, 52, 19, 39, 41, 58, 38, 54],
  };
  for (const c in CG) for (const g of CG[c]) GATE_CENTER[g] = c;

  const CHANNELS = [
    [1, 8], [2, 14], [3, 60], [4, 63], [5, 15], [6, 59], [7, 31], [9, 52], [10, 20], [10, 34], [10, 57], [11, 56], [12, 22], [13, 33],
    [16, 48], [17, 62], [18, 58], [19, 49], [20, 34], [20, 57], [21, 45], [23, 43], [24, 61], [25, 51], [26, 44], [27, 50], [28, 38],
    [29, 46], [30, 41], [32, 54], [34, 57], [35, 36], [37, 40], [39, 55], [42, 53], [47, 64],
  ];

  // Familien der rechtwinkligen Kreuze (Sonne/Erde Persönlichkeit, Sonne/Erde Design)
  const RAC = [
    ['Sphinx', [13, 7, 1, 2]], ['Gefäß der Liebe', [15, 10, 25, 46]], ['Erklärung', [49, 4, 43, 23]], ['Eden', [36, 6, 11, 12]],
    ['Bewusstsein', [63, 64, 5, 35]], ['Vier Wege', [24, 44, 19, 33]], ['Gesetze', [3, 50, 60, 56]], ['Maya', [32, 42, 62, 61]],
    ['Durchdringung', [51, 57, 54, 53]], ['Planung', [37, 40, 9, 16]], ['Dienstes', [17, 18, 58, 52]], ['Schlafenden Phönix', [55, 59, 34, 20]],
    ['Spannung', [39, 38, 21, 48]], ['Unerwarteten', [27, 28, 41, 31]], ['Ansteckung', [30, 29, 14, 8]], ['Herrschaft', [45, 26, 22, 47]],
  ];
  const RAC_ARTICLE = { 'Sphinx': 'der Sphinx', 'Gefäß der Liebe': 'des Gefäßes der Liebe', 'Erklärung': 'der Erklärung', 'Eden': 'von Eden',
    'Bewusstsein': 'des Bewusstseins', 'Vier Wege': 'der vier Wege', 'Gesetze': 'der Gesetze', 'Maya': 'der Maya', 'Durchdringung': 'der Durchdringung',
    'Planung': 'der Planung', 'Dienstes': 'des Dienstes', 'Schlafenden Phönix': 'des schlafenden Phönix', 'Spannung': 'der Spannung',
    'Unerwarteten': 'des Unerwarteten', 'Ansteckung': 'der Ansteckung', 'Herrschaft': 'der Herrschaft' };

  const norm = (x) => ((x % 360) + 360) % 360;

  function gateOf(lon) {
    const d = norm(lon - WHEEL_START);
    const idx = Math.floor(d / GATE_SPAN);
    const inGate = (d - idx * GATE_SPAN) / GATE_SPAN; // 0..1
    const lf = inGate * 6, line = Math.floor(lf) + 1;
    const cf = (lf - (line - 1)) * 6, color = Math.floor(cf) + 1;
    const tf = (cf - (color - 1)) * 6, tone = Math.floor(tf) + 1;
    const bf = (tf - (tone - 1)) * 5, base = Math.floor(bf) + 1;
    return { gate: WHEEL[idx], line, color, tone, base, lon: norm(lon) };
  }

  function sunLon(t) { return A().SunPosition(t).elon; }

  function trueNode(t) {
    const Ast = A();
    const st = Ast.GeoMoonState(t);
    const rot = Ast.Rotation_EQJ_ECT(t);
    const r = Ast.RotateVector(rot, new Ast.Vector(st.x, st.y, st.z, t));
    const v = Ast.RotateVector(rot, new Ast.Vector(st.vx, st.vy, st.vz, t));
    const hx = r.y * v.z - r.z * v.y, hy = r.z * v.x - r.x * v.z;
    return norm(Math.atan2(hx, -hy) * 180 / Math.PI);
  }

  function meanNode(t) {
    const T = t.tt / 36525; // Julianische Jahrhunderte seit J2000 (TT)
    return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T * T * T / 467441 - T * T * T * T / 60616000);
  }

  function bodyLon(id, t, nodeMode) {
    const Ast = A();
    switch (id) {
      case 'sun': return sunLon(t);
      case 'earth': return norm(sunLon(t) + 180);
      case 'moon': return Ast.EclipticGeoMoon(t).lon;
      case 'nnode': return nodeMode === 'mean' ? meanNode(t) : trueNode(t);
      case 'snode': return norm((nodeMode === 'mean' ? meanNode(t) : trueNode(t)) + 180);
      default: {
        const name = id.charAt(0).toUpperCase() + id.slice(1);
        const vec = Ast.GeoVector(Ast.Body[name], t, true);
        return Ast.Ecliptic(vec).elon;
      }
    }
  }

  function activations(t, nodeMode) {
    return PLANETS.map((p) => Object.assign({ planet: p.id }, gateOf(bodyLon(p.id, t, nodeMode))));
  }

  // Zeitpunkt, an dem die Sonne 88° vor der Geburtsposition stand
  function designTime(birth) {
    const Ast = A();
    const target = norm(sunLon(birth) - 88);
    let t = birth.AddDays(-88);
    for (let i = 0; i < 40; i++) {
      let diff = norm(sunLon(t) - target);
      if (diff > 180) diff -= 360;
      if (Math.abs(diff) < 1e-7) break;
      t = t.AddDays(-diff / 0.9856);
    }
    return t;
  }

  function compute(utcDate, opts) {
    const nodeMode = (opts && opts.nodes) || 'true';
    const Ast = A();
    const bt = Ast.MakeTime(utcDate);
    const dt = designTime(bt);
    const pers = activations(bt, nodeMode), des = activations(dt, nodeMode);

    const gates = {}; // gate -> {p:bool, d:bool, acts:[]}
    const add = (a, side) => {
      const g = gates[a.gate] || (gates[a.gate] = { gate: a.gate, p: false, d: false, acts: [] });
      g[side] = true; g.acts.push(Object.assign({ side }, a));
    };
    pers.forEach((a) => add(a, 'p')); des.forEach((a) => add(a, 'd'));

    const channels = CHANNELS.filter(([a, b]) => gates[a] && gates[b]).map(([a, b]) => ({ a, b, key: a + '-' + b,
      ca: GATE_CENTER[a], cb: GATE_CENTER[b] }));

    // Zentren + Komponenten
    const adj = {}; CENTERS.forEach((c) => (adj[c] = new Set()));
    channels.forEach((ch) => { adj[ch.ca].add(ch.cb); adj[ch.cb].add(ch.ca); });
    const defined = CENTERS.filter((c) => adj[c].size > 0);
    const comp = {}; let n = 0; const comps = [];
    for (const c of defined) {
      if (comp[c] !== undefined) continue;
      const stack = [c], members = []; comp[c] = n;
      while (stack.length) { const x = stack.pop(); members.push(x); for (const y of adj[x]) if (comp[y] === undefined) { comp[y] = n; stack.push(y); } }
      comps.push(members); n++;
    }
    const isDef = (c) => defined.includes(c);
    const connected = (a, b) => isDef(a) && isDef(b) && comp[a] === comp[b];
    const motorToThroat = MOTORS.some((m) => connected(m, 'throat'));

    let type;
    if (!defined.length) type = 'reflector';
    else if (isDef('sacral')) type = motorToThroat ? 'mg' : 'generator';
    else type = motorToThroat ? 'manifestor' : 'projector';

    let authority;
    if (type === 'reflector') authority = 'lunar';
    else if (isDef('solar')) authority = 'emotional';
    else if (isDef('sacral')) authority = 'sacral';
    else if (isDef('spleen')) authority = 'splenic';
    else if (isDef('heart')) authority = type === 'manifestor' ? 'ego-manifested' : 'ego-projected';
    else if (connected('g', 'throat')) authority = 'self';
    else authority = 'mental';

    const defNames = ['none', 'single', 'split', 'triple', 'quadruple'];
    const definition = defNames[Math.min(comps.length, 4)];

    const ps = pers[0], ds = des[0];
    const profile = ps.line + '/' + ds.line;
    const angle = ['4/1'].includes(profile) ? 'jxt' : (['5/1', '5/2', '6/2', '6/3'].includes(profile) ? 'lax' : 'rac');
    const crossGates = [pers[0].gate, pers[1].gate, des[0].gate, des[1].gate];
    let crossName = null;
    if (angle === 'rac') {
      const fam = RAC.find(([, gs]) => gs.includes(ps.gate));
      if (fam && crossGates.every((g) => fam[1].includes(g))) crossName = 'Rechtwinkliges Kreuz ' + RAC_ARTICLE[fam[0]];
    }

    const variables = {
      digestion: { color: ds.color, tone: ds.tone, base: ds.base, dir: ds.tone <= 3 ? 'L' : 'R' },
      environment: { color: des[2].color, tone: des[2].tone, base: des[2].base, dir: des[2].tone <= 3 ? 'L' : 'R' },
      motivation: { color: ps.color, tone: ps.tone, base: ps.base, dir: ps.tone <= 3 ? 'L' : 'R' },
      perspective: { color: pers[2].color, tone: pers[2].tone, base: pers[2].base, dir: pers[2].tone <= 3 ? 'L' : 'R' },
    };

    // Brücken für Split-Definitionen: einzelne Tore, die zwei Komponenten verbinden würden
    const bridges = [];
    if (comps.length > 1) {
      CHANNELS.forEach(([a, b]) => {
        const ca = GATE_CENTER[a], cb = GATE_CENTER[b];
        if (!isDef(ca) || !isDef(cb) || comp[ca] === comp[cb]) return;
        if (gates[a] && !gates[b]) bridges.push({ have: a, need: b });
        else if (gates[b] && !gates[a]) bridges.push({ have: b, need: a });
        else if (!gates[a] && !gates[b]) bridges.push({ have: null, need: a + '+' + b });
      });
    }

    const hanging = Object.keys(gates).map(Number).filter((g) => !channels.some((c) => c.a === g || c.b === g))
      .map((g) => ({ gate: g, partners: CHANNELS.filter((c) => c.includes(g)).map((c) => (c[0] === g ? c[1] : c[0])) }));

    return {
      birthUTC: bt.date, designUTC: dt.date, pers, des, gates, channels, defined, components: comps, type, authority,
      definition, profile, angle, crossGates, crossName, variables, bridges, hanging,
      openCenters: CENTERS.filter((c) => !isDef(c) && !CG[c].some((g) => gates[g])),
    };
  }

  // Lokale Wandzeit in einer IANA-Zeitzone -> UTC-Date
  function tzOffsetMin(date, tz) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const p = {}; f.formatToParts(date).forEach((x) => (p[x.type] = x.value));
    const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return (asUTC - date.getTime()) / 60000;
  }
  // Lokale Wandzeit -> UTC. Sommerzeit-Lücke: Zeit wird vorgeschoben; doppelte Stunde: erste Variante (wie Temporal "compatible").
  function localToUTCInfo(y, mo, d, h, mi, tz) {
    const wall = Date.UTC(y, mo - 1, d, h, mi);
    const oA = tzOffsetMin(new Date(wall - 864e5 / 2), tz), oB = tzOffsetMin(new Date(wall + 864e5 / 2), tz);
    const cands = [...new Set([oA, oB])].map((o) => wall - o * 60000).filter((t) => (wall - t) / 60000 === tzOffsetMin(new Date(t), tz)).sort((x, z) => x - z);
    if (cands.length > 1) return { date: new Date(cands[0]), note: 'ambiguous' };
    if (cands.length === 1) return { date: new Date(cands[0]), note: null };
    return { date: new Date(wall - Math.min(oA, oB) * 60000), note: 'gap' };
  }
  function localToUTC(y, mo, d, h, mi, tz) { return localToUTCInfo(y, mo, d, h, mi, tz).date; }

  G.HD = { WHEEL, WHEEL_START, PLANETS, CENTERS, CENTER_GATES: CG, GATE_CENTER, CHANNELS, gateOf, compute, localToUTC, localToUTCInfo, tzOffsetMin };
})(typeof globalThis !== 'undefined' ? globalThis : window);
