// Sala: El Pasillo (40x9 casillas). Corredor de piedra con puertas a ambos lados.
// La puerta central de arriba vuelve a la taberna. La puerta de la pared izquierda, con el letrero «ÜBEN»,
// abre el menú de práctica (no lleva a otra sala). Las demás llevarán a futuras mazmorras.
(function () {
  const K = G.RoomKit;
  const { T, C, OL, SH, rect, ell, rng, pick } = K;
  const MW = 40, MH = 9;
  const WW = MW * T, WH = MH * T;
  const BACK_TX = 19; // puerta de vuelta a la taberna (casillas 19-20)

  // Puerta de práctica en la pared izquierda (casillas de pared 0,4 y 0,5)
  const PD_TY = 4;
  const PD_Y0 = PD_TY * T, PD_Y1 = (PD_TY + 2) * T, PD_CY = (PD_Y0 + PD_Y1) / 2;
  // Letrero «ÜBEN» junto a la puerta (pie del poste)
  const SIGN = { x: T + 17, y: 3 * T + 7 };

  // Puertas de la pared de arriba (tx = casilla izquierda; cada puerta ocupa 2 casillas)
  const DOORS_TOP = [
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
  const TORCHES = [4, 6.5, 11.5, 16.5, 23, 27.5, 32.5, 37.5];

  // Letras pixeladas 3x5 para el letrero (la Ü lleva sus dos puntos encima)
  const GLYPH = {
    U: ['101', '101', '101', '101', '111'],
    B: ['110', '101', '110', '101', '110'],
    E: ['111', '100', '110', '100', '111'],
    N: ['110', '101', '101', '101', '101'],
  };
  function signText(g, text, x0, y0, col, shadow) {
    const paint = (dx, dy, c) => [...text].forEach((ch, i) => {
      const base = ch === 'Ü' ? 'U' : ch;
      const lx = x0 + dx + i * 4;
      GLYPH[base].forEach((row, ry) => [...row].forEach((bit, rx) => { if (bit === '1') rect(g, lx + rx, y0 + dy + ry, 1, 1, c); }));
      if (ch === 'Ü') { rect(g, lx, y0 + dy - 2, 1, 1, c); rect(g, lx + 2, y0 + dy - 2, 1, 1, c); }
    });
    paint(1, 1, shadow);
    paint(0, 0, col);
  }

  // Puerta en la pared izquierda (vista desde arriba: la hoja se pliega hacia arriba). open = 0..1
  function leftDoor(g, open) {
    const y0 = PD_Y0, y1 = PD_Y1;
    rect(g, 0, y0 - 3, T + 3, y1 - y0 + 6, OL);
    rect(g, 0, y0 - 2, T + 2, 3, C.lintel);           // jamba de arriba
    rect(g, 0, y0 - 2, T + 2, 1, '#8d867f');
    rect(g, 0, y1 - 1, T + 2, 3, C.lintel);           // jamba de abajo
    rect(g, 0, y1 + 1, T + 2, 1, '#5a544f');
    const dx = 1, dw = T - 1, dy = y0 + 2, dh = y1 - 2 - dy;
    if (open > 0) {
      rect(g, dx, dy, dw, dh, '#0b0706');
      rect(g, dx + dw - 7, dy + 1, 7, dh - 2, 'rgba(255,190,110,0.14)');
      rect(g, dx + dw - 4, dy + 3, 4, dh - 6, 'rgba(255,190,110,0.14)');
      const leaf = Math.round(3 + (1 - open) * (dh - 3));
      rect(g, dx, dy, dw, leaf, C.woodDark);
      rect(g, dx, dy + leaf, dw, 1, OL);
      return;
    }
    rect(g, dx, dy, dw, dh, C.wood);
    for (let y = dy + 3; y < dy + dh; y += 4) rect(g, dx, y, dw, 1, C.woodDark);
    rect(g, dx + dw - 1, dy, 1, dh, C.woodHi);        // canto que mira a la sala
    rect(g, dx + 3, dy, 1, dh, C.iron);
    rect(g, dx + dw - 5, dy, 1, dh, C.iron);
    // Placa con las tres gemas (der · die · das)
    rect(g, dx + 6, dy + 4, 5, 9, OL);
    rect(g, dx + 7, dy + 5, 3, 7, C.paper);
    ['#3f7fd0', '#d04848', '#4fa04f'].forEach((c, i) => rect(g, dx + 8, dy + 6 + i * 2, 1, 1, c));
    rect(g, dx + dw - 3, dy + dh - 9, 2, 2, C.gold); // pomo
  }

  // Letrero en forma de flecha que apunta a la puerta
  function drawSign(g, t) {
    const { x: sx, y: sy } = SIGN;
    const w = 22, h = 12, x0 = sx - 9, y0 = sy - 24;
    ell(g, sx, sy, 4, 1, SH);
    rect(g, sx - 1, y0 + h - 1, 3, sy - y0 - h + 1, OL);  // poste
    rect(g, sx, y0 + h - 1, 1, sy - y0 - h, C.woodDark);
    for (let r = 0; r < h; r++) {                          // contorno con punta a la izquierda
      const tw = Math.min(r, h - 1 - r);
      rect(g, x0 - tw, y0 + r, tw + w, 1, OL);
    }
    for (let r = 1; r < h - 1; r++) {                      // tabla de madera
      const tw = Math.min(r, h - 1 - r) - 1;
      rect(g, x0 - tw, y0 + r, tw + w - 1, 1, r === 1 ? C.woodTopHi : C.woodTop);
    }
    rect(g, x0 + w - 3, y0 + 2, 1, 1, C.gold);            // clavos
    rect(g, x0 + w - 3, y0 + h - 3, 1, 1, C.gold);
    signText(g, 'ÜBEN', x0 + 2, y0 + 5, '#f4ecd8', '#3e2615');
    // Destello suave que llama la atención de vez en cuando
    const k = (t * 0.6) % 1;
    if (k < 0.25) {
      const px = Math.round(x0 - 4 + k * 4 * (w + 4));
      rect(g, px, y0 + 2, 1, h - 4, 'rgba(255,240,200,0.35)');
    }
  }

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

    // --- Puerta de práctica (pared izquierda): abre el menú «Üben» en lugar de cambiar de sala ---
    room.spawns.desdeUeben = { x: T + 14, y: PD_CY + 3, dir: 'right' };
    room.spawns.desdeArtikel = room.spawns.desdeUeben; // la antigua mazmorra Artikel ya no tiene puerta propia
    room.open(0, PD_TY); room.open(0, PD_TY + 1);
    room.solid(0, PD_Y0, T, 3);           // jamba de arriba
    room.solid(0, PD_Y1 - 3, T, 3);       // jamba de abajo
    let P = null, pdOpen = 0, cooldown = 0;
    function enterPractice(api) {
      api.openPractice(() => {
        const s = room.spawns.desdeUeben;
        P.x = s.x; P.y = s.y; P.dir = s.dir; P.moving = false;
        cooldown = 0.4;
      });
    }
    room.under.push({
      draw(g, t, player, dt) {
        P = player;
        const near = Math.abs(player.y - PD_CY) < 22 && player.x < T + 28;
        pdOpen = Math.max(0, Math.min(1, pdOpen + (near ? 1 : -1) * dt * 6));
        leftDoor(g, pdOpen);
      },
    });
    room.update = (dt, player, t, api) => {
      P = player;
      cooldown = Math.max(0, cooldown - dt);
      if (cooldown === 0 && player.x < T - 2) enterPractice(api); // cruzar la puerta caminando
    };
    room.interact('Üben · practicar', '', T + 6, PD_CY, 22, (api) => enterPractice(api));
    room.light(T + 4, PD_CY, 50, 0.5, [255, 190, 110]);

    room.solid(SIGN.x - 2, SIGN.y - 2, 4, 2);
    room.objects.push({ sortY: SIGN.y, draw: drawSign, bb: [SIGN.x - 16, SIGN.y - 25, SIGN.x + 14, SIGN.y + 2], anim: true });
    room.interact('Letrero: ÜBEN',
      '«üben» significa «practicar».\nCruza la puerta para abrir el menú de práctica: artículos, escritura y temas de conversación.',
      SIGN.x, SIGN.y - 2, 16);

    // --- Antorchas entre las puertas ---
    TORCHES.forEach((tx, i) => {
      const x = Math.round(tx * T), y = 14;
      room.under.push({ draw(g, t) { K.torch(g, x, y, t, i * 1.3); } });
      room.light(x, y + 4, 72, 0.75, [255, 170, 90]);
    });

    // --- Decoración ---
    K.plant(room, 38 * T, 3 * T, r);
    K.plant(room, 2 * T, 7.8 * T, r);
    K.plant(room, 38 * T, 7.8 * T, r);

    // Sitios para agentes (por ejemplo, un guardián de las mazmorras)
    room.seat('pasillo-guardian-1', 17 * T, 3.2 * T, 'down');
    room.seat('pasillo-guardian-2', 23 * T, 3.2 * T, 'down');

    // --- Modo 3D (src/world3d.js): el pasillo se ve en 3D con texturas 2D ---
    room.mode3d = true;
    room.w3d = {
      kind: 'indoor',
      yaw: 0,                                     // cámara de frente a la pared de las puertas
      wallH: 46,
      leftDoor: { y0: PD_Y0, y1: PD_Y1 },
      lights: [
        ...TORCHES.map((tx) => ({ x: Math.round(tx * T), z: 2 * T + 5, h: 30, color: 0xffa050, intensity: 1.15, distance: 120, glow: 18, flicker: 0.12 })),
        { x: (BACK_TX + 1) * T, z: 2 * T + 8, h: 18, color: 0xffbe6e, intensity: 0.7, distance: 70 },
        { x: T + 8, z: PD_CY, h: 22, color: 0xffbe6e, intensity: 0.9, distance: 80 },
      ],
    };

    return room;
  };
})();
