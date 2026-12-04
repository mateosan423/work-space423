// Sala: El bosque quemado (40x26 casillas), mundo A2. Se entra por la puerta izquierda de la taberna.
// Un incendio arrasó este bosque: troncos negros con grietas de brasas, tocones, troncos caídos que humean,
// focos de fuego que siguen ardiendo, columnas de humo, ceniza que cae y chispas que suben.
// En un claro está posado el helicóptero de los bomberos, con su cubo de agua, bidones y cajas.
(function () {
  const K = G.RoomKit;
  const { T, OL, rect, ell, rng } = K;
  const MW = 40, MH = 26;
  const WW = MW * T, WH = MH * T;
  const EY = 13 * T;                                     // salida a la taberna (borde derecho)
  const HELI = { x: 13 * T, z: Math.round(11.5 * T), ry: 0.6 };
  const PATH = [[WW + 4, EY], [30 * T, 13.5 * T], [22 * T, 12.4 * T], [16 * T, 12 * T]];
  const PATH_W = 14;
  const FIRES = [[5, 5], [31, 20.5], [26, 4.5], [6, 21]].map(([x, y]) => ({ x: Math.round(x * T), z: Math.round(y * T) }));
  const EMBERS = [[10, 20, 10], [34, 8, 8], [22, 21, 9], [17, 4, 8]].map(([x, y, r]) => ({ x: x * T, z: y * T, r }));
  const LOGS = [[24, 17.5, 0.3, 26], [12, 4.2, -0.5, 22], [33, 17, 1.2, 20], [4, 13, 1.5, 18]].map(([x, y, ry, len]) => ({ x: x * T, z: Math.round(y * T), ry, len }));
  const DRUMS = [{ x: 8.5 * T, z: 16 * T }, { x: 9.4 * T, z: 16.5 * T, fallen: true }, { x: 7.8 * T, z: 16.9 * T }];
  const CRATES = [{ x: 18.5 * T, z: 8 * T }, { x: 19.4 * T, z: 8.5 * T }];
  const BUCKET = { x: 19 * T, z: 15.6 * T };
  const SIGN = { x: 36 * T, z: 11 * T };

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
  const pathDist = (x, y) => { let d = Infinity; for (let i = 1; i < PATH.length; i++) d = Math.min(d, segDist(x, y, PATH[i - 1][0], PATH[i - 1][1], PATH[i][0], PATH[i][1])); return d; };

  // ---------------------------------------------------------------------------
  // Suelo: ceniza, tierra quemada, camino, restos de nieve sucia y la «H» que marcaron los bomberos
  // ---------------------------------------------------------------------------
  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(4242);
    const img = g.createImageData(WW, WH);
    const px = img.data;
    const ASH = [[58, 52, 48], [67, 60, 55], [51, 45, 42]];
    const SOIL = [[74, 52, 38], [82, 58, 42], [66, 46, 34]];
    const PATHC = [[96, 80, 66], [104, 87, 72], [90, 75, 62]];
    for (let y = 0; y < WH; y += 2) for (let x = 0; x < WW; x += 2) {
      const n = hash(x >> 1, y >> 1), big = 0.5 + 0.22 * (Math.sin(x * 0.031 + Math.sin(y * 0.021) * 2) + Math.sin(y * 0.027 + x * 0.012)) + (hash(x >> 2, y >> 2) - 0.5) * 0.12;
      const d = pathDist(x, y) + (hash(x >> 3, y >> 3) - 0.5) * 6;
      let col = big < 0.3 ? SOIL[Math.floor(n * 3)] : ASH[Math.floor(n * 3)];
      if (big > 0.88) col = [34, 30, 28];                                   // zonas muy quemadas
      // restos de nieve sucia en los bordes, donde el fuego no llegó
      const edge = Math.min(x, y - 2 * T, WW - x, WH - y);
      if (edge < 26 && hash(x >> 3, (y >> 3) + 50) < 0.55 - edge / 60) col = n < 0.5 ? [150, 150, 152] : [138, 138, 142];
      if (d < PATH_W - 2) col = PATHC[Math.floor(n * 3)];
      else if (d < PATH_W) col = [80, 66, 54];
      for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) {
        const i = ((y + yy) * WW + x + xx) * 4;
        px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // Brasas sueltas que aún brillan y ramitas carbonizadas
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(r() * WW), y = Math.floor(r() * WH);
      if (pathDist(x, y) < PATH_W) continue;
      const k = r();
      if (k < 0.3) rect(g, x, y, 1, 1, r() < 0.5 ? '#c03a12' : '#ff7a2a');
      else if (k < 0.7) rect(g, x, y, 3 + Math.floor(r() * 3), 1, '#1a1512');
      else rect(g, x, y, 2, 2, '#2a2420');
    }
    // Claro del helicóptero: círculo de piedras blancas y una «H»
    const { x: hx, z: hz } = HELI;
    ell(g, hx, hz, 50, 40, '#4a423c');
    for (let a = 0; a < Math.PI * 2; a += 0.2) rect(g, Math.round(hx + Math.cos(a) * 48) - 1, Math.round(hz + Math.sin(a) * 38) - 1, 3, 2, '#d8d4cc');
    rect(g, hx - 16, hz - 18, 6, 36, '#e8e4dc'); rect(g, hx + 10, hz - 18, 6, 36, '#e8e4dc'); rect(g, hx - 10, hz - 3, 20, 6, '#e8e4dc');
    // Rodadas en la ceniza hasta el claro
    for (let i = 0; i < 26; i++) { const x = 17 * T + i * 7, y = Math.round(12.2 * T + Math.sin(i * 0.4) * 3); rect(g, x, y - 5, 4, 1, '#3a322c'); rect(g, x, y + 5, 4, 1, '#3a322c'); }
    return c;
  }

  // Dibujo 2D sencillo (solo si no hay 3D)
  function burntTree2d(g, x, y, h) {
    ell(g, x + 2, y, 6, 2, 'rgba(0,0,0,0.35)');
    rect(g, x - 2, y - h, 4, h, OL); rect(g, x - 1, y - h + 1, 2, h - 1, '#241d19');
    rect(g, x - 6, y - h * 0.7, 5, 1, '#241d19'); rect(g, x + 2, y - h * 0.55, 5, 1, '#241d19');
    rect(g, x, y - h * 0.4, 1, 2, '#ff6a1a');
  }

  // ---------------------------------------------------------------------------
  // Sala
  // ---------------------------------------------------------------------------
  G.Rooms.quemado = function () {
    const room = K.makeRoom('quemado', 'El bosque quemado · Der verbrannte Wald', MW, MH);
    const r = rng(6161);
    room.darkness = 'rgba(30, 14, 8, 0.45)';
    room.staticCanvas = buildStatic();
    room.spawns = { desdeTaberna: { x: WW - T - 14, y: EY + 4, dir: 'left' } };
    const busy = [];
    const mark = (x, z, rr) => busy.push({ x, z, rr });
    const free = (x, z, rr) => !busy.some((b) => Math.hypot(b.x - x, b.z - z) < b.rr + rr);
    const obj = (kind, x, z, m3d, draw) => room.objects.push({ sortY: z + 2, m3d: Object.assign({ kind, x, z }, m3d), draw: draw || ((g) => { ell(g, x, z, 5, 3, '#2a2420'); }) });

    // --- Vuelta a la taberna (borde derecho) ---
    for (let ty = 12; ty <= 14; ty++) room.open(MW - 1, ty);
    room.exit(WW - 5, EY - 18, 5, 36, 'taberna', 'desdeQuemado');
    room.interact('Volver a la taberna', '', WW - T, EY, 20, 'taberna:desdeQuemado');
    mark(WW - 20, EY, 30);

    // --- El helicóptero de los bomberos ---
    {
      const { x, z, ry } = HELI;
      for (let s = -48; s <= 24; s += 8) room.solid(Math.round(x + Math.sin(ry) * s) - 10, Math.round(z + Math.cos(ry) * s) - 6, 20, 12);
      obj('helicopter', x, z, { ry, blob: 34 }, (g) => {
        ell(g, x, z, 30, 10, 'rgba(0,0,0,0.35)');
        rect(g, x - 10, z - 20, 20, 16, OL); rect(g, x - 9, z - 19, 18, 14, '#c0281e'); rect(g, x - 9, z - 13, 18, 2, '#f0ece4');
        rect(g, x - 40, z - 2, 80, 2, '#18181c'); rect(g, x - 1, z - 40, 2, 80, '#18181c');
      });
      room.interact('Helicóptero', '«der Hubschrauber» = el helicóptero.\n«Der Pilot ist gerade nicht da.» = El piloto no está ahora.\n«landen» = aterrizar · «fliegen» = volar.', x + 22, z + 22, 26);
      mark(x - 10, z - 10, 78);
    }
    // cubo de agua, bidones y cajas
    room.solid(BUCKET.x - 6, BUCKET.z - 4, 12, 6);
    obj('bucket', BUCKET.x, BUCKET.z, { blob: 7 });
    room.interact('Cubo de agua', '«der Löscheimer» = el cubo para apagar el fuego.\n«löschen» = apagar · «Mit Wasser löscht man das Feuer.»', BUCKET.x, BUCKET.z + 8, 18);
    mark(BUCKET.x, BUCKET.z, 14);
    DRUMS.forEach((D, i) => { room.solid(D.x - 4, D.z - 4, 8, 6); obj('drum', D.x, D.z, { fallen: D.fallen, seed: i, blob: 5 }); mark(D.x, D.z, 8); });
    room.interact('Bidones', '«der Treibstoff» = el combustible.\n«Rauchen verboten!» = ¡Prohibido fumar!', DRUMS[0].x, DRUMS[0].z + 8, 16);
    CRATES.forEach((Cr, i) => { room.solid(Cr.x - 6, Cr.z - 5, 12, 7); obj('crate', Cr.x, Cr.z, { ry: i * 0.4, blob: 8 }); mark(Cr.x, Cr.z, 10); });
    room.interact('Cajas', '«die Feuerwehr» = los bomberos.\n«Die Feuerwehr hat hier die ganze Nacht gearbeitet.» = Los bomberos trabajaron aquí toda la noche.', CRATES[0].x, CRATES[0].z + 8, 16);

    // --- Cartel de aviso a la entrada ---
    room.solid(SIGN.x - 2, SIGN.z - 2, 4, 3);
    obj('warnSign', SIGN.x, SIGN.z, { blob: 4 });
    room.interact('Cartel', '«Achtung! Waldbrand – Betreten verboten!»\n= ¡Atención! Incendio forestal – prohibido el paso.\n«der Waldbrand» = el incendio forestal.', SIGN.x, SIGN.z + 6, 18);
    mark(SIGN.x, SIGN.z, 12);

    // --- Fuegos, brasas, humo, troncos caídos ---
    FIRES.forEach((F, i) => {
      room.solid(F.x - 7, F.z - 4, 14, 7);
      obj('smallFire', F.x, F.z, { seed: i * 2, blob: 0 }, (g, t) => K.flame(g, F.x, F.z, 9 + Math.floor((t || 0) * 10) % 3, 3));
      room.light(F.x, F.z - 6, 90, 0.9, [255, 140, 60]);
      mark(F.x, F.z, 22);
    });
    room.interact('Fuego', '«Das Feuer brennt noch!» = ¡El fuego sigue ardiendo!\n«Vorsicht, heiß!» = ¡Cuidado, quema!', FIRES[0].x, FIRES[0].z + 10, 20);
    EMBERS.forEach((E) => { obj('embers', E.x, E.z, { r: E.r, blob: 0 }, (g) => ell(g, E.x, E.z, E.r, Math.round(E.r * 0.6), '#7a2a10')); room.light(E.x, E.z, 50, 0.5, [255, 90, 30]); mark(E.x, E.z, E.r + 6); });
    room.interact('Brasas', '«die Glut» = las brasas · «die Asche» = la ceniza.', EMBERS[0].x, EMBERS[0].z, 16);
    LOGS.forEach((L, i) => {
      const dx = Math.cos(L.ry) * L.len / 2, dz = -Math.sin(L.ry) * L.len / 2;
      for (let k = -2; k <= 2; k++) room.solid(Math.round(L.x + dx * k / 2) - 4, Math.round(L.z + dz * k / 2) - 3, 8, 5);
      obj('burntLog', L.x, L.z, { ry: L.ry, len: L.len, seed: i, blob: 0 });
      mark(L.x, L.z, L.len / 2 + 4);
    });

    // --- Árboles calcinados y tocones ---
    const trees = [];
    const addTree = (x, z, h) => { trees.push({ x: Math.round(x), z: Math.round(z), h }); mark(x, z, 8); };
    for (let x = 8; x < WW - 6; x += 12 + Math.floor(r() * 8)) addTree(x, 1.4 * T + r() * 8, 30 + Math.floor(r() * 14));                 // arriba
    for (let x = 6; x < WW - 6; x += 12 + Math.floor(r() * 8)) addTree(x, WH - 6 + r() * 6, 30 + Math.floor(r() * 14));                  // abajo
    for (let y = 3 * T; y < WH - T; y += 13 + Math.floor(r() * 7)) addTree(6 + r() * 6, y, 30 + Math.floor(r() * 12));                 // izquierda
    for (let y = 3 * T; y < WH - T; y += 13 + Math.floor(r() * 7)) if (Math.abs(y - EY) > 30) addTree(WW - 8 - r() * 6, y, 30 + Math.floor(r() * 12));
    let tries = 0, inner = 0;
    while (inner < 60 && tries++ < 3000) {
      const x = 20 + r() * (WW - 40), z = 2.6 * T + r() * (WH - 4 * T);
      if (pathDist(x, z) < PATH_W + 10 || !free(x, z, 10)) continue;
      addTree(x, z, 24 + Math.floor(r() * 22)); inner++;
    }
    trees.forEach((Tr, i) => {
      if (Tr.z > 2 * T && Tr.z < WH - T) room.solid(Tr.x - 3, Tr.z - 3, 6, 4);
      obj('burntTree', Tr.x, Tr.z, { h: Tr.h, seed: i, blob: 6 }, (g) => burntTree2d(g, Tr.x, Tr.z, Tr.h));
    });
    let stumps = 0; tries = 0;
    while (stumps < 14 && tries++ < 800) {
      const x = 20 + r() * (WW - 40), z = 2.6 * T + r() * (WH - 4 * T);
      if (pathDist(x, z) < PATH_W + 4 || !free(x, z, 6)) continue;
      mark(x, z, 6); stumps++;
      room.solid(x - 4, z - 3, 8, 5);
      obj('stump', Math.round(x), Math.round(z), { r: 3 + r() * 2, seed: stumps, blob: 5 });
    }
    const someTree = trees.find((t) => Math.abs(t.x - 27 * T) < 3 * T && Math.abs(t.z - 9 * T) < 3 * T) || trees[trees.length - 1];
    room.interact('Árbol quemado', '«verbrannt» = quemado · «Der Baum ist verbrannt.»\n«der Rauch» = el humo · «Es riecht nach Rauch.» = Huele a humo.', someTree.x, someTree.z + 4, 16);

    // --- Huellas en la ceniza ---
    const prints = [];
    let lastX = null, lastY = null, side = 0;
    room.update = (dt, player, t) => {
      if (lastX === null) { lastX = player.x; lastY = player.y; }
      if (Math.hypot(player.x - lastX, player.y - lastY) >= 5) {
        const dx = player.x - lastX, dy = player.y - lastY, l = Math.hypot(dx, dy);
        side = 1 - side;
        prints.push({ x: player.x - (dy / l) * (side ? 2 : -2), y: player.y - 1 + (dx / l) * (side ? 2 : -2), t });
        if (prints.length > 140) prints.shift();
        lastX = player.x; lastY = player.y;
      }
    };
    room.onEnter = () => { lastX = null; };
    room.under.push({
      draw(g, t) {
        for (const p of prints) { const a = 1 - (t - p.t) / 30; if (a <= 0) continue; g.globalAlpha = a * 0.6; rect(g, Math.round(p.x), Math.round(p.y), 2, 1, '#1e1a17'); }
        g.globalAlpha = 1;
      },
    });
    // ceniza cayendo (2D)
    const flakes = Array.from({ length: 360 }, () => ({ x: r() * WW, y: r() * WH, v: 4 + r() * 8, p: r() * 6, e: r() < 0.12 }));
    room.overhead.push({
      draw(g, t) {
        for (const f of flakes) {
          const y = f.e ? WH - ((f.y + f.v * 1.5 * t) % (WH + 8)) : ((f.y + f.v * t) % (WH + 8)) - 4;
          const x = ((f.x + Math.sin(t * 0.8 + f.p) * 6) % WW + WW) % WW;
          rect(g, Math.round(x), Math.round(y), 1, 1, f.e ? 'rgba(255,140,60,0.9)' : 'rgba(150,145,140,0.75)');
        }
      },
    });

    // --- Datos para el modo 3D ---
    const smoke = [
      ...FIRES.map((F, i) => ({ kind: 'smoke', x: F.x, z: F.z, h: 120, seed: i, blob: 0 })),
      ...EMBERS.map((E, i) => ({ kind: 'smoke', x: E.x, z: E.z, h: 80, seed: i + 5, speed: 0.05, blob: 0 })),
      ...LOGS.slice(0, 2).map((L, i) => ({ kind: 'smoke', x: L.x, z: L.z, h: 70, seed: i + 9, speed: 0.05, blob: 0 })),
      { kind: 'smoke', x: -90, z: 120, h: 260, seed: 3, speed: 0.03, dark: true, blob: 0 },
      { kind: 'smoke', x: 300, z: -120, h: 260, seed: 7, speed: 0.03, dark: true, blob: 0 },
    ];
    const ring = [];
    for (let i = 0; i < 110; i++) {
      const x = -240 + r() * (WW + 480), z = -220 + r() * (WH + 440);
      if (x > -10 && x < WW + 10 && z > -10 && z < WH + 10) continue;
      if (x > WW && Math.abs(z - EY) < 40) continue;
      ring.push({ kind: 'burntTree', x: Math.round(x), z: Math.round(z), h: 28 + Math.floor(r() * 18), seed: 200 + i, blob: 0 });
    }
    room.mode3d = true;
    room.w3d = {
      env: 'ash',
      yaw: 0.3,
      prints,
      ringOk: () => false,
      models: [...smoke, ...ring],
      lights: [
        ...FIRES.map((F) => ({ x: F.x, z: F.z, h: 10, color: 0xff7a30, intensity: 1.6, distance: 130, glow: 30, flicker: 0.22 })),
        ...EMBERS.map((E) => ({ x: E.x, z: E.z, h: 4, color: 0xff4a14, intensity: 0.8, distance: 60, flicker: 0.15 })),
        { x: HELI.x, z: HELI.z, h: 30, color: 0xff2a1a, intensity: 0.7, distance: 70, flicker: 0.6 },
        { x: HELI.x + Math.sin(HELI.ry) * 34, z: HELI.z + Math.cos(HELI.ry) * 34, h: 8, color: 0xfff0d0, intensity: 0.9, distance: 90 },
        { x: WW - 8, z: EY, h: 20, color: 0xffb45a, intensity: 0.8, distance: 70 },
      ],
    };
    return room;
  };
})();
