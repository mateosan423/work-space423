// Mundo A1 · Sala: El infierno (40x28 casillas). Se baja por la grieta del fondo del mar de Atlantis (mundo A2).
// Roca negra con grietas de lava, un río de lava con un puente de piedra, un lago de lava, agujas de basalto,
// pilares de calaveras, géiseres de fuego, jaulas colgantes, cristales de obsidiana y una gran estatua del
// demonio sobre un círculo de runas. Al noroeste, la «Gasthaus zur Hölle» (la «casa» del mundo A1, como la
// taberna lo es del B1). Al noreste, la escalera de mano que sube al mar (vuelve a Atlantis).
(function () {
  const K = G.RoomKit;
  const { T, OL, rect, ell, rng } = K;
  const MW = 40, MH = 28;
  const WW = MW * T, WH = MH * T;
  const LADDER = { x: 540, z: 96 };
  const INN = { x: 130, z: 128, w: 120 };
  const RIVER = [[330, 20], [356, 90], [338, 175], [300, 240], [352, 320], [470, 378], [600, 400], [680, 410]];
  const BRIDGE = { x: 338, z: 175, len: 76, w: 26 };
  const LAKE = { x: 130, z: 362, rx: 80, rz: 44 };
  const STATUE = { x: 470, z: 250 };
  const GEYSERS = [{ x: 236, z: 300, seed: 0 }, { x: 590, z: 250, seed: 2 }];
  const PILLARS = [[226, 150], [226, 200], [448, 150], [448, 200], [96, 156], [164, 156]];
  const CAGES = [{ x: 612, z: 330 }, { x: 52, z: 236 }];
  const PATH = [[LADDER.x, LADDER.z + 30], [470, 175], [BRIDGE.x, BRIDGE.z], [200, 175], [INN.x, INN.z + 20]];

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const k = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
    return Math.hypot(px - ax - dx * k, py - ay - dy * k);
  }
  const polyDist = (P, x, y) => { let d = Infinity; for (let i = 1; i < P.length; i++) d = Math.min(d, segDist(x, y, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1])); return d; };
  const riverW = (x, y) => 15 + 5 * Math.sin(x * 0.03 + y * 0.02);
  const inLava = (x, y) => polyDist(RIVER, x, y) < riverW(x, y) || Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.z) / LAKE.rz) < 1;
  const onBridge = (x, z) => Math.abs(x - BRIDGE.x) < BRIDGE.len / 2 && Math.abs(z - BRIDGE.z) < BRIDGE.w / 2;
  const heightAt = (x, z) => (onBridge(x, z) ? 4 : 0);

  // ---------------------------------------------------------------------------
  // Suelo: roca volcánica con grietas encendidas, camino de ceniza, lava (en 2D y bajo los charcos 3D)
  // ---------------------------------------------------------------------------
  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(666);
    const img = g.createImageData(WW, WH);
    const px = img.data;
    for (let y = 0; y < WH; y += 2) for (let x = 0; x < WW; x += 2) {
      const n = hash(x >> 1, y >> 1);
      let col = n < 0.33 ? [36, 22, 20] : n < 0.66 ? [44, 26, 23] : [30, 18, 16];
      const crack = Math.abs(Math.sin(x * 0.05 + Math.sin(y * 0.07) * 3) + Math.sin(y * 0.045 - x * 0.02));
      if (crack < 0.05) col = [255, 90, 26]; else if (crack < 0.12) col = [130, 30, 10];
      if (polyDist(PATH, x, y) < 16 + (hash(x >> 3, y >> 3) - 0.5) * 5) col = n < 0.5 ? [72, 54, 48] : [80, 60, 52];
      const dl = polyDist(RIVER, x, y) - riverW(x, y), dk = (Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.z) / LAKE.rz) - 1) * 40;
      const d = Math.min(dl, dk);
      if (d < 0) col = n < 0.3 ? [255, 176, 48] : n < 0.7 ? [240, 90, 16] : [176, 42, 8];
      else if (d < 4) col = [24, 12, 10];
      else if (d < 12) col = col.map((v, i) => Math.min(255, v + (i === 0 ? 40 : 6)));
      for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) {
        const i = ((y + yy) * WW + x + xx) * 4;
        px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 220; i++) {
      const x = Math.floor(r() * WW), y = Math.floor(r() * WH);
      if (inLava(x, y)) continue;
      const k = r();
      if (k < 0.3) rect(g, x, y, 1, 1, '#ff7a2a'); else if (k < 0.6) rect(g, x, y, 3, 1, '#140a08'); else rect(g, x, y, 2, 2, '#d8cdb5');
    }
    return c;
  }

  const COL2D = { spire: '#2c1a17', skullPillar: '#d8cdb5', geyser: '#ff7a2a', cage: '#2a2a30', demonStatue: '#2c1a17', obsidian: '#1a0a20', ladder: '#6b4426', hellInn: '#2c1a17', bones: '#d8cdb5', brazier: '#ff4a24', burntTree: '#1c1714', lavaBridge: '#44322c' };
  function draw2d(g, kind, x, y, s = 6) {
    ell(g, x + 1, y, s, Math.max(1, Math.round(s * 0.35)), 'rgba(0,0,0,0.4)');
    if (kind === 'spire') { for (let k = 0; k < s * 2; k++) rect(g, x - Math.round(s * (1 - k / (s * 2))), y - k * 2, Math.max(1, Math.round(2 * s * (1 - k / (s * 2)))), 2, k % 5 ? '#2c1a17' : '#ff5a1a'); return; }
    if (kind === 'ladder') { rect(g, x - 7, y - 60, 2, 60, '#6b4426'); rect(g, x + 5, y - 60, 2, 60, '#6b4426'); for (let k = 4; k < 60; k += 6) rect(g, x - 7, y - k, 14, 1, '#8b5a32'); return; }
    ell(g, x, y - s * 0.6, s + 1, Math.round(s * 0.7) + 1, OL);
    ell(g, x, y - s * 0.6, s, Math.round(s * 0.7), COL2D[kind] || '#555');
  }

  G.Rooms.infierno = function () {
    const room = K.makeRoom('infierno', 'El infierno · Die Hölle', MW, MH);
    room.world = 'a1';
    const r = rng(1313);
    room.darkness = 'rgba(40, 6, 4, 0.45)';
    room.staticCanvas = buildStatic();
    room.spawns = {
      desdeMar: { x: LADDER.x, y: LADDER.z + 34, dir: 'down' },
      desdePosada: { x: INN.x, y: INN.z + 16, dir: 'down' },
    };
    const busy = [];
    const mark = (x, z, rr) => busy.push({ x, z, rr });
    const free = (x, z, rr) => !busy.some((b) => Math.hypot(b.x - x, b.z - z) < b.rr + rr);
    const obj = (kind, x, z, m3d, s) => room.objects.push({ sortY: z + 2, m3d: Object.assign({ kind, x, z }, m3d), draw(g) { draw2d(g, kind, x, z + 2, s); } });

    // --- La escalera que sube al mar (vuelve a Atlantis) ---
    {
      const { x, z } = LADDER;
      room.solid(x - 9, z - 3, 4, 4); room.solid(x + 5, z - 3, 4, 4);
      room.solid(x - 9, z - 10, 18, 6);
      obj('ladder', x, z, { h: 210, blob: 0 }, 6);
      room.exit(x - 5, z - 4, 10, 5, 'atlantis', 'desdeInfierno');
      room.interact('Escalera · subir al mar', '', x, z + 8, 20, 'atlantis:desdeInfierno');
      room.light(x, z - 10, 90, 0.7, [90, 200, 255]);
      mark(x, z, 34);
      for (const sx of [-1, 1]) {
        const bx = x + sx * 26, bz = z + 12;
        room.solid(bx - 5, bz - 3, 10, 4);
        obj('brazier', bx, bz, { seed: sx + 2, snow: false, blob: 6 }, 6);
        room.light(bx, bz - 16, 70, 0.8, [255, 80, 40]);
        mark(bx, bz, 10);
      }
    }
    room.interact('Cartel', '«Willkommen in der Hölle!» = ¡Bienvenido al infierno!\n«die Leiter» = la escalera de mano · «oben» = arriba · «unten» = abajo.', LADDER.x - 40, LADDER.z + 30, 18);

    // --- La posada infernal (su puerta lleva dentro) ---
    {
      const { x, z, w } = INN;
      room.solid(x - w / 2, 0, w, z - 4);
      room.solid(x - w / 2, z - 4, w / 2 - 11, 4);
      room.solid(x + 11, z - 4, w / 2 - 11, 4);
      room.exit(x - 10, z - 6, 20, 4, 'posada', 'entrada');
      room.objects.push({ sortY: z, m3d: { kind: 'hellInn', x, z, w, h: 56, gy: 0, blob: 0 }, draw(g) { rect(g, x - w / 2, z - 60, w, 60, '#2c1a17'); rect(g, x - 10, z - 30, 20, 30, '#1a0806'); } });
      room.interact('Gasthaus zur Hölle', '«das Gasthaus» = la posada.\n«Guten Abend!» = ¡Buenas noches! · «Komm rein!» = ¡Pasa!', x, z + 8, 20, 'posada:entrada');
      room.light(x, z + 10, 90, 0.8, [255, 110, 50]);
      mark(x, z - 30, 80);
      mark(x, z + 40, 60);                                  // delante de la puerta, sin árboles
    }

    // --- Río y lago de lava (no se pueden pisar), puente de piedra ---
    for (let i = 1; i < RIVER.length; i++) {
      const [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i];
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 12);
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, rr = riverW(x, z);
        room.objects.push({ sortY: 0, m3d: { kind: 'lava', x, z, rx: rr, rz: rr, gy: 0, blob: 0 }, draw() {} });
        if (!onBridge(x, z) && !onBridge(x, z - rr * 0.6) && !onBridge(x, z + rr * 0.6)) room.solid(x - rr * 0.75, z - rr * 0.75, rr * 1.5, rr * 1.5);
        else { room.solid(x - rr * 0.75, z - rr * 0.75, rr * 1.5, BRIDGE.z - BRIDGE.w / 2 - (z - rr * 0.75)); room.solid(x - rr * 0.75, BRIDGE.z + BRIDGE.w / 2, rr * 1.5, z + rr * 0.75 - BRIDGE.z - BRIDGE.w / 2); }
        mark(x, z, rr + 4);
      }
    }
    room.objects.push({ sortY: 0, m3d: { kind: 'lava', x: LAKE.x, z: LAKE.z, rx: LAKE.rx, rz: LAKE.rz, gy: 0, blob: 0 }, draw() {} });
    room.solid(LAKE.x - LAKE.rx * 0.85, LAKE.z - LAKE.rz * 0.8, LAKE.rx * 1.7, LAKE.rz * 1.6);
    mark(LAKE.x, LAKE.z, LAKE.rx + 6);
    room.interact('Lava', '«Die Lava ist heiß!» = ¡La lava está caliente!\n«heiß» = caliente · «rot» = rojo · «gelb» = amarillo.', LAKE.x + LAKE.rx + 4, LAKE.z - 10, 22);
    obj('lavaBridge', BRIDGE.x, BRIDGE.z, { len: BRIDGE.len, w: BRIDGE.w, gy: 0, blob: 0 }, 0);
    for (const s of [-1, 1]) room.solid(BRIDGE.x - BRIDGE.len / 2, BRIDGE.z + s * (BRIDGE.w / 2) - (s > 0 ? 0 : 3), BRIDGE.len, 3);
    room.interact('Puente', '«die Brücke» = el puente.\n«Die Brücke ist alt.» = El puente es viejo.', BRIDGE.x, BRIDGE.z + 4, 20);
    mark(BRIDGE.x, BRIDGE.z, 40);

    // --- La estatua del demonio sobre el círculo de runas ---
    room.solid(STATUE.x - 14, STATUE.z - 12, 28, 14);
    obj('demonStatue', STATUE.x, STATUE.z, { ry: Math.PI / 2 + 0.6, blob: 0 }, 14);
    room.objects.push({ sortY: 0, m3d: { kind: 'dais', x: STATUE.x, z: STATUE.z, r: 40, gy: 0, blob: 0 }, draw() {} });
    room.interact('Estatua', '«Das ist der Teufel.» = Este es el diablo.\n«Er ist groß und schwarz.» = Es grande y negro.', STATUE.x, STATUE.z + 22, 24);
    mark(STATUE.x, STATUE.z, 50);

    // --- Géiseres, pilares de calaveras, jaulas, obsidiana, huesos ---
    GEYSERS.forEach((Gy) => { room.solid(Gy.x - 10, Gy.z - 8, 20, 14); obj('geyser', Gy.x, Gy.z, { seed: Gy.seed, period: 4 + Gy.seed, blob: 0 }, 10); room.light(Gy.x, Gy.z - 10, 90, 0.8, [255, 120, 40]); mark(Gy.x, Gy.z, 20); });
    room.interact('Géiser', '«das Feuer» = el fuego · «Vorsicht!» = ¡Cuidado!\n«eins, zwei, drei … Feuer!»', GEYSERS[0].x, GEYSERS[0].z + 14, 20);
    PILLARS.forEach(([x, z], i) => { room.solid(x - 6, z - 4, 12, 6); obj('skullPillar', x, z, { h: 4 + (i % 2), blob: 7 }, 6); room.light(x, z - 26, 50, 0.6, [255, 160, 70]); mark(x, z, 12); });
    room.interact('Calaveras', '«der Schädel» = la calavera · «weiß» = blanco.\n«Wie viele? Viele!» = ¿Cuántas? ¡Muchas!', PILLARS[0][0] + 10, PILLARS[0][1], 16);
    CAGES.forEach((Cg, i) => { room.solid(Cg.x - 14, Cg.z - 3, 6, 5); obj('cage', Cg.x, Cg.z, { ry: i * 2, blob: 8 }, 8); mark(Cg.x, Cg.z, 18); });
    room.interact('Jaula', '«der Käfig» = la jaula · «leer» = vacío.\n«Der Käfig ist leer.» = La jaula está vacía.', CAGES[0].x - 10, CAGES[0].z + 8, 18);
    for (const [x, z] of [[540, 420], [30, 110], [270, 60]]) { room.solid(x - 8, z - 4, 16, 6); obj('obsidian', x, z, { blob: 8 }, 7); mark(x, z, 14); }
    room.interact('Obsidiana', '«schwarz» = negro · «der Stein» = la piedra.', 540, 428, 16);
    for (const [x, z] of [[290, 110], [610, 160], [220, 420], [400, 420]]) { room.solid(x - 8, z - 3, 16, 3); obj('bones', x, z, { blob: 9 }, 8); mark(x, z, 12); }

    // --- Agujas de basalto y árboles muertos (bordes y algunos dentro) ---
    const spires = [];
    for (let x = 10; x < WW; x += 40 + Math.floor(r() * 30)) spires.push([x, 2 * T + 6 + r() * 10, 50 + r() * 40]);
    for (let x = 10; x < WW; x += 44 + Math.floor(r() * 30)) spires.push([x, WH - 10 - r() * 6, 40 + r() * 30]);
    for (let y = 3 * T; y < WH - T; y += 44 + Math.floor(r() * 26)) { spires.push([8 + r() * 8, y, 40 + r() * 30]); spires.push([WW - 10 - r() * 8, y, 40 + r() * 30]); }
    let tries = 0, inner = 0;
    while (inner < 8 && tries++ < 800) { const x = 40 + r() * (WW - 80), z = 3 * T + r() * (WH - 5 * T); if (inLava(x, z) || polyDist(PATH, x, z) < 30 || !free(x, z, 18)) continue; spires.push([x, z, 34 + r() * 30]); inner++; }
    spires.forEach(([x, z, h], i) => { if (!free(x, z, 10)) return; mark(x, z, 12); room.solid(x - 7, z - 5, 14, 7); obj('spire', Math.round(x), Math.round(z), { h, seed: i, blob: 10 }, 9); });
    tries = 0; let trees = 0;
    while (trees < 14 && tries++ < 1000) {
      const x = 30 + r() * (WW - 60), z = 3 * T + r() * (WH - 5 * T);
      if (inLava(x, z) || polyDist(PATH, x, z) < 24 || !free(x, z, 10)) continue;
      mark(x, z, 10); trees++;
      room.solid(x - 3, z - 3, 6, 4);
      obj('burntTree', Math.round(x), Math.round(z), { h: 28 + r() * 16, seed: trees + 40, blob: 6 }, 6);
    }

    // --- Datos para el modo 3D ---
    const ring = [];
    for (let i = 0; i < 70; i++) {
      const x = -200 + r() * (WW + 400), z = -200 + r() * (WH + 400);
      if (x > -10 && x < WW + 10 && z > -10 && z < WH + 10) continue;
      ring.push(i % 3 ? { kind: 'spire', x: Math.round(x), z: Math.round(z), h: 60 + r() * 70, seed: 100 + i, gy: 0, blob: 0 } : { kind: 'lava', x: Math.round(x), z: Math.round(z), rx: 30 + r() * 40, rz: 20 + r() * 30, gy: 0, blob: 0 });
    }
    const smoke = [
      { kind: 'smoke', x: LAKE.x, z: LAKE.z, h: 150, seed: 1, speed: 0.04, dark: true },
      { kind: 'smoke', x: 360, z: 320, h: 120, seed: 2, speed: 0.05, dark: true },
      { kind: 'smoke', x: INN.x + 36, z: INN.z - 42, h: 90, seed: 3, speed: 0.07 },
      { kind: 'smoke', x: -120, z: 120, h: 280, seed: 4, speed: 0.03, dark: true },
      { kind: 'smoke', x: 700, z: -80, h: 280, seed: 5, speed: 0.03, dark: true },
    ].map((s) => Object.assign({ gy: 0, blob: 0 }, s));
    room.mode3d = true;
    room.w3d = {
      env: 'hell',
      yaw: 0.2,
      heightAt,
      ringOk: () => false,
      camZones: [{ x: LADDER.x, z: LADDER.z + 40, r: 90, pitch: 0.42, lift: 40 }],   // junto a la escalera se ve el mar arriba
      models: [...ring, ...smoke],
      lights: [
        { x: LAKE.x, z: LAKE.z, h: 14, color: 0xff6a20, intensity: 1.8, distance: 200, glow: 40, flicker: 0.12 },
        ...[[356, 90], [300, 240], [470, 378]].map(([x, z]) => ({ x, z, h: 10, color: 0xff5a18, intensity: 1.3, distance: 120, flicker: 0.1 })),
        ...GEYSERS.map((Gy) => ({ x: Gy.x, z: Gy.z, h: 16, color: 0xff7a2a, intensity: 1.2, distance: 100, glow: 24, flicker: 0.3 })),
        { x: LADDER.x, z: LADDER.z, h: 60, color: 0x5ac8ff, intensity: 1.0, distance: 120, glow: 30 },
        ...[-1, 1].map((sx) => ({ x: LADDER.x + sx * 26, z: LADDER.z + 12, h: 20, color: 0xff4a24, intensity: 1.2, distance: 90, glow: 20, flicker: 0.2 })),
        { x: INN.x, z: INN.z + 12, h: 24, color: 0xff7a3a, intensity: 1.1, distance: 100, glow: 16, flicker: 0.1 },
        { x: STATUE.x, z: STATUE.z + 10, h: 50, color: 0xff3a10, intensity: 0.9, distance: 100 },
        ...PILLARS.slice(0, 4).map(([x, z]) => ({ x, z, h: 28, color: 0xffa050, intensity: 0.7, distance: 60, flicker: 0.1 })),
      ],
    };
    return room;
  };
})();
