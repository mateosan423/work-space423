// Kit común para construir salas: paleta, utilidades y la "fábrica" de salas.
// Cada sala vive en su propio archivo (rooms/taberna.js, rooms/pasillo.js...) y se registra en G.Rooms.
(function () {
  const T = G.TILE;
  const { rect, ell } = G.px;
  const OL = G.OUTLINE, SH = G.SHADOW;

  const C = {
    // Madera
    floor: ['#5a3825', '#63402a', '#4f3120'], floorHi: '#6e4a31', floorSeam: '#2e1b12', floorGrain: '#47291b',
    wallBeam: '#2b1a10', wallBeamHi: '#3a2416', wallFace: '#4a2c1c', wallPanel: '#3a2216', wallPanelHi: '#5a3826',
    wallDark: '#24150c', wallEdge: '#3a2416',
    wood: '#6b4426', woodHi: '#8a5a33', woodTop: '#8b5a32', woodTopHi: '#a8703f', woodDark: '#4e2f19', woodDeep: '#3e2615',
    // Piedra
    stone: ['#4a4542', '#5f5955', '#56504c'], mortar: '#2e2a27', hearth: '#6d665f', hearthDark: '#4f4944',
    flag: ['#4a4744', '#524e4a', '#45423f'], flagHi: '#5e5955', flagSeam: '#2a2725',
    stoneWall: ['#57524e', '#4d4844', '#615b56'], stoneDark: '#1e1b19', stoneEdge: '#3a3633', lintel: '#77706a',
    // Fuego y metales
    fire: ['#d9622e', '#e8923f', '#f0c46a', '#f7e4b4'],
    gold: '#c9a227', goldHi: '#f0d060', iron: '#2a2a2a',
    // Telas y plantas
    rug: '#7a1f22', rugDark: '#4a1214', rugFringe: '#d8c9a3',
    leaf: ['#2c5428', '#3f7a3a', '#5ea04c'], pot: '#8a4b2e', potHi: '#a65d39',
    paper: '#efe6cf', cork: '#9c6f43',
    skyTop: '#0f1830', skyBot: '#2a3d63', moon: '#f3ecd2',
    glass: '#ffd27a',
  };
  const BOTTLES = [['#3f8f4a', '#6fc06a'], ['#8b2d2d', '#c04848'], ['#c9a227', '#f0d060'], ['#6a3f9b', '#9a6fd0'], ['#2f6f9f', '#5aa0d0'], ['#bdb6a2', '#ffffff'], ['#b5651d', '#e08a3a']];

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

  // ---------------------------------------------------------------------------
  // Fábrica de salas
  // ---------------------------------------------------------------------------
  function makeRoom(id, name, mw, mh) {
    const room = {
      id, name, mw, mh,
      pw: mw * T, ph: mh * T,
      topWall: 2,
      darkness: G.DARKNESS,
      staticCanvas: null,
      under: [],         // se dibuja sobre el suelo, debajo de todo (puertas que se abren...)
      objects: [],       // se ordenan por Y junto al jugador
      overhead: [],      // encima de todo
      solids: [], lights: [], interactables: [], exits: [],
      openings: new Set(), // casillas de pared por las que se puede pasar (puertas)
      spawns: {},
      _seed: 0,
    };
    room.solid = (x, y, w, h) => room.solids.push({ x, y, w, h });
    room.light = (x, y, r, i, c, flicker = true) => room.lights.push({ x, y, r, i, c, flicker, seed: (room._seed += 1.7) });
    room.interact = (name, desc, x, y, r = 24, action = null) => room.interactables.push({ name, desc, x, y, r, action });
    room.seat = (sid, x, y, dir) => G.Agents.addSeat({ id: sid, room: id, x, y, dir });
    room.open = (tx, ty) => room.openings.add(tx + ',' + ty);
    // Zona que, al pisarla, lleva a otra sala
    room.exit = (x, y, w, h, to, spawn) => room.exits.push({ x, y, w, h, to, spawn });

    room.isWall = (tx, ty) => {
      if (room.openings.has(tx + ',' + ty)) return false;
      if (tx < 0 || ty < 0 || tx >= mw || ty >= mh) return true;
      return ty < room.topWall || tx === 0 || tx === mw - 1 || ty === mh - 1;
    };

    room.collides = (b) => {
      const tx0 = Math.floor(b.x / T), tx1 = Math.floor((b.x + b.w - 0.001) / T);
      const ty0 = Math.floor(b.y / T), ty1 = Math.floor((b.y + b.h - 0.001) / T);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (room.isWall(tx, ty)) return true;
      for (const s of room.solids) {
        if (b.x < s.x + s.w && b.x + b.w > s.x && b.y < s.y + s.h && b.y + b.h > s.y) return true;
      }
      return false;
    };

    return room;
  }

  // ---------------------------------------------------------------------------
  // Piezas de arte compartidas
  // ---------------------------------------------------------------------------
  function bottle(g, x, base, h, col) {
    rect(g, x, base - h + 2, 3, h - 2, col[0]);
    rect(g, x + 1, base - h, 1, 2, col[0]);
    rect(g, x, base - h + 3, 1, h - 4, col[1]);
  }

  function mug(g, x, y) {
    rect(g, x - 1, y - 2, 5, 5, OL);
    rect(g, x, y - 1, 3, 3, '#c9b48a');
    rect(g, x, y - 1, 3, 1, '#f4ecd8');
    rect(g, x + 3, y, 1, 1, '#c9b48a');
  }

  function candle(g, x, y, t, seed) {
    rect(g, x - 1, y - 1, 3, 1, '#d8ccb0');
    rect(g, x, y - 4, 1, 3, C.paper);
    const f = Math.floor(t * 8 + seed) % 3;
    rect(g, x, y - 7, 1, 1, f === 2 ? C.fire[0] : C.fire[1]);
    rect(g, x, y - 6, 1, 1, C.fire[2]);
    rect(g, x, y - 5, 1, 1, f === 1 ? C.fire[1] : C.fire[0]);
    if (f === 0) rect(g, x - 1, y - 6, 1, 1, 'rgba(232,146,63,0.6)');
  }

  // Llama pixelada: filas cada vez más estrechas
  function flame(g, cx, base, h, w) {
    for (let row = 0; row < h; row++) {
      const k = row / h;
      const half = Math.max(0, Math.round(w * (1 - k * k)));
      const col = k < 0.3 ? C.fire[0] : k < 0.65 ? C.fire[1] : C.fire[2];
      rect(g, cx - half, base - row, half * 2 + 1, 1, col);
    }
    rect(g, cx, base - 2, 1, Math.max(1, Math.floor(h * 0.4)), C.fire[3]);
  }

  // Antorcha de pared (animada)
  function torch(g, x, y, t, seed) {
    rect(g, x - 1, y, 3, 6, OL);
    rect(g, x, y, 1, 5, C.woodDark);
    rect(g, x - 2, y - 1, 5, 2, C.iron);
    const f = Math.floor(t * 8 + seed);
    flame(g, x, y - 2, 5 + (f % 3 === 0 ? 1 : 0), 1 + (f % 2));
  }

  function plant(room, cx, cy, r) {
    cx = Math.round(cx); cy = Math.round(cy);
    room.solid(cx - 4, cy - 3, 8, 3);
    const dots = Array.from({ length: 6 }, () => [Math.floor(r() * 8) - 4, Math.floor(r() * 6) - 3]);
    room.objects.push({
      sortY: cy,
      bb: [cx - 7, cy - 18, cx + 7, cy + 2], // recuadro del sprite (vista 3D)
      m3d: { kind: 'plant', x: cx, z: cy - 2, blob: 6 },
      draw(g) {
        ell(g, cx, cy, 5, 1, SH);
        ell(g, cx, cy - 12, 6, 5, OL);
        ell(g, cx, cy - 12, 5, 4, C.leaf[0]);
        ell(g, cx - 1, cy - 13, 4, 3, C.leaf[1]);
        for (const [dx, dy] of dots) rect(g, cx + dx, cy - 13 + dy, 1, 1, C.leaf[2]);
        rect(g, cx - 4, cy - 7, 8, 7, OL);
        rect(g, cx - 3, cy - 6, 6, 5, C.pot);
        rect(g, cx - 4, cy - 7, 8, 2, C.potHi);
        rect(g, cx - 3, cy - 4, 1, 3, '#a65d39');
      },
    });
  }

  // Puerta en la pared inferior (vista desde arriba). open = 0..1
  function bottomDoor(g, dx0, dy0, open, locked) {
    rect(g, dx0 - 3, dy0, 2 * T + 6, T, OL);
    if (open > 0) {
      rect(g, dx0, dy0, 2 * T, T, '#0b0706');
      const leaf = Math.round(2 + (1 - open) * 12);
      rect(g, dx0, dy0 + 2, leaf, T - 2, C.woodDark);
      rect(g, dx0 + 2 * T - leaf, dy0 + 2, leaf, T - 2, C.woodDark);
      rect(g, dx0 + leaf, dy0 + 1, 2 * T - leaf * 2, 2, 'rgba(255,220,170,0.08)');
      return;
    }
    rect(g, dx0, dy0 + 2, 2 * T, T - 2, C.wood);
    for (let x = dx0 + 4; x < dx0 + 2 * T; x += 4) rect(g, x, dy0 + 2, 1, T - 2, C.woodDark);
    rect(g, dx0, dy0 + 5, 2 * T, 1, C.iron); rect(g, dx0, dy0 + T - 4, 2 * T, 1, C.iron);
    rect(g, dx0 + T - 1, dy0 + 2, 2, T - 2, OL);
    rect(g, dx0 + T - 3, dy0 + 9, 1, 1, C.gold); rect(g, dx0 + T + 2, dy0 + 9, 1, 1, C.gold);
    if (locked) { rect(g, dx0 + T - 2, dy0 + 8, 4, 4, OL); rect(g, dx0 + T - 1, dy0 + 9, 2, 2, C.goldHi); }
  }

  G.RoomKit = { T, C, BOTTLES, OL, SH, rect, ell, rng, pick, makeRoom, bottle, mug, candle, flame, torch, plant, bottomDoor };
  G.Rooms = G.Rooms || {};
})();
