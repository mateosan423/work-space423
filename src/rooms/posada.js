// Mundo A1 · Sala: la Gasthaus zur Hölle (24x15 casillas). La «casa» del mundo A1, como la taberna lo es del B1.
// Paredes de basalto con grietas de lava y cadenas, una barra de piedra negra con runas y jarras-calavera,
// un hogar de lava al fondo, mesas de piedra con velas de calavera, taburetes de hueso, un caldero que burbujea,
// barriles, pebeteros de fuego rojo y un círculo de runas en el suelo. La puerta de abajo vuelve al infierno.
(function () {
  const K = G.RoomKit;
  const { T, OL, rect, ell, rng, pick } = K;
  const MW = 24, MH = 15;
  const WW = MW * T, WH = MH * T;
  const DOOR_TX = 11;
  const CX = 12 * T;
  const HEARTH = { x: 12 * T, z: 2 * T + 6 };
  const BAR = { x0: 2 * T, x1: 9 * T, z: Math.round(4.8 * T) };
  const STOOLS = [3, 4.6, 6.2, 7.8].map((tx) => ({ x: Math.round(tx * T), z: Math.round(6.2 * T) }));
  const TABLES = [{ x: 16 * T, z: 6.5 * T }, { x: 20.5 * T, z: 9.5 * T }, { x: 15.5 * T, z: 11.5 * T }];
  const CAULDRON = { x: 5 * T, z: 11 * T };
  const RUNES = { x: 10.5 * T, z: 9 * T };
  const BARRELS = [[1.8, 2.9], [21.8, 2.9], [21.8, 4.2], [1.8, 13.2]].map(([x, y]) => ({ x: x * T, z: y * T }));
  const BRAZ = [{ x: 7.5 * T, z: 2 * T + 8 }, { x: 16.5 * T, z: 2 * T + 8 }];
  const CHAINS = [[5, 8], [13, 6], [19, 12.5], [9, 12.5]].map(([x, z]) => ({ x: x * T, z: z * T }));

  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(1666);
    // Suelo de losas de basalto con grietas encendidas
    for (let ty = 2; ty < MH - 1; ty++) for (let tx = 1; tx < MW - 1; tx++) {
      const x = tx * T, y = ty * T;
      rect(g, x, y, T, T, pick(r, ['#2a1a18', '#22140f', '#30201c']));
      rect(g, x, y, T, 1, '#3e2a24'); rect(g, x, y + T - 1, T, 1, '#120808');
      if (r() < 0.2) { let cx = x + Math.floor(r() * 12); for (let k = 0; k < 8; k++) { rect(g, cx, y + 3 + k, 1, 1, k % 3 ? '#ff5a1a' : '#a02a08'); cx += r() < 0.5 ? 1 : -1; } }
      if (r() < 0.08) rect(g, x + 4 + Math.floor(r() * 8), y + 4 + Math.floor(r() * 8), 3, 2, '#d8cdb5');
    }
    // alfombra roja desde la puerta
    rect(g, CX - 18, 8 * T, 36, WH - 9 * T, '#5a0c0a'); rect(g, CX - 18, 8 * T, 2, WH - 9 * T, '#c9a227'); rect(g, CX + 16, 8 * T, 2, WH - 9 * T, '#c9a227');
    // Pared del fondo: basalto, estantes con pociones que brillan y calaveras
    rect(g, 0, 0, WW, 2 * T, '#140a08');
    for (let y = 4, row = 0; y < 2 * T - 3; y += 7, row++) for (let x = -(row % 2) * 9; x < WW; x += 18) { rect(g, x + 1, y + 1, 16, 5, pick(r, ['#2a1a18', '#22140f', '#30201c'])); rect(g, x + 1, y + 1, 16, 1, '#3e2a24'); }
    for (const sx of [3 * T, 18 * T]) {
      for (const sy of [10, 20]) {
        rect(g, sx - 30, sy + 6, 60, 2, '#4a2a1c');
        for (let k = 0; k < 9; k++) { const bx = sx - 28 + k * 6.5; if (k % 3 === 1) { rect(g, Math.round(bx), sy, 5, 5, '#d8cdb5'); rect(g, Math.round(bx) + 1, sy + 2, 1, 1, '#1a0806'); rect(g, Math.round(bx) + 3, sy + 2, 1, 1, '#1a0806'); } else { rect(g, Math.round(bx), sy, 3, 6, pick(r, ['#ff3a10', '#ff9a2a', '#7aff5a', '#b04aff'])); rect(g, Math.round(bx) + 1, sy - 2, 1, 2, '#8a8a8a'); } }
      }
    }
    for (let x = 0; x < WW; x += 23) { let cx = x + 6; for (let y = 2; y < 2 * T - 2; y += 2) { rect(g, cx, y, 1, 2, y % 6 ? '#ff5a1a' : '#ffb040'); cx += (x + y) % 3 - 1; } }
    rect(g, 0, 2 * T - 3, WW, 3, '#080404');
    // laterales e inferior
    rect(g, 0, 0, T, WH, '#140a08'); rect(g, WW - T, 0, T, WH, '#140a08'); rect(g, 0, WH - T, WW, T, '#22140f');
    for (let x = 4; x < WW; x += 18) rect(g, x, WH - T + 2, 1, T - 2, '#080404');
    return c;
  }

  const COL2D = { hellBar: '#2c1a17', lavaHearth: '#ff5a1a', hellTable: '#3a2a26', boneStool: '#d8cdb5', cauldron: '#2a2a30', barrel: '#6b4426', brazier: '#ff4a24' };
  function draw2d(g, kind, x, y, s = 6) {
    ell(g, x + 1, y, s, Math.max(1, Math.round(s * 0.35)), 'rgba(0,0,0,0.4)');
    ell(g, x, y - s * 0.6, s + 1, Math.round(s * 0.7) + 1, OL);
    ell(g, x, y - s * 0.6, s, Math.round(s * 0.7), COL2D[kind] || '#555');
  }

  G.Rooms.posada = function () {
    const room = K.makeRoom('posada', 'Gasthaus zur Hölle', MW, MH);
    room.world = 'a1';
    room.darkness = 'rgba(30, 4, 2, 0.5)';
    room.staticCanvas = buildStatic();
    room.spawns = { entrada: { x: CX, y: WH - T - 26, dir: 'up' } };
    const obj = (kind, x, z, m3d, s) => room.objects.push({ sortY: z + 2, m3d: Object.assign({ kind, x, z }, m3d), draw(g) { draw2d(g, kind, x, z + 2, s); } });

    // --- Puerta: vuelve al infierno ---
    room.open(DOOR_TX, MH - 1); room.open(DOOR_TX + 1, MH - 1);
    room.solid(DOOR_TX * T - 2, WH - T, 4, T);
    room.solid((DOOR_TX + 2) * T - 2, WH - T, 4, T);
    room.exit(DOOR_TX * T + 2, WH - 6, 2 * T - 4, 6, 'infierno', 'desdePosada');
    let doorOpen = 0;
    room.under.push({
      draw(g, t, player, dt) {
        const near = Math.abs(player.x - CX) < 22 && player.y > WH - T - 22;
        doorOpen = Math.max(0, Math.min(1, doorOpen + (near ? 1 : -1) * dt * 6));
        K.bottomDoor(g, DOOR_TX * T, WH - T, doorOpen, false);
        if (doorOpen > 0) rect(g, DOOR_TX * T + 2, WH - T + 2, 2 * T - 4, 3, 'rgba(255,90,30,0.3)');
      },
    });
    room.interact('Salir al infierno', '', CX, WH - T - 6, 20, 'infierno:desdePosada');

    // --- Hogar de lava, pebeteros ---
    room.solid(HEARTH.x - 24, 2 * T, 48, 12);
    obj('lavaHearth', HEARTH.x, HEARTH.z, { blob: 0 }, 20);
    room.interact('Hogar de lava', '«der Kamin» = la chimenea · «warm» = cálido.\n«Hier ist es warm.» = Aquí hace calor.', HEARTH.x, HEARTH.z + 14, 22);
    BRAZ.forEach((Bz, i) => { room.solid(Bz.x - 5, Bz.z - 3, 10, 4); obj('brazier', Bz.x, Bz.z, { seed: i * 4, snow: false, blob: 6 }, 6); room.light(Bz.x, Bz.z - 16, 76, 0.85, [255, 80, 40]); });

    // --- Barra y taburetes de hueso ---
    room.solid(BAR.x0, BAR.z - 6, BAR.x1 - BAR.x0, 12);
    obj('hellBar', (BAR.x0 + BAR.x1) / 2, BAR.z, { x0: BAR.x0, x1: BAR.x1, blob: 0 }, 20);
    STOOLS.forEach((S) => { room.solid(S.x - 3, S.z - 2, 6, 3); obj('boneStool', S.x, S.z, { blob: 4 }, 4); });
    room.interact('Barra', '«Hallo! Was möchtest du?» = ¡Hola! ¿Qué quieres?\n«Ich möchte Wasser, bitte.» = Quiero agua, por favor.\n«Danke!» = ¡Gracias!', (BAR.x0 + BAR.x1) / 2, BAR.z + 12, 30);

    // --- Mesas de piedra, caldero, barriles, cadenas, círculo de runas ---
    TABLES.forEach((Tb) => {
      room.solid(Tb.x - 13, Tb.z - 8, 26, 10);
      obj('hellTable', Tb.x, Tb.z, { blob: 14 }, 13);
      for (const sx of [-1, 1]) { room.solid(Tb.x + sx * 19 - 3, Tb.z - 2, 6, 3); obj('boneStool', Tb.x + sx * 19, Tb.z, { blob: 4 }, 4); }
    });
    room.interact('Mesa', '«der Tisch» = la mesa · «der Stuhl» = la silla.\n«Setz dich!» = ¡Siéntate!', TABLES[0].x, TABLES[0].z + 10, 20);
    room.solid(CAULDRON.x - 9, CAULDRON.z - 6, 18, 9);
    obj('cauldron', CAULDRON.x, CAULDRON.z, { blob: 10 }, 9);
    room.interact('Caldero', '«die Suppe» = la sopa · «rot» = rojo.\n«Die Suppe ist heiß!» = ¡La sopa está caliente!', CAULDRON.x, CAULDRON.z + 12, 20);
    room.light(CAULDRON.x, CAULDRON.z - 8, 70, 0.8, [255, 90, 40]);
    BARRELS.forEach((Br) => { room.solid(Br.x - 6, Br.z - 4, 12, 5); obj('barrel', Br.x, Br.z, { blob: 7 }, 6); });
    room.interact('Runas', '«eins, zwei, drei, vier, fünf» = uno, dos, tres, cuatro, cinco.\nCuenta las runas del círculo.', RUNES.x, RUNES.z + 26, 24);

    // --- Modo 3D ---
    room.mode3d = true;
    room.w3d = {
      kind: 'indoor',
      yaw: 0,
      wallH: 54,
      sideStyle: 'hell',
      fog: 0x120404,
      hemi: [0xc06a4a, 0x200604, 0.5],
      models: [
        { kind: 'dais', x: RUNES.x, z: RUNES.z, r: 30, blob: 0 },
        ...CHAINS.map((Ch) => ({ kind: 'chains', x: Ch.x, z: Ch.z, h: 22 + (Ch.x % 3) * 4, top: 60, blob: 0 })),
        ...[3, 7, 17, 21].map((tx) => ({ kind: 'torch', x: tx * T, z: 2 * T, blob: 0 })),
      ],
      lights: [
        { x: HEARTH.x, z: HEARTH.z + 8, h: 12, color: 0xff5a1a, intensity: 1.8, distance: 170, glow: 34, flicker: 0.2 },
        ...BRAZ.map((Bz) => ({ x: Bz.x, z: Bz.z, h: 20, color: 0xff4a24, intensity: 1.2, distance: 110, glow: 22, flicker: 0.2 })),
        ...TABLES.map((Tb) => ({ x: Tb.x + 4, z: Tb.z, h: 22, color: 0xffa050, intensity: 0.8, distance: 70, flicker: 0.12 })),
        { x: CAULDRON.x, z: CAULDRON.z, h: 14, color: 0xff6a2a, intensity: 1.0, distance: 80, flicker: 0.2 },
        { x: RUNES.x, z: RUNES.z, h: 6, color: 0xff2a20, intensity: 0.8, distance: 70 },
        ...[3, 7, 17, 21].map((tx) => ({ x: tx * T, z: 2 * T + 5, h: 32, color: 0xff9a50, intensity: 0.9, distance: 100, glow: 14, flicker: 0.12 })),
      ],
    };
    return room;
  };
})();
