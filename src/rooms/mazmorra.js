// Sala: La mazmorra del demonio (22x13 casillas). Se entra por la puerta del demonio de las afueras.
// En el centro, dentro de un círculo de runas, está el «Schreibpult»: el atril donde se escriben y califican
// los textos (apartado Schreiben). Al fondo, el portón sellado tras el que duerme el jefe (próximamente).
// Se ve en 3D con texturas 2D, como el pasillo.
(function () {
  const K = G.RoomKit;
  const { T, OL, SH, rect, ell, rng, pick } = K;
  const MW = 22, MH = 13;
  const WW = MW * T, WH = MH * T;
  const DOOR_TX = 10;                                   // puerta de salida (pared de abajo, casillas 10-11)
  const CX = 11 * T;                                    // eje central de la sala
  const PULT = { x: CX, y: 7 * T + 2 };                 // atril
  const RUNES = { x: CX, y: 7 * T - 2, rx: 46, ry: 22 };
  const PILLARS = [[4, 4.2], [18, 4.2], [4, 10.4], [18, 10.4]].map(([x, y]) => ({ x: x * T, y: Math.round(y * T) }));
  const BRAZ = [{ x: 7.5 * T, y: 3 * T + 4 }, { x: 14.5 * T, y: 3 * T + 4 }];
  const TORCHES = [2.5, 5.5, 16.5, 19.5];
  const GATE_X0 = 9 * T, GATE_W = 4 * T;                // portón sellado en la pared del fondo
  const in3d = () => !!(G.World3D && G.World3D.isActive());

  const FLOOR = ['#2b272c', '#322d33', '#28242a'];
  const WALL = ['#3a353b', '#433d44', '#35313a'];

  // Runa pixelada (3x5) a partir de una semilla
  function rune(g, x, y, seed, col) {
    for (let i = 0; i < 15; i++) if (((seed * 2654435761) >>> i) & 1) rect(g, x + (i % 3), y + Math.floor(i / 3), 1, 1, col);
  }

  // Portón sellado del jefe (dentro de la franja de la pared del fondo)
  function bossGate(g, t) {
    const x0 = GATE_X0, w = GATE_W, top = 3, bot = 2 * T;
    const cx = x0 + w / 2;
    // marco de piedra
    rect(g, x0 - 3, top - 1, w + 6, bot - top + 1, OL);
    rect(g, x0 - 2, top, w + 4, bot - top, '#4e4850');
    for (let y = top + 2; y < bot; y += 5) { rect(g, x0 - 2, y, 3, 1, OL); rect(g, x0 + w - 1, y, 3, 1, OL); }
    // hojas de hierro
    rect(g, x0 + 2, top + 3, w - 4, bot - top - 3, '#1c1b20');
    rect(g, x0 + 3, top + 4, w - 6, bot - top - 4, '#2c2a31');
    for (let x = x0 + 6; x < x0 + w - 4; x += 6) rect(g, x, top + 4, 1, bot - top - 4, '#232128');
    rect(g, cx - 1, top + 3, 2, bot - top - 3, OL);
    for (const y of [top + 7, bot - 6]) for (let x = x0 + 5; x < x0 + w - 4; x += 4) rect(g, x, y, 1, 1, '#5a5862');
    // cadenas en aspa
    for (let k = 0; k < w - 6; k += 2) {
      const yy = Math.round(top + 5 + (k / (w - 6)) * (bot - top - 9));
      rect(g, x0 + 3 + k, yy, 2, 1, k % 4 ? '#6a6a74' : '#3a3a42');
      rect(g, x0 + w - 5 - k, yy, 2, 1, k % 4 ? '#6a6a74' : '#3a3a42');
    }
    // sello rojo que late
    const p = 0.6 + 0.4 * Math.sin(t * 2.2);
    ell(g, cx, top + 15, 7, 7, OL);
    ell(g, cx, top + 15, 6, 6, '#5a0e0e');
    ell(g, cx, top + 15, 4, 4, `rgba(220,40,30,${0.55 + 0.45 * p})`);
    rune(g, cx - 1, top + 13, 0x5b3d, '#ffd0a0');
    rect(g, cx - 1, top + 12, 3, 1, '#ff8a6a');
  }

  // Columna de piedra con cadenas (pie en x, y)
  function pillar(g, x, y, seed) {
    ell(g, x + 2, y + 1, 10, 3, SH);
    rect(g, x - 9, y - 6, 18, 6, OL); rect(g, x - 8, y - 5, 16, 4, '#4b454d'); rect(g, x - 8, y - 5, 16, 1, '#625b64');
    rect(g, x - 7, y - 48, 14, 43, OL);
    rect(g, x - 6, y - 47, 12, 42, '#433d45');
    rect(g, x - 6, y - 47, 3, 42, '#544d56');
    rect(g, x + 3, y - 47, 3, 42, '#37323a');
    for (let yy = y - 44; yy < y - 6; yy += 7) rect(g, x - 6, yy, 12, 1, '#2a262c');
    rect(g, x - 9, y - 54, 18, 7, OL); rect(g, x - 8, y - 53, 16, 5, '#4b454d'); rect(g, x - 8, y - 53, 16, 1, '#6a636c');
    // grietas y musgo seco
    rect(g, x - 2, y - 30, 1, 4, '#26222a'); rect(g, x - 1, y - 27, 1, 3, '#26222a');
    // cadena colgando con grillete
    const cx = x + (seed % 2 ? 4 : -5);
    for (let k = 0; k < 7; k++) rect(g, cx, y - 46 + k * 3, 1, 2, k % 2 ? '#6a6a74' : '#45454e');
    rect(g, cx - 2, y - 25, 5, 3, OL); rect(g, cx - 1, y - 24, 3, 1, '#6a6a74');
  }

  // Atril de escritura con el libro abierto y la pluma (pie en x, y)
  function pult(g, x, y, t) {
    ell(g, x + 2, y + 1, 13, 3, SH);
    rect(g, x - 9, y - 4, 18, 4, OL); rect(g, x - 8, y - 3, 16, 2, '#4b454d');
    rect(g, x - 4, y - 18, 8, 15, OL); rect(g, x - 3, y - 17, 6, 14, '#3e3840');
    rect(g, x - 3, y - 17, 2, 14, '#544d56');
    // tablero inclinado
    rect(g, x - 13, y - 25, 26, 8, OL);
    rect(g, x - 12, y - 24, 24, 6, '#4a2e1c');
    rect(g, x - 12, y - 24, 24, 1, '#6b4426');
    // libro abierto
    rect(g, x - 11, y - 29, 22, 6, OL);
    rect(g, x - 10, y - 28, 9, 4, '#e8dcbc'); rect(g, x + 1, y - 28, 9, 4, '#d8cba8');
    rect(g, x - 1, y - 29, 2, 6, '#7a1f22');
    for (let k = 0; k < 3; k++) { rect(g, x - 9, y - 27 + k, 7, 1, k === 1 ? '#a89a7a' : '#bfb090'); rect(g, x + 2, y - 27 + k, 6, 1, '#a89a7a'); }
    // las letras brillan como brasas
    const p = 0.5 + 0.5 * Math.sin(t * 2.6);
    if (p > 0.55) { rect(g, x - 8, y - 27, 2, 1, '#ff7a4a'); rect(g, x + 4, y - 26, 3, 1, '#ff7a4a'); }
    // tintero y pluma
    rect(g, x + 8, y - 26, 4, 3, OL); rect(g, x + 9, y - 25, 2, 1, '#2a1a3a');
    const sw = Math.round(Math.sin(t * 1.7) * 1);
    for (let k = 0; k < 8; k++) rect(g, x + 10 + Math.floor(k / 3) + (k > 4 ? sw : 0), y - 27 - k, 1, 1, k < 2 ? '#2a2a2a' : '#e8e0f0');
    rect(g, x + 12 + sw, y - 34, 1, 3, '#ffffff');
    // velas a los lados del libro
    K.candle(g, x - 12, y - 25, t, 1);
    K.candle(g, x + 13, y - 25, t, 4);
  }

  // Montón de calaveras y huesos
  function bones(g, x, y) {
    ell(g, x + 1, y + 1, 9, 2, SH);
    for (const [dx, dy] of [[-5, 0], [3, 0], [-1, -4], [6, -2], [-7, -3]]) {
      rect(g, x + dx - 2, y + dy - 5, 6, 6, OL);
      rect(g, x + dx - 1, y + dy - 4, 4, 4, '#d8cdb5');
      rect(g, x + dx - 1, y + dy - 4, 4, 1, '#efe6d0');
      rect(g, x + dx, y + dy - 3, 1, 1, OL); rect(g, x + dx + 2, y + dy - 3, 1, 1, OL);
      rect(g, x + dx, y + dy - 1, 3, 1, '#9a8f78');
    }
    rect(g, x - 10, y - 1, 8, 2, OL); rect(g, x - 9, y - 1, 6, 1, '#d8cdb5');
  }

  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(666);

    // Suelo de losas oscuras
    for (let ty = 2; ty < MH - 1; ty++) {
      for (let tx = 1; tx < MW - 1; tx++) {
        const x = tx * T, y = ty * T;
        rect(g, x, y, T, T, pick(r, FLOOR));
        rect(g, x, y, T, 1, '#3b353c'); rect(g, x, y, 1, T, '#3b353c');
        rect(g, x, y + T - 1, T, 1, '#151216'); rect(g, x + T - 1, y, 1, T, '#151216');
        if (r() < 0.4) { const cx = x + 3 + Math.floor(r() * 9), cy = y + 3 + Math.floor(r() * 9); rect(g, cx, cy, 2, 1, '#151216'); rect(g, cx + 2, cy + 1, 1, 1, '#151216'); rect(g, cx + 3, cy + 2, 1, 1, '#151216'); }
        if (r() < 0.12) ell(g, x + 4 + Math.floor(r() * 8), y + 4 + Math.floor(r() * 8), 3, 1, 'rgba(90,10,12,0.35)'); // manchas
        if (r() < 0.15) rect(g, x + 2 + Math.floor(r() * 11), y + 2 + Math.floor(r() * 11), 2, 1, '#bdb29a');        // huesecillos
      }
    }
    // Alfombra roja desde la puerta hasta el portón
    const ax = CX - T + 4, aw = 2 * T - 8;
    rect(g, ax + 1, 2 * T, aw, WH - 3 * T, 'rgba(0,0,0,0.35)');
    rect(g, ax, 2 * T, aw, WH - 3 * T, '#4a1012');
    rect(g, ax + 2, 2 * T, 1, WH - 3 * T, '#7a5a20'); rect(g, ax + aw - 3, 2 * T, 1, WH - 3 * T, '#7a5a20');
    for (let y = 2 * T + 6; y < WH - T; y += 14) { rect(g, CX - 1, y, 2, 4, '#6a1a1a'); rect(g, CX - 2, y + 1, 4, 2, '#6a1a1a'); }
    // la alfombra se pierde bajo el círculo de runas
    ell(g, RUNES.x, RUNES.y, RUNES.rx + 4, RUNES.ry + 3, '#1c181d');
    ell(g, RUNES.x, RUNES.y, RUNES.rx + 2, RUNES.ry + 2, '#241f25');

    // Pared del fondo: bloques grandes y oscuros
    rect(g, 0, 0, WW, 2 * T, '#1e1b20');
    for (let y = 4, row = 0; y < 2 * T - 3; y += 7, row++) {
      let x = -Math.floor(r() * 12) - (row % 2) * 7;
      while (x < WW) {
        const w = 12 + Math.floor(r() * 10);
        rect(g, x, y, w - 1, 6, pick(r, WALL));
        rect(g, x, y, w - 1, 1, '#544e56');
        if (r() < 0.3) rect(g, x + 3, y + 3, 3, 1, '#262228');
        x += w;
      }
    }
    rect(g, 0, 0, WW, 4, '#19161b');
    rect(g, 0, 2 * T - 3, WW, 3, '#121014');
    rect(g, 0, 2 * T, WW, 2, 'rgba(0,0,0,0.45)');
    // telarañas en las esquinas
    for (const [sx, dir] of [[T, 1], [WW - T - 1, -1]]) {
      for (let k = 0; k < 12; k++) { rect(g, sx + dir * k, 4 + Math.floor(k * 0.4), 1, 1, 'rgba(220,220,230,0.35)'); rect(g, sx + dir * Math.floor(k * 0.4), 4 + k, 1, 1, 'rgba(220,220,230,0.35)'); }
      for (let k = 3; k < 10; k += 3) for (let j = 0; j <= k; j++) rect(g, sx + dir * (k - j), 4 + j, 1, 1, 'rgba(220,220,230,0.22)');
    }
    // nichos con calaveras
    for (const nx of [4 * T, 18 * T]) {
      rect(g, nx - 7, 9, 14, 12, OL); rect(g, nx - 6, 10, 12, 10, '#0e0c10');
      rect(g, nx - 3, 14, 6, 6, '#d8cdb5'); rect(g, nx - 2, 16, 1, 1, OL); rect(g, nx + 1, 16, 1, 1, OL); rect(g, nx - 3, 14, 6, 1, '#efe6d0');
    }

    // Paredes laterales e inferior
    rect(g, 0, 0, T, WH, '#121014');
    rect(g, WW - T, 0, T, WH, '#121014');
    rect(g, 0, WH - T, WW, T, '#121014');
    for (let y = 0; y < WH; y += 7) { rect(g, 0, y, T - 2, 1, OL); rect(g, WW - T + 2, y, T - 2, 1, OL); }
    for (let x = 5; x < WW; x += 11) rect(g, x, WH - T + 2, 1, T - 2, OL);
    rect(g, T - 2, 2 * T, 2, WH - 3 * T + 2, '#2e2a30');
    rect(g, WW - T, 2 * T, 2, WH - 3 * T + 2, '#2e2a30');
    rect(g, T, WH - T, WW - 2 * T, 2, '#2e2a30');
    return c;
  }

  G.Rooms.mazmorra = function () {
    const room = K.makeRoom('mazmorra', 'La mazmorra · Der Kerker', MW, MH);
    room.darkness = 'rgba(10, 4, 12, 0.62)';
    room.staticCanvas = buildStatic();
    room.spawns = { entrada: { x: CX, y: WH - T - 26, dir: 'up' } };

    // --- Puerta de salida (pared de abajo): vuelve a las afueras ---
    room.open(DOOR_TX, MH - 1); room.open(DOOR_TX + 1, MH - 1);
    room.solid(DOOR_TX * T - 2, WH - T, 4, T);
    room.solid((DOOR_TX + 2) * T - 2, WH - T, 4, T);
    room.exit(DOOR_TX * T + 2, WH - 6, 2 * T - 4, 6, 'afueras', 'desdeMazmorra');
    let doorOpen = 0;
    room.under.push({
      draw(g, t, player, dt) {
        const near = Math.abs(player.x - CX) < 22 && player.y > WH - T - 22;
        doorOpen = Math.max(0, Math.min(1, doorOpen + (near ? 1 : -1) * dt * 6));
        K.bottomDoor(g, DOOR_TX * T, WH - T, doorOpen, false);
        if (doorOpen > 0) rect(g, DOOR_TX * T + 2, WH - T + 2, 2 * T - 4, 3, 'rgba(180,200,255,0.12)'); // luz fría de la nieve
      },
    });
    room.interact('Salir a las afueras', '', CX, WH - T - 6, 20, 'afueras:desdeMazmorra');

    // --- Portón sellado del jefe (pared del fondo) ---
    room.under.push({ draw(g, t) { bossGate(g, t); } });
    room.interact('Portón sellado',
      '«versiegelt» = sellado.\nDetrás de este portón duerme el guardián de la mazmorra. Las cadenas aún aguantan…\nPróximamente: el jefe.',
      CX, 2 * T + 6, 26);
    room.light(CX, 2 * T, 60, 0.55, [255, 60, 40]);

    // --- Antorchas de la pared del fondo ---
    TORCHES.forEach((tx, i) => {
      const x = Math.round(tx * T), y = 14;
      room.under.push({ draw(g, t) { if (!in3d()) K.torch(g, x, y, t, i * 1.7); } });   // en 3D la antorcha es un modelo
      room.light(x, y + 4, 70, 0.7, [255, 150, 80]);
    });

    // --- Círculo de runas alrededor del atril ---
    room.under.push({
      draw(g, t) {
        if (in3d()) return;                       // en 3D el círculo es una tarima de piedra con runas
        const { x, y, rx, ry } = RUNES;
        const p = 0.55 + 0.45 * Math.sin(t * 1.8);
        g.globalCompositeOperation = 'lighter';
        for (let a = 0; a < Math.PI * 2; a += 0.025) rect(g, Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), 1, 1, `rgba(200,30,30,${0.35 + 0.3 * p})`);
        for (let a = 0; a < Math.PI * 2; a += 0.03) rect(g, Math.round(x + Math.cos(a) * (rx - 6)), Math.round(y + Math.sin(a) * (ry - 3)), 1, 1, `rgba(200,30,30,${0.2 + 0.2 * p})`);
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2 + t * 0.15;
          const lit = (Math.floor(t * 3) + k) % 14 < 3;
          rune(g, Math.round(x + Math.cos(a) * (rx - 3)) - 1, Math.round(y + Math.sin(a) * (ry - 1.5)) - 2, 0x1234 + k * 977, lit ? 'rgba(255,170,110,0.95)' : `rgba(220,50,40,${0.4 + 0.4 * p})`);
        }
        // estrella de cinco puntas tenue
        for (let k = 0; k < 5; k++) {
          const a0 = -Math.PI / 2 + (k * 4 * Math.PI) / 5, a1 = -Math.PI / 2 + ((k + 1) * 4 * Math.PI) / 5;
          for (let s = 0; s <= 1; s += 0.02) {
            const aa = { x: x + Math.cos(a0) * (rx - 8), y: y + Math.sin(a0) * (ry - 4) }, bb = { x: x + Math.cos(a1) * (rx - 8), y: y + Math.sin(a1) * (ry - 4) };
            rect(g, Math.round(aa.x + (bb.x - aa.x) * s), Math.round(aa.y + (bb.y - aa.y) * s), 1, 1, `rgba(170,20,25,${0.16 + 0.14 * p})`);
          }
        }
        g.globalCompositeOperation = 'source-over';
      },
    });

    // --- Atril de escritura (Schreibpult): abre el apartado Schreiben ---
    room.solid(PULT.x - 9, PULT.y - 4, 18, 4);
    room.objects.push({ sortY: PULT.y, bb: [PULT.x - 15, PULT.y - 36, PULT.x + 16, PULT.y + 4], anim: true, m3d: { kind: 'pult', x: PULT.x, z: PULT.y - 3, blob: 10 }, draw(g, t) { pult(g, PULT.x, PULT.y, t); } });
    let P = null, cooldown = 0;
    room.update = (dt, player) => { P = player; cooldown = Math.max(0, cooldown - dt); };
    room.interact('Schreibpult · escribir', '', PULT.x, PULT.y + 6, 24, (api) => {
      if (cooldown > 0) return;
      api.openSchreiben(() => { cooldown = 0.4; if (P) { P.dir = 'up'; P.moving = false; } });
    });
    room.light(PULT.x, PULT.y - 26, 64, 0.8, [255, 190, 130]);
    room.light(RUNES.x, RUNES.y, 80, 0.35, [255, 50, 40], false);

    // --- Pebeteros junto al portón ---
    BRAZ.forEach((B, i) => {
      room.solid(B.x - 5, B.y - 3, 10, 3);
      room.objects.push({ sortY: B.y, bb: [B.x - 8, B.y - 40, B.x + 9, B.y + 3], anim: true, m3d: { kind: 'brazier', x: B.x, z: B.y - 1, seed: i * 5, snow: false, blob: 6 }, draw(g, t) { G.DemonArt.brazier(g, B.x, B.y, t, i * 5); } });
      room.light(B.x, B.y - 16, 76, 0.85, [255, 80, 40]);
    });

    // --- Columnas y huesos ---
    PILLARS.forEach((p, i) => {
      room.solid(p.x - 8, p.y - 5, 16, 5);
      room.objects.push({ sortY: p.y, bb: [p.x - 10, p.y - 55, p.x + 13, p.y + 4], m3d: { kind: 'pillar', x: p.x, z: p.y - 3, seed: i, blob: 12 }, draw(g) { pillar(g, p.x, p.y, i); } });
    });
    for (const [bx, by] of [[2.6 * T, 7.5 * T], [19.4 * T, 8 * T], [7 * T, 11.2 * T]]) {
      const x = Math.round(bx), y = Math.round(by);
      room.solid(x - 8, y - 3, 16, 3);
      room.objects.push({ sortY: y, bb: [x - 12, y - 10, x + 11, y + 3], m3d: { kind: 'bones', x, z: y - 2, blob: 9 }, draw(g) { bones(g, x, y); } });
    }
    room.interact('Calaveras', '«der Schädel» = la calavera · «der Knochen» = el hueso.\nAventureros que no entregaron sus deberes…', 2.6 * T, 7.5 * T, 18);

    // --- Modo 3D (src/world3d.js) ---
    room.mode3d = true;
    room.w3d = {
      kind: 'indoor',
      yaw: 0,
      wallH: 50,
      models: [
        { kind: 'dais', x: RUNES.x, z: RUNES.y, r: 46, blob: 0 },
        ...TORCHES.map((tx) => ({ kind: 'torch', x: Math.round(tx * T), z: 2 * T, blob: 0 })),
      ],
      lights: [
        ...TORCHES.map((tx) => ({ x: Math.round(tx * T), z: 2 * T + 5, h: 32, color: 0xff9a50, intensity: 1.0, distance: 110, glow: 16, flicker: 0.12 })),
        ...BRAZ.map((B) => ({ x: B.x, z: B.y, h: 20, color: 0xff4a24, intensity: 1.4, distance: 120, glow: 22, flicker: 0.2 })),
        { x: PULT.x, z: PULT.y, h: 30, color: 0xffc890, intensity: 1.0, distance: 80, glow: 10, flicker: 0.1 },
        { x: RUNES.x, z: RUNES.y, h: 6, color: 0xff2a20, intensity: 0.8, distance: 70 },
        { x: CX, z: 2 * T + 6, h: 22, color: 0xff3a28, intensity: 0.7, distance: 70 },
      ],
    };
    return room;
  };
})();
