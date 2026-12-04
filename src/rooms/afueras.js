// Sala: Las afueras (34x22 casillas). Bosque nevado de noche junto a la taberna.
// A la izquierda, la fachada de la taberna con su puerta (vuelve dentro). Un camino de nieve pisada
// lleva entre faroles hasta una hoguera, un pozo y un poste que señala el bosque profundo.
// Nieva todo el tiempo y el jugador deja huellas en la nieve.
(function () {
  const K = G.RoomKit;
  const { T, C, OL, rect, ell, rng } = K;
  const MW = 34, MH = 22;
  const WW = MW * T, WH = MH * T;
  const FW = 3 * T;                                   // fachada de la taberna (franja izquierda)
  const DOOR_TY = 11, DY0 = DOOR_TY * T, DY1 = (DOOR_TY + 2) * T, DCY = (DY0 + DY1) / 2;

  // Paleta de la nieve de noche
  const SN = {
    base: [[205, 217, 230], [211, 223, 235], [199, 212, 226]],
    path: [[176, 192, 211], [171, 187, 207], [182, 197, 215]],
    edge: [159, 176, 198],
    hi: '#f2f7fc', sh: 'rgba(80,100,140,0.28)', drift: '#e4edf6', driftSh: '#b2c2d6',
  };

  // Caminos (polilíneas en píxeles): de la puerta al cruce, del cruce al norte (bosque) y a la hoguera
  const PATHS = [
    [[FW - 4, DCY], [10 * T, DCY + 2], [16 * T, 12.2 * T], [18 * T, 9 * T], [18.4 * T, 6 * T]],
    [[16 * T, 12.2 * T], [21 * T, 14.5 * T], [25 * T, 15.4 * T]],
    [[21 * T, 14.5 * T], [27 * T, 12.4 * T], [MW * T + 4, 11.5 * T]],     // hacia el este: la costa
  ];
  const EAST_Y = Math.round(11.5 * T);                                     // salida a la costa (borde derecho)
  const PATH_W = 15;

  // Elementos del escenario (x, y = base / pies)
  const CAMP = { x: 25 * T, y: Math.round(15.6 * T) };
  const SNOWMAN = { x: 13 * T, y: Math.round(15.4 * T) };
  const WELL = { x: 24 * T, y: 7 * T };
  const POND = { x: Math.round(7.5 * T), y: Math.round(17.8 * T), rx: Math.round(3.6 * T), ry: Math.round(1.5 * T) };
  const BENCH = { x: 9 * T, y: Math.round(9.6 * T) };
  const WOOD = { x: FW + 14, y: Math.round(6.5 * T) };
  const SIGNPOST = { x: 20 * T, y: 10 * T };
  // Puerta de la mazmorra con la cabeza del demonio, al final del camino del norte (pie de la puerta)
  const GATE = { x: Math.round(18.4 * T), y: 6 * T + 2 };
  const BRAZIERS = [{ x: GATE.x - 47, y: GATE.y + 4 }, { x: GATE.x + 47, y: GATE.y + 4 }];
  const LAMPS = [[7, 13.4], [13.5, 10.4], [16, 8.4], [21, 8.2], [21, 13], [28.5, 17.6], [31, 10.5]].map(([x, y]) => ({ x: Math.round(x * T), y: Math.round(y * T) }));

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
  function pathDist(x, y) {
    let d = Infinity;
    for (const P of PATHS) for (let i = 1; i < P.length; i++) d = Math.min(d, segDist(x, y, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]));
    return d;
  }

  // ---------------------------------------------------------------------------
  // Pino nevado (x, base = pie del tronco)
  // ---------------------------------------------------------------------------
  function pine(c, x, base, h, dark) {
    x = Math.round(x); base = Math.round(base);
    const tw = Math.max(5, Math.round(h * 0.4));
    ell(c, x + 3, base, Math.round(tw * 0.95), 2, SN.sh);
    rect(c, x - 2, base - 5, 4, 6, OL);
    rect(c, x - 1, base - 5, 2, 5, '#4a2e1a');
    const layers = h > 34 ? 4 : 3;
    const lh = Math.round((h - 4) / layers) + 5;
    for (let L = 0; L < layers; L++) {
      const ly = base - 5 - lh - Math.round(L * ((h - 5 - lh) / Math.max(1, layers - 1)));
      const maxHw = Math.max(2, Math.round(tw * (0.4 + 0.6 * (layers - L) / layers)));
      for (let rr = 0; rr < lh; rr++) {
        const hw = Math.max(1, Math.round(maxHw * (rr + 1) / lh));
        rect(c, x - hw - 1, ly + rr, hw * 2 + 3, 1, OL);
        rect(c, x - hw, ly + rr, hw * 2 + 1, 1, rr % 3 === 2 ? dark : '#28503d');
        if (rr < lh * 0.7) { rect(c, x - hw, ly + rr, 2, 1, '#e9f1f7'); rect(c, x + hw - 1, ly + rr, 1, 1, '#c3d3e2'); }
      }
      for (let px = x - maxHw; px <= x + maxHw; px += 2) rect(c, px, ly + lh - 1, 1, 1, '#dfe9f2');
      if (L === layers - 1) { rect(c, x - 1, ly, 3, 3, '#f4f8fb'); rect(c, x, ly - 1, 1, 1, OL); }
    }
  }

  // ---------------------------------------------------------------------------
  // Lienzo estático: suelo nevado, camino, fachada de la taberna, estanque
  // ---------------------------------------------------------------------------
  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(2024);

    // Suelo de nieve y camino de nieve pisada, en bloques de 2x2 píxeles
    const img = g.createImageData(WW, WH);
    const px = img.data;
    for (let y = 0; y < WH; y += 2) {
      for (let x = 0; x < WW; x += 2) {
        const n = hash(x >> 1, y >> 1);
        const wob = (hash(x >> 3, y >> 3) - 0.5) * 5;
        const d = pathDist(x, y) + wob;
        let col;
        if (d < PATH_W - 2) col = SN.path[Math.floor(n * 3)];
        else if (d < PATH_W) col = SN.edge;
        else {
          col = SN.base[Math.floor(n * 3)];
          // ondulaciones suaves de la nieve
          const wave = Math.sin(x * 0.045 + Math.sin(y * 0.06) * 2) * Math.sin(y * 0.05 + x * 0.01);
          if (wave > 0.75) col = [222, 232, 242];
          else if (wave < -0.8) col = [189, 203, 220];
        }
        for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) {
          const i = ((y + yy) * WW + x + xx) * 4;
          px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255;
        }
      }
    }
    g.putImageData(img, 0, 0);

    // Huellas viejas por el camino y brillos de la nieve
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(r() * WW), y = Math.floor(r() * WH);
      if (pathDist(x, y) < PATH_W - 4) rect(g, x, y, 2, 1, '#9cadc3');
    }
    for (let i = 0; i < 420; i++) {
      const x = Math.floor(r() * WW), y = Math.floor(r() * WH);
      if (pathDist(x, y) > PATH_W + 2) rect(g, x, y, 1, 1, r() < 0.7 ? SN.hi : '#ffffff');
    }
    // Montículos de nieve
    for (let i = 0; i < 26; i++) {
      const x = FW + 12 + Math.floor(r() * (WW - FW - 30)), y = 2 * T + 10 + Math.floor(r() * (WH - 3 * T - 10));
      if (pathDist(x, y) < PATH_W + 10) continue;
      const w = 5 + Math.floor(r() * 7);
      ell(g, x, y + 1, w, 2, SN.driftSh);
      ell(g, x, y - 1, w, 2, SN.drift);
      rect(g, x - Math.floor(w / 2), y - 2, Math.floor(w / 2), 1, '#ffffff');
    }
    // Huellas de un animal (un zorro pasó por aquí)
    for (let i = 0; i < 18; i++) {
      const x = 22 * T + i * 9, y = Math.round(19.5 * T - Math.sin(i * 0.5) * 6);
      rect(g, x, y + (i % 2 ? 2 : 0), 2, 2, '#a5b6cc');
    }
    // Piedras asomando en la nieve
    for (const [sx, sy, sw] of [[14 * T, 18 * T, 4], [29 * T, 9 * T, 5], [21 * T, 19 * T, 3], [5 * T, 8.6 * T, 3], [30 * T, 13 * T, 3]]) {
      ell(g, sx, sy, sw + 1, 2, OL);
      ell(g, sx, sy - 1, sw, 2, '#5b6070');
      ell(g, sx - 1, sy - 2, sw - 1, 1, '#eef4f9');
    }

    // Estanque helado
    {
      const { x, y, rx, ry } = POND;
      ell(g, x, y + 1, rx + 2, ry + 2, '#a9bad0');
      ell(g, x, y, rx + 1, ry + 1, OL);
      ell(g, x, y, rx, ry, '#7fa6c4');
      ell(g, x - 3, y - 2, rx - 6, ry - 4, '#9cc0db');
      ell(g, x - 10, y - 5, Math.round(rx * 0.35), 2, '#c4dcee');
      rect(g, x - 22, y - 7, 10, 1, '#e8f3fb'); rect(g, x + 8, y + 2, 6, 1, '#e8f3fb');
      // grietas
      const cracks = [[x - 6, y - 2, 1, 0], [x + 4, y + 3, -1, 1], [x + 18, y - 4, 1, 1]];
      for (const [cx, cy, sx, sy] of cracks) for (let k = 0; k < 9; k++) rect(g, cx + k * sx * 1.4 + (k % 3), cy + k * sy * 0.6 - (k % 2), 1, 1, '#5e86a6');
      // juncos en la orilla
      for (const [jx, jy] of [[x - rx + 4, y - 6], [x - rx + 7, y - 8], [x + rx - 6, y - 7], [x + rx - 2, y - 3]]) {
        rect(g, jx, jy - 8, 1, 8, '#6b5a3a'); rect(g, jx + 2, jy - 6, 1, 6, '#7a6a44');
        rect(g, jx, jy - 10, 1, 3, '#4a3826'); rect(g, jx, jy - 8, 1, 1, '#eef4f9');
      }
      // nieve en el borde
      for (let a = 3.6; a < 5.9; a += 0.18) rect(g, Math.round(x + Math.cos(a) * (rx + 1)), Math.round(y + Math.sin(a) * (ry + 1)) - 1, 2, 1, '#eef4f9');
    }

    // Luz cálida de las ventanas de la taberna sobre la nieve
    for (const wy of [4.5 * T, 16.5 * T]) {
      for (let k = 0; k < 4; k++) rect(g, FW, Math.round(wy - 10 + k), 18 + k * 6, 20 - k * 2, 'rgba(255,200,120,0.06)');
    }

    // Fachada de la taberna: tejado nevado (0..2T) y pared de madera (2T..3T)
    rect(g, 0, 0, 2 * T, WH, '#dfe8f2');
    for (let y = 0; y < WH; y += 6) rect(g, 0, y, 2 * T, 1, '#c9d6e4');          // hileras de tejas bajo la nieve
    for (let y = 3; y < WH; y += 12) rect(g, 3 + (y % 24 ? 6 : 0), y, 8, 2, '#f6f9fc');
    rect(g, 5, 0, 2, WH, '#b9c8d8');                                               // cumbrera
    rect(g, 2 * T - 2, 0, 2, WH, '#9aabc0');                                       // alero
    rect(g, 2 * T, 0, T, WH, '#3a2416');                                           // pared de troncos
    for (let y = 0; y < WH; y += 4) rect(g, 2 * T, y, T, 1, '#2b1a10');
    for (let y = 2; y < WH; y += 4) rect(g, 2 * T + 2 + ((y / 4) % 2) * 5, y, 4, 1, '#4a2e1c');
    rect(g, FW - 3, 0, 3, WH, '#5a5450');                                          // zócalo de piedra
    for (let y = 0; y < WH; y += 5) rect(g, FW - 3, y, 3, 1, '#3c3835');
    rect(g, FW, 0, 2, WH, 'rgba(40,50,80,0.35)');                                  // sombra sobre la nieve
    // carámbanos colgando del alero
    for (let y = 2; y < WH; y += 5) {
      const len = 2 + Math.floor(r() * 4);
      for (let k = 0; k < len; k++) rect(g, 2 * T + k, y + Math.floor(k / 2), 1, 1, k < 2 ? '#e8f4ff' : '#bcd6ea');
    }
    // ventanas iluminadas
    for (const wy of [Math.round(4 * T), Math.round(16 * T)]) {
      rect(g, 2 * T + 1, wy - 1, T - 2, 2 * T - 6, OL);
      rect(g, 2 * T + 2, wy, T - 4, 2 * T - 8, '#ffd27a');
      rect(g, 2 * T + 2, wy, 3, 2 * T - 8, '#fff0c0');
      rect(g, 2 * T + 2, wy + T - 4, T - 4, 1, OL);
      rect(g, 2 * T + 7, wy, 1, 2 * T - 8, OL);
      rect(g, 2 * T + T - 2, wy - 1, 2, 2 * T - 6, '#e8f0f8');                     // nieve en el alféizar
    }
    // escalón de la puerta
    rect(g, FW, DY0 - 2, 6, DY1 - DY0 + 4, '#6d665f');
    rect(g, FW, DY0 - 2, 6, 1, '#8d867f');
    rect(g, FW + 5, DY0 - 2, 1, DY1 - DY0 + 4, OL);

    return c;
  }

  // Puerta de la taberna en la fachada (franja de pared 2T..3T). open = 0..1
  function facadeDoor(g, open) {
    const x0 = 2 * T, y0 = DY0, y1 = DY1;
    rect(g, x0, y0 - 3, T + 1, y1 - y0 + 6, OL);
    rect(g, x0, y0 - 2, T, 3, C.lintel);
    rect(g, x0, y1 - 1, T, 3, C.lintel);
    const dx = x0 + 1, dw = T - 2, dy = y0 + 2, dh = y1 - 2 - dy;
    if (open > 0) {
      rect(g, dx, dy, dw, dh, '#3a2010');
      rect(g, dx, dy + 1, dw, dh - 2, 'rgba(255,190,110,0.35)');
      rect(g, dx + dw - 5, dy + 3, 5, dh - 6, 'rgba(255,220,160,0.4)');
      const leaf = Math.round(3 + (1 - open) * (dh - 3));
      rect(g, dx, dy, dw, leaf, C.woodDark);
      rect(g, dx, dy + leaf, dw, 1, OL);
      return;
    }
    rect(g, dx, dy, dw, dh, C.wood);
    for (let y = dy + 3; y < dy + dh; y += 4) rect(g, dx, y, dw, 1, C.woodDark);
    rect(g, dx + dw - 1, dy, 1, dh, C.woodHi);
    rect(g, dx + 2, dy, 1, dh, C.iron);
    rect(g, dx + dw - 4, dy, 1, dh, C.iron);
    rect(g, dx + dw - 3, dy + dh / 2 - 1, 2, 2, C.gold);
  }

  // ---------------------------------------------------------------------------
  // Sala
  // ---------------------------------------------------------------------------
  G.Rooms.afueras = function () {
    const room = K.makeRoom('afueras', 'Las afueras · Draußen', MW, MH);
    const r = rng(5150);
    room.darkness = 'rgba(6, 12, 34, 0.56)';
    room.staticCanvas = buildStatic();
    room.spawns = {
      desdeTaberna: { x: FW + 14, y: DCY + 4, dir: 'right' },
      desdeMazmorra: { x: GATE.x, y: GATE.y + 16, dir: 'down' },
      desdeCosta: { x: WW - T - 12, y: EAST_Y + 4, dir: 'left' },
    };

    // --- Salida al este: el camino ancho del bosque que baja a la costa ---
    for (let ty = Math.floor((EAST_Y - 18) / T); ty <= Math.floor((EAST_Y + 18) / T); ty++) room.open(MW - 1, ty);
    room.exit(WW - 5, EAST_Y - 18, 5, 36, 'costa', 'desdeAfueras');
    room.interact('Camino a la costa', '', WW - T, EAST_Y, 20, 'costa:desdeAfueras');

    const gateWatch = { p: null };  // el jugador, para que la puerta de la mazmorra se abra al acercarse

    // Lugares ocupados (para no plantar árboles encima)
    const busy = [CAMP, SNOWMAN, WELL, BENCH, WOOD, SIGNPOST, GATE, ...BRAZIERS, ...LAMPS].map((p) => ({ x: p.x, y: p.y }));
    const near = (x, y, d) => busy.some((p) => Math.hypot(p.x - x, p.y - y) < d);

    // --- Fachada: macizo salvo la puerta ---
    room.solid(0, 0, FW, DY0);
    room.solid(0, DY1, FW, WH - DY1);
    room.solid(T, DY0, FW - T, 3);
    room.solid(T, DY1 - 3, FW - T, 3);
    room.exit(FW - 6, DY0 + 3, 6, 2 * T - 6, 'taberna', 'desdeAfueras');
    let doorOpen = 0;
    room.under.push({
      draw(g, t, player, dt) {
        const n = Math.abs(player.y - DCY) < 22 && player.x < FW + 28;
        doorOpen = Math.max(0, Math.min(1, doorOpen + (n ? 1 : -1) * dt * 6));
        facadeDoor(g, doorOpen);
      },
    });
    room.interact('Puerta a la taberna', '', FW + 6, DCY, 22, 'taberna:desdeAfueras');
    room.light(FW + 2, DCY, 60, 0.7, [255, 180, 90]);
    room.light(FW + 2, 4.6 * T, 56, 0.55, [255, 190, 110]);
    room.light(FW + 2, 16.6 * T, 56, 0.55, [255, 190, 110]);

    // Letrero colgante de la taberna y farol de pared junto a la puerta
    room.overhead.push({
      draw(g, t) {
        const sx = FW + 1, sy = DY0 - 16;
        rect(g, sx - 3, sy, 12, 1, C.iron);
        const sw = Math.round(Math.sin(t * 1.6) * 0.6);
        rect(g, sx + 2 + sw, sy + 1, 1, 3, C.iron); rect(g, sx + 8 + sw, sy + 1, 1, 3, C.iron);
        rect(g, sx + sw, sy + 4, 12, 9, OL);
        rect(g, sx + 1 + sw, sy + 5, 10, 7, C.woodTop);
        rect(g, sx + 1 + sw, sy + 5, 10, 1, '#eef4f9');
        K.mug(g, sx + 5 + sw, sy + 9);
        // farol de pared
        const lx = FW + 1, ly = DY1 + 8;
        rect(g, lx - 3, ly - 7, 3, 1, C.iron);
        rect(g, lx, ly - 9, 5, 8, OL);
        rect(g, lx + 1, ly - 8, 3, 6, C.glass);
        rect(g, lx + 2, ly - 7, 1, 3, '#fff3b0');
        rect(g, lx, ly - 10, 5, 1, '#eef4f9');
      },
    });
    room.light(FW + 3, DY1 + 3, 64, 0.75, [255, 190, 110]);

    // --- Faroles del camino ---
    LAMPS.forEach((L, i) => {
      room.solid(L.x - 2, L.y - 2, 4, 2);
      room.objects.push({
        sortY: L.y,
        bb: [L.x - 6, L.y - 38, L.x + 7, L.y + 2], anim: true, m3d: { kind: 'lamp', x: L.x, z: L.y, blob: 5 },
        draw(g, t) {
          const x = L.x, y = L.y;
          ell(g, x + 1, y, 4, 1, SN.sh);
          rect(g, x - 2, y - 3, 5, 3, OL); rect(g, x - 1, y - 2, 3, 2, '#2e2e34');   // base
          rect(g, x - 1, y - 24, 3, 22, OL); rect(g, x, y - 23, 1, 21, '#3a3a42');   // poste
          rect(g, x - 3, y - 26, 7, 2, OL);                                         // soporte
          // farol
          rect(g, x - 3, y - 33, 7, 8, OL);
          const fl = Math.floor(t * 7 + i * 2) % 5 === 0;
          rect(g, x - 2, y - 32, 5, 6, fl ? '#ffe39a' : C.glass);
          rect(g, x - 1, y - 31, 3, 3, '#fff6d0');
          rect(g, x, y - 32, 1, 6, OL);
          rect(g, x - 4, y - 35, 9, 2, OL); rect(g, x - 3, y - 35, 7, 1, '#eef4f9');   // tapa con nieve
          rect(g, x - 1, y - 37, 3, 2, OL);
        },
      });
      room.light(L.x, L.y - 28, 78, 0.85, [255, 190, 110]);
      room.light(L.x, L.y - 4, 40, 0.35, [255, 200, 130], false);
    });
    room.interact('Farol', '«die Laterne» = el farol.\nSu luz cálida guía el camino en la noche nevada.', LAMPS[1].x, LAMPS[1].y - 2, 16);

    // Charcos de luz cálida sobre la nieve (faroles y hoguera)
    room.under.push({
      draw(g, t) {
        g.globalCompositeOperation = 'lighter';
        const pool = (x, y, rx, ry, a) => {
          for (let k = 0; k < 3; k++) ell(g, x, y, Math.round(rx * (1 - k * 0.28)), Math.round(ry * (1 - k * 0.28)), `rgba(255,170,90,${a})`);
        };
        for (const L of LAMPS) pool(L.x, L.y, 22, 9, 0.035);
        const f = 1 + 0.06 * Math.sin(t * 9) + 0.04 * Math.sin(t * 15);
        pool(CAMP.x, CAMP.y, Math.round(34 * f), Math.round(14 * f), 0.05);
        g.globalCompositeOperation = 'source-over';
      },
    });

    // --- Hoguera ---
    {
      const { x, y } = CAMP;
      room.solid(x - 8, y - 4, 16, 6);
      room.objects.push({
        sortY: y,
        bb: [x - 13, y - 42, x + 13, y + 6], anim: true, m3d: { kind: 'campfire', x, z: y - 2, blob: 14 },
        draw(g, t) {
          ell(g, x, y, 11, 4, 'rgba(60,40,30,0.35)');
          ell(g, x, y - 1, 9, 3, '#3a2a22');                                  // ceniza bajo la nieve
          for (let k = 0; k < 9; k++) {                                      // anillo de piedras
            const a = (k / 9) * Math.PI * 2, sx = Math.round(x + Math.cos(a) * 9), sy = Math.round(y - 1 + Math.sin(a) * 4);
            rect(g, sx - 2, sy - 2, 4, 3, OL); rect(g, sx - 1, sy - 2, 2, 2, '#6d6f78'); rect(g, sx - 1, sy - 2, 2, 1, '#e9f1f7');
          }
          rect(g, x - 6, y - 3, 12, 3, OL); rect(g, x - 5, y - 3, 10, 2, '#6b4426');  // troncos cruzados
          rect(g, x - 2, y - 5, 4, 5, OL); rect(g, x - 1, y - 5, 2, 4, '#4e2f19');
          const f = Math.floor(t * 10);
          K.flame(g, x - 3, y - 4, 7 + (f % 3), 2);
          K.flame(g, x + 3, y - 4, 6 + ((f + 1) % 3), 2);
          K.flame(g, x, y - 5, 10 + ((f + 2) % 3), 3);
          // chispas que suben
          for (let k = 0; k < 5; k++) {
            const p = ((t * 0.7 + k * 0.23) % 1);
            const sx = Math.round(x + Math.sin(t * 3 + k * 2) * 4 * p + (k - 2) * 2), sy = Math.round(y - 12 - p * 26);
            if (p < 0.85) rect(g, sx, sy, 1, 1, p < 0.4 ? '#f7e4b4' : '#e8923f');
          }
        },
      });
      room.light(x, y - 8, 105, 0.95, [255, 150, 70]);
      // troncos para sentarse
      for (const [lx, ly, len] of [[x - 22, y + 1, 14], [x + 9, y + 1, 14], [x - 7, y + 14, 14]]) {
        room.solid(lx, ly - 4, len, 4);
        room.objects.push({
          sortY: ly,
          bb: [lx - 1, ly - 6, lx + len + 1, ly + 2], m3d: { kind: 'log', x: lx + len / 2, z: ly - 2, len, blob: 7 },
          draw(g) {
            ell(g, lx + len / 2, ly + 1, len / 2 + 1, 1, SN.sh);
            rect(g, lx, ly - 5, len, 5, OL);
            rect(g, lx + 1, ly - 4, len - 2, 3, '#7a4c2a');
            rect(g, lx + 1, ly - 4, len - 2, 1, '#eef4f9');
            rect(g, lx + 1, ly - 4, 2, 3, '#c9a27a'); rect(g, lx + 1, ly - 3, 1, 1, '#8a5a33'); // corte del tronco
          },
        });
      }
      room.interact('Hoguera', '«das Lagerfeuer» = la hoguera.\nUn buen sitio para calentarse. «warm» = cálido · «kalt» = frío.', x, y - 4, 26);
      room.seat('afueras-fuego-1', x - 15, y - 1, 'right');
      room.seat('afueras-fuego-2', x + 16, y - 1, 'left');
      room.seat('afueras-fuego-3', x, y + 12, 'up');
    }

    // --- Muñeco de nieve ---
    {
      const { x, y } = SNOWMAN;
      room.solid(x - 6, y - 3, 12, 4);
      room.objects.push({
        sortY: y,
        bb: [x - 12, y - 30, x + 13, y + 3], anim: true, m3d: { kind: 'snowman', x, z: y - 1, blob: 8 },
        draw(g, t) {
          ell(g, x + 2, y, 8, 2, SN.sh);
          ell(g, x, y - 5, 7, 5, OL); ell(g, x, y - 5, 6, 4, '#f4f8fb'); ell(g, x + 2, y - 4, 3, 2, '#d6e2ee');
          ell(g, x, y - 13, 5, 4, OL); ell(g, x, y - 13, 4, 3, '#f4f8fb');
          ell(g, x, y - 20, 4, 4, OL); ell(g, x, y - 20, 3, 3, '#f8fbfd');
          rect(g, x - 2, y - 21, 1, 1, OL); rect(g, x + 1, y - 21, 1, 1, OL);   // ojos de carbón
          rect(g, x, y - 19, 3, 1, '#e8923f');                                  // nariz de zanahoria
          for (let k = -1; k <= 1; k++) rect(g, x + k, y - 17, 1, 1, OL);       // boca
          rect(g, x - 3, y - 16, 7, 2, '#b8322a'); rect(g, x + 1, y - 15, 2, 4, '#b8322a'); // bufanda
          rect(g, x, y - 13, 1, 1, OL); rect(g, x, y - 10, 1, 1, OL);           // botones
          const wave = Math.round(Math.sin(t * 2) * 0.7);
          for (let k = 0; k < 6; k++) { rect(g, x - 5 - k, y - 13 - Math.floor(k / 2), 1, 1, '#4a2e1a'); rect(g, x + 5 + k, y - 13 - Math.floor(k / 2) + (k > 3 ? wave : 0), 1, 1, '#4a2e1a'); }
          rect(g, x - 4, y - 24, 9, 1, OL); rect(g, x - 3, y - 28, 7, 4, OL); rect(g, x - 2, y - 27, 5, 3, '#2a2a30'); // sombrero
          rect(g, x - 2, y - 25, 5, 1, '#b8322a');
        },
      });
      room.interact('Muñeco de nieve', '«der Schneemann» = el muñeco de nieve.\nAlguien de la taberna lo hizo esta tarde. «der Schnee» = la nieve.', x, y - 3, 20);
    }

    // --- Pozo ---
    {
      const { x, y } = WELL;
      room.solid(x - 11, y - 7, 22, 8);
      room.objects.push({
        sortY: y,
        bb: [x - 14, y - 32, x + 16, y + 5], m3d: { kind: 'well', x, z: y - 3, blob: 13 },
        draw(g) {
          ell(g, x + 2, y + 1, 13, 3, SN.sh);
          ell(g, x, y - 3, 11, 5, OL);
          ell(g, x, y - 3, 10, 4, '#6d665f');
          ell(g, x, y - 5, 7, 2, '#1e2a3a');                    // agua congelada al fondo
          rect(g, x - 3, y - 6, 4, 1, '#7fa6c4');
          for (let k = -9; k <= 9; k += 3) rect(g, x + k, y - 2 + (k % 2 ? 1 : 0), 2, 1, '#4f4944');
          ell(g, x, y - 7, 10, 2, '#eef4f9');                   // nieve sobre el brocal
          // tejadillo
          rect(g, x - 10, y - 24, 1, 18, OL); rect(g, x + 9, y - 24, 1, 18, OL);
          rect(g, x - 9, y - 23, 1, 16, '#6b4426'); rect(g, x + 8, y - 23, 1, 16, '#6b4426');
          rect(g, x - 13, y - 28, 26, 5, OL); rect(g, x - 12, y - 27, 24, 3, '#5a361e');
          rect(g, x - 13, y - 30, 26, 3, '#f4f8fb'); rect(g, x - 12, y - 31, 24, 1, '#ffffff');
          rect(g, x - 8, y - 19, 16, 1, '#4e2f19');            // rodillo
          rect(g, x, y - 18, 1, 5, '#8a8a8a');                 // cuerda
          rect(g, x - 2, y - 13, 5, 4, OL); rect(g, x - 1, y - 12, 3, 2, '#7a5530'); // cubo
        },
      });
      room.interact('Pozo', '«der Brunnen» = el pozo.\nEl agua está congelada: «gefroren».', x, y - 2, 24);
    }

    // --- Banco bajo un farol ---
    {
      const { x, y } = BENCH;
      room.solid(x - 11, y - 4, 22, 4);
      room.objects.push({
        sortY: y,
        bb: [x - 12, y - 14, x + 12, y + 2], m3d: { kind: 'bench', x, z: y - 2, blob: 11 },
        draw(g) {
          ell(g, x + 1, y + 1, 12, 1, SN.sh);
          rect(g, x - 10, y - 3, 2, 4, OL); rect(g, x + 8, y - 3, 2, 4, OL);
          rect(g, x - 11, y - 6, 22, 4, OL); rect(g, x - 10, y - 5, 20, 2, '#7a4c2a');
          rect(g, x - 10, y - 6, 20, 1, '#eef4f9');
          rect(g, x - 11, y - 13, 22, 4, OL); rect(g, x - 10, y - 12, 20, 2, '#6b4426'); // respaldo
          rect(g, x - 10, y - 13, 20, 1, '#eef4f9');
          rect(g, x - 9, y - 9, 1, 3, OL); rect(g, x + 8, y - 9, 1, 3, OL);
        },
      });
      room.interact('Banco', '«die Bank» = el banco para sentarse.\n¡Ojo! También es «el banco» del dinero.', x, y - 3, 20);
      room.seat('afueras-banco', x, y - 2, 'down');
    }

    // --- Leña junto a la fachada ---
    {
      const { x, y } = WOOD;
      room.solid(x - 10, y - 8, 20, 8);
      room.objects.push({
        sortY: y,
        bb: [x - 11, y - 16, x + 12, y + 3], m3d: { kind: 'woodpile', x, z: y - 4, blob: 11 },
        draw(g) {
          ell(g, x + 1, y + 1, 11, 2, SN.sh);
          rect(g, x - 10, y - 12, 20, 12, OL);
          for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) {
            const lx = x - 9 + k * 4 - (row % 2) * 2 + 1, ly = y - 11 + row * 4;
            if (lx < x - 9 || lx > x + 6) continue;
            rect(g, lx, ly, 3, 3, '#c9a27a'); rect(g, lx + 1, ly + 1, 1, 1, '#8a5a33');
          }
          rect(g, x - 10, y - 14, 20, 3, '#f4f8fb');
          rect(g, x - 9, y - 15, 16, 1, '#ffffff');
        },
      });
      room.interact('Leña', '«das Brennholz» = la leña.\nPara la chimenea de la taberna.', x, y - 4, 20);
    }

    // --- Poste indicador hacia el bosque ---
    {
      const { x, y } = SIGNPOST;
      room.solid(x - 2, y - 2, 4, 2);
      room.objects.push({
        sortY: y,
        bb: [x - 13, y - 21, x + 10, y + 1], m3d: { kind: 'signpost', x, z: y - 1, blob: 4 },
        draw(g) {
          ell(g, x + 1, y, 4, 1, SN.sh);
          rect(g, x - 1, y - 20, 3, 20, OL); rect(g, x, y - 19, 1, 19, '#6b4426');
          // flecha que señala el camino del norte
          rect(g, x - 10, y - 20, 16, 7, OL);
          rect(g, x - 9, y - 19, 14, 5, C.woodTop);
          rect(g, x - 12, y - 18, 2, 3, OL); rect(g, x - 11, y - 17, 1, 1, OL);
          rect(g, x - 8, y - 17, 10, 1, '#4e2f19');
          rect(g, x - 9, y - 20, 14, 1, '#eef4f9');
          rect(g, x - 3, y - 11, 10, 5, OL); rect(g, x - 2, y - 10, 8, 3, C.woodTop);   // tablilla «→ Taberna»
          rect(g, x + 7, y - 10, 2, 3, OL);
        },
      });
      room.interact('Poste indicador', '«der Wegweiser» = el poste indicador.\n«Zum Kerker» (hacia la mazmorra) señala el camino del norte.\n«Zum Strand» (hacia la playa) señala el camino del este.\n«der Kerker» = la mazmorra · «der Strand» = la playa.', x, y - 2, 18);
    }

    // --- Puerta de la mazmorra: arco de piedra con la cabeza del demonio clavada encima ---
    {
      const { x, y } = GATE;
      const D = G.DemonArt;
      room.solid(x - 41, y - 22, 26, 22);            // muro izquierdo
      room.solid(x + 15, y - 22, 26, 22);            // muro derecho
      room.solid(x - 15, y - 22, 30, 8);             // fondo del hueco (no se ve: la escalera baja)
      room.solid(x - 41, y - 76, 82, 54);            // el mausoleo que hay detrás de la puerta
      room.exit(x - 12, y - 14, 24, 6, 'mazmorra', 'entrada');
      let open = 0, flare = 0;
      const near = () => { const P = gateWatch.p; return P && Math.abs(P.x - x) < 26 && P.y > y - 24 && P.y < y + 34; };
      room.objects.push({
        sortY: y,
        bb: [x - 44, y - D.GATE.top - 1, x + 44, y + 4], anim: true, fixed: true,
        draw(g, t) {
          const tgt = near() ? 1 : 0;
          const dt = Math.min(0.05, Math.max(0, t - (this.lt || t)));
          this.lt = t;
          open = Math.max(0, Math.min(1, open + (tgt ? 1 : -1) * dt * 3));
          const P = gateWatch.p;
          flare = Math.max(0, Math.min(1, flare + ((P && Math.hypot(P.x - x, P.y - y) < 70) ? 1 : -1) * dt * 2));
          D.gate(g, x, y, t, open, flare);
        },
      });
      room.interact('Puerta de la mazmorra',
        '«das Tor» = el portón · «der Dämon» = el demonio · «der Kerker» = la mazmorra.\nDentro te espera la Schreibstube: elige un tema, escribe tu texto en alemán y el demonio lo calificará.\nAlgún día despertará el jefe de la mazmorra…',
        x, y + 6, 22);
      room.light(x, y - 14, 46, 0.6, [255, 70, 40]);
      room.light(x, y - 74, 40, 0.5, [255, 90, 40]);
      // Pebeteros con fuego rojo a los lados
      BRAZIERS.forEach((B, i) => {
        room.solid(B.x - 5, B.y - 3, 10, 3);
        room.objects.push({ sortY: B.y, bb: [B.x - 8, B.y - 40, B.x + 9, B.y + 3], anim: true, m3d: { kind: 'brazier', x: B.x, z: B.y - 1, seed: i * 3, blob: 6 }, draw(g, t) { D.brazier(g, B.x, B.y, t, i * 3); } });
        room.light(B.x, B.y - 16, 70, 0.85, [255, 80, 40]);
      });
    }

    // --- Árboles: bordes del mapa y grupos dentro ---
    const trees = [];
    const addTree = (x, y, h) => trees.push({ x: Math.round(x), y: Math.round(y), h, dark: r() < 0.5 ? '#1b3529' : '#1f3d30' });
    for (let x = FW + 6; x < WW; x += 11 + Math.floor(r() * 6)) {           // borde de arriba (con hueco para el camino)
      if (Math.abs(x - GATE.x) < 54) continue;
      addTree(x, 1.2 * T + r() * 10, 30 + Math.floor(r() * 14));
    }
    for (let y = 2.4 * T; y < WH; y += 11 + Math.floor(r() * 6)) {                                                       // borde derecho
      if (Math.abs(y - EAST_Y) < 30) continue;                              // hueco para el camino de la costa
      addTree(WW - 6 - r() * 10, y, 30 + Math.floor(r() * 14));
    }
    for (let x = FW + 4; x < WW - 10; x += 11 + Math.floor(r() * 7)) addTree(x, WH - 4 + r() * 8, 32 + Math.floor(r() * 12)); // borde de abajo
    let tries = 0;
    let inner = 0;
    while (inner < 34 && tries++ < 1500) {                                  // grupos en el interior
      const x = FW + 18 + r() * (WW - FW - 46), y = 3 * T + r() * (WH - 5 * T);
      if (pathDist(x, y) < PATH_W + 14) continue;
      if (near(x, y, 30) || Math.hypot(x - CAMP.x, (y - CAMP.y) * 1.3) < 52) continue;
      if (Math.abs(x - GATE.x) < 64 && y < GATE.y + 26) continue;          // delante o alrededor de la puerta
      if (Math.hypot((x - POND.x) / (POND.rx + 10), (y - POND.y) / (POND.ry + 10)) < 1) continue;
      if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < 15)) continue;
      addTree(x, y, 26 + Math.floor(r() * 18)); inner++;
    }
    for (const t of trees) {
      if (t.y < WH - T && t.y > 2 * T && t.x < WW - T) room.solid(t.x - 3, t.y - 3, 6, 3);
      const tw = Math.max(5, Math.round(t.h * 0.4));
      room.objects.push({ sortY: t.y, bb: [t.x - tw - 3, t.y - t.h - 6, t.x + tw + 7, t.y + 2], m3d: { kind: 'tree', x: t.x, z: t.y - 1, h: t.h, dark: t.dark === '#1b3529' }, draw(g) { pine(g, t.x, t.y, t.h, t.dark); } });
    }
    const someTree = trees.find((t) => t.y > 4 * T && t.y < 9 * T && t.x > 8 * T && t.x < 15 * T) || trees[trees.length - 1];
    room.interact('Abeto', '«die Tanne» = el abeto.\n«der Wald» = el bosque · «der Baum» = el árbol.', someTree.x, someTree.y - 2, 16);

    // Solidez del estanque (no se puede pisar el hielo)
    room.solid(POND.x - POND.rx + 6, POND.y - POND.ry + 4, POND.rx * 2 - 12, POND.ry * 2 - 8);
    room.interact('Estanque helado', '«der Teich» = el estanque.\nEstá cubierto de hielo: «das Eis».', POND.x, POND.y - POND.ry - 4, 26);

    // --- Huellas del jugador en la nieve ---
    const prints = [];
    let lastX = null, lastY = null, side = 0;
    room.update = (dt, player, t) => {
      gateWatch.p = player;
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
        for (const p of prints) {
          const a = 1 - (t - p.t) / 30;
          if (a <= 0) continue;
          g.globalAlpha = a * 0.55;
          rect(g, Math.round(p.x), Math.round(p.y), 2, 1, '#8597b0');
        }
        g.globalAlpha = 1;
      },
    });

    // --- Nevada (encima de todo) ---
    const flakes = Array.from({ length: 520 }, () => ({
      x: r() * WW, y: r() * WH, v: 10 + r() * 16, d: -3 - r() * 5, p: r() * 6, s: r() < 0.12 ? 2 : 1,
    }));
    room.overhead.push({
      draw(g, t) {
        for (const f of flakes) {
          const y = ((f.y + f.v * t) % (WH + 8)) - 4;
          let x = (f.x + f.d * t + Math.sin(t * 1.2 + f.p) * 5) % WW;
          if (x < 0) x += WW;
          rect(g, Math.round(x), Math.round(y), f.s, f.s, f.s > 1 ? 'rgba(255,255,255,0.95)' : 'rgba(240,246,255,0.8)');
        }
      },
    });

    // --- Datos para el modo 3D (src/world3d.js): fuera, el mundo se vuelve 3D con texturas 2D ---
    room.mode3d = true;
    room.w3d = {
      FW, DY0, DY1, DCY,
      prints,
      // árboles de decoración fuera del mapa: no en la taberna ni tapando el camino de la costa
      ringOk: (x, z) => x >= FW - 20 && !(x > WW - 10 && Math.abs(z - EAST_Y) < 44),
      camZones: [{ x: GATE.x, z: GATE.y + 30, r: 110, pitch: 0.42, lift: 34 }],  // ver entera la puerta del demonio
      crypt: { x: GATE.x, z0: GATE.y - 76, z1: GATE.y - 2, w: 78, h: 44 },          // mausoleo detrás de la puerta
      pine,
      windows: [[4 * T, 6 * T - 6], [16 * T, 18 * T - 6]],
      lights: [
        ...LAMPS.map((L) => ({ x: L.x, z: L.y, h: 31, color: 0xffbe6e, intensity: 1.15, distance: 115, glow: 26, flicker: 0.05 })),
        { x: CAMP.x, z: CAMP.y, h: 12, color: 0xff8a3c, intensity: 1.7, distance: 160, glow: 46, flicker: 0.18 },
        { x: FW + 8, z: DCY, h: 20, color: 0xffb45a, intensity: 1.1, distance: 80 },
        { x: FW + 6, z: DY1 + 8, h: 26, color: 0xffc070, intensity: 1.1, distance: 90, glow: 16, flicker: 0.04 },
        { x: FW + 6, z: 5 * T, h: 22, color: 0xffbe6e, intensity: 0.8, distance: 70 },
        { x: FW + 6, z: 17 * T, h: 22, color: 0xffbe6e, intensity: 0.8, distance: 70 },
        // Puerta de la mazmorra: resplandor rojo del hueco, ojos del demonio y pebeteros
        { x: GATE.x, z: GATE.y + 6, h: 14, color: 0xff3a20, intensity: 1.1, distance: 70 },
        { x: GATE.x, z: GATE.y + 4, h: 76, color: 0xff5a28, intensity: 0.9, distance: 80, glow: 14, flicker: 0.08 },
        ...BRAZIERS.map((B) => ({ x: B.x, z: B.y, h: 20, color: 0xff4a24, intensity: 1.3, distance: 95, glow: 22, flicker: 0.2 })),
      ],
    };

    return room;
  };
})();
