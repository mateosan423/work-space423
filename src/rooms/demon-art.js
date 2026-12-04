// Arte del demonio de la mazmorra: la cabeza con cuernos (el guardián) y la puerta de piedra con dos hojas
// de madera sobre la que está clavada. Lo usan las afueras (la entrada), la mazmorra y el panel de «Schreiben».
// Las partes fijas se pintan una sola vez en lienzos; los ojos, las hojas de la puerta y el fuego se animan.
(function () {
  const { rect, ell, flip } = G.px;
  const OL = '#120708';

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // Catmull-Rom por una lista de puntos [x, y, grosor]
  function spline(P, steps) {
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), p1[2] + (p2[2] - p1[2]) * t]);
      }
    }
    out.push(P[P.length - 1]);
    return out;
  }
  const disc = (g, x, y, r, c) => { g.fillStyle = c; for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)) + 0.35); if (w >= 0 && r * r - dy * dy >= 0) g.fillRect(Math.round(x) - w, Math.round(y) + dy, w * 2 + 1, 1); } };

  // ---------------------------------------------------------------------------
  // Cabeza del demonio (44x34). Centro de la cara en (22, 17). Ojos aparte (se animan).
  // ---------------------------------------------------------------------------
  const HW = 44, HH = 34, HC = 22;
  const SKIN = { R: '#a3221d', r: '#68120f', d: '#4a0b0a', q: '#cf4636', l: '#e8705a' };
  const HORN = ['#2a2125', '#3d3135', '#57484c', '#76666a'];
  let headCanvas = null;
  function buildHead() {
    const c = canvas(HW, HH), g = c.getContext('2d');
    // Cuernos grandes (izquierdo; el derecho es su reflejo): salen de la sien, suben, se abren y bajan hasta la mandíbula
    const horn = spline([[15, 12, 3.4], [11, 6, 3.1], [5, 4.5, 2.7], [1.8, 9, 2.3], [2.6, 15, 1.9], [6, 19.5, 1.4], [10, 21, 0.6]], 7);
    const both = (fn) => { fn(horn, 1); fn(horn, -1); };
    const X = (x, s) => (s > 0 ? x : HW - 1 - x);
    both((pts, s) => pts.forEach(([x, y, r]) => disc(g, X(x, s), y, r + 1, OL)));
    both((pts, s) => pts.forEach(([x, y, r], i) => {
      disc(g, X(x, s), y, r, Math.floor(i / 3) % 2 ? HORN[1] : HORN[0]);               // anillos del cuerno
      if (r > 1.2) disc(g, X(x - 0.6, s), y - 0.8, Math.max(0.6, r - 1.5), Math.floor(i / 3) % 2 ? HORN[2] : HORN[1]);
    }));
    both((pts, s) => pts.forEach(([x, y, r], i) => { if (i % 3 === 0 && r > 1.4) rect(g, X(x - 1, s), y - r + 1, 1, 1, HORN[3]); }));
    // Cuernecillos de la frente
    const small = spline([[18.5, 10, 1.3], [17, 6, 1.1], [16, 2.5, 0.5]], 5);
    both((pts, s) => pts.forEach(([x, y, r]) => disc(g, X(x, s), y, r + 1, OL)));
    both((pts, s) => pts.forEach(([x, y, r]) => disc(g, X(x, s), y, r, HORN[1])));
    // Púas de la mandíbula (colmillos oscuros que cuelgan)
    for (const s of [1, -1]) {
      const sp = spline([[16.5, 24, 1.2], [15.5, 27.5, 0.9], [15.5, 30.5, 0.3]], 4);
      sp.forEach(([x, y, r]) => disc(g, X(x, s), y, r + 1, OL));
      sp.forEach(([x, y, r]) => disc(g, X(x, s), y, r, HORN[1]));
    }
    const chin = spline([[22, 25, 1.3], [22, 29, 0.9], [22, 32.5, 0.3]], 4);
    chin.forEach(([x, y, r]) => disc(g, x, y, r + 1, OL));
    chin.forEach(([x, y, r]) => disc(g, x, y, r, HORN[1]));

    // Cara: cráneo ancho arriba, mandíbula estrecha abajo
    ell(g, HC, 15, 9, 8, OL); ell(g, HC, 21, 7, 5, OL);
    ell(g, HC, 15, 8, 7, SKIN.R); ell(g, HC, 21, 6, 4, SKIN.R);
    // sombras laterales y de la mandíbula
    for (let y = 12; y <= 24; y++) {
      const w = y < 19 ? 8 : 6 - Math.max(0, y - 22);
      rect(g, HC - w + (y < 19 ? 0 : 1), y, 1, 1, SKIN.r); rect(g, HC + w - 1 - (y < 19 ? 0 : 1), y, 1, 1, SKIN.d);
    }
    rect(g, HC - 4, 24, 9, 1, SKIN.r);
    // pómulos y luz de la frente
    rect(g, HC - 6, 17, 2, 1, SKIN.q); rect(g, HC + 4, 17, 2, 1, SKIN.q);
    rect(g, HC - 3, 10, 6, 1, SKIN.q); rect(g, HC - 2, 9, 4, 1, SKIN.l);
    // ceño en V (cejas muy marcadas)
    for (let k = 0; k < 5; k++) {
      rect(g, HC - 7 + k, 12 + Math.floor(k / 2), 1, 1, SKIN.d); rect(g, HC + 6 - k, 12 + Math.floor(k / 2), 1, 1, SKIN.d);
      rect(g, HC - 7 + k, 11 + Math.floor(k / 2), 1, 1, SKIN.q); rect(g, HC + 6 - k, 11 + Math.floor(k / 2), 1, 1, SKIN.r);
    }
    // cuencas de los ojos (los ojos se pintan encima, con brillo)
    rect(g, HC - 6, 14, 4, 2, SKIN.d); rect(g, HC + 2, 14, 4, 2, SKIN.d);
    // nariz
    rect(g, HC - 1, 15, 2, 2, SKIN.q); rect(g, HC - 2, 18, 1, 1, SKIN.d); rect(g, HC + 1, 18, 1, 1, SKIN.d);
    // sonrisa enorme llena de dientes
    rect(g, HC - 6, 19, 1, 1, OL); rect(g, HC + 5, 19, 1, 1, OL);
    rect(g, HC - 5, 20, 10, 3, OL);
    for (let x = HC - 5; x < HC + 5; x++) {
      if ((x - HC) % 2 === 0) { rect(g, x, 20, 1, 2, '#efe6d0'); rect(g, x, 22, 1, 1, '#b9ae98'); }
      else { rect(g, x, 20, 1, 1, '#efe6d0'); rect(g, x, 22, 1, 1, '#efe6d0'); }
    }
    rect(g, HC - 4, 21, 1, 1, OL); rect(g, HC + 3, 21, 1, 1, OL);
    // Cresta de cristal rojo en la frente
    const crest = [[0, 1], [1, 1], [2, 2], [3, 2], [4, 3], [5, 3], [6, 3], [7, 2], [8, 2], [9, 1], [10, 1]];
    crest.forEach(([dy, w]) => rect(g, HC - w - 1, dy - 1, w * 2 + 2, 1, OL));
    crest.forEach(([dy, w]) => {
      rect(g, HC - w, dy, w, 1, '#ffb0a0');
      rect(g, HC, dy, w, 1, dy < 6 ? '#e8383a' : '#8a1018');
      rect(g, HC - 1, dy, 1, 1, '#ff6a5a');
    });
    rect(g, HC - 1, 2, 1, 2, '#ffffff');
    headCanvas = c;
  }

  // Dibuja la cabeza con su centro de la cara en (x, y). flare 0..1: los ojos brillan más
  function head(g, x, y, t, flare = 0) {
    if (!headCanvas) buildHead();
    const ox = Math.round(x - HC), oy = Math.round(y - 17);
    g.drawImage(headCanvas, ox, oy);
    const pulse = 0.55 + 0.25 * Math.sin(t * 3.1) + 0.45 * flare;
    if (pulse > 0.6) {
      g.fillStyle = `rgba(255,150,40,${Math.min(0.35, (pulse - 0.6) * 0.5)})`;
      g.fillRect(ox + HC - 7, oy + 14, 6, 2); g.fillRect(ox + HC + 1, oy + 14, 6, 2);
    }
    const core = pulse > 0.9 ? '#ffffff' : '#fff2a0';
    for (const [ex, s] of [[HC - 6, 1], [HC + 2, -1]]) {
      // ojo rasgado: más alto hacia la nariz
      rect(g, ox + ex, oy + (s > 0 ? 15 : 14), 1, 1, '#ffb020');
      rect(g, ox + ex + 1, oy + 14, 2, 1, '#ffd23a');
      rect(g, ox + ex + 3, oy + (s > 0 ? 14 : 15), 1, 1, '#ffb020');
      rect(g, ox + ex + (s > 0 ? 2 : 1), oy + 14, 1, 1, core);
    }
  }

  // ---------------------------------------------------------------------------
  // Puerta de la mazmorra (88x100). Pie de la puerta en (44, 96).
  // ---------------------------------------------------------------------------
  const GW = 88, GH = 100, GX = 44, GY = 96;
  const AY = GY - 42, RI = 17, RO = 25, LR = 15;   // centro del arco, radios interior/exterior, radio de las hojas
  const STONE = ['#4b5160', '#57606e', '#434856', '#505868'];
  let gateCanvas = null, leafL = null, leafR = null;

  function buildGate() {
    const c = canvas(GW, GH), g = c.getContext('2d');
    // Sombra en la nieve
    ell(g, GX + 2, GY + 1, 38, 3, 'rgba(40,40,70,0.35)');

    // Muros escalonados a los lados (hileras de bloques de distinta anchura, como una ruina)
    const rows = [36, 31, 38, 33, 37, 30, 34];
    for (let ri = 0; ri < rows.length; ri++) {
      const y0 = GY - (ri + 1) * 6, half = rows[ri];
      for (const s of [-1, 1]) {
        let x = RO - 2 + Math.floor(hash(ri, s + 3) * 4);
        let k = 0;
        while (x < half) {
          const bw = Math.min(half - x, 6 + Math.floor(hash(ri * 7 + k, s * 11) * 6));
          if (bw >= 3) {
            const bx = s > 0 ? GX + x : GX - x - bw;
            rect(g, bx - 1, y0 - 1, bw + 1, 7, OL);
            rect(g, bx, y0, bw - 1, 5, STONE[Math.floor(hash(bx, y0) * 4)]);
            rect(g, bx, y0, bw - 1, 1, '#79828f');
            // vetas talladas
            const vx = bx + 1 + Math.floor(hash(bx + 1, y0) * Math.max(1, bw - 3));
            rect(g, vx, y0 + 2, 2, 1, '#353a46'); rect(g, vx + 1, y0 + 3, 1, 1, '#353a46');
          }
          x += bw; k++;
        }
      }
    }
    // Nieve en los escalones del muro
    for (let ri = 0; ri < rows.length; ri++) {
      const y0 = GY - (ri + 1) * 6, half = rows[ri], above = rows[ri + 1] || 0;
      for (const s of [-1, 1]) {
        const from = Math.max(RO, above - 1), to = half;
        if (to <= from) continue;
        const x0 = s > 0 ? GX + from : GX - to;
        rect(g, x0, y0 - 2, to - from, 2, '#eef4f9');
        rect(g, x0, y0 - 2, to - from, 1, '#ffffff');
      }
    }

    // Arco de dovelas y jambas
    for (let y = AY - RO - 1; y <= GY; y++) {
      for (let x = GX - RO - 1; x <= GX + RO + 1; x++) {
        const dx = x - GX + 0.5, dy = y - AY + 0.5;
        let inRing, edge, seed;
        if (y <= AY) {
          const d = Math.hypot(dx, dy);
          inRing = d >= RI - 0.5 && d <= RO + 0.5;
          if (!inRing) continue;
          const ang = Math.atan2(-dy, dx);              // 0..π
          const seg = Math.floor(ang / (Math.PI / 9));
          const frac = ang / (Math.PI / 9) - seg;
          edge = d < RI + 0.4 || d > RO - 0.4 || frac < 0.06 || frac > 0.94;
          seed = seg;
        } else {
          const ax = Math.abs(dx);
          inRing = ax >= RI - 0.5 && ax <= RO + 0.5;
          if (!inRing) continue;
          const blk = Math.floor((y - AY) / 7);
          edge = ax < RI + 0.4 || ax > RO - 0.4 || (y - AY) % 7 === 0;
          seed = 20 + blk * 2 + (dx > 0 ? 1 : 0);
        }
        if (edge) { rect(g, x, y, 1, 1, OL); continue; }
        let col = STONE[Math.floor(hash(seed, 5) * 4)];
        const n = hash(x, y);
        if (n < 0.08) col = '#353a46'; else if (n > 0.93) col = '#7a8392';
        rect(g, x, y, 1, 1, col);
      }
    }
    // Vetas talladas en las dovelas
    for (let i = 0; i < 40; i++) {
      const a = hash(i, 9) * Math.PI, d = RI + 2 + hash(i, 10) * (RO - RI - 4);
      rect(g, Math.round(GX + Math.cos(a) * d), Math.round(AY - Math.sin(a) * d), 2, 1, '#323743');
    }
    // Nieve sobre el arco
    for (let a = 0.35; a < Math.PI - 0.35; a += 0.02) {
      const x = Math.round(GX + Math.cos(a) * (RO + 1)), y = Math.round(AY - Math.sin(a) * (RO + 1));
      rect(g, x, y - 1, 1, 2, '#eef4f9'); rect(g, x, y - 1, 1, 1, '#ffffff');
    }

    // Hueco de la puerta: oscuridad con escalones que bajan y un resplandor rojo del fondo
    for (let y = AY - RI; y < GY; y++) {
      for (let x = GX - RI + 1; x < GX + RI; x++) {
        const dx = x - GX + 0.5, dy = y - AY + 0.5;
        if (y < AY && Math.hypot(dx, dy) > RI - 0.6) continue;
        const k = Math.max(0, (y - (GY - 26)) / 26);
        rect(g, x, y, 1, 1, `rgb(${Math.round(10 + 70 * k * k)},${Math.round(4 + 8 * k)},${Math.round(6 + 6 * k)})`);
      }
    }
    for (const [sy, w] of [[GY - 4, 15], [GY - 9, 12], [GY - 13, 10], [GY - 16, 8], [GY - 18, 6]]) {
      rect(g, GX - w, sy, w * 2, 1, '#5a1a18');
      rect(g, GX - w, sy + 1, w * 2, 1, '#2a0c0c');
    }
    // Marco de hierro oscuro alrededor de las hojas
    for (let y = AY - RI; y < GY; y++) {
      for (let x = GX - RI; x <= GX + RI; x++) {
        const dx = x - GX + 0.5, dy = y - AY + 0.5;
        const d = y < AY ? Math.hypot(dx, dy) : Math.abs(dx);
        if (d >= LR + 0.3 && d < RI - 0.4) rect(g, x, y, 1, 1, d > RI - 1.3 ? '#3a3c44' : '#1e2026');
      }
    }
    rect(g, GX - RI, GY - 1, RI * 2 + 1, 1, OL);
    gateCanvas = c;

    // Hoja izquierda de la puerta (la derecha es su reflejo), con el borde de arriba en arco
    const lw = LR, lh = GY - (AY - LR);
    const L = canvas(lw, lh), lg = L.getContext('2d');
    for (let x = 0; x < lw; x++) {
      const dx = x - lw + 0.5;
      const top = Math.ceil(LR - Math.sqrt(Math.max(0, LR * LR - dx * dx)));
      for (let y = top; y < lh; y++) {
        const plank = Math.floor(x / 3);
        let col = plank % 2 ? '#5e3d24' : '#4f321d';
        if (x % 3 === 0) col = '#2c1a0f';
        if (hash(x, y >> 1) < 0.1) col = '#3a2414';
        if (y === top) col = OL;
        lg.fillStyle = col; lg.fillRect(x, y, 1, 1);
      }
      lg.fillStyle = OL; lg.fillRect(x, lh - 1, 1, 1);
    }
    lg.fillStyle = '#2c1a0f'; lg.fillRect(lw - 1, 0, 1, lh);           // junta central
    // Bisagras de hierro con volutas
    for (const by of [lh - 44, lh - 26, lh - 9]) {
      const by0 = Math.max(by, 4);
      lg.fillStyle = OL; lg.fillRect(0, by0 - 1, lw - 2, 3);
      lg.fillStyle = '#26262c'; lg.fillRect(0, by0, lw - 3, 1);
      lg.fillStyle = '#4a4a54'; lg.fillRect(1, by0, 4, 1);
      lg.fillStyle = OL; lg.fillRect(lw - 5, by0 - 3, 1, 3); lg.fillRect(lw - 6, by0 - 3, 2, 1); // voluta
      lg.fillStyle = '#3a3a42'; lg.fillRect(2, by0 - 2, 2, 1); lg.fillRect(2, by0 + 2, 2, 1);
    }
    // Aldaba (anilla)
    const rx = lw - 5, ry = lh - 28;
    lg.fillStyle = OL; lg.fillRect(rx - 2, ry - 2, 5, 1); lg.fillRect(rx - 2, ry + 2, 5, 1); lg.fillRect(rx - 3, ry - 1, 1, 3); lg.fillRect(rx + 3, ry - 1, 1, 3);
    lg.fillStyle = '#6a6a74'; lg.fillRect(rx - 1, ry - 2, 3, 1);
    leafL = L; leafR = flip(L);
  }

  // Dibuja la puerta con su pie en (x, y). open 0..1 abre las hojas; flare 0..1 enciende los ojos del demonio
  function gate(g, x, y, t, open = 0, flare = 0) {
    if (!gateCanvas) buildGate();
    const ox = Math.round(x - GX), oy = Math.round(y - GY);
    g.imageSmoothingEnabled = false;
    g.drawImage(gateCanvas, ox, oy);
    // Hojas: giran hacia dentro (se estrechan contra las jambas y se oscurecen)
    const w = Math.max(2, Math.round(LR * (1 - 0.82 * open)));
    const top = oy + AY - LR;
    g.drawImage(leafL, 0, 0, LR, leafL.height, ox + GX - LR, top, w, leafL.height);
    g.drawImage(leafR, 0, 0, LR, leafR.height, ox + GX + LR - w + 1, top, w, leafR.height);
    if (open > 0.05) {
      g.fillStyle = `rgba(0,0,0,${0.5 * open})`;
      g.fillRect(ox + GX - LR, top + 4, w, leafL.height - 4);
      g.fillRect(ox + GX + LR - w + 1, top + 4, w, leafR.height - 4);
      // brasas que suben desde el fondo
      for (let k = 0; k < 4; k++) {
        const p = (t * 0.5 + k * 0.27) % 1;
        rect(g, ox + GX - 6 + k * 4 + Math.round(Math.sin(t * 2 + k) * 2), oy + GY - 6 - p * 24, 1, 1, p < 0.5 ? '#ff7a3a' : '#a02a20');
      }
    }
    // Cabeza del demonio sobre la clave del arco
    head(g, ox + GX, oy + AY - RO - 9, t, flare);
  }

  // Pebetero con fuego rojo (pie en x, y)
  function brazier(g, x, y, t, seed = 0) {
    ell(g, x + 1, y, 6, 2, 'rgba(40,30,50,0.35)');
    rect(g, x - 1, y - 9, 3, 9, OL); rect(g, x, y - 9, 1, 8, '#3a3a42');           // pie
    rect(g, x - 4, y - 1, 9, 2, OL); rect(g, x - 3, y - 1, 7, 1, '#2e2e34');
    rect(g, x - 6, y - 13, 13, 5, OL); rect(g, x - 5, y - 12, 11, 3, '#45454e');    // cuenco
    rect(g, x - 5, y - 12, 11, 1, '#6a6a74');
    rect(g, x - 6, y - 14, 13, 1, '#eef4f9');
    rect(g, x - 4, y - 14, 9, 1, '#2a0e0a');                                         // brasas
    const f = Math.floor(t * 10 + seed);
    const fl = (cx, base, h, w) => {
      for (let row = 0; row < h; row++) {
        const k = row / h, half = Math.max(0, Math.round(w * (1 - k * k)));
        rect(g, cx - half, base - row, half * 2 + 1, 1, k < 0.3 ? '#9a1a1a' : k < 0.65 ? '#e0402a' : '#ff9a5a');
      }
    };
    fl(x - 2, y - 14, 6 + (f % 3), 2);
    fl(x + 2, y - 14, 5 + ((f + 1) % 3), 2);
    fl(x, y - 15, 9 + ((f + 2) % 3), 3);
    rect(g, x, y - 18, 1, 3, '#ffe0b0');
    for (let k = 0; k < 3; k++) {
      const p = (t * 0.8 + k * 0.33 + seed * 0.1) % 1;
      if (p < 0.8) rect(g, x - 2 + k * 2 + Math.round(Math.sin(t * 3 + k) * 2), y - 22 - p * 16, 1, 1, p < 0.4 ? '#ffb070' : '#c03020');
    }
  }

  G.DemonArt = {
    head, gate, brazier,
    HEAD: { w: HW, h: HH },
    GATE: { w: GW, h: GH, x: GX, y: GY, top: 91, half: 40 },  // top: altura total sobre el pie
  };
})();
