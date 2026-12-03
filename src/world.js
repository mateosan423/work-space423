// La taberna: suelo, paredes, muebles, luces, colisiones e interactuables.
(function () {
  const T = G.TILE, MW = G.MAP_W, MH = G.MAP_H;
  const WW = G.WORLD_W, WH = G.WORLD_H;
  const TOP_WALL = 2; // las dos primeras filas son la pared del fondo

  // Aleatorio con semilla: la taberna sale igual cada vez.
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ellipse(g, cx, cy, rx, ry) {
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  }

  function isWall(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
    return ty < TOP_WALL || tx === 0 || tx === MW - 1 || ty === MH - 1;
  }

  const BOTTLES = ['#3f8f4a', '#8b2d2d', '#c9a227', '#6a3f9b', '#2f6f9f', '#d9d2c0', '#b5651d'];

  // ---------------------------------------------------------------------------
  // Capa estática (se dibuja una vez): suelo, paredes, alfombra, decoración de pared
  // ---------------------------------------------------------------------------
  function buildStatic() {
    const S = 2; // resolución interna x2 para que se vea nítido con zoom
    const c = document.createElement('canvas');
    c.width = WW * S; c.height = WH * S;
    const g = c.getContext('2d');
    g.scale(S, S);
    const r = rng(1337);

    // Suelo de tablones
    const fx0 = T, fx1 = WW - T, fy0 = TOP_WALL * T, fy1 = WH - T;
    for (let y = fy0; y < fy1; y += 16) {
      let x = fx0 - Math.floor(r() * 60);
      while (x < fx1) {
        const len = 56 + Math.floor(r() * 72);
        const sx = Math.max(x, fx0), ex = Math.min(x + len, fx1);
        g.fillStyle = `hsl(${22 + r() * 8}, ${35 + r() * 12}%, ${24 + r() * 7}%)`;
        g.fillRect(sx, y, ex - sx, 16);
        for (let k = 0; k < 3; k++) {
          g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.06})`;
          g.fillRect(sx, y + 3 + Math.floor(r() * 10), ex - sx, 1);
        }
        g.fillStyle = 'rgba(255,220,170,0.06)';
        g.fillRect(sx, y, ex - sx, 1);
        g.fillStyle = 'rgba(0,0,0,0.42)';
        g.fillRect(sx, y + 15, ex - sx, 1);
        if (x + len < fx1) {
          g.fillRect(x + len - 1, y, 1, 16);
          g.fillStyle = 'rgba(0,0,0,0.5)';
          g.fillRect(x + len - 5, y + 4, 1.5, 1.5);
          g.fillRect(x + len - 5, y + 10, 1.5, 1.5);
        }
        x += len;
      }
    }

    // Alfombra delante de la chimenea
    const rx0 = 20.8 * T, ry0 = 3.8 * T, rw = 5.4 * T, rh = 2.6 * T;
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(rx0 + 3, ry0 + 3, rw, rh);
    g.fillStyle = '#7a1f22'; g.fillRect(rx0, ry0, rw, rh);
    g.strokeStyle = '#c9a227'; g.lineWidth = 2; g.strokeRect(rx0 + 5, ry0 + 5, rw - 10, rh - 10);
    g.strokeStyle = '#4a1214'; g.lineWidth = 3; g.strokeRect(rx0 + 11, ry0 + 11, rw - 22, rh - 22);
    g.fillStyle = '#c9a227';
    for (let i = 0; i < 4; i++) {
      const cx = rx0 + rw / 2 + (i - 1.5) * 30, cy = ry0 + rh / 2;
      g.beginPath(); g.moveTo(cx, cy - 8); g.lineTo(cx + 8, cy); g.lineTo(cx, cy + 8); g.lineTo(cx - 8, cy); g.closePath(); g.fill();
    }
    g.fillStyle = '#d8c9a3';
    for (let x = rx0 + 2; x < rx0 + rw - 1; x += 4) { g.fillRect(x, ry0 - 3, 2, 3); g.fillRect(x, ry0 + rh, 2, 3); }

    // Felpudo junto a la puerta
    g.fillStyle = '#5a4632'; g.fillRect(15 * T, WH - T - 20, 2 * T, 18);
    g.fillStyle = '#3e2f22';
    for (let x = 15 * T + 4; x < 17 * T - 2; x += 6) g.fillRect(x, WH - T - 18, 2, 14);

    // Pared del fondo
    g.fillStyle = '#4a2e1d'; g.fillRect(0, 0, WW, TOP_WALL * T);
    for (let x = 0; x < WW; x += 32) {
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, 8, 2, TOP_WALL * T - 8);
      g.fillStyle = 'rgba(255,210,160,0.05)'; g.fillRect(x + 2, 8, 1, TOP_WALL * T - 8);
    }
    g.fillStyle = '#2b1a10'; g.fillRect(0, 0, WW, 9);
    g.fillStyle = '#3a2416'; g.fillRect(0, TOP_WALL * T - 22, WW, 4);
    g.fillStyle = '#24150c'; g.fillRect(0, TOP_WALL * T - 7, WW, 7);
    const sh = g.createLinearGradient(0, TOP_WALL * T, 0, TOP_WALL * T + 16);
    sh.addColorStop(0, 'rgba(0,0,0,0.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.fillRect(0, TOP_WALL * T, WW, 16);

    // Estanterías de licores en la pared, detrás de la barra
    const lx0 = 2 * T + 2, lx1 = 10 * T - 2;
    g.fillStyle = '#2a190f'; g.fillRect(lx0, 10, lx1 - lx0, TOP_WALL * T - 18);
    g.fillStyle = '#1e120a'; g.fillRect(lx0, 10, 3, TOP_WALL * T - 18); g.fillRect(lx1 - 3, 10, 3, TOP_WALL * T - 18);
    for (const sy of [27, 44]) {
      let x = lx0 + 5;
      while (x < lx1 - 9) {
        const h = 9 + Math.floor(r() * 6), w = 4 + Math.floor(r() * 2);
        g.fillStyle = BOTTLES[Math.floor(r() * BOTTLES.length)];
        g.fillRect(x, sy - h + 3, w, h - 3);
        g.fillRect(x + (w >> 1) - 1, sy - h, 2, 4);
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 1, sy - h + 4, 1, h - 7);
        g.fillStyle = 'rgba(240,230,200,0.7)'; g.fillRect(x, sy - Math.floor(h / 2), w, 2);
        x += w + 2 + Math.floor(r() * 3);
      }
      g.fillStyle = '#6b4426'; g.fillRect(lx0, sy, lx1 - lx0, 3);
      g.fillStyle = '#3a2416'; g.fillRect(lx0, sy + 3, lx1 - lx0, 1);
    }

    // Tablón de anuncios (futuras misiones de los agentes)
    const nbx = 16.2 * T, nby = 14, nbw = 2.6 * T, nbh = 34;
    g.fillStyle = '#2b1a10'; g.fillRect(nbx - 2, nby - 2, nbw + 4, nbh + 4);
    g.fillStyle = '#9c6f43'; g.fillRect(nbx, nby, nbw, nbh);
    for (const [px, py, pw, ph, rot] of [[6, 4, 16, 20, -0.08], [27, 5, 18, 14, 0.06], [50, 3, 15, 22, 0.04], [29, 21, 20, 10, -0.05], [68, 7, 11, 13, 0.1]]) {
      g.save(); g.translate(nbx + px + pw / 2, nby + py + ph / 2); g.rotate(rot);
      g.fillStyle = '#efe6cf'; g.fillRect(-pw / 2, -ph / 2, pw, ph);
      g.fillStyle = 'rgba(60,40,20,0.45)';
      for (let ly = -ph / 2 + 5; ly < ph / 2 - 2; ly += 3) g.fillRect(-pw / 2 + 2, ly, pw - 4, 1);
      g.fillStyle = '#b8322a'; ellipse(g, 0, -ph / 2 + 2, 1.6, 1.6); g.fill();
      g.restore();
    }

    // Ventanas
    for (const wx0 of [27 * T + 4, 12.6 * T]) {
      const wy = 13, ww = 2 * T - 8, wh = 34;
      g.fillStyle = '#2b1a10'; g.fillRect(wx0 - 3, wy - 3, ww + 6, wh + 6);
      const sky = g.createLinearGradient(0, wy, 0, wy + wh);
      sky.addColorStop(0, '#0f1830'); sky.addColorStop(1, '#2a3d63');
      g.fillStyle = sky; g.fillRect(wx0, wy, ww, wh);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 6; i++) g.fillRect(wx0 + 3 + r() * (ww - 6), wy + 2 + r() * (wh / 2), 1, 1);
      if (wx0 > 20 * T) { g.fillStyle = '#f3ecd2'; ellipse(g, wx0 + ww - 13, wy + 9, 4.5, 4.5); g.fill(); }
      g.fillStyle = '#2b1a10';
      g.fillRect(wx0 + ww / 2 - 1.5, wy, 3, wh);
      g.fillRect(wx0, wy + wh / 2 - 1.5, ww, 3);
      g.fillStyle = '#5c3a20'; g.fillRect(wx0 - 5, wy + wh + 3, ww + 10, 4);
    }

    // Paredes laterales e inferior (vistas desde arriba)
    g.fillStyle = '#24150c';
    g.fillRect(0, 0, T, WH); g.fillRect(WW - T, 0, T, WH); g.fillRect(0, WH - T, WW, T);
    g.fillStyle = '#3a2416';
    g.fillRect(T - 4, TOP_WALL * T, 4, WH - (TOP_WALL + 1) * T + 4);
    g.fillRect(WW - T, TOP_WALL * T, 4, WH - (TOP_WALL + 1) * T + 4);
    g.fillRect(T, WH - T, WW - 2 * T, 4);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    for (let y = 0; y < WH; y += 24) { g.fillRect(0, y, T - 4, 1); g.fillRect(WW - T + 4, y, T - 4, 1); }
    for (let x = 0; x < WW; x += 24) g.fillRect(x, WH - T + 4, 1, T - 4);
    const shl = g.createLinearGradient(T, 0, T + 12, 0);
    shl.addColorStop(0, 'rgba(0,0,0,0.35)'); shl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shl; g.fillRect(T, TOP_WALL * T, 12, WH - (TOP_WALL + 1) * T);
    const shr = g.createLinearGradient(WW - T, 0, WW - T - 12, 0);
    shr.addColorStop(0, 'rgba(0,0,0,0.35)'); shr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shr; g.fillRect(WW - T - 12, TOP_WALL * T, 12, WH - (TOP_WALL + 1) * T);

    // Puerta (futura entrada a las mazmorras)
    const dx0 = 15 * T, dy0 = WH - T;
    g.fillStyle = '#1a100a'; g.fillRect(dx0 - 5, dy0, 2 * T + 10, T);
    g.fillStyle = '#6b4426'; g.fillRect(dx0, dy0 + 4, 2 * T, T - 4);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    for (let x = dx0 + 8; x < dx0 + 2 * T; x += 8) g.fillRect(x, dy0 + 4, 1, T - 4);
    g.fillStyle = '#2a2a2a'; g.fillRect(dx0, dy0 + 10, 2 * T, 3); g.fillRect(dx0, dy0 + T - 8, 2 * T, 3);
    g.fillStyle = '#140c07'; g.fillRect(dx0 + T - 1, dy0 + 4, 2, T - 4);
    g.fillStyle = '#c9a227'; ellipse(g, dx0 + T - 5, dy0 + 18, 1.8, 1.8); g.fill(); ellipse(g, dx0 + T + 5, dy0 + 18, 1.8, 1.8); g.fill();

    // Faroles de las paredes laterales
    for (const ly of [8 * T, 15 * T]) {
      for (const side of [-1, 1]) {
        const lx = side < 0 ? T + 3 : WW - T - 3;
        g.fillStyle = '#151515';
        g.fillRect(side < 0 ? lx - 6 : lx, ly - 15, 6, 2);
        g.fillStyle = '#2a2a2a'; g.fillRect(lx - 4, ly - 14, 8, 13);
        g.fillStyle = '#ffd27a'; g.fillRect(lx - 3, ly - 12, 6, 9);
        g.fillStyle = '#151515'; g.fillRect(lx - 5, ly - 15, 10, 2); g.fillRect(lx - 4, ly - 2, 8, 2);
      }
    }
    return c;
  }

  // ---------------------------------------------------------------------------
  // Objetos dinámicos / con profundidad (se ordenan por Y junto al jugador)
  // ---------------------------------------------------------------------------
  function create() {
    const objects = [];      // { sortY, draw(g, t) }
    const overhead = [];     // se dibujan encima de todo (lámparas colgantes)
    const solids = [];       // rectángulos de colisión
    const lights = [];       // { x, y, r, i, c:[r,g,b], flicker, seed }
    const interactables = [];// { name, desc, x, y, r }
    const r = rng(99);
    let lightSeed = 0;

    const solid = (x, y, w, h) => solids.push({ x, y, w, h });
    const light = (x, y, rad, i, c, flicker = true) => lights.push({ x, y, r: rad, i, c, flicker, seed: (lightSeed += 1.7) });
    const interact = (name, desc, x, y, rad = 46) => interactables.push({ name, desc, x, y, r: rad });
    const seat = (id, x, y, dir) => G.Agents.addSeat({ id, x, y, dir });

    function mug(g, x, y) {
      g.fillStyle = '#c9b48a'; g.fillRect(x, y, 5, 6);
      g.fillStyle = '#f4ecd8'; g.fillRect(x - 0.5, y - 1.5, 6, 2);
      g.strokeStyle = '#c9b48a'; g.lineWidth = 1.2; g.strokeRect(x + 5, y + 1.5, 2, 3);
    }

    function flame(g, x, base, w, h) {
      const grd = g.createLinearGradient(0, base, 0, base - h);
      grd.addColorStop(0, '#ff5a14'); grd.addColorStop(0.55, '#ffb02e'); grd.addColorStop(1, 'rgba(255,245,170,0.95)');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(x - w, base);
      g.quadraticCurveTo(x - w, base - h * 0.5, x, base - h);
      g.quadraticCurveTo(x + w, base - h * 0.5, x + w, base);
      g.closePath(); g.fill();
    }

    function candle(g, x, y, t, seed) {
      g.fillStyle = '#efe6cf'; g.fillRect(x - 1.5, y - 7, 3, 7);
      g.fillStyle = '#d8ccb0'; g.fillRect(x - 3, y - 1, 6, 2);
      const h = 4 + Math.sin(t * 11 + seed) * 0.8;
      flame(g, x, y - 7, 1.6, h);
    }

    // --- Barra (forma de L con hueco a la izquierda para pasar detrás) ---
    {
      const x0 = 3 * T, x1 = 12 * T, y0 = 5 * T;
      solid(x0, y0, x1 - x0, T);
      const mugs = [[4.2, 0], [6.9, 0], [9.6, 0], [10.6, 0]].map(([mx]) => mx * T);
      objects.push({
        sortY: y0 + T + 2,
        draw(g) {
          g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x0 + 2, y0 + T + 2, x1 - x0, 5);
          g.fillStyle = '#4e2f19'; g.fillRect(x0, y0 + 10, x1 - x0, T - 8);
          for (let x = x0; x < x1; x += 24) {
            g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y0 + 10, 2, T - 8);
            g.fillStyle = 'rgba(255,200,150,0.06)'; g.fillRect(x + 5, y0 + 15, 14, T - 18);
          }
          g.fillStyle = '#8b5a32'; g.fillRect(x0 - 2, y0 - 6, x1 - x0 + 2, 16);
          g.fillStyle = '#a8703f'; g.fillRect(x0 - 2, y0 - 6, x1 - x0 + 2, 2);
          g.fillStyle = '#5c3a20'; g.fillRect(x0 - 2, y0 + 9, x1 - x0 + 2, 2);
          for (const mx of mugs) mug(g, mx, y0 - 3);
        },
      });
      // Tramo vertical
      const vx = 11 * T, vy0 = TOP_WALL * T, vy1 = 5 * T;
      solid(vx, vy0, T, vy1 - vy0);
      objects.push({
        sortY: vy1,
        draw(g) {
          g.fillStyle = '#4e2f19'; g.fillRect(vx - 3, vy0, 4, vy1 - vy0);
          g.fillStyle = '#8b5a32'; g.fillRect(vx, vy0 - 4, T, vy1 - vy0 + 4);
          g.fillStyle = '#a8703f'; g.fillRect(vx, vy0 - 4, 2, vy1 - vy0 + 4);
          g.fillStyle = 'rgba(0,0,0,0.2)';
          for (let y = vy0 + 12; y < vy1; y += 24) g.fillRect(vx, y, T, 1);
        },
      });
      interact('La barra', 'Aquí se sirven las bebidas.\nAlgún día uno de tus agentes atenderá desde el otro lado.', 7.5 * T, 6.4 * T, 60);
      seat('barra-tabernero', 6.5 * T, 4.2 * T, 'down');
      seat('barra-ayudante', 9.5 * T, 4.2 * T, 'down');
    }

    // --- Armario bajo con licores, contra la pared detrás de la barra ---
    {
      const x0 = 2 * T, x1 = 10 * T, y0 = TOP_WALL * T;
      solid(x0, y0, x1 - x0, 14);
      const tops = [];
      for (let x = x0 + 8; x < x1 - 8; x += 9 + Math.floor(r() * 10)) tops.push([x, BOTTLES[Math.floor(r() * BOTTLES.length)], 9 + Math.floor(r() * 5)]);
      objects.push({
        sortY: y0 + 16,
        draw(g) {
          g.fillStyle = '#5c3a20'; g.fillRect(x0, y0 - 8, x1 - x0, 9);
          g.fillStyle = '#3e2615'; g.fillRect(x0, y0 + 1, x1 - x0, 15);
          for (let x = x0 + 4; x < x1 - 4; x += 32) {
            g.fillStyle = 'rgba(0,0,0,0.3)'; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
            g.strokeRect(x + 1.5, y0 + 3.5, 27, 10);
            g.fillStyle = '#c9a227'; g.fillRect(x + 14, y0 + 7, 2, 2);
          }
          for (const [x, col, h] of tops) {
            g.fillStyle = col; g.fillRect(x, y0 - 6 - h + 3, 5, h - 3); g.fillRect(x + 1.5, y0 - 6 - h, 2, 4);
            g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 1, y0 - 6 - h + 4, 1, h - 6);
          }
        },
      });
      interact('Estantería de licores',
        'Botellas de todos los colores. Las etiquetas están en alemán:\n· das Bier (la cerveza)\n· der Wein (el vino)\n· der Schnaps (el aguardiente)\n· der Kräuterlikör (el licor de hierbas)',
        6 * T, 3.3 * T, 64);
    }

    // --- Barriles ---
    function barrel(cx, cy) {
      solid(cx - 11, cy - 8, 22, 10);
      objects.push({
        sortY: cy + 2,
        draw(g) {
          g.fillStyle = 'rgba(0,0,0,0.3)'; ellipse(g, cx, cy + 1, 12, 4); g.fill();
          g.fillStyle = '#6b4226'; g.beginPath(); g.roundRect(cx - 11, cy - 24, 22, 25, 4); g.fill();
          g.fillStyle = 'rgba(0,0,0,0.18)';
          for (let x = cx - 7; x < cx + 9; x += 5) g.fillRect(x, cy - 22, 1, 22);
          g.fillStyle = '#2a2a2a'; g.fillRect(cx - 11, cy - 19, 22, 3); g.fillRect(cx - 11, cy - 6, 22, 3);
          g.fillStyle = '#7d4f2c'; ellipse(g, cx, cy - 24, 11, 5); g.fill();
          g.strokeStyle = '#4a2c18'; g.lineWidth = 1; ellipse(g, cx, cy - 24, 8, 3.4); g.stroke();
        },
      });
    }
    barrel(13.4 * T, 2.8 * T);
    barrel(14.5 * T, 2.85 * T);
    barrel(1.7 * T, 19.9 * T);
    interact('Barriles', 'Barriles de cerveza recién llegados.\n"Prost!" significa "¡salud!" en alemán.', 14 * T, 3.2 * T, 44);

    // --- Cajas ---
    function crate(cx, cy) {
      solid(cx - 11, cy - 8, 22, 10);
      objects.push({
        sortY: cy + 2,
        draw(g) {
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(cx - 11, cy, 23, 3);
          g.fillStyle = '#7a5530'; g.fillRect(cx - 11, cy - 14, 22, 16);
          g.fillStyle = '#9a6d3e'; g.fillRect(cx - 11, cy - 22, 22, 8);
          g.strokeStyle = '#4a3018'; g.lineWidth = 1.5;
          g.strokeRect(cx - 10.5, cy - 13.5, 21, 15);
          g.beginPath(); g.moveTo(cx - 10, cy - 13); g.lineTo(cx + 10, cy + 1); g.stroke();
        },
      });
    }
    crate(2.9 * T, 20.2 * T);
    crate(29.6 * T, 12.2 * T);

    // --- Chimenea ---
    {
      const x0 = 21.5 * T, x1 = 25.5 * T, y = TOP_WALL * T, cx = (x0 + x1) / 2;
      const rs = rng(7), stones = [];
      for (let sy = 0, row = 0; sy < y + 10; sy += 9, row++) {
        let sx = x0 + 6 + (row % 2) * 7;
        while (sx < x1 - 6) {
          const w = 10 + Math.floor(rs() * 8);
          stones.push([sx, sy, Math.min(w, x1 - 6 - sx), 8, 36 + rs() * 16]);
          sx += w + 1;
        }
      }
      solid(x0, y, x1 - x0, 18);
      const ox0 = x0 + 22, ox1 = x1 - 22, oy0 = y - 24, oy1 = y + 10;
      objects.push({
        sortY: y + 18,
        draw(g, t) {
          g.fillStyle = '#2e2a27'; g.fillRect(x0 + 4, 0, x1 - x0 - 8, y + 12);
          for (const s of stones) { g.fillStyle = `hsl(25,6%,${s[4]}%)`; g.fillRect(s[0], s[1], s[2], s[3]); }
          g.beginPath();
          g.moveTo(ox0, oy1); g.lineTo(ox0, oy0 + 8);
          g.quadraticCurveTo(cx, oy0 - 6, ox1, oy0 + 8);
          g.lineTo(ox1, oy1); g.closePath();
          g.fillStyle = '#120a08'; g.fill();
          const ig = g.createRadialGradient(cx, oy1 - 4, 2, cx, oy1 - 4, 42);
          ig.addColorStop(0, 'rgba(255,140,40,0.6)'); ig.addColorStop(1, 'rgba(255,80,20,0)');
          g.fillStyle = ig; g.fill();
          g.save(); g.translate(cx, oy1 - 3);
          g.fillStyle = '#3b2214';
          g.rotate(0.12); g.fillRect(-26, -3, 52, 6);
          g.rotate(-0.24); g.fillRect(-26, -3, 52, 6);
          g.restore();
          for (let i = 0; i < 6; i++) {
            const fx = ox0 + 10 + i * ((ox1 - ox0 - 20) / 5);
            const h = 15 + Math.sin(t * 7 + i * 1.9) * 4 + Math.sin(t * 13.3 + i * 0.7) * 2.5;
            flame(g, fx, oy1 - 4, 6 + (i % 2) * 2, h);
          }
          g.fillStyle = '#4a2c18'; g.fillRect(x0 - 2, oy0 - 14, x1 - x0 + 4, 7);
          g.fillStyle = '#6b4426'; g.fillRect(x0 - 2, oy0 - 14, x1 - x0 + 4, 2);
          candle(g, x0 + 10, oy0 - 14, t, 1);
          candle(g, x1 - 10, oy0 - 14, t, 2);
          g.fillStyle = '#6d665f'; g.fillRect(x0, oy1, x1 - x0, 8);
          g.fillStyle = '#4f4944'; g.fillRect(x0, oy1 + 7, x1 - x0, 2);
        },
      });
      light(cx, y + 4, 300, 0.95, [255, 140, 50]);
      interact('Chimenea', 'El fuego crepita y calienta toda la taberna.\n"das Feuer" = el fuego.', cx, y + 34, 64);
      seat('chimenea-1', 22 * T, 5.2 * T, 'up');
      seat('chimenea-2', 25 * T, 5.2 * T, 'up');
    }

    // --- Sillas, taburetes, mesas ---
    function chair(cx, cy, facing, id) {
      solid(cx - 7, cy - 6, 14, 6);
      seat(id, cx, cy - 1, facing);
      objects.push({
        sortY: cy,
        draw(g) {
          g.fillStyle = 'rgba(0,0,0,0.25)'; ellipse(g, cx, cy, 9, 3); g.fill();
          g.fillStyle = '#3e2615';
          g.fillRect(cx - 7, cy - 6, 2, 6); g.fillRect(cx + 5, cy - 6, 2, 6);
          if (facing === 'down') {
            g.fillStyle = '#5c3a20'; g.fillRect(cx - 8, cy - 26, 16, 4);
            g.fillRect(cx - 7, cy - 22, 2, 10); g.fillRect(cx + 5, cy - 22, 2, 10); g.fillRect(cx - 1, cy - 22, 2, 10);
          }
          g.fillStyle = '#6b4426'; g.fillRect(cx - 8, cy - 13, 16, 8);
          g.fillStyle = '#8a5a33'; g.fillRect(cx - 8, cy - 13, 16, 2);
          if (facing === 'up') {
            g.fillStyle = '#5c3a20'; g.fillRect(cx - 8, cy - 25, 16, 4);
            g.fillRect(cx - 7, cy - 21, 2, 14); g.fillRect(cx + 5, cy - 21, 2, 14);
          } else if (facing === 'right' || facing === 'left') {
            const bx = facing === 'right' ? cx - 8 : cx + 5;
            g.fillStyle = '#5c3a20'; g.fillRect(bx, cy - 27, 3, 20);
          }
        },
      });
    }

    function stool(cx, cy, id) {
      solid(cx - 6, cy - 4, 12, 4);
      seat(id, cx, cy - 1, 'up');
      objects.push({
        sortY: cy,
        draw(g) {
          g.fillStyle = 'rgba(0,0,0,0.25)'; ellipse(g, cx, cy, 7, 2.5); g.fill();
          g.strokeStyle = '#3e2615'; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx - 3, cy - 11); g.moveTo(cx + 5, cy); g.lineTo(cx + 3, cy - 11); g.stroke();
          g.fillStyle = '#6b4426'; ellipse(g, cx, cy - 12, 7, 3.5); g.fill();
          g.fillStyle = '#8a5a33'; ellipse(g, cx, cy - 12.6, 6, 2.6); g.fill();
        },
      });
    }

    function roundTable(cx, cy, n) {
      solid(cx - 21, cy - 18, 42, 18);
      const hasMug = [r() < 0.7, r() < 0.5];
      const seedC = r() * 10;
      objects.push({
        sortY: cy + 1,
        draw(g, t) {
          g.fillStyle = 'rgba(0,0,0,0.3)'; ellipse(g, cx, cy + 1, 20, 6); g.fill();
          g.fillStyle = '#3e2615'; g.fillRect(cx - 3, cy - 10, 6, 11);
          ellipse(g, cx, cy, 9, 3); g.fill();
          g.fillStyle = '#4e2f19'; ellipse(g, cx, cy - 11, 24, 15); g.fill();
          g.fillStyle = '#7a4c2a'; ellipse(g, cx, cy - 14, 24, 14); g.fill();
          g.strokeStyle = 'rgba(255,210,160,0.12)'; g.lineWidth = 1; ellipse(g, cx, cy - 14, 17, 9); g.stroke();
          if (hasMug[0]) mug(g, cx - 13, cy - 19);
          if (hasMug[1]) mug(g, cx + 9, cy - 13);
          candle(g, cx + 1, cy - 14, t, seedC);
        },
      });
      light(cx + 1, cy - 24, 120, 0.7, [255, 170, 80]);
      interact('Mesa', 'Una mesa con sillas libres.\nAquí podrán sentarse tus agentes a charlar contigo.', cx, cy - 6, 44);
      chair(cx - 35, cy - 4, 'right', `mesa${n}-izq`);
      chair(cx + 35, cy - 4, 'left', `mesa${n}-der`);
      chair(cx, cy - 32, 'down', `mesa${n}-arriba`);
      chair(cx, cy + 22, 'up', `mesa${n}-abajo`);
    }

    function longTable(x0, x1, y0) {
      solid(x0, y0, x1 - x0, T - 4);
      const items = [];
      for (let x = x0 + 18; x < x1 - 14; x += 26 + Math.floor(r() * 20)) items.push([x, r() * 6]);
      objects.push({
        sortY: y0 + T - 2,
        draw(g, t) {
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x0 + 3, y0 + T - 4, x1 - x0, 5);
          g.fillStyle = '#3e2615'; g.fillRect(x0 + 6, y0 + 12, 5, T - 14); g.fillRect(x1 - 11, y0 + 12, 5, T - 14);
          g.fillStyle = '#4e2f19'; g.fillRect(x0, y0 + 8, x1 - x0, 7);
          g.fillStyle = '#7a4c2a'; g.fillRect(x0, y0 - 10, x1 - x0, 19);
          g.fillStyle = 'rgba(0,0,0,0.18)';
          for (let y = y0 - 4; y < y0 + 8; y += 6) g.fillRect(x0, y, x1 - x0, 1);
          g.fillStyle = '#a8703f'; g.fillRect(x0, y0 - 10, x1 - x0, 1.5);
          items.forEach(([x, s], i) => (i % 3 === 1 ? candle(g, x, y0 + 2, t, s) : mug(g, x, y0 - 4)));
        },
      });
      items.forEach(([x], i) => { if (i % 3 === 1) light(x, y0 - 8, 115, 0.65, [255, 170, 80]); });
      interact('Mesa larga', 'La mesa grande para reuniones.\nPerfecta para juntar a todos tus agentes.', (x0 + x1) / 2, y0 + 8, 70);
      function bench(by, prefix, facing) {
        solid(x0 + 6, by - 5, x1 - x0 - 12, 6);
        objects.push({
          sortY: by + 1,
          draw(g) {
            g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0 + 8, by, x1 - x0 - 14, 3);
            g.fillStyle = '#3e2615'; g.fillRect(x0 + 10, by - 6, 3, 7); g.fillRect(x1 - 13, by - 6, 3, 7);
            g.fillStyle = '#6b4426'; g.fillRect(x0 + 6, by - 12, x1 - x0 - 12, 7);
            g.fillStyle = '#8a5a33'; g.fillRect(x0 + 6, by - 12, x1 - x0 - 12, 2);
          },
        });
        for (let i = 0, x = x0 + 24; x < x1 - 16; x += 36, i++) seat(`${prefix}-${i}`, x, by - 2, facing);
      }
      bench(y0 - 18, 'banco-arriba', 'down');
      bench(y0 + T + 18, 'banco-abajo', 'up');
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
      solid(cx - 8, cy - 6, 16, 6);
      const leaves = Array.from({ length: 7 }, (_, i) => [((i / 7) * Math.PI * 2) + r() * 0.5, 7 + r() * 5, 0.75 + r() * 0.25]);
      objects.push({
        sortY: cy,
        draw(g) {
          g.fillStyle = 'rgba(0,0,0,0.3)'; ellipse(g, cx, cy, 10, 3); g.fill();
          g.fillStyle = '#8a4b2e';
          g.beginPath(); g.moveTo(cx - 8, cy - 12); g.lineTo(cx + 8, cy - 12); g.lineTo(cx + 6, cy); g.lineTo(cx - 6, cy); g.closePath(); g.fill();
          g.fillStyle = '#a65d39'; g.fillRect(cx - 9, cy - 14, 18, 3);
          for (const [a, len, l] of leaves) {
            g.fillStyle = `rgba(${Math.round(60 * l)}, ${Math.round(130 * l)}, ${Math.round(60 * l)}, 1)`;
            g.beginPath();
            g.ellipse(cx + Math.cos(a) * len * 0.6, cy - 20 + Math.sin(a) * len * 0.5, 5, 3, a, 0, Math.PI * 2);
            g.fill();
          }
        },
      });
    }
    plant(30.3 * T, 2.9 * T);
    plant(30.3 * T, 20.4 * T);
    plant(19.3 * T, 2.9 * T);

    // --- Lámparas colgantes sobre la barra ---
    for (const lx of [5 * T, 9 * T]) {
      const ly = 4.3 * T;
      overhead.push({
        draw(g, t) {
          const sway = Math.sin(t * 1.2 + lx) * 0.8;
          g.strokeStyle = 'rgba(20,20,20,0.9)'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(lx, ly - 46); g.lineTo(lx + sway, ly - 10); g.stroke();
          g.fillStyle = '#2a2a2a';
          g.beginPath(); g.moveTo(lx + sway - 9, ly - 2); g.lineTo(lx + sway - 4, ly - 11); g.lineTo(lx + sway + 4, ly - 11); g.lineTo(lx + sway + 9, ly - 2); g.closePath(); g.fill();
          g.fillStyle = '#ffd98a'; ellipse(g, lx + sway, ly - 1, 6, 2.2); g.fill();
        },
      });
      light(lx, ly + 10, 170, 0.75, [255, 190, 110]);
    }

    // Faroles de las paredes laterales
    for (const ly of [8 * T, 15 * T]) {
      light(T + 3, ly - 8, 150, 0.6, [255, 180, 90]);
      light(WW - T - 3, ly - 8, 150, 0.6, [255, 180, 90]);
    }
    // Luz de luna por las ventanas
    light(28 * T, 2.6 * T, 120, 0.3, [120, 150, 255], false);
    light(13.4 * T, 2.6 * T, 100, 0.25, [120, 150, 255], false);

    // Decoración de pared interactuable
    interact('Tablón de misiones', 'Está vacío por ahora.\nEn el futuro, tus agentes colgarán aquí tareas y recordatorios.', 17.5 * T, 2.7 * T, 50);
    interact('Ventana', 'Es de noche. La luna ilumina la calle.\n"der Mond" = la luna.', 28 * T, 2.7 * T, 40);
    interact('Puerta', 'Una puerta pesada con herrajes.\nPróximamente: conducirá a las mazmorras para aprender alemán.', 16 * T, 20.3 * T, 52);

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
      spawn: { x: 16 * T, y: 18.6 * T },
    };
  }

  G.World = { create };
})();
