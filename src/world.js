// La taberna en pixel art 16x16: suelo, paredes, muebles, luces, colisiones e interactuables.
(function () {
  const T = G.TILE, MW = G.MAP_W, MH = G.MAP_H;
  const WW = G.WORLD_W, WH = G.WORLD_H;
  const TOP_WALL = 2; // las dos primeras filas son la pared del fondo
  const { rect, ell } = G.px;
  const OL = G.OUTLINE, SH = G.SHADOW;

  // Paleta
  const C = {
    floor: ['#5a3825', '#63402a', '#4f3120'], floorHi: '#6e4a31', floorSeam: '#2e1b12', floorGrain: '#47291b',
    wallBeam: '#2b1a10', wallBeamHi: '#3a2416', wallFace: '#4a2c1c', wallPanel: '#3a2216', wallPanelHi: '#5a3826',
    wallDark: '#24150c', wallEdge: '#3a2416',
    wood: '#6b4426', woodHi: '#8a5a33', woodTop: '#8b5a32', woodTopHi: '#a8703f', woodDark: '#4e2f19', woodDeep: '#3e2615',
    stone: ['#4a4542', '#5f5955', '#56504c'], mortar: '#2e2a27', hearth: '#6d665f', hearthDark: '#4f4944',
    fire: ['#d9622e', '#e8923f', '#f0c46a', '#f7e4b4'],
    gold: '#c9a227', goldHi: '#f0d060', iron: '#2a2a2a',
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

  function isWall(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
    return ty < TOP_WALL || tx === 0 || tx === MW - 1 || ty === MH - 1;
  }

  function bottle(g, x, base, h, col) {
    rect(g, x, base - h + 2, 3, h - 2, col[0]);
    rect(g, x + 1, base - h, 1, 2, col[0]);
    rect(g, x, base - h + 3, 1, h - 4, col[1]);
  }

  // ---------------------------------------------------------------------------
  // Capa estática (se dibuja una vez)
  // ---------------------------------------------------------------------------
  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(1337);

    // Suelo de tablones (filas de 8 px)
    const fx0 = T, fx1 = WW - T;
    for (let y = TOP_WALL * T; y < WH - T; y += 8) {
      let x = fx0 - Math.floor(r() * 32);
      while (x < fx1) {
        const len = 24 + Math.floor(r() * 5) * 8;
        const sx = Math.max(x, fx0), ex = Math.min(x + len, fx1);
        rect(g, sx, y, ex - sx, 8, pick(r, C.floor));
        rect(g, sx, y, ex - sx, 1, C.floorHi);
        for (let k = 0; k < 2; k++) rect(g, sx + Math.floor(r() * Math.max(1, ex - sx - 6)), y + 2 + Math.floor(r() * 4), 3 + Math.floor(r() * 4), 1, C.floorGrain);
        rect(g, sx, y + 7, ex - sx, 1, C.floorSeam);
        if (x + len < fx1) {
          rect(g, x + len - 1, y, 1, 8, C.floorSeam);
          rect(g, x + len - 3, y + 2, 1, 1, C.floorSeam);
          rect(g, x + len - 3, y + 5, 1, 1, C.floorSeam);
        }
        x += len;
      }
    }

    // Alfombra delante de la chimenea
    const rx0 = 21 * T - 4, ry0 = 4 * T - 4, rw = 5 * T + 8, rh = 2 * T + 8;
    rect(g, rx0 + 1, ry0 + 1, rw, rh, 'rgba(0,0,0,0.3)');
    rect(g, rx0, ry0, rw, rh, C.rug);
    rect(g, rx0 + 2, ry0 + 2, rw - 4, 1, C.gold); rect(g, rx0 + 2, ry0 + rh - 3, rw - 4, 1, C.gold);
    rect(g, rx0 + 2, ry0 + 2, 1, rh - 4, C.gold); rect(g, rx0 + rw - 3, ry0 + 2, 1, rh - 4, C.gold);
    rect(g, rx0 + 5, ry0 + 5, rw - 10, rh - 10, C.rugDark);
    rect(g, rx0 + 6, ry0 + 6, rw - 12, rh - 12, C.rug);
    for (let i = 0; i < 4; i++) {
      const cx = Math.round(rx0 + rw / 2 + (i - 1.5) * 16), cy = Math.round(ry0 + rh / 2);
      for (let d = 0; d <= 3; d++) rect(g, cx - (3 - d), cy - d, (3 - d) * 2 + 1, 1, C.gold), rect(g, cx - (3 - d), cy + d, (3 - d) * 2 + 1, 1, C.gold);
    }
    for (let x = rx0 + 1; x < rx0 + rw - 1; x += 2) { rect(g, x, ry0 - 1, 1, 1, C.rugFringe); rect(g, x, ry0 + rh, 1, 1, C.rugFringe); }

    // Felpudo junto a la puerta
    rect(g, 15 * T + 2, WH - T - 9, 2 * T - 4, 8, '#5a4632');
    for (let x = 15 * T + 4; x < 17 * T - 4; x += 3) rect(g, x, WH - T - 8, 1, 6, '#3e2f22');

    // Pared del fondo
    rect(g, 0, 0, WW, TOP_WALL * T, C.wallFace);
    for (let x = 0; x < WW; x += 16) { rect(g, x, 4, 1, TOP_WALL * T - 4, C.wallPanel); rect(g, x + 1, 4, 1, TOP_WALL * T - 4, C.wallPanelHi); }
    rect(g, 0, 0, WW, 4, C.wallBeam);
    rect(g, 0, 3, WW, 1, C.wallBeamHi);
    rect(g, 0, 21, WW, 1, C.wallPanelHi); rect(g, 0, 22, WW, 1, C.wallPanel);
    rect(g, 0, TOP_WALL * T - 3, WW, 3, C.wallDark);
    rect(g, 0, TOP_WALL * T, WW, 2, 'rgba(0,0,0,0.35)');
    rect(g, 0, TOP_WALL * T + 2, WW, 1, 'rgba(0,0,0,0.18)');

    // Estanterías de licores en la pared, detrás de la barra
    const lx0 = 2 * T + 1, lx1 = 10 * T - 1;
    rect(g, lx0 - 1, 4, lx1 - lx0 + 2, 23, OL);
    rect(g, lx0, 5, lx1 - lx0, 21, C.wallDark);
    for (const sy of [13, 22]) {
      let x = lx0 + 2;
      while (x < lx1 - 4) {
        const h = 5 + Math.floor(r() * 3);
        bottle(g, x, sy, h, pick(r, BOTTLES));
        x += 4 + Math.floor(r() * 2);
      }
      rect(g, lx0, sy, lx1 - lx0, 2, C.wood);
      rect(g, lx0, sy, lx1 - lx0, 1, C.woodHi);
    }

    // Tablón de anuncios
    const nbx = 16 * T + 4, nby = 6, nbw = 40, nbh = 18;
    rect(g, nbx - 1, nby - 1, nbw + 2, nbh + 2, OL);
    rect(g, nbx, nby, nbw, nbh, C.cork);
    for (const [px, py, pw, ph] of [[3, 2, 8, 10], [14, 3, 9, 7], [26, 2, 8, 11], [15, 11, 10, 5], [36, 4, 3, 6]]) {
      rect(g, nbx + px, nby + py, pw, ph, C.paper);
      for (let ly = 3; ly < ph - 1; ly += 2) rect(g, nbx + px + 1, nby + py + ly, pw - 2, 1, '#b8a888');
      rect(g, nbx + px + Math.floor(pw / 2), nby + py, 1, 1, '#b8322a');
    }

    // Ventanas
    for (const wx of [27 * T + 2, 12 * T + 10]) {
      const wy = 6, ww = 28, wh = 17;
      rect(g, wx - 2, wy - 2, ww + 4, wh + 4, OL);
      rect(g, wx - 1, wy - 1, ww + 2, wh + 2, C.wallBeam);
      for (let y = 0; y < wh; y++) rect(g, wx, wy + y, ww, 1, y < wh / 2 ? C.skyTop : C.skyBot);
      for (let i = 0; i < 5; i++) rect(g, wx + 1 + Math.floor(r() * (ww - 2)), wy + 1 + Math.floor(r() * 7), 1, 1, '#e8e8ff');
      if (wx > 20 * T) { rect(g, wx + ww - 9, wy + 2, 4, 4, C.moon); rect(g, wx + ww - 10, wy + 3, 6, 2, C.moon); }
      rect(g, wx + ww / 2 - 1, wy, 2, wh, C.wallBeam);
      rect(g, wx, wy + Math.floor(wh / 2), ww, 1, C.wallBeam);
      rect(g, wx - 3, wy + wh + 1, ww + 6, 2, C.wood);
      rect(g, wx - 3, wy + wh + 1, ww + 6, 1, C.woodHi);
    }

    // Paredes laterales e inferior (vistas desde arriba)
    rect(g, 0, 0, T, WH, C.wallDark);
    rect(g, WW - T, 0, T, WH, C.wallDark);
    rect(g, 0, WH - T, WW, T, C.wallDark);
    for (let y = 0; y < WH; y += 8) { rect(g, 0, y, T - 2, 1, OL); rect(g, WW - T + 2, y, T - 2, 1, OL); }
    for (let x = 4; x < WW; x += 8) rect(g, x, WH - T + 2, 1, T - 2, OL);
    rect(g, T - 2, TOP_WALL * T, 2, WH - (TOP_WALL + 1) * T + 2, C.wallEdge);
    rect(g, WW - T, TOP_WALL * T, 2, WH - (TOP_WALL + 1) * T + 2, C.wallEdge);
    rect(g, T, WH - T, WW - 2 * T, 2, C.wallEdge);
    rect(g, T, TOP_WALL * T, 2, WH - (TOP_WALL + 1) * T, 'rgba(0,0,0,0.3)');
    rect(g, WW - T - 2, TOP_WALL * T, 2, WH - (TOP_WALL + 1) * T, 'rgba(0,0,0,0.3)');

    // Puerta (futura entrada a las mazmorras)
    const dx0 = 15 * T, dy0 = WH - T;
    rect(g, dx0 - 3, dy0, 2 * T + 6, T, OL);
    rect(g, dx0, dy0 + 2, 2 * T, T - 2, C.wood);
    for (let x = dx0 + 4; x < dx0 + 2 * T; x += 4) rect(g, x, dy0 + 2, 1, T - 2, C.woodDark);
    rect(g, dx0, dy0 + 5, 2 * T, 1, C.iron); rect(g, dx0, dy0 + T - 4, 2 * T, 1, C.iron);
    rect(g, dx0 + T - 1, dy0 + 2, 2, T - 2, OL);
    rect(g, dx0 + T - 3, dy0 + 9, 1, 1, C.gold); rect(g, dx0 + T + 2, dy0 + 9, 1, 1, C.gold);

    // Faroles de las paredes laterales
    for (const ly of [8 * T, 15 * T]) {
      for (const left of [true, false]) {
        const lx = left ? T + 1 : WW - T - 6;
        rect(g, left ? T - 2 : WW - T, ly - 8, 3, 1, C.iron);
        rect(g, lx, ly - 9, 5, 8, OL);
        rect(g, lx + 1, ly - 8, 3, 6, C.glass);
        rect(g, lx + 2, ly - 7, 1, 3, '#fff3b0');
      }
    }
    return c;
  }

  // ---------------------------------------------------------------------------
  // Objetos con profundidad (ordenados por Y junto al jugador)
  // ---------------------------------------------------------------------------
  function create() {
    const objects = [], overhead = [], solids = [], lights = [], interactables = [];
    const r = rng(99);
    let lightSeed = 0;

    const solid = (x, y, w, h) => solids.push({ x, y, w, h });
    const light = (x, y, rad, i, c, flicker = true) => lights.push({ x, y, r: rad, i, c, flicker, seed: (lightSeed += 1.7) });
    const interact = (name, desc, x, y, rad = 24) => interactables.push({ name, desc, x, y, r: rad });
    const seat = (id, x, y, dir) => G.Agents.addSeat({ id, x, y, dir });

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
      if (f === 0) rect(g, x - 1, y - 6, 1, 1, 'rgba(255,154,46,0.6)');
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

    // --- Barra (en L, con hueco a la izquierda para pasar detrás) ---
    {
      const x0 = 3 * T, x1 = 12 * T, y0 = 5 * T, w = x1 - x0;
      solid(x0, y0, w, T);
      const mugs = [4.3, 7.0, 9.6, 10.4].map((m) => Math.round(m * T));
      objects.push({
        sortY: y0 + T + 1,
        draw(g) {
          rect(g, x0, y0 + T + 1, w, 2, SH);
          rect(g, x0 - 1, y0 - 4, w + 1, T + 5, OL);
          rect(g, x0, y0 + 4, w, 12, C.woodDark);
          for (let x = x0 + 2; x < x1 - 4; x += 16) {
            rect(g, x, y0 + 6, 12, 8, C.woodDeep);
            rect(g, x + 1, y0 + 7, 10, 6, '#5a361e');
          }
          rect(g, x0, y0 - 3, w, 7, C.woodTop);
          rect(g, x0, y0 - 3, w, 1, C.woodTopHi);
          rect(g, x0, y0 + 3, w, 1, C.wood);
          for (const mx of mugs) mug(g, mx, y0);
        },
      });
      // Tramo vertical
      const vx = 11 * T, vy0 = TOP_WALL * T, vy1 = 5 * T;
      solid(vx, vy0, T, vy1 - vy0);
      objects.push({
        sortY: vy1,
        draw(g) {
          rect(g, vx - 1, vy0 - 3, T + 1, vy1 - vy0 + 3, OL);
          rect(g, vx, vy0 - 3, T, vy1 - vy0 + 3, C.woodTop);
          rect(g, vx, vy0 - 3, 1, vy1 - vy0 + 3, C.woodTopHi);
          for (let y = vy0 + 6; y < vy1; y += 12) rect(g, vx + 1, y, T - 1, 1, C.wood);
        },
      });
      interact('La barra', 'Aquí se sirven las bebidas.\nAlgún día uno de tus agentes atenderá desde el otro lado.', 7.5 * T, 6.4 * T, 30);
      seat('barra-tabernero', 6.5 * T, 4.3 * T, 'down');
      seat('barra-ayudante', 9.5 * T, 4.3 * T, 'down');
    }

    // --- Armario bajo con licores, contra la pared detrás de la barra ---
    {
      const x0 = 2 * T, x1 = 10 * T, y0 = TOP_WALL * T, w = x1 - x0;
      solid(x0, y0, w, 7);
      const tops = [];
      for (let x = x0 + 4; x < x1 - 4; x += 5 + Math.floor(r() * 6)) tops.push([x, pick(r, BOTTLES), 5 + Math.floor(r() * 3)]);
      objects.push({
        sortY: y0 + 8,
        draw(g) {
          rect(g, x0 - 1, y0 - 4, w + 2, 12, OL);
          rect(g, x0, y0 - 3, w, 3, C.wood);
          rect(g, x0, y0 - 3, w, 1, C.woodHi);
          rect(g, x0, y0, w, 7, C.woodDeep);
          for (let x = x0 + 1; x < x1 - 1; x += 16) {
            rect(g, x + 1, y0 + 1, 13, 5, C.woodDark);
            rect(g, x + 7, y0 + 3, 1, 1, C.gold);
          }
          for (const [x, col, h] of tops) bottle(g, x, y0 - 3, h, col);
        },
      });
      interact('Estantería de licores',
        'Botellas de todos los colores. Las etiquetas están en alemán:\n· das Bier (la cerveza)\n· der Wein (el vino)\n· der Schnaps (el aguardiente)\n· der Kräuterlikör (el licor de hierbas)',
        6 * T, 3.4 * T, 32);
    }

    // --- Barriles ---
    function barrel(cx, cy) {
      cx = Math.round(cx); cy = Math.round(cy);
      solid(cx - 6, cy - 4, 12, 5);
      objects.push({
        sortY: cy + 1,
        draw(g) {
          ell(g, cx, cy, 6, 1, SH);
          rect(g, cx - 6, cy - 12, 12, 12, OL);
          rect(g, cx - 5, cy - 12, 10, 11, C.wood);
          rect(g, cx - 4, cy - 11, 1, 10, '#7d5230');
          rect(g, cx - 1, cy - 11, 1, 10, '#5a361e');
          rect(g, cx + 2, cy - 11, 1, 10, '#5a361e');
          rect(g, cx - 6, cy - 9, 12, 1, C.iron);
          rect(g, cx - 6, cy - 4, 12, 1, C.iron);
          ell(g, cx, cy - 12, 6, 2, OL);
          ell(g, cx, cy - 12, 5, 1, C.woodHi);
          rect(g, cx - 2, cy - 12, 4, 1, C.wood);
        },
      });
    }
    barrel(13.4 * T, 2.8 * T);
    barrel(14.4 * T, 2.85 * T);
    barrel(1.8 * T, 19.9 * T);
    interact('Barriles', 'Barriles de cerveza recién llegados.\n"Prost!" significa "¡salud!" en alemán.', 14 * T, 3.3 * T, 22);

    // --- Cajas ---
    function crate(cx, cy) {
      cx = Math.round(cx); cy = Math.round(cy);
      solid(cx - 6, cy - 4, 12, 5);
      objects.push({
        sortY: cy + 1,
        draw(g) {
          rect(g, cx - 6, cy, 13, 1, SH);
          rect(g, cx - 6, cy - 11, 12, 11, OL);
          rect(g, cx - 5, cy - 10, 10, 3, '#9a6d3e');
          rect(g, cx - 5, cy - 7, 10, 6, '#7a5530');
          for (let i = 0; i < 6; i++) rect(g, cx - 4 + i * 1.6, cy - 2 - i, 1, 1, '#4a3018');
          rect(g, cx - 5, cy - 7, 10, 1, '#4a3018');
        },
      });
    }
    crate(2.9 * T, 20.2 * T);
    crate(29.6 * T, 12.2 * T);

    // --- Chimenea ---
    {
      const x0 = 21.5 * T, x1 = 25.5 * T, y = TOP_WALL * T, cx = (x0 + x1) / 2;
      const rs = rng(7), stones = [];
      for (let sy = 0, row = 0; sy < y + 4; sy += 4, row++) {
        let sx = x0 + 3 + (row % 2) * 3;
        while (sx < x1 - 3) {
          const w = 5 + Math.floor(rs() * 4);
          stones.push([sx, sy, Math.min(w, x1 - 3 - sx), 3, pick(rs, C.stone)]);
          sx += w + 1;
        }
      }
      solid(x0, y, x1 - x0, 9);
      const ox0 = x0 + 11, ox1 = x1 - 11, oy0 = y - 12, oy1 = y + 5;
      objects.push({
        sortY: y + 10,
        draw(g, t) {
          rect(g, x0 + 1, 0, x1 - x0 - 2, y + 6, OL);
          rect(g, x0 + 2, 0, x1 - x0 - 4, y + 6, C.mortar);
          for (const s of stones) rect(g, s[0], s[1], s[2], s[3], s[4]);
          // Boca de la chimenea (arco pixelado)
          rect(g, ox0 - 1, oy0 + 2, ox1 - ox0 + 2, oy1 - oy0 - 2, OL);
          rect(g, ox0 + 2, oy0, ox1 - ox0 - 4, 1, OL);
          rect(g, ox0, oy0 + 1, ox1 - ox0, 1, OL);
          rect(g, ox0, oy0 + 3, ox1 - ox0, oy1 - oy0 - 3, '#120a08');
          rect(g, ox0 + 2, oy0 + 1, ox1 - ox0 - 4, 2, '#120a08');
          rect(g, ox0 + 2, oy1 - 8, ox1 - ox0 - 4, 8, 'rgba(220,120,60,0.18)');
          rect(g, ox0 + 5, oy1 - 5, ox1 - ox0 - 10, 5, 'rgba(230,150,80,0.18)');
          // Troncos
          rect(g, cx - 13, oy1 - 3, 26, 2, '#3b2214');
          rect(g, cx - 10, oy1 - 4, 8, 1, '#5a3420');
          rect(g, cx + 3, oy1 - 4, 8, 1, '#5a3420');
          // Fuego animado (10 fotogramas por segundo)
          const f = Math.floor(t * 10);
          for (let i = 0; i < 6; i++) {
            const fx = Math.round(ox0 + 5 + i * ((ox1 - ox0 - 10) / 5));
            const h = 9 + Math.round(Math.sin(f * 1.3 + i * 1.9) * 2.5 + Math.sin(f * 0.7 + i) * 1.5);
            flame(g, fx, oy1 - 4, h, i % 2 ? 3 : 2);
          }
          // Repisa
          rect(g, x0 - 2, oy0 - 7, x1 - x0 + 4, 4, OL);
          rect(g, x0 - 1, oy0 - 6, x1 - x0 + 2, 2, C.woodDark);
          rect(g, x0 - 1, oy0 - 6, x1 - x0 + 2, 1, C.wood);
          candle(g, Math.round(x0 + 5), oy0 - 6, t, 1);
          candle(g, Math.round(x1 - 6), oy0 - 6, t, 2);
          // Hogar de piedra
          rect(g, x0 - 1, oy1, x1 - x0 + 2, 5, OL);
          rect(g, x0, oy1, x1 - x0, 3, C.hearth);
          rect(g, x0, oy1 + 3, x1 - x0, 1, C.hearthDark);
        },
      });
      light(cx, y + 2, 150, 0.85, [255, 150, 70]);
      interact('Chimenea', 'El fuego crepita y calienta toda la taberna.\n"das Feuer" = el fuego.', cx, y + 17, 32);
      seat('chimenea-1', 22 * T, 5.3 * T, 'up');
      seat('chimenea-2', 25 * T, 5.3 * T, 'up');
    }

    // --- Sillas, taburetes, mesas ---
    function chair(cx, cy, facing, id) {
      cx = Math.round(cx); cy = Math.round(cy);
      solid(cx - 4, cy - 3, 8, 3);
      seat(id, cx, cy - 1, facing);
      objects.push({
        sortY: cy,
        draw(g) {
          rect(g, cx - 4, cy, 9, 1, SH);
          if (facing === 'down') {
            rect(g, cx - 5, cy - 15, 10, 9, OL);
            rect(g, cx - 4, cy - 14, 8, 2, C.wood);
            rect(g, cx - 4, cy - 12, 1, 5, C.wood); rect(g, cx + 3, cy - 12, 1, 5, C.wood); rect(g, cx - 1, cy - 12, 2, 5, C.wood);
          }
          rect(g, cx - 4, cy - 3, 1, 3, C.woodDeep); rect(g, cx + 3, cy - 3, 1, 3, C.woodDeep);
          rect(g, cx - 5, cy - 8, 10, 5, OL);
          rect(g, cx - 4, cy - 7, 8, 2, C.woodHi);
          rect(g, cx - 4, cy - 5, 8, 1, C.wood);
          if (facing === 'up') {
            rect(g, cx - 5, cy - 14, 10, 10, OL);
            rect(g, cx - 4, cy - 13, 8, 2, C.wood);
            rect(g, cx - 4, cy - 11, 1, 6, C.wood); rect(g, cx + 3, cy - 11, 1, 6, C.wood); rect(g, cx - 1, cy - 11, 2, 6, C.wood);
          } else if (facing === 'right') {
            rect(g, cx - 6, cy - 15, 3, 12, OL);
            rect(g, cx - 5, cy - 14, 1, 10, C.wood);
          } else if (facing === 'left') {
            rect(g, cx + 3, cy - 15, 3, 12, OL);
            rect(g, cx + 4, cy - 14, 1, 10, C.wood);
          }
        },
      });
    }

    function stool(cx, cy, id) {
      cx = Math.round(cx); cy = Math.round(cy);
      solid(cx - 3, cy - 2, 6, 2);
      seat(id, cx, cy - 1, 'up');
      objects.push({
        sortY: cy,
        draw(g) {
          rect(g, cx - 3, cy, 7, 1, SH);
          rect(g, cx - 3, cy - 5, 1, 5, C.woodDeep); rect(g, cx + 2, cy - 5, 1, 5, C.woodDeep);
          rect(g, cx - 2, cy - 3, 4, 1, C.woodDeep);
          ell(g, cx, cy - 6, 4, 2, OL);
          ell(g, cx, cy - 6, 3, 1, C.woodHi);
        },
      });
    }

    function roundTable(cx, cy, n) {
      cx = Math.round(cx); cy = Math.round(cy);
      solid(cx - 11, cy - 9, 22, 9);
      const hasMug = [r() < 0.7, r() < 0.5];
      const seedC = r() * 10;
      objects.push({
        sortY: cy + 1,
        draw(g, t) {
          ell(g, cx, cy, 10, 2, SH);
          rect(g, cx - 4, cy - 1, 9, 1, C.woodDeep);
          rect(g, cx - 1, cy - 6, 3, 6, C.woodDeep);
          ell(g, cx, cy - 7, 13, 6, OL);
          ell(g, cx, cy - 7, 12, 5, C.woodDark);
          ell(g, cx, cy - 8, 12, 5, '#7a4c2a');
          ell(g, cx - 2, cy - 9, 7, 2, '#8a5a33');
          if (hasMug[0]) mug(g, cx - 7, cy - 9);
          if (hasMug[1]) mug(g, cx + 5, cy - 7);
          candle(g, cx, cy - 8, t, seedC);
        },
      });
      light(cx, cy - 13, 60, 0.7, [255, 170, 80]);
      interact('Mesa', 'Una mesa con sillas libres.\nAquí podrán sentarse tus agentes a charlar contigo.', cx, cy - 3, 22);
      chair(cx - 18, cy - 2, 'right', `mesa${n}-izq`);
      chair(cx + 18, cy - 2, 'left', `mesa${n}-der`);
      chair(cx, cy - 15, 'down', `mesa${n}-arriba`);
      chair(cx, cy + 12, 'up', `mesa${n}-abajo`);
    }

    function longTable(x0, x1, y0) {
      const w = x1 - x0;
      solid(x0, y0 - 2, w, T - 2);
      const items = [];
      for (let x = x0 + 9; x < x1 - 7; x += 13 + Math.floor(r() * 10)) items.push([x, r() * 6]);
      objects.push({
        sortY: y0 + T - 3,
        draw(g, t) {
          rect(g, x0 + 1, y0 + T - 3, w, 2, SH);
          rect(g, x0 + 3, y0 + 6, 2, 7, C.woodDeep); rect(g, x1 - 5, y0 + 6, 2, 7, C.woodDeep);
          rect(g, x0 - 1, y0 - 6, w + 2, 13, OL);
          rect(g, x0, y0 - 5, w, 9, '#7a4c2a');
          rect(g, x0, y0 - 5, w, 1, C.woodTopHi);
          rect(g, x0, y0 - 1, w, 1, '#6a4024');
          rect(g, x0, y0 + 4, w, 2, C.woodDark);
          items.forEach(([x, s], i) => (i % 3 === 1 ? candle(g, x, y0 + 1, t, s) : mug(g, x, y0 - 2)));
        },
      });
      items.forEach(([x], i) => { if (i % 3 === 1) light(x, y0 - 4, 58, 0.65, [255, 170, 80]); });
      interact('Mesa larga', 'La mesa grande para reuniones.\nPerfecta para juntar a todos tus agentes.', (x0 + x1) / 2, y0 + 4, 36);
      function bench(by, prefix, facing) {
        solid(x0 + 3, by - 3, w - 6, 3);
        objects.push({
          sortY: by + 1,
          draw(g) {
            rect(g, x0 + 4, by, w - 7, 1, SH);
            rect(g, x0 + 5, by - 2, 1, 2, C.woodDeep); rect(g, x1 - 6, by - 2, 1, 2, C.woodDeep);
            rect(g, x0 + 3, by - 7, w - 6, 5, OL);
            rect(g, x0 + 4, by - 6, w - 8, 2, C.woodHi);
            rect(g, x0 + 4, by - 4, w - 8, 1, C.wood);
          },
        });
        for (let i = 0, x = x0 + 12; x < x1 - 8; x += 18, i++) seat(`${prefix}-${i}`, x, by - 1, facing);
      }
      bench(y0 - 9, 'banco-arriba', 'down');
      bench(y0 + T + 7, 'banco-abajo', 'up');
    }

    roundTable(5.5 * T, 11 * T, 1);
    roundTable(11.5 * T, 11 * T, 2);
    roundTable(5.5 * T, 16.5 * T, 3);
    roundTable(11.5 * T, 16.5 * T, 4);
    roundTable(18 * T, 9.5 * T, 5);
    roundTable(25.5 * T, 9.5 * T, 6);
    longTable(20 * T, 28 * T, 15 * T);

    [4.5, 6.5, 8.5, 10.5].forEach((tx, i) => stool(tx * T, 6.75 * T, `taburete-${i + 1}`));

    // --- Plantas ---
    function plant(cx, cy) {
      cx = Math.round(cx); cy = Math.round(cy);
      solid(cx - 4, cy - 3, 8, 3);
      const dots = Array.from({ length: 6 }, () => [Math.floor(r() * 8) - 4, Math.floor(r() * 6) - 3]);
      objects.push({
        sortY: cy,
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
    plant(30.3 * T, 2.9 * T);
    plant(30.3 * T, 20.4 * T);
    plant(19.3 * T, 2.9 * T);

    // --- Lámparas colgantes sobre la barra ---
    for (const lx of [5 * T, 9 * T]) {
      const ly = Math.round(4.3 * T);
      overhead.push({
        draw(g) {
          rect(g, lx, ly - 22, 1, 17, '#151515');
          rect(g, lx - 2, ly - 6, 5, 1, C.iron);
          rect(g, lx - 3, ly - 5, 7, 1, C.iron);
          rect(g, lx - 4, ly - 4, 9, 1, C.iron);
          rect(g, lx - 2, ly - 3, 5, 1, '#ffd98a');
        },
      });
      light(lx, ly + 4, 85, 0.75, [255, 190, 110]);
    }

    // Faroles de las paredes laterales
    for (const ly of [8 * T, 15 * T]) {
      light(T + 3, ly - 5, 75, 0.6, [255, 180, 90]);
      light(WW - T - 4, ly - 5, 75, 0.6, [255, 180, 90]);
    }
    // Luz de luna por las ventanas
    light(28 * T, 2.6 * T, 60, 0.3, [120, 150, 255], false);
    light(13.6 * T, 2.6 * T, 50, 0.25, [120, 150, 255], false);

    // Decoración de pared interactuable
    interact('Tablón de misiones', 'Está vacío por ahora.\nEn el futuro, tus agentes colgarán aquí tareas y recordatorios.', 17.5 * T, 2.7 * T, 26);
    interact('Ventana', 'Es de noche. La luna ilumina la calle.\n"der Mond" = la luna.', 28 * T, 2.7 * T, 20);
    interact('Puerta', 'Una puerta pesada con herrajes.\nPróximamente: conducirá a las mazmorras para aprender alemán.', 16 * T, 20.3 * T, 26);

    function collides(b) {
      const tx0 = Math.floor(b.x / T), tx1 = Math.floor((b.x + b.w - 0.001) / T);
      const ty0 = Math.floor(b.y / T), ty1 = Math.floor((b.y + b.h - 0.001) / T);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (isWall(tx, ty)) return true;
      for (const s of solids) {
        if (b.x < s.x + s.w && b.x + b.w > s.x && b.y < s.y + s.h && b.y + b.h > s.y) return true;
      }
      return false;
    }

    return {
      staticCanvas: buildStatic(),
      objects, overhead, lights, interactables, solids,
      collides,
      spawn: { x: 16 * T, y: Math.round(18.6 * T) },
    };
  }

  G.World = { create };
})();
