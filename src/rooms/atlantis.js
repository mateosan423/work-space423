// Mundo A2 · Sala: Atlantis (44x30 casillas). La ciudad sumergida bajo el mar.
// Al norte, el panteón (pórtico de columnas y rotonda con cúpula): su puerta lleva al interior.
// Una avenida de mármol baja hasta una plaza con la estatua de Poseidón y se cruza con una calle.
// Entre las ruinas crece el arrecife del Caribe colombiano y nada su fauna. Al este flota una ballena
// jorobada: tocarla te lleva de vuelta a la superficie (la playa de la costa).
// Se llega al tocar el agua en la costa (mundo B1).
(function () {
  const K = G.RoomKit;
  const { T, OL, rect, ell, rng } = K;
  const MW = 44, MH = 30;
  const WW = MW * T, WH = MH * T;
  const CXA = 22 * T;                                   // eje de la avenida
  const TEMPLE = { x: CXA, z: 176, w: 132 };            // z = borde delantero de las gradas
  const PLAZA = { x: CXA, z: 290, r: 58 };
  const STREET_Z = 290;
  const WHALE = { x: 585, z: 352, h: 24 };
  const RUINS = [
    { x: 140, z: 150, w: 64, d: 50, seed: 1, ry: 0.15 }, { x: 566, z: 150, w: 70, d: 50, seed: 2, ry: -0.1 },
    { x: 128, z: 418, w: 60, d: 44, seed: 3, ry: -0.2 }, { x: 590, z: 438, w: 56, d: 40, seed: 4, ry: 0.1 },
  ];
  const ORBS = [
    [CXA - 34, 190], [CXA + 34, 190],
    ...[0, 1, 2, 3, 4, 5].map((k) => [CXA + Math.cos(k * Math.PI / 3 + Math.PI / 6) * 62, PLAZA.z + Math.sin(k * Math.PI / 3 + Math.PI / 6) * 62]),
    [110, STREET_Z - 26], [210, STREET_Z + 26], [494, STREET_Z - 26], [600, STREET_Z + 26], [CXA - 34, 440], [CXA + 34, 440],
  ].map(([x, z]) => ({ x: Math.round(x), z: Math.round(z) }));
  const COLS = [196, 232, 350, 386, 420].flatMap((z, i) => [{ x: CXA - 42, z, broken: i % 3 === 1, seed: i * 2 }, { x: CXA + 42, z, broken: i % 2 === 0 && i > 0, seed: i * 2 + 1 }]);

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const onRoad = (x, z, m = 0) =>
    (Math.abs(x - CXA) < 28 + m && z > TEMPLE.z - 4 && z < WH) ||
    (Math.abs(z - STREET_Z) < 22 + m && x > 30 && x < WW - 30) ||
    Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 8 + m;

  // Gradas del panteón: el héroe sube de verdad
  function heightAt(x, z) {
    if (Math.abs(x - TEMPLE.x) <= 74 && z <= TEMPLE.z && z > TEMPLE.z - 46) return Math.min(3, Math.floor((TEMPLE.z - z) / 6) + 1) * 2.5;
    return 0;
  }

  // ---------------------------------------------------------------------------
  // Suelo 2D: arena con ondas, calles de losas de mármol, plaza con mosaico, planta del panteón
  // ---------------------------------------------------------------------------
  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(1492);
    const img = g.createImageData(WW, WH);
    const px = img.data;
    const SAND = [[201, 194, 162], [208, 201, 170], [194, 187, 155]];
    for (let y = 0; y < WH; y += 2) for (let x = 0; x < WW; x += 2) {
      const n = hash(x >> 1, y >> 1);
      let col = SAND[Math.floor(n * 3)];
      const rip = Math.sin(x * 0.09 + Math.sin(y * 0.05) * 2.5);
      if (rip > 0.85) col = [222, 216, 186]; else if (rip < -0.88) col = [180, 173, 142];
      if (onRoad(x, y)) {
        // losas de mármol de 16x12, algunas rotas o cubiertas de arena
        const sx = (x + ((Math.floor(y / 12) % 2) * 8)) % 16, sy = y % 12;
        const k = hash(Math.floor((x + ((Math.floor(y / 12) % 2) * 8)) / 16), Math.floor(y / 12));
        col = sx < 2 || sy < 2 ? [150, 146, 134] : k < 0.15 ? SAND[Math.floor(n * 3)] : k < 0.5 ? [222, 217, 204] : k < 0.85 ? [212, 206, 192] : [196, 214, 200];
      }
      for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) {
        const i = ((y + yy) * WW + x + xx) * 4;
        px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // Mosaico de la plaza: rosa de los vientos azul y blanca
    const { x: px0, z: pz0 } = PLAZA;
    ell(g, px0, pz0, 44, 44, '#2a5a7a'); ell(g, px0, pz0, 40, 40, '#e6e1d6'); ell(g, px0, pz0, 36, 36, '#3a7aa0');
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, len = k % 2 ? 22 : 34;
      for (let s = 0; s < len; s++) rect(g, Math.round(px0 + Math.cos(a) * s), Math.round(pz0 + Math.sin(a) * s), 3, 3, k % 2 ? '#c9a227' : '#e6e1d6');
    }
    ell(g, px0, pz0, 12, 12, '#e6e1d6');
    // Planta del panteón (en 2D se ve desde arriba)
    ell(g, TEMPLE.x, TEMPLE.z - 108, 70, 70, '#3f6f66'); ell(g, TEMPLE.x, TEMPLE.z - 108, 62, 62, '#5f9a8a'); ell(g, TEMPLE.x, TEMPLE.z - 108, 9, 9, '#08141a');
    rect(g, TEMPLE.x - 74, TEMPLE.z - 46, 148, 46, '#b9b3a6');
    for (let k = 0; k < 3; k++) rect(g, TEMPLE.x - 74 + k * 2, TEMPLE.z - 6 * (k + 1), 148 - k * 4, 1, '#8a8478');
    for (const cx of [-63, -47, -30, -13, 13, 30, 47, 63]) { ell(g, TEMPLE.x + cx, TEMPLE.z - 20, 5, 5, OL); ell(g, TEMPLE.x + cx, TEMPLE.z - 20, 4, 4, '#efeae0'); }
    rect(g, TEMPLE.x - 13, TEMPLE.z - 46, 26, 4, '#08141a');
    // Conchas, piedrecitas y estrellas sueltas
    for (let i = 0; i < 160; i++) {
      const x = Math.floor(r() * WW), y = Math.floor(r() * WH);
      if (onRoad(x, y)) continue;
      const k = r();
      if (k < 0.4) { rect(g, x, y, 2, 1, '#e8ddd0'); rect(g, x, y, 1, 1, '#ffffff'); }
      else if (k < 0.75) rect(g, x, y, 2, 2, '#8a8478');
      else rect(g, x, y, 1, 1, '#f0e8d0');
    }
    return c;
  }

  // Dibujo 2D sencillo de cada elemento (solo se usa si no hay 3D)
  const COL2D = { brain: '#b8a860', elkhorn: '#c8864a', staghorn: '#d8a070', fan: '#9a4ab0', sponge: '#e8c440', anemone: '#e868a0', seagrass: '#4a9a50', starfish: '#e0602a', conch: '#f0b0a0', rock: '#5b6070', column: '#efeae0', amphora: '#b8643a', orb: '#9af0ff', fallen: '#e6e1d6', ruin: '#ddd7ca', statue: '#efeae0', arch: '#ddd7ca' };
  function draw2d(g, kind, x, y, s = 6) {
    const c = COL2D[kind] || '#ccc';
    ell(g, x + 1, y, s, Math.max(1, Math.round(s * 0.35)), 'rgba(0,30,40,0.3)');
    if (kind === 'column' || kind === 'orb') { rect(g, x - 3, y - 34, 6, 34, OL); rect(g, x - 2, y - 33, 4, 32, c); if (kind === 'orb') rect(g, x - 3, y - 40, 6, 6, '#5ae0ff'); return; }
    if (kind === 'fan' || kind === 'seagrass') { for (let k = -2; k <= 2; k++) rect(g, x + k * 2, y - 10 - Math.abs(k), 1, 10, c); return; }
    ell(g, x, y - s * 0.6, s + 1, Math.round(s * 0.7) + 1, OL);
    ell(g, x, y - s * 0.6, s, Math.round(s * 0.7), c);
  }

  // ---------------------------------------------------------------------------
  // Sala
  // ---------------------------------------------------------------------------
  G.Rooms.atlantis = function () {
    const room = K.makeRoom('atlantis', 'Atlantis · Die versunkene Stadt', MW, MH);
    room.world = 'a2';
    const r = rng(7070);
    room.darkness = 'rgba(0, 34, 52, 0.38)';
    room.staticCanvas = buildStatic();
    room.spawns = {
      desdeSuperficie: { x: CXA, y: 368, dir: 'up' },
      desdePanteon: { x: CXA, y: TEMPLE.z + 10, dir: 'down' },
      desdeInfierno: { x: 286, y: 430, dir: 'left' },
    };
    const busy = [];
    const mark = (x, z, rr) => busy.push({ x, z, rr });
    const free = (x, z, rr) => !busy.some((b) => Math.hypot(b.x - x, b.z - z) < b.rr + rr);
    const obj = (kind, x, z, m3d, opt = {}) => {
      const s = opt.s || 6;
      room.objects.push({ sortY: z + 2, m3d: Object.assign({ kind, x, z }, m3d), draw(g) { draw2d(g, kind, x, z + 2, s); } });
    };

    // --- El panteón ---
    {
      const { x, z } = TEMPLE;
      room.solid(x - 74, 0, 148, z - 46);                 // rotonda
      room.solid(x - 74, z - 50, 64, 30);                 // pórtico (izquierda de la puerta)
      room.solid(x + 10, z - 50, 64, 30);                 // pórtico (derecha)
      room.solid(x - 10, z - 50, 20, 4);
      for (const cx of [-13, 13]) room.solid(x + cx - 4, z - 23, 8, 6);
      room.exit(x - 9, z - 46, 18, 6, 'panteon', 'entrada');
      room.objects.push({ sortY: z, m3d: { kind: 'temple', x, z, w: TEMPLE.w, gy: 0, blob: 0 }, draw() {} });
      room.interact('Panteón', '«der Tempel» = el templo.\n«Hallo!» = ¡Hola! · «Willkommen!» = ¡Bienvenido!', x, z - 30, 18, 'panteon:entrada');
      mark(x, z - 80, 110);
    }

    // --- Plaza con la estatua de Poseidón ---
    room.solid(PLAZA.x - 10, PLAZA.z - 10, 20, 14);
    obj('statue', PLAZA.x, PLAZA.z - 2, { blob: 0 }, { s: 9 });
    room.interact('Poseidón', '«Das ist Poseidon.» = Este es Poseidón.\n«Er ist der Gott des Meeres.» = Es el dios del mar.\n«der Gott» = el dios · «das Meer» = el mar.', PLAZA.x, PLAZA.z + 10, 22);
    mark(PLAZA.x, PLAZA.z, 70);

    // --- Columnas de la avenida, faroles de cristal, arco de entrada ---
    COLS.forEach((C) => { room.solid(C.x - 6, C.z - 4, 12, 7); obj('column', C.x, C.z, { h: 40, broken: C.broken, seed: C.seed, blob: 8 }); mark(C.x, C.z, 12); });
    room.interact('Columna', '«die Säule» = la columna.\n«Die Säule ist alt.» = La columna es vieja.', COLS[1].x + 10, COLS[1].z + 4, 16);
    ORBS.forEach((O) => { room.solid(O.x - 3, O.z - 3, 6, 5); obj('orb', O.x, O.z, { h: 26, blob: 5 }); mark(O.x, O.z, 10); room.light(O.x, O.z - 30, 70, 0.8, [120, 230, 255]); });
    room.interact('Farol de cristal', '«das Licht» = la luz · «hell» = claro, luminoso.', ORBS[0].x, ORBS[0].z + 4, 16);
    {
      const ax = CXA, az = 452;
      for (const s of [-1, 1]) room.solid(ax + s * 20 - 5, az - 5, 10, 8);
      room.objects.push({ sortY: az + 3, m3d: { kind: 'arch', x: ax, z: az, w: 40, blob: 0 }, draw(g) { draw2d(g, 'column', ax - 20, az + 3); draw2d(g, 'column', ax + 20, az + 3); } });
      mark(ax, az, 30);
    }

    // --- Casas en ruinas, columnas caídas, ánforas ---
    RUINS.forEach((R) => {
      room.solid(R.x - R.w / 2 - 4, R.z - R.d / 2 - 4, R.w + 8, R.d + 10);
      obj('ruin', R.x, R.z, { w: R.w, d: R.d, seed: R.seed, ry: R.ry, blob: 0 }, { s: R.w / 2 });
      mark(R.x, R.z, Math.max(R.w, R.d) / 2 + 14);
    });
    room.interact('Casa en ruinas', '«das Haus» = la casa · «die Tür» = la puerta.\n«Das Haus ist kaputt.» = La casa está rota.', RUINS[0].x, RUINS[0].z + RUINS[0].d / 2 + 10, 20);
    for (const [x, z, ry] of [[250, 204, 0.4], [470, 384, -0.6], [86, 252, 1.2]]) { room.solid(x - 14, z - 5, 28, 9); obj('fallen', x, z, { ry, blob: 0 }, { s: 12 }); mark(x, z, 24); }
    [[178, 190, 0], [96, 380, 1], [612, 192, 0], [544, 462, 1], [300, 196, 0], [404, 196, 1]].forEach(([x, z, f], i) => {
      room.solid(x - 3, z - 3, 6, 5); obj('amphora', x, z, { fallen: !!f, seed: i, blob: 5 }, { s: 4 }); mark(x, z, 8);
    });
    room.interact('Ánfora', '«die Amphore» = el ánfora.\n«Was ist das?» = ¿Qué es eso? · «Das ist eine Amphore.»', 178, 194, 14);

    // --- La ballena jorobada: tocarla te sube a la superficie ---
    {
      const { x, z, h } = WHALE;
      room.objects.push({ sortY: z, m3d: { kind: 'whale', x, z, h, ry: Math.PI / 2, blob: 0 }, draw(g) { ell(g, x, z - 6, 60, 12, '#2a3a52'); ell(g, x - 10, z - 2, 50, 6, '#d8dee6'); } });
      room.exit(x - 64, z - 10, 128, 20, 'costa', 'desdeMar');
      room.interact('Ballena', '«der Wal» = la ballena · «groß» = grande.\nTócala y te llevará a la superficie.', x - 70, z, 20, 'costa:desdeMar');
      mark(x, z, 80);
    }

    // --- La grieta del fondo del mar: baja al infierno (mundo A1) ---
    {
      const ax = 232, az = 430, ar = 22;
      room.objects.push({ sortY: 0, m3d: { kind: 'abyss', x: ax, z: az, r: ar, gy: 0, blob: 0 }, draw(g) { ell(g, ax, az, ar, Math.round(ar * 0.7), '#ff5a1a'); ell(g, ax, az, ar - 3, Math.round(ar * 0.7) - 3, '#120404'); } });
      room.exit(ax - 12, az - 8, 24, 16, 'infierno', 'desdeMar');
      room.interact('Grieta', '«das Loch» = el agujero.\nAbajo brilla algo rojo y hace calor… Entra para bajar al infierno (mundo A1).', ax + ar + 8, az, 22, 'infierno:desdeMar');
      room.light(ax, az, 80, 0.8, [255, 80, 30]);
      mark(ax, az, ar + 30);
    }

    // --- Arrecife: corales, abanicos, esponjas, anémonas, pastos marinos, estrellas y caracoles ---
    const KINDS = [['brain', 14], ['elkhorn', 10], ['staghorn', 10], ['fan', 14], ['sponge', 12], ['anemone', 8], ['seagrass', 12], ['starfish', 5], ['conch', 4], ['rock', 9]];
    const totalW = KINDS.reduce((a, k) => a + k[1], 0);
    const pickKind = () => { let v = r() * totalW; for (const [k, wt] of KINDS) { if ((v -= wt) < 0) return k; } return 'rock'; };
    const reef = [];
    let tries = 0;
    while (reef.length < 95 && tries++ < 4000) {
      const x = 20 + r() * (WW - 40), z = 2.4 * T + r() * (WH - 3.4 * T);
      if (onRoad(x, z, 4)) continue;
      const kind = pickKind();
      const rr = { brain: 8, elkhorn: 12, staghorn: 10, fan: 8, sponge: 7, anemone: 5, seagrass: 14, starfish: 3, conch: 3, rock: 8 }[kind];
      if (!free(x, z, rr)) continue;
      mark(x, z, rr);
      reef.push({ kind, x: Math.round(x), z: Math.round(z), rr });
    }
    for (const R of reef) {
      const seed = Math.floor(hash(R.x, R.z) * 100);
      const m = { seed, blob: R.kind === 'seagrass' || R.kind === 'starfish' || R.kind === 'conch' ? 0 : R.rr };
      if (R.kind === 'brain') m.r = 5 + hash(seed, 1) * 4;
      if (R.kind === 'elkhorn' || R.kind === 'staghorn' || R.kind === 'fan') m.s = 0.8 + hash(seed, 2) * 0.5;
      if (R.kind === 'sponge') { m.col = ['y', 'p', 'o'][seed % 3]; m.barrel = seed % 5 === 0; }
      if (R.kind === 'anemone' && seed % 2) m.col = ['#5ac878', '#d8ffd0'];
      if (R.kind === 'seagrass') { m.n = 5 + seed % 4; m.r = 12; }
      if (R.kind === 'rock') { m.r = 5 + hash(seed, 3) * 4; m.snow = false; }
      if (['brain', 'elkhorn', 'staghorn', 'sponge', 'rock'].includes(R.kind)) room.solid(R.x - R.rr * 0.6, R.z - 3, R.rr * 1.2, 5);
      obj(R.kind, R.x, R.z, m, { s: Math.round(R.rr * 0.7) });
    }
    const near = (k) => reef.find((R) => R.kind === k) || reef[0];
    room.interact('Coral', '«die Koralle» = el coral · «das Riff» = el arrecife.\n«Die Koralle ist schön.» = El coral es bonito.\nEn Colombia: San Andrés, el Rosario y Providencia.', near('brain').x, near('brain').z + 6, 16);
    room.interact('Abanico de mar', '«der Fächer» = el abanico · «lila» = morado.', near('fan').x, near('fan').z + 6, 16);
    room.interact('Esponja', '«der Schwamm» = la esponja · «gelb» = amarillo.', near('sponge').x, near('sponge').z + 6, 16);
    room.interact('Estrella de mar', '«der Seestern» = la estrella de mar · «rot» = rojo.', near('starfish').x, near('starfish').z + 4, 14);
    room.interact('Morena', '«der Aal» = la anguila / morena.\n«Hallo, Aal!»', 70, 214, 18);

    // --- Fauna (solo en 3D: nadan) ---
    const fauna = [
      { kind: 'school', x: 190, z: 330, r: 36, h: 12, n: 8, sp: 'sargento' },
      { kind: 'school', x: 520, z: 230, r: 46, h: 20, n: 6, sp: 'cirujano' },
      { kind: 'school', x: CXA, z: 250, r: 80, h: 34, n: 7, sp: 'pargo', speed: 0.25 },
      { kind: 'school', x: 150, z: 240, r: 16, h: 10, n: 2, sp: 'angel', speed: 0.5 },
      { kind: 'school', x: 470, z: 420, r: 18, h: 9, n: 2, sp: 'reina', speed: 0.45 },
      { kind: 'school', x: 250, z: 400, r: 28, h: 8, n: 3, sp: 'loro', speed: 0.3 },
      { kind: 'school', x: 620, z: 250, r: 22, h: 8, n: 3, sp: 'loro', speed: 0.3 },
      { kind: 'school', x: 66, z: 330, r: 5, h: 8, n: 1, sp: 'leon', speed: 0.15 },
      { kind: 'turtle', x: 330, z: 330, r: 120, h: 26 },
      { kind: 'ray', x: 380, z: 230, r: 170, h: 40 },
      { kind: 'seahorse', x: near('seagrass').x + 6, z: near('seagrass').z, ry: 0.6 },
      { kind: 'moray', x: 70, z: 200, ry: 0.4 },
    ].map((f) => Object.assign({ blob: 0 }, f));
    room.solid(58, 192, 24, 12);
    room.interact('Peces', '«der Fisch» = el pez · «die Fische» = los peces.\n«Der Fisch ist bunt.» = El pez es de colores.\n«blau» = azul · «gelb» = amarillo.', 190, 340, 22);
    room.interact('Tortuga carey', '«die Schildkröte» = la tortuga.\nLa tortuga carey vive en el Caribe colombiano.', 330, 214, 18);

    // --- Decoración fuera del mapa (hasta perderse en el azul) ---
    const ring = [];
    const RK = ['rock', 'brain', 'fan', 'sponge', 'elkhorn', 'seagrass', 'column', 'rock', 'staghorn'];
    for (let i = 0; i < 70; i++) {
      const x = -220 + r() * (WW + 440), z = -200 + r() * (WH + 400);
      if (x > -8 && x < WW + 8 && z > -8 && z < WH + 8) continue;
      const kind = RK[Math.floor(r() * RK.length)], seed = i * 7;
      ring.push({ kind, x: Math.round(x), z: Math.round(z), seed, broken: true, h: 40, r: 6 + r() * 6, s: 1 + r() * 0.6, snow: false, col: ['y', 'p', 'o'][i % 3], n: 6, blob: 0 });
    }

    // --- Datos para el modo 3D ---
    room.mode3d = true;
    room.w3d = {
      env: 'sea',
      yaw: 0.12,
      heightAt,
      ringOk: () => false,
      camZones: [{ x: TEMPLE.x, z: TEMPLE.z + 24, r: 120, pitch: 0.56, lift: 26 }],   // el panteón entero a la vista
      models: [...fauna, ...ring],
      lights: [
        ...ORBS.map((O) => ({ x: O.x, z: O.z, h: 34, color: 0x7ae8ff, intensity: 1.0, distance: 100, glow: 18, flicker: 0.04 })),
        { x: TEMPLE.x, z: TEMPLE.z - 36, h: 20, color: 0x8af0ff, intensity: 1.2, distance: 80, glow: 26, flicker: 0.05 },
        { x: PLAZA.x, z: PLAZA.z + 20, h: 30, color: 0xfff0c0, intensity: 0.8, distance: 90 },
      ],
    };
    return room;
  };
})();
