// Sala: La Taberna (32x22 casillas). La puerta de abajo lleva al pasillo; la de la derecha, a las afueras.
(function () {
  const K = G.RoomKit;
  const { T, C, BOTTLES, OL, SH, rect, ell, rng, pick, bottle, mug, candle, flame } = K;
  const MW = 32, MH = 22;
  const WW = MW * T, WH = MH * T;
  const DOOR_X = 15 * T, DOOR_Y = WH - T; // puerta hacia el pasillo
  // Puerta de la pared derecha hacia las afueras (casillas de pared 31,11 y 31,12)
  const OUT_TY = 11, OUT_Y0 = OUT_TY * T, OUT_Y1 = (OUT_TY + 2) * T, OUT_CY = (OUT_Y0 + OUT_Y1) / 2;

  // Puerta en la pared derecha (vista desde arriba: la hoja se pliega hacia arriba). open = 0..1
  function rightDoor(g, open, t) {
    const x0 = WW - T - 3, y0 = OUT_Y0, y1 = OUT_Y1;
    rect(g, x0, y0 - 3, T + 3, y1 - y0 + 6, OL);
    rect(g, x0 + 1, y0 - 2, T + 2, 3, C.lintel);
    rect(g, x0 + 1, y0 - 2, T + 2, 1, '#8d867f');
    rect(g, x0 + 1, y1 - 1, T + 2, 3, C.lintel);
    rect(g, x0 + 1, y1 + 1, T + 2, 1, '#5a544f');
    const dx = WW - T, dw = T - 1, dy = y0 + 2, dh = y1 - 2 - dy;
    if (open > 0) {
      // fuera: noche azul y copos cayendo
      rect(g, dx, dy, dw, dh, '#16243f');
      rect(g, dx, dy + dh - 5, dw, 5, '#c9d6e4');
      for (let k = 0; k < 6; k++) {
        const fy = dy + ((k * 7 + t * 14) % (dh - 4)), fx = dx + 2 + ((k * 5) % (dw - 3));
        rect(g, Math.round(fx), Math.round(fy), 1, 1, '#eef4ff');
      }
      rect(g, dx, dy + 1, 5, dh - 2, 'rgba(150,180,255,0.15)');
      const leaf = Math.round(3 + (1 - open) * (dh - 3));
      rect(g, dx, dy, dw, leaf, C.woodDark);
      rect(g, dx, dy + leaf, dw, 1, OL);
      return;
    }
    rect(g, dx, dy, dw, dh, C.wood);
    for (let y = dy + 3; y < dy + dh; y += 4) rect(g, dx, y, dw, 1, C.woodDark);
    rect(g, dx, dy, 1, dh, C.woodHi);                 // canto que mira a la sala
    rect(g, dx + 4, dy, 1, dh, C.iron);
    rect(g, dx + dw - 3, dy, 1, dh, C.iron);
    // copo de nieve pintado en la puerta
    const sx = dx + 8, sy = dy + 8;
    rect(g, sx - 2, sy, 5, 1, '#dfe9f2'); rect(g, sx, sy - 2, 1, 5, '#dfe9f2');
    rect(g, sx - 1, sy - 1, 1, 1, '#dfe9f2'); rect(g, sx + 1, sy + 1, 1, 1, '#dfe9f2'); rect(g, sx + 1, sy - 1, 1, 1, '#dfe9f2'); rect(g, sx - 1, sy + 1, 1, 1, '#dfe9f2');
    rect(g, dx + 2, dy + dh - 9, 2, 2, C.gold);       // pomo
  }

  // Puerta de la pared izquierda hacia el bosque quemado (la misma, en espejo). open = 0..1
  function leftDoor(g, open, t) {
    const x0 = 0, y0 = OUT_Y0, y1 = OUT_Y1;
    rect(g, x0, y0 - 3, T + 3, y1 - y0 + 6, OL);
    rect(g, x0, y0 - 2, T + 2, 3, C.lintel);
    rect(g, x0, y0 - 2, T + 2, 1, '#8d867f');
    rect(g, x0, y1 - 1, T + 2, 3, C.lintel);
    rect(g, x0, y1 + 1, T + 2, 1, '#5a544f');
    const dx = 1, dw = T - 1, dy = y0 + 2, dh = y1 - 2 - dy;
    if (open > 0) {
      // fuera: cielo de humo anaranjado, ceniza y alguna chispa
      rect(g, dx, dy, dw, dh, '#5a3020');
      rect(g, dx, dy + Math.round(dh * 0.5), dw, Math.round(dh * 0.5), '#8a4a26');
      rect(g, dx, dy + dh - 5, dw, 5, '#433c37');
      for (let k = 0; k < 4; k++) {
        const fy = dy + dh - 6 - ((k * 7 + t * 10) % (dh - 6)), fx = dx + 2 + ((k * 5) % (dw - 3));
        rect(g, Math.round(fx), Math.round(fy), 1, 1, k % 2 ? '#ff8a3a' : '#9a948c');
      }
      rect(g, dx + dw - 5, dy + 1, 5, dh - 2, 'rgba(255,140,60,0.15)');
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
    // hoja chamuscada pintada en la puerta
    const sx = dx + 7, sy = dy + 8;
    rect(g, sx - 1, sy - 2, 3, 5, '#c86a2a'); rect(g, sx - 2, sy - 1, 5, 3, '#c86a2a'); rect(g, sx, sy - 2, 1, 6, '#2a1a10');
    rect(g, dx + dw - 4, dy + dh - 9, 2, 2, C.gold);  // pomo
  }

  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(1337);

    // Suelo de tablones (filas de 8 px)
    const fx0 = T, fx1 = WW - T;
    for (let y = 2 * T; y < WH - T; y += 8) {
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
      for (let d = 0; d <= 3; d++) { rect(g, cx - (3 - d), cy - d, (3 - d) * 2 + 1, 1, C.gold); rect(g, cx - (3 - d), cy + d, (3 - d) * 2 + 1, 1, C.gold); }
    }
    for (let x = rx0 + 1; x < rx0 + rw - 1; x += 2) { rect(g, x, ry0 - 1, 1, 1, C.rugFringe); rect(g, x, ry0 + rh, 1, 1, C.rugFringe); }

    // Felpudo junto a la puerta
    rect(g, DOOR_X + 2, DOOR_Y - 9, 2 * T - 4, 8, '#5a4632');
    for (let x = DOOR_X + 4; x < DOOR_X + 2 * T - 4; x += 3) rect(g, x, DOOR_Y - 8, 1, 6, '#3e2f22');

    // Pared del fondo
    rect(g, 0, 0, WW, 2 * T, C.wallFace);
    for (let x = 0; x < WW; x += 16) { rect(g, x, 4, 1, 2 * T - 4, C.wallPanel); rect(g, x + 1, 4, 1, 2 * T - 4, C.wallPanelHi); }
    rect(g, 0, 0, WW, 4, C.wallBeam);
    rect(g, 0, 3, WW, 1, C.wallBeamHi);
    rect(g, 0, 21, WW, 1, C.wallPanelHi); rect(g, 0, 22, WW, 1, C.wallPanel);
    rect(g, 0, 2 * T - 3, WW, 3, C.wallDark);
    rect(g, 0, 2 * T, WW, 2, 'rgba(0,0,0,0.35)');
    rect(g, 0, 2 * T + 2, WW, 1, 'rgba(0,0,0,0.18)');

    // Estanterías de licores en la pared, detrás de la barra
    const lx0 = 2 * T + 1, lx1 = 10 * T - 1;
    rect(g, lx0 - 1, 4, lx1 - lx0 + 2, 23, OL);
    rect(g, lx0, 5, lx1 - lx0, 21, C.wallDark);
    for (const sy of [13, 22]) {
      let x = lx0 + 2;
      while (x < lx1 - 4) {
        bottle(g, x, sy, 5 + Math.floor(r() * 3), pick(r, BOTTLES));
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
    rect(g, T - 2, 2 * T, 2, WH - 3 * T + 2, C.wallEdge);
    rect(g, WW - T, 2 * T, 2, WH - 3 * T + 2, C.wallEdge);
    rect(g, T, WH - T, WW - 2 * T, 2, C.wallEdge);
    rect(g, T, 2 * T, 2, WH - 3 * T, 'rgba(0,0,0,0.3)');
    rect(g, WW - T - 2, 2 * T, 2, WH - 3 * T, 'rgba(0,0,0,0.3)');

    return c;
  }

  G.Rooms.taberna = function () {
    const room = K.makeRoom('taberna', 'La Taberna', MW, MH);
    const r = rng(99);
    room.staticCanvas = buildStatic();
    room.spawns = {
      inicio: { x: 16 * T, y: Math.round(18.6 * T), dir: 'down' },
      desdePasillo: { x: 16 * T, y: 20 * T, dir: 'up' },
    };

    // --- Puerta al pasillo: se abre al acercarse y se cruza caminando ---
    room.open(15, MH - 1); room.open(16, MH - 1);
    room.exit(DOOR_X, DOOR_Y + 5, 2 * T, T - 5, 'pasillo', 'desdeTaberna');
    let doorOpen = 0;
    room.under.push({
      draw(g, t, player, dt) {
        const near = Math.abs(player.x - (DOOR_X + T)) < 22 && player.y > DOOR_Y - 26;
        doorOpen = Math.max(0, Math.min(1, doorOpen + (near ? 1 : -1) * dt * 6));
        K.bottomDoor(g, DOOR_X, DOOR_Y, doorOpen, false);
      },
    });
    room.interact('Puerta al pasillo', '', DOOR_X + T, DOOR_Y - 6, 22, 'pasillo:desdeTaberna');

    // --- Puerta a las afueras (pared derecha): al abrirse se ve la noche nevada ---
    room.spawns.desdeAfueras = { x: WW - T - 14, y: OUT_CY + 4, dir: 'left' };
    room.open(MW - 1, OUT_TY); room.open(MW - 1, OUT_TY + 1);
    room.solid(WW - T, OUT_Y0, T, 3);
    room.solid(WW - T, OUT_Y1 - 3, T, 3);
    room.exit(WW - T + 6, OUT_Y0 + 3, T - 6, 2 * T - 6, 'afueras', 'desdeTaberna');
    let outOpen = 0;
    room.under.push({
      draw(g, t, player, dt) {
        const near = Math.abs(player.y - OUT_CY) < 22 && player.x > WW - T - 28;
        outOpen = Math.max(0, Math.min(1, outOpen + (near ? 1 : -1) * dt * 6));
        rightDoor(g, outOpen, t);
      },
    });
    room.interact('Puerta a las afueras', '', WW - T - 6, OUT_CY, 22, 'afueras:desdeTaberna');
    room.light(WW - T - 4, OUT_CY, 46, 0.4, [150, 180, 255], false);

    // --- Puerta al bosque quemado (pared izquierda, enfrente de la de las afueras) ---
    room.spawns.desdeQuemado = { x: T + 14, y: OUT_CY + 4, dir: 'right' };
    room.open(0, OUT_TY); room.open(0, OUT_TY + 1);
    room.solid(0, OUT_Y0, T, 3);
    room.solid(0, OUT_Y1 - 3, T, 3);
    room.exit(0, OUT_Y0 + 3, T - 6, 2 * T - 6, 'quemado', 'desdeTaberna');
    let ashOpen = 0;
    room.under.push({
      draw(g, t, player, dt) {
        const near = Math.abs(player.y - OUT_CY) < 22 && player.x < T + 28;
        ashOpen = Math.max(0, Math.min(1, ashOpen + (near ? 1 : -1) * dt * 6));
        leftDoor(g, ashOpen, t);
      },
    });
    room.interact('Puerta al bosque quemado', '', T + 6, OUT_CY, 22, 'quemado:desdeTaberna');
    room.light(T + 4, OUT_CY, 46, 0.4, [255, 140, 70], false);

    // --- Barra (en L, con hueco a la izquierda para pasar detrás) ---
    {
      const x0 = 3 * T, x1 = 12 * T, y0 = 5 * T, w = x1 - x0;
      room.solid(x0, y0, w, T);
      const mugs = [4.3, 7.0, 9.6, 10.4].map((m) => Math.round(m * T));
      room.objects.push({
        sortY: y0 + T + 1, m3d: { kind: 'bar', x0, x1, z0: y0, z1: y0 + T, mugs, x: (x0 + x1) / 2, z: y0 + 8, blob: 0 },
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
      const vx = 11 * T, vy0 = 2 * T, vy1 = 5 * T;
      room.solid(vx, vy0, T, vy1 - vy0);
      room.objects.push({
        sortY: vy1, m3d: { kind: 'bar', x0: vx, x1: vx + T, z0: vy0, z1: vy1, x: vx + 8, z: vy1 - 8, blob: 0 },
        draw(g) {
          rect(g, vx - 1, vy0 - 3, T + 1, vy1 - vy0 + 3, OL);
          rect(g, vx, vy0 - 3, T, vy1 - vy0 + 3, C.woodTop);
          rect(g, vx, vy0 - 3, 1, vy1 - vy0 + 3, C.woodTopHi);
          for (let y = vy0 + 6; y < vy1; y += 12) rect(g, vx + 1, y, T - 1, 1, C.wood);
        },
      });
      room.interact('La barra', 'Aquí se sirven las bebidas.\nAlgún día uno de tus agentes atenderá desde el otro lado.', 7.5 * T, 6.4 * T, 30);
      room.seat('barra-tabernero', 6.5 * T, 4.3 * T, 'down');
      room.seat('barra-ayudante', 9.5 * T, 4.3 * T, 'down');
    }

    // --- Armario bajo con licores ---
    {
      const x0 = 2 * T, x1 = 10 * T, y0 = 2 * T, w = x1 - x0;
      room.solid(x0, y0, w, 7);
      const tops = [];
      for (let x = x0 + 4; x < x1 - 4; x += 5 + Math.floor(r() * 6)) tops.push([x, pick(r, BOTTLES), 5 + Math.floor(r() * 3)]);
      room.objects.push({
        sortY: y0 + 8, m3d: { kind: 'cabinet', x0, x1, z0: y0 - 1, z1: y0 + 7, bottles: tops, x: (x0 + x1) / 2, z: y0 + 3, blob: 0 },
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
      room.interact('Estantería de licores',
        'Botellas de todos los colores. Las etiquetas están en alemán:\n· das Bier (la cerveza)\n· der Wein (el vino)\n· der Schnaps (el aguardiente)\n· der Kräuterlikör (el licor de hierbas)',
        6 * T, 3.4 * T, 32);
    }

    // --- Barriles y cajas ---
    function barrel(cx, cy) {
      cx = Math.round(cx); cy = Math.round(cy);
      room.solid(cx - 6, cy - 4, 12, 5);
      room.objects.push({
        sortY: cy + 1, m3d: { kind: 'barrel', x: cx, z: cy - 2, blob: 7 },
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
    room.interact('Barriles', 'Barriles de cerveza recién llegados.\n"Prost!" significa "¡salud!" en alemán.', 14 * T, 3.3 * T, 22);

    function crate(cx, cy) {
      cx = Math.round(cx); cy = Math.round(cy);
      room.solid(cx - 6, cy - 4, 12, 5);
      room.objects.push({
        sortY: cy + 1, m3d: { kind: 'crate', x: cx, z: cy - 3, ry: (cx % 7) * 0.08, blob: 8 },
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
    crate(29.6 * T, 17.6 * T);

    // --- Chimenea ---
    {
      const x0 = 21.5 * T, x1 = 25.5 * T, y = 2 * T, cx = (x0 + x1) / 2;
      const rs = rng(7), stones = [];
      for (let sy = 0, row = 0; sy < y + 4; sy += 4, row++) {
        let sx = x0 + 3 + (row % 2) * 3;
        while (sx < x1 - 3) {
          const w = 5 + Math.floor(rs() * 4);
          stones.push([sx, sy, Math.min(w, x1 - 3 - sx), 3, pick(rs, C.stone)]);
          sx += w + 1;
        }
      }
      room.solid(x0, y, x1 - x0, 9);
      const ox0 = x0 + 11, ox1 = x1 - 11, oy0 = y - 12, oy1 = y + 5;
      room.objects.push({
        sortY: y + 10, m3d: { kind: 'fireplace', x0, x1, z: y, x: cx, z0: y, blob: 0 },
        draw(g, t) {
          rect(g, x0 + 1, 0, x1 - x0 - 2, y + 6, OL);
          rect(g, x0 + 2, 0, x1 - x0 - 4, y + 6, C.mortar);
          for (const s of stones) rect(g, s[0], s[1], s[2], s[3], s[4]);
          rect(g, ox0 - 1, oy0 + 2, ox1 - ox0 + 2, oy1 - oy0 - 2, OL);
          rect(g, ox0 + 2, oy0, ox1 - ox0 - 4, 1, OL);
          rect(g, ox0, oy0 + 1, ox1 - ox0, 1, OL);
          rect(g, ox0, oy0 + 3, ox1 - ox0, oy1 - oy0 - 3, '#120a08');
          rect(g, ox0 + 2, oy0 + 1, ox1 - ox0 - 4, 2, '#120a08');
          rect(g, ox0 + 2, oy1 - 8, ox1 - ox0 - 4, 8, 'rgba(220,120,60,0.18)');
          rect(g, ox0 + 5, oy1 - 5, ox1 - ox0 - 10, 5, 'rgba(230,150,80,0.18)');
          rect(g, cx - 13, oy1 - 3, 26, 2, '#3b2214');
          rect(g, cx - 10, oy1 - 4, 8, 1, '#5a3420');
          rect(g, cx + 3, oy1 - 4, 8, 1, '#5a3420');
          const f = Math.floor(t * 10);
          for (let i = 0; i < 6; i++) {
            const fx = Math.round(ox0 + 5 + i * ((ox1 - ox0 - 10) / 5));
            const h = 9 + Math.round(Math.sin(f * 1.3 + i * 1.9) * 2.5 + Math.sin(f * 0.7 + i) * 1.5);
            flame(g, fx, oy1 - 4, h, i % 2 ? 3 : 2);
          }
          rect(g, x0 - 2, oy0 - 7, x1 - x0 + 4, 4, OL);
          rect(g, x0 - 1, oy0 - 6, x1 - x0 + 2, 2, C.woodDark);
          rect(g, x0 - 1, oy0 - 6, x1 - x0 + 2, 1, C.wood);
          candle(g, Math.round(x0 + 5), oy0 - 6, t, 1);
          candle(g, Math.round(x1 - 6), oy0 - 6, t, 2);
          rect(g, x0 - 1, oy1, x1 - x0 + 2, 5, OL);
          rect(g, x0, oy1, x1 - x0, 3, C.hearth);
          rect(g, x0, oy1 + 3, x1 - x0, 1, C.hearthDark);
        },
      });
      room.light(cx, y + 2, 150, 0.85, [255, 150, 70]);
      room.interact('Chimenea', 'El fuego crepita y calienta toda la taberna.\n"das Feuer" = el fuego.', cx, y + 17, 32);
      room.seat('chimenea-1', 22 * T, 5.3 * T, 'up');
      room.seat('chimenea-2', 25 * T, 5.3 * T, 'up');
    }

    // --- Sillas, taburetes, mesas ---
    function chair(cx, cy, facing, id) {
      cx = Math.round(cx); cy = Math.round(cy);
      room.solid(cx - 4, cy - 3, 8, 3);
      room.seat(id, cx, cy - 1, facing);
      room.objects.push({
        sortY: cy, m3d: { kind: 'chair', x: cx, z: cy - 1, facing, blob: 5 },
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
      room.solid(cx - 3, cy - 2, 6, 2);
      room.seat(id, cx, cy - 1, 'up');
      room.objects.push({
        sortY: cy, m3d: { kind: 'stool', x: cx, z: cy - 1, blob: 4 },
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
      room.solid(cx - 11, cy - 9, 22, 9);
      const hasMug = [r() < 0.7, r() < 0.5];
      const seedC = r() * 10;
      room.objects.push({
        sortY: cy + 1, m3d: { kind: 'roundTable', x: cx, z: cy - 4, mugs: hasMug, seed: seedC, blob: 13 },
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
      room.light(cx, cy - 13, 60, 0.7, [255, 170, 80]);
      room.interact('Mesa', 'Una mesa con sillas libres.\nAquí podrán sentarse tus agentes a charlar contigo.', cx, cy - 3, 22);
      chair(cx - 18, cy - 2, 'right', `mesa${n}-izq`);
      chair(cx + 18, cy - 2, 'left', `mesa${n}-der`);
      chair(cx, cy - 15, 'down', `mesa${n}-arriba`);
      chair(cx, cy + 12, 'up', `mesa${n}-abajo`);
    }

    function longTable(x0, x1, y0) {
      const w = x1 - x0;
      room.solid(x0, y0 - 2, w, T - 2);
      const items = [];
      for (let x = x0 + 9; x < x1 - 7; x += 13 + Math.floor(r() * 10)) items.push([x, r() * 6]);
      room.objects.push({
        sortY: y0 + T - 3, m3d: { kind: 'longTable', x0, x1, z: y0 + 4, items: items.map(([ix], i) => [ix, i % 3 === 1 ? 'candle' : 'mug']), x: (x0 + x1) / 2, blob: 0 },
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
      items.forEach(([x], i) => { if (i % 3 === 1) room.light(x, y0 - 4, 58, 0.65, [255, 170, 80]); });
      room.interact('Mesa larga', 'La mesa grande para reuniones.\nPerfecta para juntar a todos tus agentes.', (x0 + x1) / 2, y0 + 4, 36);
      function bench(by, prefix, facing) {
        room.solid(x0 + 3, by - 3, w - 6, 3);
        room.objects.push({
          sortY: by + 1, m3d: { kind: 'bench', x0: x0 + 3, x1: x1 - 3, z: by - 2, x: (x0 + x1) / 2, blob: 0 },
          draw(g) {
            rect(g, x0 + 4, by, w - 7, 1, SH);
            rect(g, x0 + 5, by - 2, 1, 2, C.woodDeep); rect(g, x1 - 6, by - 2, 1, 2, C.woodDeep);
            rect(g, x0 + 3, by - 7, w - 6, 5, OL);
            rect(g, x0 + 4, by - 6, w - 8, 2, C.woodHi);
            rect(g, x0 + 4, by - 4, w - 8, 1, C.wood);
          },
        });
        for (let i = 0, x = x0 + 12; x < x1 - 8; x += 18, i++) room.seat(`${prefix}-${i}`, x, by - 1, facing);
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

    K.plant(room, 30.3 * T, 2.9 * T, r);
    K.plant(room, 30.3 * T, 20.4 * T, r);
    K.plant(room, 19.3 * T, 2.9 * T, r);

    // --- Lámparas colgantes sobre la barra ---
    for (const lx of [5 * T, 9 * T]) {
      const ly = Math.round(4.3 * T);
      room.overhead.push({
        draw(g) {
          rect(g, lx, ly - 22, 1, 17, '#151515');
          rect(g, lx - 2, ly - 6, 5, 1, C.iron);
          rect(g, lx - 3, ly - 5, 7, 1, C.iron);
          rect(g, lx - 4, ly - 4, 9, 1, C.iron);
          rect(g, lx - 2, ly - 3, 5, 1, '#ffd98a');
        },
      });
      room.light(lx, ly + 4, 85, 0.75, [255, 190, 110]);
    }

    for (const ly of [8 * T, 15 * T]) {
      room.light(T + 3, ly - 5, 75, 0.6, [255, 180, 90]);
      room.light(WW - T - 4, ly - 5, 75, 0.6, [255, 180, 90]);
    }
    // Faroles de las paredes laterales (en 3D son modelos: aquí solo se pintan en la vista 2D)
    room.under.push({
      draw(g) {
        if (G.World3D && G.World3D.isActive()) return;
        for (const ly of [8 * T, 15 * T]) {
          for (const left of [true, false]) {
            const lx = left ? T + 1 : WW - T - 6;
            rect(g, left ? T - 2 : WW - T, ly - 8, 3, 1, C.iron);
            rect(g, lx, ly - 9, 5, 8, OL);
            rect(g, lx + 1, ly - 8, 3, 6, C.glass);
            rect(g, lx + 2, ly - 7, 1, 3, '#fff3b0');
          }
        }
      },
    });
    room.light(28 * T, 2.6 * T, 60, 0.3, [120, 150, 255], false);
    room.light(13.6 * T, 2.6 * T, 50, 0.25, [120, 150, 255], false);

    // --- Tabla de clasificación: pizarra de pie junto a la entrada ---
    {
      const bx = Math.round(18.6 * T), by = Math.round(18.4 * T); // pies del caballete
      room.solid(bx - 13, by - 3, 26, 3);
      room.objects.push({
        sortY: by, m3d: { kind: 'board', x: bx, z: by - 3, blob: 12 },
        draw(g, t) {
          ell(g, bx, by, 14, 2, SH);
          // Patas del caballete
          rect(g, bx - 12, by - 12, 3, 12, OL); rect(g, bx - 11, by - 11, 1, 11, C.woodDark);
          rect(g, bx + 9, by - 12, 3, 12, OL); rect(g, bx + 10, by - 11, 1, 11, C.woodDark);
          // Marco y pizarra
          const x0 = bx - 14, y0 = by - 34, w = 28, h = 23;
          rect(g, x0 - 1, y0 - 1, w + 2, h + 2, OL);
          rect(g, x0, y0, w, h, C.wood);
          rect(g, x0, y0, w, 1, C.woodHi);
          rect(g, x0 + 2, y0 + 2, w - 4, h - 4, '#1f3a2c');
          rect(g, x0 + 2, y0 + 2, w - 4, 1, '#2c4e3c');
          // Filas escritas con tiza: puesto + línea
          const rows = [['#f0d060', 18], ['#cfd6d8', 15], ['#d89a5a', 12], ['#cfd6d8', 10], ['#cfd6d8', 13]];
          rows.forEach(([col, len], i) => {
            const ry = y0 + 5 + i * 3;
            rect(g, x0 + 4, ry, 1, 1, col);
            rect(g, x0 + 7, ry, len - 4, 1, 'rgba(230,236,232,0.75)');
          });
          // Trofeo dorado encima
          const tx = bx, ty = y0 - 2;
          rect(g, tx - 4, ty - 7, 9, 5, OL);
          rect(g, tx - 3, ty - 6, 7, 3, C.gold);
          rect(g, tx - 3, ty - 6, 7, 1, C.goldHi);
          rect(g, tx - 5, ty - 6, 1, 2, C.gold); rect(g, tx + 5, ty - 6, 1, 2, C.gold);
          rect(g, tx - 1, ty - 3, 3, 2, OL); rect(g, tx, ty - 3, 1, 2, C.gold);
          rect(g, tx - 3, ty - 1, 7, 2, OL); rect(g, tx - 2, ty - 1, 5, 1, C.goldHi);
          // Destello del trofeo
          if (Math.floor(t * 1.5) % 4 === 0) rect(g, tx - 2, ty - 6, 1, 1, '#ffffff');
        },
      });
      room.light(bx, by - 30, 46, 0.45, [255, 210, 120]);
      room.interact('Tabla de clasificación', '', bx, by - 4, 24, () => G.Leaderboard.open());
    }

    // --- Clientes y personal (NPC): figuras 3D de src/models-npc.js. Al hablarles (E) dicen una frase
    // en alemán (nivel B1, con la traducción); cada vez que les hablas dicen la siguiente ---
    {
      const seatOf = (id) => G.Agents.seats.find((s) => s.id === id && s.room === 'taberna');
      const npc = (who, name, lines, m3d, opt = {}) => {
        let i = 0;
        const it = {
          name, desc: '', x: opt.ix ?? m3d.x, y: opt.iy ?? m3d.z, r: opt.r || 20,
          action: (api) => { api.openDialog(name, lines[i % lines.length]); i++; },
        };
        room.interactables.push(it);
        if (opt.solid) room.solid(m3d.x - 4, m3d.z - 2, 8, 4);
        room.objects.push({ sortY: m3d.z, m3d: Object.assign({ kind: 'npc', who, blob: 0, it }, m3d), draw() {} });
      };
      const at = (id, extra) => { const s = seatOf(id); return Object.assign({ x: s.x, z: s.y, facing: s.dir }, extra); };

      npc('wirt', 'Bruno, el tabernero', [
        'Guten Abend! Was darf es sein? Heute habe ich ein frisches Dunkelbier, falls du Lust hast.\n(¡Buenas noches! ¿Qué va a ser? Hoy tengo cerveza negra fresca, si te apetece.)',
        'Seitdem es so kalt geworden ist, kommen jeden Abend mehr Gäste. Das freut mich natürlich.\n(Desde que hace tanto frío, cada noche vienen más clientes. Eso me alegra, claro.)',
        'Wenn du etwas über die Gegend wissen willst, frag am besten den alten Otto am Kamin.\n(Si quieres saber algo de la zona, lo mejor es preguntarle al viejo Otto junto a la chimenea.)',
      ], { x: 6.5 * T, z: Math.round(4.3 * T) }, { ix: 6.5 * T, iy: 6 * T, solid: true });

      npc('kellnerin', 'Greta, la camarera', [
        'Vorsicht, heiß! … Ach, entschuldige, ich habe dich gar nicht gesehen.\n(¡Cuidado, que quema! … Ay, perdona, no te había visto.)',
        'Ich arbeite hier, seit ich sechzehn bin. Am liebsten mag ich die Abende, an denen Fritz spielt.\n(Trabajo aquí desde los dieciséis. Lo que más me gusta son las noches en que toca Fritz.)',
        'Falls du Hunger hast: Die Suppe von heute ist mit Kartoffeln und Speck. Die kann ich dir empfehlen.\n(Por si tienes hambre: la sopa de hoy es de patata y tocino. Te la recomiendo.)',
      ], { path: [[15 * T, 7.2 * T], [28.5 * T, 7.2 * T], [28.5 * T, 12.6 * T], [15 * T, 12.6 * T]].map(([x, z]) => [Math.round(x), Math.round(z)]), x: 15 * T, z: Math.round(7.2 * T) });

      const mesa1 = { x: Math.round(5.5 * T), z: 11 * T - 4 };
      npc('karten', 'Jörg', [
        'Pst! Stör mich jetzt nicht, ich habe gerade richtig gute Karten.\n(¡Chist! No me molestes ahora, tengo muy buenas cartas.)',
        'Paul behauptet, er hätte noch nie verloren. Das glaube ich ihm kein Wort.\n(Paul dice que nunca ha perdido. No me creo ni una palabra.)',
        'Wer verliert, muss die nächste Runde bezahlen. So sind die Regeln.\n(El que pierde paga la siguiente ronda. Así son las reglas.)',
      ], at('mesa1-izq', { v: 0, table: mesa1 }));
      npc('karten', 'Paul', [
        'Wenn ich diese Runde gewinne, lade ich alle auf ein Bier ein. Na ja, vielleicht.\n(Si gano esta ronda, invito a todos a una cerveza. Bueno, quizás.)',
        'Hast du Lust mitzuspielen? Du müsstest aber vorher die Regeln lernen.\n(¿Te apetece jugar? Aunque antes tendrías que aprender las reglas.)',
        'Jörg schaut immer so ernst, wenn er schlechte Karten hat. Haha!\n(Jörg siempre pone cara seria cuando tiene malas cartas. ¡Jaja!)',
      ], at('mesa1-der', { v: 1 }));

      npc('barde', 'Fritz, el bardo', [
        'Hörst du die Melodie? Ich habe sie letzten Winter in den Bergen geschrieben.\n(¿Oyes la melodía? La compuse el invierno pasado en las montañas.)',
        'Früher bin ich durch das ganze Land gereist, aber hier gefällt es mir am besten.\n(Antes viajaba por todo el país, pero aquí es donde más me gusta.)',
        'Sag mir ein deutsches Wort, und ich mache daraus ein Lied!\n(¡Dime una palabra en alemán y la convierto en una canción!)',
      ], { x: Math.round(28.3 * T), z: Math.round(4.9 * T), ry: -0.45 }, { solid: true });

      {
        const s = seatOf('chimenea-1');
        room.solid(s.x - 6, s.y - 6, 12, 10);
        npc('opa', 'Opa Otto', [
          'Setz dich ruhig zu mir. Als ich so jung war wie du, gab es hier noch Wölfe im Wald.\n(Siéntate conmigo, tranquilo. Cuando yo era tan joven como tú, aquí todavía había lobos en el bosque.)',
          'Man erzählt sich, dass unter dem Meer eine versunkene Stadt liegt. Ich habe sie nie gesehen, aber ich glaube daran.\n(Se cuenta que bajo el mar hay una ciudad hundida. Nunca la he visto, pero creo en ella.)',
          'Hinter der linken Tür hat es vor ein paar Wochen gebrannt. Seitdem steht dort ein seltsamer fliegender Apparat.\n(Detrás de la puerta izquierda hubo un incendio hace unas semanas. Desde entonces hay allí un extraño aparato volador.)',
        ], { x: s.x, z: s.y, ry: 0.85 }, { iy: s.y + 4, r: 22 });
      }

      npc('ritter', 'Ritter Konrad', [
        'Ich bin seit drei Tagen unterwegs und brauche dringend eine Pause.\n(Llevo tres días de camino y necesito urgentemente un descanso.)',
        'Mein Helm ist ziemlich schwer, deshalb habe ich ihn auf die Theke gelegt. Bitte fass ihn nicht an.\n(Mi yelmo pesa bastante, por eso lo he dejado en la barra. Por favor, no lo toques.)',
        'Unten im Verlies sollen Monster wohnen. Wer mutig ist, kann dort trainieren.\n(Dicen que abajo, en la mazmorra, viven monstruos. Quien sea valiente puede entrenar allí.)',
      ], at('taburete-4', { helm: { x: Math.round(9.1 * T), z: 5 * T + 9 } }));

      npc('haendler', 'Kaufmann Friedrich', [
        'Drei, vier, fünf … Mist, jetzt habe ich mich verzählt!\n(Tres, cuatro, cinco… ¡Vaya, ahora me he equivocado al contar!)',
        'Ich verkaufe Gewürze aus dem Süden. Wenn das Wetter besser wird, fahre ich weiter an die Küste.\n(Vendo especias del sur. Cuando mejore el tiempo, seguiré viaje hacia la costa.)',
        'Ein guter Händler muss nicht nur rechnen, sondern auch zuhören können.\n(Un buen comerciante no solo tiene que saber contar, sino también escuchar.)',
      ], at('banco-abajo-2', { table: { x: 0, z: 15 * T + 5 } }));

      npc('reisende', 'Anja, la viajera', [
        'Ich suche den Weg zum Strand. Laut dieser Karte muss er hinter dem Winterwald liegen.\n(Busco el camino a la playa. Según este mapa, tiene que estar detrás del bosque nevado.)',
        'Ich reise allein, weil ich gern neue Leute kennenlerne. Und du, woher kommst du?\n(Viajo sola porque me gusta conocer gente nueva. ¿Y tú, de dónde vienes?)',
        'Wenn ich genug Geld gespart habe, möchte ich mir ein kleines Boot kaufen.\n(Cuando haya ahorrado suficiente dinero, quiero comprarme un barquito.)',
      ], at('mesa5-izq'));
    }

    room.interact('Tablón de misiones', 'Está vacío por ahora.\nEn el futuro, tus agentes colgarán aquí tareas y recordatorios.', 17.5 * T, 2.7 * T, 26);
    room.interact('Ventana', 'Es de noche. La luna ilumina la calle.\n"der Mond" = la luna.', 28 * T, 2.7 * T, 20);

    // --- Modo 3D (src/world3d.js): la taberna entera en 3D con texturas pixel art ---
    // Las luces 3D salen de las mismas luces 2D de la sala (velas, chimenea, faroles, ventanas)
    const lights3d = room.lights.map((L) => {
      const col = (L.c[0] << 16) | (L.c[1] << 8) | L.c[2];
      if (L.c[2] > L.c[0]) return { x: L.x, z: L.y + 2, h: 30, color: col, intensity: 0.4, distance: L.r * 1.4 };   // luna / nieve
      if (L.r >= 150) return { x: L.x, z: L.y + 10, h: 9, color: 0xff8a3c, intensity: 1.9, distance: 230, glow: 34, flicker: 0.18 }; // chimenea
      return { x: L.x, z: L.y, h: 20, color: col, intensity: L.i * 1.35, distance: L.r * 1.5, flicker: 0.08 };
    });
    room.mode3d = true;
    room.w3d = {
      kind: 'indoor',
      yaw: 0,
      wallH: 46,
      sideStyle: 'wood',
      rightDoor: { y0: OUT_Y0, y1: OUT_Y1 },
      leftDoor: { y0: OUT_Y0, y1: OUT_Y1, style: 'ash' },
      models: [
        ...[5 * T, 9 * T].map((lx) => ({ kind: 'hangLamp', x: lx, z: Math.round(4.3 * T), blob: 0 })),
        ...[8 * T, 15 * T].flatMap((ly) => [{ kind: 'wallLamp', x: T, z: ly - 4, side: -1, blob: 0 }, { kind: 'wallLamp', x: WW - T, z: ly - 4, side: 1, blob: 0 }]),
      ],
      lights: lights3d,
    };

    return room;
  };
})();
