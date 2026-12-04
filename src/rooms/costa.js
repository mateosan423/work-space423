// Sala: La costa (48x22 casillas). Al este de las afueras: un camino ancho cruza el bosque nevado hasta
// una escalera de piedra tallada en el acantilado; abajo hay una playa de arena con nieve, una hoguera,
// una barca varada, un muelle de madera y el mar abierto hasta perderse en la noche.
// En 3D el terreno tiene alturas de verdad (room.w3d.heightAt): la playa está 40 px por debajo del bosque.
(function () {
  const K = G.RoomKit;
  const { T, OL, rect, ell, rng } = K;
  const MW = 48, MH = 22;
  const WW = MW * T, WH = MH * T;

  // Camino del bosque (eje horizontal) y escalera
  const RZ = 11 * T;                                   // eje del camino
  const ROAD_W = 22;                                   // medio ancho del camino
  const CX = 21 * T;                                   // arriba de la escalera (borde del bosque)
  const N_STEPS = 12, SD = 8;                          // escalones y su fondo
  const CE = CX + N_STEPS * SD;                        // pie del acantilado (empieza la playa)
  const DROP = 40;                                     // altura del acantilado
  const SZ0 = RZ - 28, SZ1 = RZ + 28;                  // canal de la escalera (con sus muretes)
  const WALL = 6;                                      // grosor de los muretes
  const stepTop = (i) => -Math.round(((i + 1) * DROP / (N_STEPS + 1)) * 10) / 10;

  // Orilla del mar (ondulada) y muelle
  const S0 = 38 * T;
  const shore = (z) => S0 + 9 * Math.sin(z * 0.021 + 1) + 5 * Math.sin(z * 0.053);
  const PIER = { x0: 35 * T, x1: 46 * T, z0: 15 * T, z1: 15 * T + 22, y: 5 };

  // Altura del suelo en cada punto (0 = bosque; -DROP = playa)
  function heightAt(x, z) {
    if (x < CX) return 0;
    if (x < CE) {
      if (z > SZ0 && z < SZ1) return stepTop(Math.min(N_STEPS - 1, Math.floor((x - CX) / SD)));
      return 0;
    }
    if (x >= PIER.x0 && x <= PIER.x1 + 2 && z >= PIER.z0 && z <= PIER.z1) return -DROP + PIER.y;
    return -DROP;
  }

  // Elementos (x, y = base / pies)
  const LAMPS = [
    [4.5 * T, RZ - 30], [10.5 * T, RZ + 32], [16 * T, RZ - 30],
    [CX - 7, SZ0 - 6], [CX - 7, SZ1 + 8],                         // arriba de la escalera
    [CE + 14, SZ0 - 2], [CE + 14, SZ1 + 6],                       // al pie de la escalera
    [PIER.x0 + 76, PIER.z0 + 2], [PIER.x1 - 6, PIER.z0 + 2],      // en el muelle
  ].map(([x, y]) => ({ x: Math.round(x), y: Math.round(y) }));
  const CAMP = { x: 32 * T, y: Math.round(6.5 * T) };
  const BOAT = { x: 32 * T, y: Math.round(18.2 * T) };
  const BENCH = { x: 8 * T, y: RZ - 34 };
  const SIGN_TOP = { x: 2.5 * T, y: RZ - 30 };
  const SIGN_BEACH = { x: CE + 30, y: SZ1 + 22 };
  const ROCKS = [
    [CE + 10, 4 * T, 7], [CE + 8, 6.2 * T, 5], [CE + 12, 17 * T, 8], [CE + 9, 19.5 * T, 5],
    [S0 - 6, 3.4 * T, 6], [S0 + 6, 9.2 * T, 7], [S0 - 2, 20 * T, 6], [S0 + 22, 12.2 * T, 5],
    [7 * T, RZ + 46, 5], [14 * T, RZ - 52, 6], [CX + 30, 4 * T, 6], [CX + 52, 18.5 * T, 7],
  ].map(([x, y, r]) => ({ x: Math.round(x), y: Math.round(y), r }));
  const DRIFT = [{ x: 28.5 * T, y: Math.round(14.2 * T), len: 18 }, { x: 35 * T, y: Math.round(4.8 * T), len: 14 }];
  const CRATES = [{ x: PIER.x1 - 22, y: PIER.z1 - 3 }, { x: PIER.x1 - 34, y: PIER.z1 - 4 }];

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const SN = { sh: 'rgba(80,100,140,0.28)' };

  // ---------------------------------------------------------------------------
  // Lienzo estático: bosque nevado, camino, escalera, playa y mar (vista 2D y suelo del 3D)
  // ---------------------------------------------------------------------------
  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(777);
    const img = g.createImageData(WW, WH);
    const px = img.data;
    const SNOW = [[205, 217, 230], [211, 223, 235], [199, 212, 226]];
    const ROAD = [[176, 192, 211], [171, 187, 207], [182, 197, 215]];
    const SAND = [[168, 160, 146], [174, 166, 151], [162, 154, 141]];
    const WET = [[128, 122, 114], [134, 128, 119], [122, 117, 110]];
    const SEA = [[20, 41, 74], [22, 45, 80], [18, 38, 70]];
    for (let y = 0; y < WH; y += 2) {
      for (let x = 0; x < WW; x += 2) {
        const n = hash(x >> 1, y >> 1);
        const wob = (hash(x >> 3, y >> 3) - 0.5) * 5;
        let col;
        if (x < CE) {
          const inCh = x >= CX && y > SZ0 && y < SZ1;
          if (inCh) {
            if (y < SZ0 + WALL || y >= SZ1 - WALL) col = n < 0.5 ? [120, 124, 136] : [112, 116, 128];      // murete
            else {
              const lx = (x - CX) % SD;
              col = lx < 2 ? [88, 92, 104] : lx < 4 ? [196, 206, 220] : n < 0.5 ? [132, 137, 150] : [124, 129, 142];
            }
          } else {
            // ancho del camino: se abre un poco al acercarse a la escalera
            const hw = ROAD_W + (x > CX - 3 * T ? (x - (CX - 3 * T)) * 0.12 : 0);
            const d = Math.abs(y - RZ + Math.sin(x * 0.02) * 3) + wob;
            if (x < CX + 2 && d < hw - 2) col = ROAD[Math.floor(n * 3)];
            else if (x < CX + 2 && d < hw) col = [159, 176, 198];
            else {
              col = SNOW[Math.floor(n * 3)];
              const wave = Math.sin(x * 0.045 + Math.sin(y * 0.06) * 2) * Math.sin(y * 0.05 + x * 0.01);
              if (wave > 0.75) col = [222, 232, 242]; else if (wave < -0.8) col = [189, 203, 220];
            }
          }
        } else {
          const s = shore(y) + wob * 0.6;
          if (x > s + 1) col = SEA[Math.floor(n * 3)];
          else if (x > s - 10) col = WET[Math.floor(n * 3)];
          else {
            col = SAND[Math.floor(n * 3)];
            // nieve sobre la arena, más cerca del acantilado
            const sn = (CE + 60 - x) / 60 + (hash(x >> 3, y >> 3) - 0.5) * 0.7 + (n - 0.5) * 0.5;
            if (sn > 0.35) col = n < 0.5 ? [196, 205, 216] : [188, 198, 210];
            // sombra al pie del acantilado
            if (x < CE + 14 && (y < SZ0 || y > SZ1)) col = col.map((v) => Math.round(v * 0.72));
          }
        }
        for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) {
          const i = ((y + yy) * WW + x + xx) * 4;
          px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255;
        }
      }
    }
    g.putImageData(img, 0, 0);

    // Borde del acantilado (vista 2D): roca con nieve
    for (let y = 0; y < WH; y += 2) {
      if (y > SZ0 && y < SZ1) continue;
      const j = Math.round(hash(3, y >> 2) * 3);
      rect(g, CE - 4 + j, y, 8, 2, '#4a4e5c');
      rect(g, CE - 4 + j, y, 2, 2, '#e6eef6');
      rect(g, CE + 4 + j, y, 2, 2, '#2e3240');
    }
    // Huellas viejas en el camino, brillos de la nieve
    for (let i = 0; i < 220; i++) {
      const x = Math.floor(r() * CX), y = RZ - ROAD_W + 4 + Math.floor(r() * (ROAD_W * 2 - 8));
      rect(g, x, y, 2, 1, '#9cadc3');
    }
    for (let i = 0; i < 380; i++) {
      const x = Math.floor(r() * CE), y = Math.floor(r() * WH);
      if (Math.abs(y - RZ) > ROAD_W + 2) rect(g, x, y, 1, 1, r() < 0.7 ? '#f2f7fc' : '#ffffff');
    }
    // Montículos de nieve en el bosque
    for (let i = 0; i < 22; i++) {
      const x = 12 + Math.floor(r() * (CX - 24)), y = 2 * T + 8 + Math.floor(r() * (WH - 3 * T - 8));
      if (Math.abs(y - RZ) < ROAD_W + 10) continue;
      const w = 5 + Math.floor(r() * 7);
      ell(g, x, y + 1, w, 2, '#b2c2d6'); ell(g, x, y - 1, w, 2, '#e4edf6');
      rect(g, x - Math.floor(w / 2), y - 2, Math.floor(w / 2), 1, '#ffffff');
    }
    // Playa: conchas, guijarros y una línea de algas donde llega la marea alta
    for (let i = 0; i < 90; i++) {
      const y = 2 * T + Math.floor(r() * (WH - 3 * T)), x = Math.round(shore(y) - 18 - r() * 10);
      rect(g, x, y, 2 + Math.floor(r() * 3), 1, r() < 0.5 ? '#3c4a34' : '#4a5a3a');
    }
    for (let i = 0; i < 70; i++) {
      const y = 2 * T + Math.floor(r() * (WH - 3 * T)), x = CE + 16 + Math.floor(r() * (shore(y) - CE - 30));
      const k = r();
      if (k < 0.35) { rect(g, x, y, 2, 2, '#e8ddd0'); rect(g, x, y, 1, 1, '#ffffff'); }        // concha
      else if (k < 0.7) rect(g, x, y, 2, 1, '#6d6a66');                                       // guijarro
      else { rect(g, x, y, 1, 1, '#f2f7fc'); }
    }
    // Huellas de gaviota
    for (let i = 0; i < 12; i++) { const x = 30 * T + i * 7, y = Math.round(11 * T + Math.sin(i * 0.7) * 5); rect(g, x, y, 1, 1, '#7a746a'); rect(g, x + 1, y + 1, 1, 1, '#7a746a'); rect(g, x - 1, y + 1, 1, 1, '#7a746a'); }
    // Espuma en la orilla (2D)
    for (let y = 0; y < WH; y += 2) {
      const s = Math.round(shore(y));
      rect(g, s, y, 2, 2, '#dce8f2');
      rect(g, s + 2, y, 3, 2, '#5f86a8');
      if (hash(y, 9) < 0.4) rect(g, s + 9 + Math.floor(hash(y, 4) * 6), y, 3, 1, '#3c6390');
    }
    // Reflejos en el agua
    for (let i = 0; i < 160; i++) {
      const y = Math.floor(r() * WH), x = Math.round(shore(y) + 14 + r() * (WW - shore(y)));
      rect(g, x, y, 2 + Math.floor(r() * 4), 1, r() < 0.7 ? '#2c4f7a' : '#6f93b4');
    }
    return c;
  }

  // Pino nevado 2D (el mismo que el de las afueras)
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
      if (L === layers - 1) { rect(c, x - 1, ly, 3, 3, '#f4f8fb'); rect(c, x, ly - 1, 1, 1, OL); }
    }
  }

  // ---------------------------------------------------------------------------
  // Sala
  // ---------------------------------------------------------------------------
  G.Rooms.costa = function () {
    const room = K.makeRoom('costa', 'La costa · Die Küste', MW, MH);
    const r = rng(9091);
    room.darkness = 'rgba(6, 12, 34, 0.56)';
    room.staticCanvas = buildStatic();
    room.spawns = {
      desdeAfueras: { x: T + 12, y: RZ + 4, dir: 'right' },
      desdeMar: { x: S0 - 48, y: 10 * T, dir: 'left' },          // la ballena de Atlantis te deja en la playa
    };

    // --- Salida al oeste: vuelve a las afueras ---
    for (let ty = Math.floor((RZ - ROAD_W) / T); ty <= Math.floor((RZ + ROAD_W) / T); ty++) room.open(0, ty);
    room.exit(0, RZ - ROAD_W, 5, ROAD_W * 2, 'afueras', 'desdeCosta');
    room.interact('Camino a las afueras', '', T, RZ, 20, 'afueras:desdeCosta');

    const busy = [CAMP, BOAT, BENCH, SIGN_TOP, ...LAMPS, ...ROCKS].map((p) => ({ x: p.x, y: p.y }));
    const near = (x, y, d) => busy.some((p) => Math.hypot(p.x - x, p.y - y) < d);

    // --- Acantilado: solo se baja por la escalera ---
    room.solid(CX, 0, CE + 6 - CX, SZ0 + WALL);
    room.solid(CX, SZ1 - WALL, CE + 6 - CX, WH - SZ1 + WALL);
    room.interact('Escalera', '«die Treppe» = la escalera · «die Stufe» = el escalón.\n«hinuntergehen» = bajar · «hinaufgehen» = subir.', CX + 6, RZ, 22);
    room.interact('Acantilado', '«die Klippe» = el acantilado.\nDesde aquí arriba se ve todo el mar: «das Meer».', CX - 10, SZ0 - 2, 16);

    // --- Mar: no se puede entrar (salvo por el muelle) ---
    for (let y = 0; y < WH; y += 2) {
      if (y >= PIER.z0 + 3 && y + 2 <= PIER.z1 - 3) room.solid(PIER.x1, y, WW - PIER.x1, 2);
      else room.solid(Math.round(shore(y)) + 2, y, WW, 2);
    }
    room.interact('El mar', '«das Meer» = el mar · «die Welle» = la ola.\n«der Strand» = la playa · «der Sand» = la arena.\nBajo el agua duerme Atlantis (mundo A2): toca el agua para bajar.', S0 - 20, 10 * T, 22);
    // Tocar el agua (la orilla o el final del muelle) carga el mundo A2: Atlantis
    for (let y = 0; y < WH; y += 4) {
      if (y >= PIER.z0 && y < PIER.z1) continue;
      const s = Math.min(shore(y), shore(y + 2), shore(y + 4));
      room.exit(Math.round(s) - 1, y, 4, 4, 'atlantis', 'desdeSuperficie');
    }
    room.exit(PIER.x1 - 3, PIER.z0 + 3, 4, PIER.z1 - PIER.z0 - 6, 'atlantis', 'desdeSuperficie');

    // --- Faroles ---
    LAMPS.forEach((L, i) => {
      room.solid(L.x - 2, L.y - 2, 4, 2);
      room.objects.push({
        sortY: L.y, bb: [L.x - 6, L.y - 38, L.x + 7, L.y + 2], anim: true, m3d: { kind: 'lamp', x: L.x, z: L.y, blob: 5 },
        draw(g, t) {
          const x = L.x, y = L.y;
          ell(g, x + 1, y, 4, 1, SN.sh);
          rect(g, x - 2, y - 3, 5, 3, OL); rect(g, x - 1, y - 2, 3, 2, '#2e2e34');
          rect(g, x - 1, y - 24, 3, 22, OL); rect(g, x, y - 23, 1, 21, '#3a3a42');
          rect(g, x - 3, y - 26, 7, 2, OL);
          rect(g, x - 3, y - 33, 7, 8, OL);
          const fl = Math.floor(t * 7 + i * 2) % 5 === 0;
          rect(g, x - 2, y - 32, 5, 6, fl ? '#ffe39a' : '#ffd27a');
          rect(g, x - 1, y - 31, 3, 3, '#fff6d0');
          rect(g, x - 4, y - 35, 9, 2, OL); rect(g, x - 3, y - 35, 7, 1, '#eef4f9');
        },
      });
      room.light(L.x, L.y - 28, 78, 0.85, [255, 190, 110]);
    });

    // --- Poste indicador al empezar el camino y cartel en la playa ---
    for (const [S, txt] of [[SIGN_TOP, '«der Wegweiser» = el poste indicador.\n«Zum Strand» = hacia la playa · «Zur Taberna» = hacia la taberna.'], [SIGN_BEACH, '«Willkommen am Strand!» = ¡Bienvenido a la playa!\n«die Küste» = la costa.']]) {
      const { x, y } = S;
      room.solid(x - 2, y - 2, 4, 2);
      room.objects.push({
        sortY: y, bb: [x - 13, y - 21, x + 10, y + 1], m3d: { kind: 'signpost', x, z: y - 1, blob: 4 },
        draw(g) {
          rect(g, x - 1, y - 20, 3, 20, OL); rect(g, x, y - 19, 1, 19, '#6b4426');
          rect(g, x - 10, y - 20, 16, 7, OL); rect(g, x - 9, y - 19, 14, 5, '#8b5a32');
          rect(g, x - 9, y - 20, 14, 1, '#eef4f9');
        },
      });
      room.interact('Cartel', txt, x, y - 2, 18);
    }

    // --- Banco junto al camino ---
    {
      const { x, y } = BENCH;
      room.solid(x - 11, y - 4, 22, 4);
      room.objects.push({
        sortY: y, bb: [x - 12, y - 14, x + 12, y + 2], m3d: { kind: 'bench', x, z: y - 2, blob: 11 },
        draw(g) {
          rect(g, x - 11, y - 6, 22, 4, OL); rect(g, x - 10, y - 5, 20, 2, '#7a4c2a'); rect(g, x - 10, y - 6, 20, 1, '#eef4f9');
          rect(g, x - 11, y - 13, 22, 4, OL); rect(g, x - 10, y - 12, 20, 2, '#6b4426');
        },
      });
      room.interact('Banco', '«die Bank» = el banco.\n«der Weg» = el camino · «breit» = ancho · «der Wald» = el bosque.', x, y - 3, 20);
    }

    // --- Rocas (en el bosque, al pie del acantilado y en la orilla) ---
    ROCKS.forEach((R, i) => {
      room.solid(R.x - R.r + 1, R.y - 3, R.r * 2 - 2, 4);
      room.objects.push({
        sortY: R.y, bb: [R.x - R.r - 1, R.y - R.r - 4, R.x + R.r + 1, R.y + 2], m3d: { kind: 'rock', x: R.x, z: R.y - 1, r: R.r, seed: i, snow: R.x < CE + 20, blob: R.r + 2 },
        draw(g) {
          ell(g, R.x, R.y - 2, R.r + 1, Math.round(R.r * 0.6) + 1, OL);
          ell(g, R.x, R.y - 2, R.r, Math.round(R.r * 0.6), '#5b6070');
          ell(g, R.x - 1, R.y - 4, R.r - 2, 2, R.x < CE + 20 ? '#eef4f9' : '#7a8090');
        },
      });
    });
    room.interact('Roca', '«der Felsen» = la roca · «der Stein» = la piedra.', ROCKS[4].x, ROCKS[4].y - 2, 16);

    // --- Hoguera en la playa, con troncos ---
    {
      const { x, y } = CAMP;
      room.solid(x - 8, y - 4, 16, 6);
      room.objects.push({
        sortY: y, bb: [x - 13, y - 42, x + 13, y + 6], anim: true, m3d: { kind: 'campfire', x, z: y - 2, blob: 14, sand: true },
        draw(g, t) {
          ell(g, x, y - 1, 9, 3, '#3a2a22');
          const f = Math.floor(t * 10);
          K.flame(g, x - 3, y - 4, 7 + (f % 3), 2);
          K.flame(g, x + 3, y - 4, 6 + ((f + 1) % 3), 2);
          K.flame(g, x, y - 5, 10 + ((f + 2) % 3), 3);
        },
      });
      room.light(x, y - 8, 105, 0.95, [255, 150, 70]);
      for (const [lx, ly, len] of [[x - 22, y + 1, 14], [x + 9, y + 1, 14], [x - 7, y + 14, 14]]) {
        room.solid(lx, ly - 4, len, 4);
        room.objects.push({
          sortY: ly, bb: [lx - 1, ly - 6, lx + len + 1, ly + 2], m3d: { kind: 'log', x: lx + len / 2, z: ly - 2, len, blob: 7 },
          draw(g) { rect(g, lx, ly - 5, len, 5, OL); rect(g, lx + 1, ly - 4, len - 2, 3, '#7a4c2a'); },
        });
      }
      room.interact('Hoguera', '«das Feuer» = el fuego · «die Flamme» = la llama.\nAquí abajo el viento del mar sopla frío: «windig» = ventoso.', x, y - 4, 26);
    }

    // --- Troncos que ha traído el mar ---
    for (const D of DRIFT) {
      const { x, y, len } = D;
      room.solid(x - len / 2, y - 4, len, 4);
      room.objects.push({
        sortY: y, bb: [x - len / 2 - 1, y - 6, x + len / 2 + 1, y + 2], m3d: { kind: 'log', x, z: y - 2, len, blob: 7, bare: true },
        draw(g) { rect(g, x - len / 2, y - 5, len, 5, OL); rect(g, x - len / 2 + 1, y - 4, len - 2, 3, '#8a7a66'); },
      });
    }
    room.interact('Madera', '«das Treibholz» = la madera que trae el mar.', DRIFT[0].x, DRIFT[0].y - 2, 16);

    // --- Barca varada en la arena ---
    {
      const { x, y } = BOAT;
      room.solid(x - 20, y - 8, 40, 10);
      room.objects.push({
        sortY: y, bb: [x - 24, y - 16, x + 24, y + 4], m3d: { kind: 'boat', x, z: y - 4, ry: 0.22, blob: 0 },
        draw(g) {
          ell(g, x, y - 3, 22, 7, OL); ell(g, x, y - 4, 20, 6, '#6b4426'); ell(g, x, y - 5, 16, 4, '#3e2615');
          rect(g, x - 8, y - 7, 2, 6, '#8b5a32'); rect(g, x + 6, y - 7, 2, 6, '#8b5a32');
          rect(g, x - 18, y - 6, 4, 1, '#b8322a');
        },
      });
      room.interact('Barca', '«das Boot» = la barca · «das Ruder» = el remo.\nAlguien la sacó del agua antes de que llegara el hielo.', x, y - 4, 26);
    }

    // --- Muelle de madera que entra en el mar ---
    {
      const P = PIER;
      room.objects.push({
        sortY: P.z0, bb: [P.x0, P.z0 - 4, P.x1 + 2, P.z1 + 4], m3d: { kind: 'pier', x: (P.x0 + P.x1) / 2, z: (P.z0 + P.z1) / 2, x0: P.x0, x1: P.x1, z0: P.z0, z1: P.z1, h: P.y, gy: -DROP, blob: 0 },
        draw(g) {
          rect(g, P.x0, P.z0, P.x1 - P.x0, P.z1 - P.z0, OL);
          for (let x = P.x0 + 1; x < P.x1; x += 4) rect(g, x, P.z0 + 1, 3, P.z1 - P.z0 - 2, x % 8 ? '#7a5530' : '#6b4426');
          rect(g, P.x0, P.z0 + 1, P.x1 - P.x0, 1, '#eef4f9');
        },
      });
      room.interact('Muelle', '«der Steg» = el muelle · «das Wasser» = el agua.\n«Das Wasser ist eiskalt!» = ¡El agua está helada!', P.x1 - 14, (P.z0 + P.z1) / 2, 22);
      CRATES.forEach((Cr, i) => {
        room.solid(Cr.x - 6, Cr.y - 5, 12, 5);
        room.objects.push({
          sortY: Cr.y, bb: [Cr.x - 7, Cr.y - 14, Cr.x + 7, Cr.y + 1], m3d: i ? { kind: 'barrel', x: Cr.x, z: Cr.y - 4, blob: 7 } : { kind: 'crate', x: Cr.x, z: Cr.y - 5, ry: 0.15, blob: 8 },
          draw(g) { rect(g, Cr.x - 6, Cr.y - 12, 12, 12, OL); rect(g, Cr.x - 5, Cr.y - 11, 10, 10, '#7a5530'); },
        });
      });
    }

    // --- Árboles: bosque a ambos lados del camino, hasta el borde del acantilado ---
    const trees = [];
    const addTree = (x, y, h) => trees.push({ x: Math.round(x), y: Math.round(y), h, dark: r() < 0.5 });
    for (let x = 6; x < CE - 20; x += 11 + Math.floor(r() * 6)) addTree(x, 1.2 * T + r() * 10, 30 + Math.floor(r() * 14));     // arriba
    for (let x = 4; x < CE - 20; x += 11 + Math.floor(r() * 7)) addTree(x, WH - 4 + r() * 8, 32 + Math.floor(r() * 12));      // abajo
    let tries = 0, inner = 0;
    while (inner < 70 && tries++ < 3000) {
      const x = 10 + r() * (CE - 34), y = 2.6 * T + r() * (WH - 4.4 * T);
      const hw = ROAD_W + 14 + (x > CX - 3 * T ? 14 : 0);
      if (Math.abs(y - RZ) < hw) continue;
      if (x > CX - 12 && y > SZ0 - 16 && y < SZ1 + 16) continue;
      if (near(x, y, 18)) continue;
      if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < 14)) continue;
      addTree(x, y, 26 + Math.floor(r() * 20)); inner++;
    }
    for (const t of trees) {
      if (t.y < WH - T && t.y > 2 * T && t.x < CX) room.solid(t.x - 3, t.y - 3, 6, 3);
      const tw = Math.max(5, Math.round(t.h * 0.4));
      const dark = t.dark ? '#1b3529' : '#1f3d30';
      room.objects.push({ sortY: t.y, bb: [t.x - tw - 3, t.y - t.h - 6, t.x + tw + 7, t.y + 2], m3d: { kind: 'tree', x: t.x, z: t.y - 1, h: t.h, dark: t.dark }, draw(g) { pine(g, t.x, t.y, t.h, dark); } });
    }
    const someTree = trees.find((t) => t.x > 5 * T && t.x < 12 * T && Math.abs(t.y - RZ) < 4 * T) || trees[0];
    room.interact('Abeto', '«der Winterwald» = el bosque de invierno.\n«die Tanne» = el abeto · «verschneit» = nevado.', someTree.x, someTree.y - 2, 16);

    // --- Huellas del jugador (nieve y arena) ---
    const prints = [];
    let lastX = null, lastY = null, side = 0;
    room.update = (dt, player, t) => {
      if (lastX === null) { lastX = player.x; lastY = player.y; }
      if (Math.hypot(player.x - lastX, player.y - lastY) >= 5) {
        const dx = player.x - lastX, dy = player.y - lastY, l = Math.hypot(dx, dy);
        side = 1 - side;
        const onStairs = player.x > CX && player.x < CE;
        if (!onStairs && !(player.x > PIER.x0 && player.y > PIER.z0 && player.y < PIER.z1)) {
          prints.push({ x: player.x - (dy / l) * (side ? 2 : -2), y: player.y - 1 + (dx / l) * (side ? 2 : -2), t });
          if (prints.length > 140) prints.shift();
        }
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
          rect(g, Math.round(p.x), Math.round(p.y), 2, 1, p.x > CE ? '#6e665a' : '#8597b0');
        }
        g.globalAlpha = 1;
        // olas que llegan a la orilla (2D)
        for (let y = 0; y < WH; y += 2) {
          const s = Math.round(shore(y) + 3 * Math.sin(t * 0.8 + y * 0.004));
          rect(g, s, y, 2, 2, 'rgba(230,240,250,0.8)');
          const k = (t * 0.35 + y * 0.001) % 1;
          rect(g, Math.round(s + 4 + 14 * (1 - k)), y, 2, 2, `rgba(160,192,219,${0.6 * k})`);
        }
      },
    });

    // --- Nevada (2D) ---
    const flakes = Array.from({ length: 560 }, () => ({ x: r() * WW, y: r() * WH, v: 10 + r() * 16, d: -3 - r() * 5, p: r() * 6, s: r() < 0.12 ? 2 : 1 }));
    room.overhead.push({
      draw(g, t) {
        for (const f of flakes) {
          const y = ((f.y + f.v * t) % (WH + 8)) - 4;
          let x = (f.x + f.d * t + Math.sin(t * 1.2 + f.p) * 5) % WW;
          if (x < 0) x += WW;
          rect(g, Math.round(x), Math.round(y), f.s, f.s, 'rgba(240,246,255,0.8)');
        }
      },
    });

    // --- Datos para el modo 3D ---
    const lampH = (L) => 31 + heightAt(L.x, L.y);
    room.mode3d = true;
    room.w3d = {
      yaw: -0.3,                                       // cámara un poco a la izquierda: se ve el mar a la derecha
      heightAt,
      prints,
      ringOk: (x, z) => x < CE - 24,                   // árboles de decoración solo en el bosque de arriba
      terrain: { CX, CE, SZ0, SZ1, WALL, DROP, N: N_STEPS, SD, stepTop, S0, shore, sea: S0 + 22 },
      camZones: [{ x0: CE, x1: CE + 46, z0: -999, z1: 9999, m: 30, pitch: 0.92, lift: 0 }],   // al pie del acantilado, cámara más alta
      lights: [
        ...LAMPS.map((L) => ({ x: L.x, z: L.y, h: lampH(L), color: 0xffbe6e, intensity: 1.15, distance: 115, glow: 26, flicker: 0.05 })),
        { x: CAMP.x, z: CAMP.y, h: 12 - DROP, color: 0xff8a3c, intensity: 1.7, distance: 160, glow: 46, flicker: 0.18 },
      ],
    };

    return room;
  };
})();
