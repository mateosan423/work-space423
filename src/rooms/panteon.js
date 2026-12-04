// Mundo A2 · Sala: El panteón (24x15 casillas). El interior del templo de Atlantis: es la «casa» del mundo A2,
// como la taberna lo es del B1. Suelo de mármol con un mosaico del mar, dos filas de columnas, la estatua
// de Poseidón al fondo entre dos pebeteros de fuego azul, ánforas y bancos de mármol. Por el óculo del techo
// entra un haz de luz del mar. La puerta de abajo vuelve a la ciudad.
(function () {
  const K = G.RoomKit;
  const { T, OL, rect, ell, rng, pick } = K;
  const MW = 24, MH = 15;
  const WW = MW * T, WH = MH * T;
  const DOOR_TX = 11;
  const CX = 12 * T;
  const OCULUS = { x: CX, z: 8.4 * T };
  const STATUE = { x: CX, z: 3 * T + 10 };
  const COLS = [5, 8, 11].flatMap((ty) => [{ x: 4.5 * T, z: ty * T }, { x: 19.5 * T, z: ty * T }]);
  const FIRES = [{ x: 8 * T, z: 3 * T + 6 }, { x: 16 * T, z: 3 * T + 6 }];
  const AMPHORAS = [[2.2, 3.4], [21.8, 3.4], [2.2, 13], [21.8, 13], [2.8, 3.6]].slice(0, 4).map(([x, y]) => ({ x: x * T, z: y * T }));
  const BENCHES = [{ x: 7.5 * T, z: 12.6 * T }, { x: 16.5 * T, z: 12.6 * T }];

  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(331);
    // Suelo de losas de mármol (crema y gris alternas)
    for (let ty = 2; ty < MH - 1; ty++) for (let tx = 1; tx < MW - 1; tx++) {
      const x = tx * T, y = ty * T;
      rect(g, x, y, T, T, (tx + ty) % 2 ? pick(r, ['#e6e1d6', '#e9e4da', '#ddd7ca']) : pick(r, ['#b9b3a6', '#c2bcae', '#b2ac9f']));
      rect(g, x, y, T, 1, '#f4f0e8'); rect(g, x, y + T - 1, T, 1, '#8a8478');
      if (r() < 0.25) rect(g, x + 3 + Math.floor(r() * 9), y + 4 + Math.floor(r() * 8), 4, 1, '#a8a294');
    }
    // Greca alrededor del suelo
    const bx0 = T + 6, by0 = 2 * T + 6, bx1 = WW - T - 6, by1 = WH - T - 6;
    for (let x = bx0; x < bx1; x += 8) for (const y of [by0, by1 - 6]) { rect(g, x, y, 8, 6, '#e6e1d6'); rect(g, x + 1, y + 1, 5, 1, '#2a5a7a'); rect(g, x + 5, y + 1, 1, 4, '#2a5a7a'); rect(g, x + 2, y + 4, 4, 1, '#2a5a7a'); }
    // Mosaico central: el mar con un pulpo, peces y olas (teselas azules y blancas)
    const { x: ox, z: oz } = OCULUS;
    ell(g, ox, oz, 58, 34, '#c9a227'); ell(g, ox, oz, 56, 32, '#1f4f74'); ell(g, ox, oz, 50, 28, '#2a6a96');
    for (let a = 0; a < Math.PI * 2; a += 0.22) rect(g, Math.round(ox + Math.cos(a) * 53), Math.round(oz + Math.sin(a) * 30), 2, 2, '#e6e1d6');   // espuma
    for (let k = 0; k < 8; k++) {                                         // pulpo
      const a = (k / 8) * Math.PI * 2;
      for (let s = 6; s < 22; s++) rect(g, Math.round(ox + Math.cos(a + s * 0.06) * s), Math.round(oz + Math.sin(a + s * 0.06) * s * 0.6), 2, 2, '#d8603a');
    }
    ell(g, ox, oz, 7, 5, '#e0703a'); rect(g, ox - 3, oz - 1, 1, 1, '#1a1a22'); rect(g, ox + 2, oz - 1, 1, 1, '#1a1a22');
    for (const [fx, fz, col] of [[ox - 36, oz - 10, '#f0d030'], [ox + 32, oz + 12, '#f07aa0'], [ox + 30, oz - 14, '#e6e1d6'], [ox - 30, oz + 14, '#3ad0c0']]) {
      rect(g, fx - 3, fz - 1, 6, 3, col); rect(g, fx + 3, fz - 2, 2, 5, col); rect(g, fx - 2, fz, 1, 1, '#1a1a22');
    }
    // Pared del fondo (franja de arriba): sillares, friso con grecas y dos nichos con conchas
    rect(g, 0, 0, WW, 2 * T, '#b9b3a6');
    for (let y = 6, row = 0; y < 2 * T - 3; y += 7, row++) for (let x = -(row % 2) * 11; x < WW; x += 22) {
      rect(g, x + 1, y + 1, 20, 5, pick(r, ['#e6e1d6', '#ddd7ca', '#e9e4da'])); rect(g, x + 1, y + 1, 20, 1, '#f4f0e8');
    }
    rect(g, 0, 0, WW, 6, '#e6e1d6'); rect(g, 0, 0, WW, 1, '#c9a227'); rect(g, 0, 5, WW, 1, '#c9a227');
    for (let x = 0; x < WW; x += 8) { rect(g, x + 1, 1, 5, 1, '#2a5a7a'); rect(g, x + 5, 1, 1, 3, '#2a5a7a'); rect(g, x + 2, 3, 4, 1, '#2a5a7a'); }
    for (const nx of [5 * T, 19 * T]) {
      rect(g, nx - 9, 9, 18, 21, '#8a8478'); rect(g, nx - 8, 10, 16, 20, '#1f4f74');
      for (let k = 0; k < 5; k++) rect(g, nx - 6 + k * 3, 14 + Math.abs(2 - k), 2, 9 - Math.abs(2 - k) * 2, '#f0c8b0');     // concha
      rect(g, nx - 7, 24, 14, 2, '#e8b090');
    }
    rect(g, 0, 2 * T - 3, WW, 3, '#8a8478');
    // Laterales e inferior (el 3D las hace paredes)
    rect(g, 0, 0, T, WH, '#8a8478'); rect(g, WW - T, 0, T, WH, '#8a8478'); rect(g, 0, WH - T, WW, T, '#b9b3a6');
    for (let x = 4; x < WW; x += 22) rect(g, x, WH - T + 2, 1, T - 2, '#8a8478');
    return c;
  }

  const COL2D = { column: '#efeae0', amphora: '#b8643a', mbench: '#e6e1d6', bluefire: '#5ae0ff', statue: '#efeae0' };
  function draw2d(g, kind, x, y, s = 6) {
    ell(g, x + 1, y, s, Math.max(1, Math.round(s * 0.35)), 'rgba(0,20,30,0.3)');
    if (kind === 'column') { rect(g, x - 6, y - 52, 12, 52, OL); rect(g, x - 5, y - 51, 10, 50, COL2D.column); rect(g, x + 2, y - 51, 2, 50, '#c9c3b6'); rect(g, x - 7, y - 56, 14, 5, '#e6e1d6'); return; }
    if (kind === 'bluefire') { rect(g, x - 2, y - 14, 4, 14, '#c9a227'); K.flame(g, x, y - 15, 9, 3); return; }
    ell(g, x, y - s * 0.7, s + 1, Math.round(s * 0.8) + 1, OL);
    ell(g, x, y - s * 0.7, s, Math.round(s * 0.8), COL2D[kind] || '#ccc');
  }

  G.Rooms.panteon = function () {
    const room = K.makeRoom('panteon', 'El panteón · Der Tempel', MW, MH);
    room.world = 'a2';
    room.darkness = 'rgba(0, 24, 36, 0.4)';
    room.staticCanvas = buildStatic();
    room.spawns = { entrada: { x: CX, y: WH - T - 26, dir: 'up' } };
    const obj = (kind, x, z, m3d, s) => room.objects.push({ sortY: z + 2, m3d: Object.assign({ kind, x, z }, m3d), draw(g) { draw2d(g, kind, x, z + 2, s); } });

    // --- Puerta de abajo: vuelve a la ciudad ---
    room.open(DOOR_TX, MH - 1); room.open(DOOR_TX + 1, MH - 1);
    room.solid(DOOR_TX * T - 2, WH - T, 4, T);
    room.solid((DOOR_TX + 2) * T - 2, WH - T, 4, T);
    room.exit(DOOR_TX * T + 2, WH - 6, 2 * T - 4, 6, 'atlantis', 'desdePanteon');
    let doorOpen = 0;
    room.under.push({
      draw(g, t, player, dt) {
        const near = Math.abs(player.x - CX) < 22 && player.y > WH - T - 22;
        doorOpen = Math.max(0, Math.min(1, doorOpen + (near ? 1 : -1) * dt * 6));
        K.bottomDoor(g, DOOR_TX * T, WH - T, doorOpen, false);
        if (doorOpen > 0) rect(g, DOOR_TX * T + 2, WH - T + 2, 2 * T - 4, 3, 'rgba(90,220,255,0.18)');   // el azul del mar
      },
    });
    room.interact('Salir a Atlantis', '', CX, WH - T - 6, 20, 'atlantis:desdePanteon');

    // --- Estatua de Poseidón y pebeteros de fuego azul ---
    room.solid(STATUE.x - 10, STATUE.z - 10, 20, 12);
    obj('statue', STATUE.x, STATUE.z - 2, { s: 1.15, blob: 0 }, 9);
    room.interact('Poseidón', '«Hallo! Ich bin Poseidon.» = ¡Hola! Soy Poseidón.\n«Wie heißt du?» = ¿Cómo te llamas?\n«Ich heiße …» = Me llamo …', STATUE.x, STATUE.z + 10, 24);
    FIRES.forEach((F, i) => {
      room.solid(F.x - 5, F.z - 4, 10, 5);
      obj('bluefire', F.x, F.z, { seed: i * 3, blob: 6 }, 5);
      room.light(F.x, F.z - 16, 76, 0.85, [90, 200, 255]);
    });

    // --- Columnas, ánforas y bancos ---
    COLS.forEach((C, i) => { room.solid(C.x - 7, C.z - 5, 14, 7); obj('column', C.x, C.z, { h: 52, seed: i, blob: 9 }, 9); });
    room.interact('Columna', '«die Säule» = la columna · «groß» = grande.\n«Eins, zwei, drei …» = uno, dos, tres … ¿Cuántas columnas hay? «sechs» = seis.', COLS[2].x + 14, COLS[2].z, 18);
    AMPHORAS.forEach((A, i) => { room.solid(A.x - 4, A.z - 3, 8, 5); obj('amphora', A.x, A.z, { seed: i, blob: 5 }, 4); });
    room.interact('Ánfora', '«die Amphore» = el ánfora.\n«Was ist das?» = ¿Qué es esto?', AMPHORAS[0].x + 8, AMPHORAS[0].z + 4, 16);
    BENCHES.forEach((Bn) => { room.solid(Bn.x - 13, Bn.z - 4, 26, 6); obj('mbench', Bn.x, Bn.z, { blob: 12 }, 12); });
    room.interact('Banco', '«die Bank» = el banco.\n«Setz dich!» = ¡Siéntate!', BENCHES[0].x, BENCHES[0].z + 6, 18);
    room.interact('Mosaico', '«das Mosaik» = el mosaico.\n«der Krake» = el pulpo · «der Fisch» = el pez · «das Wasser» = el agua.', OCULUS.x, OCULUS.z + 10, 30);

    // --- Modo 3D ---
    room.mode3d = true;
    room.w3d = {
      kind: 'indoor',
      yaw: 0,
      wallH: 64,
      sideStyle: 'marble',
      fog: 0x061820,
      hemi: [0x9ad8e8, 0x1a2a2e, 0.62],
      models: [{ kind: 'shaft', x: OCULUS.x, z: OCULUS.z, r: 14, h: 44, blob: 0 }],
      lights: [
        { x: OCULUS.x, z: OCULUS.z, h: 60, color: 0xbff4ff, intensity: 1.0, distance: 150 },
        ...FIRES.map((F) => ({ x: F.x, z: F.z, h: 20, color: 0x5ad0ff, intensity: 1.3, distance: 120, glow: 22, flicker: 0.18 })),
        { x: STATUE.x, z: STATUE.z + 16, h: 40, color: 0xfff0d0, intensity: 0.7, distance: 90 },
        { x: CX, z: WH - T - 20, h: 30, color: 0x9ad8ff, intensity: 0.6, distance: 110 },
      ],
    };
    return room;
  };
})();
