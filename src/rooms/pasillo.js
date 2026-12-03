// Sala: El Pasillo (40x9 casillas). Corredor de piedra con puertas a ambos lados.
// La puerta central de arriba vuelve a la taberna; las demás llevarán a las mazmorras de alemán.
(function () {
  const K = G.RoomKit;
  const { T, C, OL, rect, rng, pick } = K;
  const MW = 40, MH = 9;
  const WW = MW * T, WH = MH * T;
  const BACK_TX = 19; // puerta de vuelta a la taberna (casillas 19-20)

  // Puertas de la pared de arriba (tx = casilla izquierda; cada puerta ocupa 2 casillas)
  const DOORS_TOP = [
    { tx: 3, name: 'Artikel', es: 'Los artículos: der · die · das', gems: ['#3f7fd0', '#d04848', '#4fa04f'], to: 'artikel', spawn: 'desdeArtikel' },
    { tx: 8, name: 'Wortschatz', es: 'Vocabulario', gems: ['#c9a227', '#efe6cf'] },
    { tx: 13, name: 'Verben', es: 'Verbos y conjugación', gems: ['#e8923f'] },
    { tx: 24, name: 'Fälle', es: 'Los casos: Nominativ, Akkusativ, Dativ, Genitiv', gems: ['#9a6fd0', '#9a6fd0', '#9a6fd0', '#9a6fd0'] },
    { tx: 29, name: 'Zahlen', es: 'Los números', gems: ['#efe6cf', '#5aa0d0'] },
    { tx: 34, name: 'Sätze', es: 'Construir frases', gems: ['#6fc06a', '#c9a227'] },
  ];
  // Puertas de la pared de abajo
  const DOORS_BOTTOM = [
    { tx: 5, name: 'Aussprache', es: 'Pronunciación' },
    { tx: 10, name: 'Hören', es: 'Comprensión auditiva' },
    { tx: 27, name: 'Lesen', es: 'Lectura' },
    { tx: 32, name: 'Schreiben', es: 'Escritura' },
  ];
  const TORCHES = [6.5, 11.5, 16.5, 23, 27.5, 32.5, 37.5];

  // Puerta en la pared de arriba. open = 0..1
  function topDoor(g, tx, open, gems, sign) {
    const dx = tx * T + 5, dw = 22, dy = 7, dh = 2 * T - dy;
    rect(g, dx - 4, dy - 4, dw + 8, 3, OL);
    rect(g, dx - 3, dy - 3, dw + 6, 1, C.lintel);
    rect(g, dx - 3, dy - 2, dw + 6, dh + 2, OL);
    rect(g, dx - 2, dy - 2, 2, dh + 2, C.lintel);
    rect(g, dx + dw, dy - 2, 2, dh + 2, C.lintel);
    if (open > 0) {
      rect(g, dx, dy, dw, dh, '#0b0706');
      rect(g, dx + 1, dy + dh - 7, dw - 2, 7, 'rgba(255,190,110,0.14)');
      rect(g, dx + 3, dy + dh - 4, dw - 6, 4, 'rgba(255,190,110,0.14)');
      const leaf = Math.round(3 + (1 - open) * (dw - 3));
      rect(g, dx, dy, leaf, dh, C.woodDark);
      rect(g, dx + leaf, dy, 1, dh, OL);
      return;
    }
    rect(g, dx, dy, dw, dh, C.wood);
    for (let x = dx + 3; x < dx + dw; x += 4) rect(g, x, dy, 1, dh, C.woodDark);
    rect(g, dx, dy, dw, 1, C.woodHi);
    rect(g, dx, dy + 5, dw, 1, C.iron);
    rect(g, dx, dy + dh - 5, dw, 1, C.iron);
    rect(g, dx + dw - 5, dy + 13, 2, 2, C.gold);
    if (gems) {
      const pw = gems.length * 2 + 1, px = Math.round(dx + dw / 2 - pw / 2);
      rect(g, px - 1, dy + 7, pw + 2, 5, OL);
      rect(g, px, dy + 8, pw, 3, C.paper);
      gems.forEach((col, i) => rect(g, px + 1 + i * 2, dy + 9, 1, 1, col));
    }
    if (sign === 'jarra') {
      // Cartel con una jarra: lleva a la taberna
      rect(g, dx + dw / 2 - 4, dy + 7, 9, 7, OL);
      rect(g, dx + dw / 2 - 3, dy + 8, 7, 5, C.paper);
      rect(g, dx + dw / 2 - 2, dy + 9, 3, 3, '#c9a227');
      rect(g, dx + dw / 2 + 1, dy + 10, 1, 1, '#c9a227');
    }
  }

  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(2024);

    // Suelo de losas de piedra
    for (let ty = 2; ty < MH - 1; ty++) {
      for (let tx = 1; tx < MW - 1; tx++) {
        const x = tx * T, y = ty * T;
        rect(g, x, y, T, T, pick(r, C.flag));
        rect(g, x, y, T, 1, C.flagHi);
        rect(g, x, y, 1, T, C.flagHi);
        rect(g, x, y + T - 1, T, 1, C.flagSeam);
        rect(g, x + T - 1, y, 1, T, C.flagSeam);
        if (r() < 0.35) { const cx = x + 3 + Math.floor(r() * 9), cy = y + 3 + Math.floor(r() * 9); rect(g, cx, cy, 2, 1, C.flagSeam); rect(g, cx + 2, cy + 1, 1, 1, C.flagSeam); }
        if (r() < 0.2) rect(g, x + 2 + Math.floor(r() * 11), y + 2 + Math.floor(r() * 11), 1, 1, '#67615c');
      }
    }

    // Alfombra a lo largo del pasillo
    const ry0 = 4 * T + 4, rh = 2 * T - 8, rx0 = T + 10, rw = WW - 2 * T - 20;
    rect(g, rx0 + 1, ry0 + 1, rw, rh, 'rgba(0,0,0,0.3)');
    rect(g, rx0, ry0, rw, rh, '#6a1c20');
    rect(g, rx0, ry0 + 2, rw, 1, C.gold); rect(g, rx0, ry0 + rh - 3, rw, 1, C.gold);
    rect(g, rx0, ry0 + 4, rw, 1, C.rugDark); rect(g, rx0, ry0 + rh - 5, rw, 1, C.rugDark);
    for (let x = rx0 + 8; x < rx0 + rw - 6; x += 16) {
      const cy = ry0 + Math.floor(rh / 2);
      rect(g, x, cy - 1, 3, 3, C.gold); rect(g, x + 1, cy - 2, 1, 5, C.gold); rect(g, x - 1, cy, 5, 1, C.gold);
    }
    for (let y = ry0 + 1; y < ry0 + rh - 1; y += 2) { rect(g, rx0 - 1, y, 1, 1, C.rugFringe); rect(g, rx0 + rw, y, 1, 1, C.rugFringe); }

    // Pared de arriba: bloques de piedra
    rect(g, 0, 0, WW, 2 * T, C.mortar);
    for (let y = 4, row = 0; y < 2 * T - 3; y += 6, row++) {
      let x = -Math.floor(r() * 10) - (row % 2) * 6;
      while (x < WW) {
        const w = 10 + Math.floor(r() * 9);
        rect(g, x, y, w - 1, 5, pick(r, C.stoneWall));
        rect(g, x, y, w - 1, 1, '#6a645f');
        x += w;
      }
    }
    rect(g, 0, 0, WW, 4, '#2b2724');
    rect(g, 0, 3, WW, 1, '#3a3633');
    rect(g, 0, 2 * T - 3, WW, 3, C.stoneDark);
    rect(g, 0, 2 * T, WW, 2, 'rgba(0,0,0,0.35)');
    rect(g, 0, 2 * T + 2, WW, 1, 'rgba(0,0,0,0.18)');

    // Paredes laterales e inferior
    rect(g, 0, 0, T, WH, C.stoneDark);
    rect(g, WW - T, 0, T, WH, C.stoneDark);
    rect(g, 0, WH - T, WW, T, C.stoneDark);
    for (let y = 0; y < WH; y += 6) { rect(g, 0, y, T - 2, 1, OL); rect(g, WW - T + 2, y, T - 2, 1, OL); }
    for (let x = 5; x < WW; x += 10) rect(g, x, WH - T + 2, 1, T - 2, OL);
    rect(g, T - 2, 2 * T, 2, WH - 3 * T + 2, C.stoneEdge);
    rect(g, WW - T, 2 * T, 2, WH - 3 * T + 2, C.stoneEdge);
    rect(g, T, WH - T, WW - 2 * T, 2, C.stoneEdge);
    rect(g, T, 2 * T, 2, WH - 3 * T, 'rgba(0,0,0,0.3)');
    rect(g, WW - T - 2, 2 * T, 2, WH - 3 * T, 'rgba(0,0,0,0.3)');

    // Puertas cerradas (con llave)
    for (const d of DOORS_TOP) if (!d.to) topDoor(g, d.tx, 0, d.gems); // las que llevan a algún sitio se dibujan animadas
    for (const d of DOORS_BOTTOM) K.bottomDoor(g, d.tx * T, WH - T, 0, true);
    return c;
  }

  G.Rooms.pasillo = function () {
    const room = K.makeRoom('pasillo', 'El Pasillo', MW, MH);
    const r = rng(77);
    room.darkness = 'rgba(14, 10, 24, 0.48)';
    room.staticCanvas = buildStatic();
    room.spawns = {
      desdeTaberna: { x: (BACK_TX + 1) * T, y: 3 * T + 6, dir: 'down' },
    };

    // Puerta de arriba que se abre al acercarse y se cruza caminando hacia arriba
    function walkableTopDoor(tx, to, toSpawn, label, gems, sign) {
      const bx = tx * T;
      room.open(tx, 1); room.open(tx + 1, 1);
      room.solid(bx, T, 5, T);            // marco izquierdo
      room.solid(bx + 27, T, 5, T);       // marco derecho
      room.exit(bx + 5, T, 22, 8, to, toSpawn);
      let open = 0;
      room.under.push({
        draw(g, t, player, dt) {
          const near = Math.abs(player.x - (bx + T)) < 20 && player.y < 3 * T + 12;
          open = Math.max(0, Math.min(1, open + (near ? 1 : -1) * dt * 6));
          topDoor(g, tx, open, gems, sign);
        },
      });
      room.interact(label, '', bx + T, 2 * T + 4, 22, `${to}:${toSpawn}`);
      room.light(bx + T, 2 * T, 50, 0.5, [255, 190, 110]);
    }

    // --- Puerta de vuelta a la taberna ---
    walkableTopDoor(BACK_TX, 'taberna', 'desdePasillo', 'Puerta a la taberna', null, 'jarra');

    // --- Puertas de las mazmorras ---
    const locked = '\n\nLa puerta está cerrada con llave. Próximamente.';
    for (const d of DOORS_TOP) {
      if (d.to) {
        walkableTopDoor(d.tx, d.to, 'desdePasillo', `Entrar: ${d.name}`, d.gems);
        room.spawns[d.spawn] = { x: (d.tx + 1) * T, y: 3 * T + 6, dir: 'down' };
      } else {
        room.interact(`Puerta: ${d.name}`, `Mazmorra «${d.name}»\n${d.es}${locked}`, d.tx * T + T, 2 * T + 4, 20);
      }
    }
    for (const d of DOORS_BOTTOM) {
      room.interact(`Puerta: ${d.name}`, `Mazmorra «${d.name}»\n${d.es}${locked}`, d.tx * T + T, WH - T - 6, 20);
    }

    // --- Antorchas entre las puertas ---
    TORCHES.forEach((tx, i) => {
      const x = Math.round(tx * T), y = 14;
      room.under.push({ draw(g, t) { K.torch(g, x, y, t, i * 1.3); } });
      room.light(x, y + 4, 72, 0.75, [255, 170, 90]);
    });

    // --- Decoración ---
    K.plant(room, 2 * T, 3 * T, r);
    K.plant(room, 38 * T, 3 * T, r);
    K.plant(room, 2 * T, 7.8 * T, r);
    K.plant(room, 38 * T, 7.8 * T, r);

    // Sitios para agentes (por ejemplo, un guardián de las mazmorras)
    room.seat('pasillo-guardian-1', 17 * T, 3.2 * T, 'down');
    room.seat('pasillo-guardian-2', 23 * T, 3.2 * T, 'down');

    return room;
  };
})();
