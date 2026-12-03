// Batalla en el Bosque Nevado («Schneewald»). Se lanza desde el menú «Üben» tras elegir modo y tema.
// El héroe se queda quieto junto a un brasero; goblins y orcos avanzan hacia él, cada uno con una palabra encima.
// Escribir la palabra correctamente dispara una flecha de luz. Si un enemigo te alcanza, pierdes 20 de vida.
// Arte 100 % pixel art dibujado con código (sin imágenes), con aire de los juegos de estrategia clásicos.
(function () {
  const { rect, ell } = G.px;
  const OL = '#120c0a';
  const H = 180;                                   // alto del mundo en píxeles de arte
  const PLAYER = { x: 46, y: 104 };
  const LANES = [52, 71, 90, 109, 128, 147];        // carriles por los que llegan los enemigos
  const MAX_HP = 100, DAMAGE = 20;
  // Dificultades: velocidad de los enemigos (time: más alto = más lentos), frecuencia de aparición,
  // cuántos a la vez, vida del jefe (palabras que hay que acertar) y oleadas.
  // La última oleada de cada dificultad trae al jefe.
  const DIFFS = {
    facil: {
      label: 'Fácil', time: 1.35, gap: 1.3, boss: 2,
      waves: [
        { n: 3, max: 1, gap: [3.4, 4.4], types: ['goblin', 'goblin', 'orc'] },
        { n: 5, max: 2, gap: [3.0, 4.0], types: ['goblin', 'orc'], boss: true },
      ],
    },
    normal: {
      label: 'Normal', time: 1, gap: 1, boss: 3,
      waves: [
        { n: 4, max: 2, gap: [2.8, 3.8], types: ['goblin', 'goblin', 'orc'] },
        { n: 6, max: 3, gap: [2.2, 3.2], types: ['goblin', 'orc'] },
        { n: 7, max: 3, gap: [1.8, 2.8], types: ['goblin', 'orc', 'orc'], boss: true },
      ],
    },
    dificil: {
      label: 'Difícil', time: 0.75, gap: 0.7, boss: 5,
      waves: [
        { n: 5, max: 3, gap: [2.2, 3.0], types: ['goblin', 'orc'] },
        { n: 7, max: 3, gap: [1.8, 2.6], types: ['goblin', 'orc', 'orc'] },
        { n: 8, max: 4, gap: [1.5, 2.3], types: ['goblin', 'orc'] },
        { n: 9, max: 4, gap: [1.2, 2.0], types: ['goblin', 'orc', 'orc'], boss: true },
      ],
    },
  };
  const TYPES = {
    goblin: { name: 'Goblin', h: 18, time: [9, 12] },
    orc: { name: 'Ork', h: 28, time: [12.5, 16] },
    chief: { name: 'Ork-Häuptling', h: 32, time: [11, 13] }, // por cada palabra de vida
  };
  const rand = ([a, b]) => a + Math.random() * (b - a);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------------------------------------------------------------------------
  // Comprobación estricta: mayúsculas y artículo deben estar bien.
  // Se admite ae/oe/ue/ss en lugar de ä/ö/ü/ß para teclados sin diéresis.
  // ---------------------------------------------------------------------------
  const sub = (s) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
    .replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');
  const tl = (s) => sub(s).toLowerCase();
  function answersOf(it) { return [it.answer].concat((it.alt || []).map((a) => (it.t === 'n' ? it.g + ' ' : '') + a)); }
  function matches(it, given) { return answersOf(it).some((a) => a === given || sub(a) === given); }
  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return d[a.length][b.length];
  }
  function whyWrong(it, given) {
    if (answersOf(it).some((a) => tl(a) === tl(given))) return it.t === 'n' ? 'Casi: el sustantivo va con mayúscula.' : 'Casi: revisa las mayúsculas.';
    if (it.t === 'n') {
      const parts = given.split(' ');
      if (parts.length === 1 && tl(parts[0]) === tl(it.de)) return 'Falta el artículo (der / die / das).';
      if (parts.length === 2 && tl(parts[1]) === tl(it.de)) return `El artículo no es «${parts[0]}».`;
    }
    if (lev(tl(it.answer), tl(given)) <= 2) return '¡Casi! Revisa la ortografía.';
    return 'Fallaste: ninguna palabra coincide.';
  }

  // ---------------------------------------------------------------------------
  // DOM
  // ---------------------------------------------------------------------------
  let root, stage, canvas, g, labelsEl, floatsEl, bannerEl, input, msgEl, hpBar, hpText, infoEl, topEl, overlay, face, fctx, flashEl;
  function build() {
    root = document.createElement('div');
    root.id = 'battle';
    root.className = 'hidden';
    root.innerHTML = `
      <div class="bt-stage">
        <canvas class="bt-canvas"></canvas>
        <div class="bt-labels"></div>
        <div class="bt-floats"></div>
        <div class="bt-banner"></div>
      </div>
      <div class="bt-top"></div>
      <div class="bt-console pr-box">
        <i class="pr-c tl"></i><i class="pr-c tr"></i><i class="pr-c bl"></i><i class="pr-c br"></i>
        <div class="bt-hero">
          <canvas class="bt-face" width="20" height="20"></canvas>
          <div class="bt-hpwrap"><div class="bt-hp"><span></span></div><b class="bt-hptext"></b></div>
        </div>
        <div class="bt-type">
          <input class="bt-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <div class="bt-tools">
            <div class="bt-umlauts">${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map((c) => `<button class="pr-key" data-char="${c}" tabindex="-1">${c}</button>`).join('')}</div>
            <div class="bt-msg"></div>
          </div>
        </div>
        <div class="bt-info"></div>
      </div>
      <div class="bt-overlay hidden"></div>
      <div class="bt-flash"></div>
      <div class="bt-warp"></div>`;
    document.body.appendChild(root);
    stage = root.querySelector('.bt-stage');
    canvas = root.querySelector('.bt-canvas');
    g = canvas.getContext('2d');
    labelsEl = root.querySelector('.bt-labels');
    floatsEl = root.querySelector('.bt-floats');
    bannerEl = root.querySelector('.bt-banner');
    input = root.querySelector('.bt-input');
    msgEl = root.querySelector('.bt-msg');
    hpBar = root.querySelector('.bt-hp span');
    hpText = root.querySelector('.bt-hptext');
    infoEl = root.querySelector('.bt-info');
    topEl = root.querySelector('.bt-top');
    overlay = root.querySelector('.bt-overlay');
    face = root.querySelector('.bt-face');
    fctx = face.getContext('2d');
    flashEl = root.querySelector('.bt-flash');

    // Botones de diéresis: no quitan el foco al campo de texto
    root.querySelectorAll('[data-char]').forEach((b) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const c = b.dataset.char, s = input.selectionStart, en = input.selectionEnd;
        input.value = input.value.slice(0, s) + c + input.value.slice(en);
        input.setSelectionRange(s + 1, s + 1);
        input.focus();
      });
    });
    input.addEventListener('keydown', onInputKey);
    input.addEventListener('blur', () => { if (active && st && st.phase !== 'end' && st.phase !== 'paused') setTimeout(() => input.focus(), 0); });
    overlay.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      G.Sfx.click();
      overlayActions[b.dataset.act]();
    });
    overlay.addEventListener('mouseover', (e) => { if (e.target.closest('.pr-btn')) G.Sfx.hover(); });
    addEventListener('keydown', onGlobalKey);
    addEventListener('resize', () => { if (active) layout(); });
  }

  // ---------------------------------------------------------------------------
  // Tamaño: el mundo mide 180 px de alto; el ancho se adapta a la pantalla
  // ---------------------------------------------------------------------------
  let W = 320, scale = 2, bg = null, fg = null, shade = null;
  function layout() {
    const r = stage.getBoundingClientRect();
    let s = r.height / H;
    if (s >= 2) s = Math.floor(s);
    let w = Math.round(r.width / s);
    if (w < 280) { w = 280; s = r.width / 280; }
    w = Math.min(w, 560);
    const changed = w !== W || !bg;
    W = w; scale = s;
    canvas.width = W; canvas.height = H;
    canvas.style.width = W * s + 'px';
    canvas.style.height = H * s + 'px';
    g.imageSmoothingEnabled = false;
    if (changed) genScene();
  }
  const canvasBox = () => {
    const sr = stage.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
    return { x: cr.left - sr.left, y: cr.top - sr.top };
  };

  // ---------------------------------------------------------------------------
  // Escenario: bosque nevado de noche (se genera una vez por tamaño)
  // ---------------------------------------------------------------------------
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Pino con nieve en las ramas
  function pine(c, x, base, h, r) {
    x = Math.round(x); base = Math.round(base);
    const tw = Math.max(5, Math.round(h * 0.4));
    ell(c, x + 2, base, Math.round(tw * 0.9), 2, 'rgba(70,90,130,0.28)');
    rect(c, x - 2, base - 5, 4, 6, OL);
    rect(c, x - 1, base - 5, 2, 5, '#4a2e1a');
    const layers = h > 34 ? 4 : 3;
    const lh = Math.round((h - 4) / layers) + 5;
    const dark = r() < 0.5 ? '#1b3529' : '#1f3d30';
    for (let L = 0; L < layers; L++) {               // de abajo arriba: cada piso tapa el anterior
      const ly = base - 5 - lh - Math.round(L * ((h - 5 - lh) / Math.max(1, layers - 1)));
      const maxHw = Math.max(2, Math.round(tw * (0.4 + 0.6 * (layers - L) / layers)));
      for (let rr = 0; rr < lh; rr++) {
        const hw = Math.max(1, Math.round(maxHw * (rr + 1) / lh));
        rect(c, x - hw - 1, ly + rr, hw * 2 + 3, 1, OL);
        rect(c, x - hw, ly + rr, hw * 2 + 1, 1, rr % 3 === 2 ? dark : '#28503d');
        if (rr < lh * 0.7) { rect(c, x - hw, ly + rr, 2, 1, '#e9f1f7'); rect(c, x + hw - 1, ly + rr, 1, 1, '#c3d3e2'); }
      }
      for (let px = x - maxHw; px <= x + maxHw; px += 2) rect(c, px, ly + lh - 1, 1, 1, '#dfe9f2'); // nieve que cuelga
      if (L === layers - 1) { rect(c, x - 1, ly, 3, 3, '#f4f8fb'); rect(c, x, ly - 1, 1, 1, OL); }
    }
  }

  function rock(c, x, y, w, r) {
    x = Math.round(x); y = Math.round(y);
    ell(c, x, y + 1, w + 1, 2, 'rgba(70,90,130,0.3)');
    ell(c, x, y - 2, w + 1, 4, OL);
    ell(c, x, y - 2, w, 3, '#5b6070');
    ell(c, x - 1, y - 3, w - 1, 2, '#727888');
    ell(c, x - 1, y - 5, w - 1, 1, '#eef4f9');
  }

  function genScene() {
    const r = rng(1984);
    bg = document.createElement('canvas'); bg.width = W; bg.height = H;
    fg = document.createElement('canvas'); fg.width = W; fg.height = H;
    shade = document.createElement('canvas'); shade.width = W; shade.height = H;
    const b = bg.getContext('2d'), f = fg.getContext('2d'), s = shade.getContext('2d');

    // Suelo de nieve con manchas, brillos y sombras azuladas
    rect(b, 0, 0, W, H, '#d5e0eb');
    for (let i = 0; i < W * 1.6; i++) rect(b, Math.floor(r() * W), Math.floor(r() * H), 2 + Math.floor(r() * 4), 1, r() < 0.5 ? '#c7d4e2' : '#e3ebf3');
    for (let i = 0; i < W / 3; i++) rect(b, Math.floor(r() * W), Math.floor(r() * H), 1, 1, '#ffffff');
    for (let i = 0; i < 9; i++) ell(b, r() * W, 60 + r() * 110, 14 + r() * 20, 3 + r() * 3, 'rgba(160,180,210,0.22)');
    // Huellas que llegan desde la derecha
    for (let x = W - 4, y = 120; x > 70; x -= 7) {
      y += (r() - 0.5) * 4;
      rect(b, x, Math.round(y), 2, 1, '#b3c3d6');
      rect(b, x - 3, Math.round(y + 3), 2, 1, '#b3c3d6');
    }
    // Rocas y matorrales secos
    for (let i = 0; i < Math.round(W / 70); i++) rock(b, 90 + r() * (W - 110), 58 + r() * 100, 3 + Math.floor(r() * 3), r);
    for (let i = 0; i < Math.round(W / 45); i++) {
      const x = Math.round(80 + r() * (W - 90)), y = Math.round(50 + r() * 115);
      for (let k = 0; k < 4; k++) rect(b, x + k - 2, y - 1 - Math.floor(r() * 4), 1, 2 + Math.floor(r() * 3), '#5a4636');
    }
    // Sombra al pie del bosque de arriba
    for (let y = 30; y < 50; y++) rect(b, 0, y, W, 1, `rgba(60,80,120,${(0.32 * (50 - y)) / 20})`);
    // Bosque del fondo (dos filas) y árboles a la espalda del héroe
    const trees = [];
    for (let x = -8; x < W + 12; x += 8 + r() * 7) trees.push([x, 22 + r() * 8, 26 + r() * 12]);
    for (let x = -4; x < W + 12; x += 11 + r() * 9) trees.push([x, 36 + r() * 8, 24 + r() * 14]);
    trees.push([8, 74, 34], [18, 92, 28], [5, 132, 36], [20, 158, 30], [2, 104, 30]);
    trees.sort((a, c) => a[1] - c[1]).forEach(([x, y, h]) => pine(b, x, y, h, r));
    rect(b, 0, 0, W, 10, '#0e1a22');
    for (let x = 0; x < W; x += 3) rect(b, x, 10, 3, 2 + Math.floor(r() * 4), '#0e1a22');

    // Árboles en primer plano (abajo): los enemigos pasan por detrás
    const fgt = [];
    for (let x = -10; x < W + 12; x += 14 + r() * 12) fgt.push([x, 200 + r() * 8, 36 + r() * 10]);
    fgt.forEach(([x, y, h]) => pine(f, x, y, h, r));

    // Penumbra fría con un claro de luz alrededor del héroe
    const grd = s.createRadialGradient(PLAYER.x + 30, PLAYER.y - 10, 20, PLAYER.x + 60, PLAYER.y, Math.max(W, 260) * 0.9);
    grd.addColorStop(0, 'rgba(10,16,40,0)');
    grd.addColorStop(0.55, 'rgba(14,20,48,0.28)');
    grd.addColorStop(1, 'rgba(8,10,28,0.62)');
    s.fillStyle = grd;
    s.fillRect(0, 0, W, H);
  }

  // ---------------------------------------------------------------------------
  // Sprites de los enemigos (miran a la izquierda). f = destello blanco al recibir un golpe
  // ---------------------------------------------------------------------------
  function drawGoblin(c, x, y, e) {
    const f = e.flash > 0, k = (col) => (f ? '#ffffff' : col);
    const step = e.state === 'walk' ? Math.floor(e.anim) % 2 : 0;
    const atk = e.state === 'attack' && e.t > 0.15 && e.t < 0.45;
    const skin = k('#6aa83f'), skinD = k('#457a28'), cloth = k('#6b4426'), clothHi = k('#87592f');
    ell(c, x, y, 5, 1, 'rgba(40,60,90,0.35)');
    rect(c, x - 4, y - 5, 8, 5, OL);
    rect(c, x - 3, y - 4 + step, 2, 4 - step, skinD);
    rect(c, x + 1, y - 4 + (1 - step), 2, 3 + step, skinD);
    rect(c, x - 4, y - 11, 8, 7, OL);
    rect(c, x - 3, y - 10, 6, 5, cloth);
    rect(c, x - 3, y - 10, 6, 1, clothHi);
    rect(c, x - 3, y - 7, 6, 1, k('#3a2414'));
    // Brazo con daga
    const ay = atk ? 2 : 0;
    rect(c, x - 7, y - 10 + ay, 4, 4, OL);
    rect(c, x - 6, y - 9 + ay, 2, 2, skin);
    rect(c, x - 9, y - 13 + ay * 2, 3, 6, OL);
    rect(c, x - 8, y - 12 + ay * 2, 1, 4, k('#d6dde4'));
    rect(c, x - 8, y - 8 + ay * 2, 1, 1, k('#6b4426'));
    // Cabeza con orejas puntiagudas
    rect(c, x - 9, y - 17, 5, 3, OL); rect(c, x - 8, y - 16, 4, 1, skin);
    rect(c, x + 4, y - 17, 5, 3, OL); rect(c, x + 5, y - 16, 4, 1, skinD);
    rect(c, x - 5, y - 18, 10, 8, OL);
    rect(c, x - 4, y - 17, 8, 6, skin);
    rect(c, x + 2, y - 17, 2, 6, skinD);
    rect(c, x - 4, y - 17, 8, 1, k('#85c45a'));
    rect(c, x - 3, y - 15, 1, 1, k('#ffe14a')); rect(c, x, y - 15, 1, 1, k('#ffe14a'));
    rect(c, x - 3, y - 13, 4, 1, OL);
    rect(c, x - 2, y - 13, 1, 1, k('#f4ecd8'));
  }

  function drawOrc(c, x, y, e, chief) {
    const f = e.flash > 0, k = (col) => (f ? '#ffffff' : col);
    const step = e.state === 'walk' ? Math.floor(e.anim) % 2 : 0;
    const atk = e.state === 'attack' && e.t > 0.15;
    const skin = k(chief ? '#5d8a3a' : '#4f8a32'), skinD = k(chief ? '#3f6326' : '#356222'), iron = k('#6d6f78'), ironHi = k('#b9bcc6');
    ell(c, x, y, 8, 2, 'rgba(40,60,90,0.35)');
    if (chief) { rect(c, x + 2, y - 19, 8, 16, OL); rect(c, x + 3, y - 18, 6, 14, k('#7a1a1a')); rect(c, x + 3, y - 18, 1, 14, k('#9a2a2a')); }
    // Piernas y botas
    rect(c, x - 5, y - 8, 11, 8, OL);
    rect(c, x - 4, y - 7 + step, 4, 5 - step, k('#4a3426'));
    rect(c, x + 1, y - 7 + (1 - step), 4, 4 + step, k('#4a3426'));
    rect(c, x - 4, y - 2, 4, 2, k('#2a1d14')); rect(c, x + 1, y - 2, 4, 2, k('#2a1d14'));
    // Torso
    rect(c, x - 6, y - 18, 13, 11, OL);
    rect(c, x - 5, y - 17, 11, 9, skin);
    rect(c, x + 2, y - 17, 4, 9, skinD);
    rect(c, x - 3, y - 15, 3, 1, skinD);
    rect(c, x - 5, y - 10, 11, 2, k('#5a3a1e'));
    rect(c, x - 1, y - 10, 2, 2, k('#d8d0b8'));
    // Hombreras con pinchos
    rect(c, x - 9, y - 19, 6, 5, OL); rect(c, x - 8, y - 18, 4, 3, iron); rect(c, x - 8, y - 18, 4, 1, ironHi);
    rect(c, x - 7, y - 21, 1, 2, ironHi);
    rect(c, x + 4, y - 19, 6, 5, OL); rect(c, x + 5, y - 18, 4, 3, iron);
    rect(c, x + 7, y - 21, 1, 2, ironHi);
    // Brazos
    rect(c, x - 10, y - 15, 4, 6, OL); rect(c, x - 9, y - 14, 2, 4, skin);
    rect(c, x + 6, y - 15, 4, 6, OL); rect(c, x + 7, y - 14, 2, 4, skinD);
    // Cabeza: ceño, ojos rojos, colmillos
    rect(c, x - 5, y - 27, 10, 9, OL);
    rect(c, x - 4, y - 26, 8, 7, skin);
    rect(c, x + 1, y - 26, 3, 7, skinD);
    rect(c, x - 4, y - 24, 7, 1, skinD);
    rect(c, x - 3, y - 23, 1, 1, k('#ff3a2a')); rect(c, x, y - 23, 1, 1, k('#ff3a2a'));
    rect(c, x - 4, y - 20, 7, 1, skinD);
    rect(c, x - 3, y - 21, 1, 1, k('#f4ecd8')); rect(c, x + 1, y - 21, 1, 1, k('#f4ecd8'));
    if (chief) {
      rect(c, x - 6, y - 29, 12, 4, OL); rect(c, x - 5, y - 28, 10, 2, iron); rect(c, x - 5, y - 28, 10, 1, ironHi);
      rect(c, x - 8, y - 33, 3, 6, OL); rect(c, x - 7, y - 32, 1, 4, k('#ece4cc'));
      rect(c, x + 5, y - 33, 3, 6, OL); rect(c, x + 6, y - 32, 1, 4, k('#ece4cc'));
    } else {
      rect(c, x - 1, y - 30, 3, 4, OL); rect(c, x, y - 29, 1, 3, k('#1a1a1a'));
    }
    // Hacha (baja al atacar)
    const a = atk ? 7 : 0;
    rect(c, x - 12, y - 24 + a, 3, 15, OL);
    rect(c, x - 11, y - 23 + a, 1, 13, k('#6b4426'));
    rect(c, x - 17, y - 25 + a, 6, 8, OL);
    rect(c, x - 16, y - 24 + a, 4, 6, k(chief ? '#8a8f99' : '#9aa0a8'));
    rect(c, x - 16, y - 24 + a, 1, 6, k('#eef2f6'));
  }

  // ---------------------------------------------------------------------------
  // Héroe con arco de luz
  // ---------------------------------------------------------------------------
  function drawHero(c, t) {
    const { x, y } = PLAYER;
    const hurt = st.hurtT > 0 && Math.floor(st.hurtT * 20) % 2 === 0;
    if (hurt) return; // parpadea al recibir un golpe
    G.drawCharacter(c, x, y, 'right', 0, false, G.palettes.player);
    if (weapon() === 'hackbeil') {
      // Con la cuchilla en la mano (desaparece mientras vuela)
      if (!st.arrows.some((a) => a.kind === 'cleaver')) G.Hero.drawHeld(c, x, y, t, 'hackbeil');
      if (st.catchT > 0) {
        const r = Math.round((0.25 - st.catchT) * 30) + 2, h = HAND();
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; rect(c, Math.round(h.x + Math.cos(a) * r), Math.round(h.y + Math.sin(a) * r), 1, 1, k % 2 ? '#ffd34a' : '#ffffff'); }
      }
      return;
    }
    const cx = x + 3, cy = y - 8, R = 7;
    // Lista para disparar: cuerda tensa con una flecha cargada. Al soltar: la cuerda vibra y no hay flecha.
    const rel = st.bowT > 0 ? st.bowT / 0.25 : 0;
    const glow = (0.55 + 0.25 * Math.sin(t * 4)) * (1 + rel * 1.5);
    for (let a = -1.25; a <= 1.25; a += 0.12) {
      const px = Math.round(cx + Math.cos(a) * R), py = Math.round(cy + Math.sin(a) * R);
      rect(c, px - 1, py - 1, 3, 3, `rgba(120,215,255,${(0.22 * glow).toFixed(2)})`);
    }
    for (let a = -1.25; a <= 1.25; a += 0.1) rect(c, Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), 1, 1, '#fff6c8');
    const sx = Math.round(cx + Math.cos(1.25) * R), top = Math.round(cy - Math.sin(1.25) * R), bot = Math.round(cy + Math.sin(1.25) * R);
    const nock = rel > 0 ? sx + Math.round(Math.sin(rel * 45) * rel * 3) : sx - 3;
    for (let yy = top; yy <= bot; yy++) {
      const k = 1 - Math.abs(yy - cy) / (cy - top);
      rect(c, Math.round(sx + (nock - sx) * k), yy, 1, 1, rel > 0 ? '#ffffff' : 'rgba(200,240,255,0.85)');
    }
    if (rel === 0) {
      // Flecha cargada que late suavemente
      const pulse = Math.floor(t * 6) % 2;
      rect(c, nock, cy, 11, 1, '#fff6c8');
      rect(c, nock, cy, 3, 1, '#9fe6ff');
      rect(c, nock + 11, cy - 1, 1, 3, '#bff0ff');
      rect(c, nock + 12, cy, 1, 1, '#ffffff');
      if (pulse) rect(c, nock + 13, cy, 1, 1, 'rgba(255,255,255,0.6)');
    }
  }

  // Brasero de hierro con fuego (luz cálida a la espalda del héroe)
  function drawBrazier(c, t) {
    const x = PLAYER.x - 22, y = PLAYER.y - 6;
    ell(c, x, y + 1, 6, 1, 'rgba(40,60,90,0.35)');
    rect(c, x - 4, y - 6, 1, 7, OL); rect(c, x + 3, y - 6, 1, 7, OL); rect(c, x, y - 5, 1, 6, OL);
    rect(c, x - 6, y - 10, 13, 5, OL);
    rect(c, x - 5, y - 9, 11, 3, '#3a3a40');
    rect(c, x - 5, y - 9, 11, 1, '#5a5a62');
    const fr = Math.floor(t * 10);
    for (let i = 0; i < 3; i++) G.RoomKit.flame(c, x - 3 + i * 3, y - 10, 6 + ((fr + i * 2) % 3), 2);
  }

  function drawRunes(c, t) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + t * 0.4;
      const px = Math.round(PLAYER.x + Math.cos(a) * 15), py = Math.round(PLAYER.y + Math.sin(a) * 5);
      rect(c, px, py, 1, 1, i % 3 === 0 ? 'rgba(170,230,255,0.9)' : 'rgba(110,190,240,0.45)');
    }
  }

  // ---------------------------------------------------------------------------
  // Estado de la partida
  // ---------------------------------------------------------------------------
  let active = false, opts = null, st = null, raf = 0, last = 0;

  function newState() {
    return {
      hp: MAX_HP, wave: -1, queue: [], spawnT: 0, enemies: [], arrows: [], parts: [], fx: [], snow: [],
      phase: 'intro', bannerT: 0, t: 0, kills: 0, words: 0, shots: 0, hits: 0, streak: 0, best: 0,
      used: new Set(), wrongs: new Set(), missed: new Map(), bowT: 0, hurtT: 0, shake: 0, catchT: 0,
    };
  }

  function pick() {
    const it = opts.choose([...st.used]);
    st.used.add(it.key);
    return it;
  }

  function startWave(i) {
    st.wave = i;
    const w = st.waves[i];
    st.queue = [];
    for (let k = 0; k < w.n; k++) st.queue.push({ item: pick() });
    if (w.boss) st.queue.push({ boss: true });
    st.phase = 'intro';
    st.bannerT = 2.2;
    st.spawnT = 0.4;
    bannerEl.innerHTML = `<b>Welle ${i + 1}</b><span>${w.boss ? `¡Se acerca el jefe orco! (${st.cfg.boss} palabras de vida)` : i === 0 ? (opts.mode === 'artikel' ? 'Elige der, die o das para disparar' : 'Escribe la palabra para disparar') : 'Vienen más…'}</span>`;
    bannerEl.classList.remove('show'); void bannerEl.offsetWidth; bannerEl.classList.add('show');
    G.Sfx.horn();
    hud();
  }

  function spawn(entry) {
    const w = st.waves[st.wave];
    const type = entry.boss ? 'chief' : entry.type || w.types[Math.floor(Math.random() * w.types.length)];
    const T = TYPES[type];
    const busy = new Set(st.enemies.map((e) => e.lane));
    const free = LANES.map((_, i) => i).filter((i) => !busy.has(i));
    const pool = free.length ? free : LANES.map((_, i) => i);
    const lane = pool[Math.floor(Math.random() * pool.length)];
    const words = entry.boss ? Array.from({ length: st.cfg.boss }, pick) : [entry.item];
    const len = words.reduce((a, it) => a + it.answer.length, 0);
    let time = rand(T.time) * words.length * (1 - st.wave * 0.06);
    time += opts.mode === 'schreiben' ? len * 0.28 : -2;
    time *= st.cfg.time;
    const x = W + 16, y = LANES[lane];
    const dist = Math.hypot(x - (PLAYER.x + 13), y - PLAYER.y);
    const e = {
      type, T, x, y, lane, words, wi: 0, speed: dist / time, state: 'walk', t: 0, anim: Math.random() * 4,
      flash: 0, kx: 0, targeted: 0, struck: false, label: document.createElement('div'),
    };
    e.label.className = 'bt-label';
    labelsEl.appendChild(e.label);
    setLabel(e);
    st.enemies.push(e);
  }

  function setLabel(e) {
    const it = e.words[e.wi];
    const multi = e.words.length > 1 ? `<i>${e.wi + 1}/${e.words.length}</i>` : '';
    e.label.innerHTML = opts.mode === 'artikel'
      ? `${multi}<b>${esc(it.de)}</b><small>${esc(it.es)}</small>`
      : `${multi}<b>${esc(it.es)}</b>`;
  }

  const current = (e) => e.words[e.wi];
  const targetable = () => st.enemies.filter((e) => (e.state === 'walk' || e.state === 'attack') && !e.targeted);
  const closest = (list) => list.reduce((best, e) => (!best || e.x < best.x ? e : best), null);

  // ---------------------------------------------------------------------------
  // Disparar
  // ---------------------------------------------------------------------------
  function submit() {
    const given = input.value.trim().replace(/\s+/g, ' ');
    if (!given || st.phase !== 'fight') { input.value = ''; return; }
    shoot(given);
    input.value = '';
  }

  function shoot(given) {
    const list = targetable();
    if (!list.length) return;
    st.shots++;
    let target = null;
    if (opts.mode === 'artikel') {
      const front = closest(list);
      if (given.toLowerCase() === current(front).g) target = front;
      else return miss(front, ['der', 'die', 'das'].includes(given.toLowerCase()) ? `No es «${given.toLowerCase()}». ¡El enemigo se enfurece!` : 'Escribe der, die o das (o pulsa 1, 2, 3).', true);
    } else {
      target = closest(list.filter((e) => matches(current(e), given)));
      if (!target) {
        const best = list.reduce((b, e) => {
          const d = lev(tl(current(e).answer), tl(given));
          return !b || d < b.d ? { e, d } : b;
        }, null);
        return miss(best.e, whyWrong(current(best.e), given), false);
      }
    }
    target.targeted++;
    st.hits++;
    st.streak++;
    st.best = Math.max(st.best, st.streak);
    st.bowT = 0.25;
    if (weapon() === 'hackbeil') { launchCleaver(target); G.Sfx.throwSpin(); }
    else { launchArrow(target); G.Sfx.shoot(); }
    message('', '');
    hud();
  }

  function miss(e, why, enrage) {
    st.streak = 0;
    st.wrongs.add(current(e).key);
    if (enrage) e.speed *= 1.25;
    e.label.classList.remove('nope'); void e.label.offsetWidth; e.label.classList.add('nope');
    input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
    message(why, 'bad');
    G.Sfx.bad();
    hud();
  }

  function message(text, kind) {
    msgEl.textContent = text;
    msgEl.className = 'bt-msg ' + (kind || '');
  }

  function hit(e) {
    const it = current(e);
    e.flash = 0.14;
    e.kx = 7;
    G.Sfx.hit();
    burst(e.x, e.y - e.T.h / 2, ['#fff6c8', '#bff0ff', '#ffffff'], 10, 50);
    floatText(e.x, e.y - e.T.h - 10, `✓ ${it.answer}`, 'good');
    opts.onWord(it, true, !st.wrongs.has(it.key));
    st.words++;
    e.targeted = 0;
    e.wi++;
    if (e.wi >= e.words.length) {
      e.state = 'dying'; e.t = 0;
      e.label.remove();
      st.kills++;
    } else {
      // El jefe retrocede y muestra su siguiente palabra
      setLabel(e);
      e.x = Math.min(W - 10, e.x + 16);
      if (e.state === 'attack') { e.state = 'walk'; e.struck = false; }
    }
    hud();
  }

  function hurtPlayer(e) {
    const it = current(e);
    const dmg = G.Hero ? G.Hero.damageTaken(DAMAGE) : DAMAGE; // la pechera reduce el golpe
    st.hp = Math.max(0, st.hp - dmg);
    st.hurtT = 0.5;
    st.shake = 0.35;
    st.streak = 0;
    floatText(PLAYER.x, PLAYER.y - 26, `-${dmg}`, 'dmg');
    floatText(e.x + 4, e.y - e.T.h - 10, it.answer, 'miss');
    for (const w of e.words.slice(e.wi)) {
      st.missed.set(w.key, w);
      opts.onWord(w, false, false);
    }
    flashEl.classList.remove('on'); void flashEl.offsetWidth; flashEl.classList.add('on');
    G.Sfx.hurt();
    message(`Era «${it.answer}». Volverá más tarde.`, 'bad');
    burst(PLAYER.x, PLAYER.y - 8, ['#ff5a4a', '#ffb0a0'], 12, 40);
    hud();
    if (st.hp <= 0) { st.phase = 'end'; setTimeout(() => finish(false), 900); }
  }

  // ---------------------------------------------------------------------------
  // Partículas y textos flotantes
  // ---------------------------------------------------------------------------
  // ---------------------------------------------------------------------------
  // Flecha de luz: sale con un destello, vuela en arco acelerando con una estela
  // de luz y estalla al impactar (onda expansiva + rayos + chispas)
  // ---------------------------------------------------------------------------
  const ARROW_COLS = ['#ffffff', '#fff3a0', '#ffd34a', '#7fe0ff', '#3fb4ff', '#4f7dff', '#7a5cff'];

  function launchArrow(target) {
    const sx = PLAYER.x + 12, sy = PLAYER.y - 8;
    const tx = target.x, ty = target.y - target.T.h * 0.55;
    const dist = Math.hypot(tx - sx, ty - sy);
    st.arrows.push({
      sx, sy, x: sx, y: sy, e: target, t: 0,
      dur: Math.max(0.2, Math.min(0.5, dist / 300)),
      lift: -(14 + Math.random() * 12) * Math.min(1, dist / 120), // altura del arco
      trail: [], dx: 1, dy: 0, spin: Math.random() * 4,
    });
    // Destello al soltar la cuerda
    st.fx.push({ kind: 'ring', x: sx, y: sy, t: 0, dur: 0.22, r0: 1, r1: 9, col: '90,200,255' });
    st.fx.push({ kind: 'flash', x: sx, y: sy, t: 0, dur: 0.15, r: 22, col: '170,225,255' });
    for (let i = 0; i < 10; i++) {
      const a = (Math.random() - 0.5) * 1.4, v = 40 + Math.random() * 60;
      st.parts.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.18 + Math.random() * 0.2, max: 0.38, col: ARROW_COLS[i % 4], gr: 0, drag: 6 });
    }
  }

  function arrowImpact(x, y, big) {
    st.fx.push({ kind: 'ring', x, y, t: 0, dur: 0.32, r0: 2, r1: big ? 20 : 15, col: '90,200,255' });
    st.fx.push({ kind: 'ring', x, y, t: -0.06, dur: 0.36, r0: 1, r1: big ? 13 : 9, col: '255,211,74' });
    st.fx.push({ kind: 'rays', x, y, t: 0, dur: 0.26, len: big ? 16 : 12, n: 8, rot: Math.random() });
    st.fx.push({ kind: 'flash', x, y, t: 0, dur: 0.22, r: big ? 40 : 30, col: '200,240,255' });
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 70;
      st.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, life: 0.35 + Math.random() * 0.45, max: 0.8, col: ARROW_COLS[i % ARROW_COLS.length], gr: 70, drag: 2, tw: true });
    }
  }

  function updateArrows(dt) {
    for (let i = st.arrows.length - 1; i >= 0; i--) {
      if (st.arrows[i].kind === 'cleaver') { updateCleaver(st.arrows[i], i, dt); continue; }
      const a = st.arrows[i], e = a.e;
      const alive = st.enemies.includes(e);
      a.t += dt;
      const p = Math.min(1, a.t / a.dur);
      const u = Math.pow(p, 1.35); // acelera
      // Curva cuadrática hacia la posición actual del enemigo (le sigue si se mueve)
      const tx = e.x, ty = e.y - e.T.h * 0.55;
      const mx = (a.sx + tx) / 2, my = (a.sy + ty) / 2 + a.lift;
      const nx = (1 - u) * (1 - u) * a.sx + 2 * (1 - u) * u * mx + u * u * tx;
      const ny = (1 - u) * (1 - u) * a.sy + 2 * (1 - u) * u * my + u * u * ty;
      const ddx = nx - a.x, ddy = ny - a.y, dl = Math.hypot(ddx, ddy);
      if (dl > 0.01) { a.dx = ddx / dl; a.dy = ddy / dl; }
      a.x = nx; a.y = ny;
      a.trail.push({ x: nx, y: ny });
      if (a.trail.length > 22) a.trail.shift();
      // Chispas que se desprenden y titilan
      if (Math.random() < 0.9) {
        st.parts.push({ x: a.x - a.dx * 3, y: a.y - a.dy * 3, vx: -a.dx * 12 + (Math.random() - 0.5) * 18, vy: -a.dy * 12 + (Math.random() - 0.5) * 18 - 6, life: 0.3 + Math.random() * 0.35, max: 0.65, col: ARROW_COLS[1 + Math.floor(Math.random() * 5)], gr: -8, drag: 3, tw: true });
      }
      if (p >= 1 || !alive) {
        st.arrows.splice(i, 1);
        if (alive) { arrowImpact(a.x, a.y, e.type === 'chief'); hit(e); }
        else arrowImpact(a.x, a.y, false);
      }
    }
    for (let i = st.fx.length - 1; i >= 0; i--) {
      const f = st.fx[i];
      f.t += dt;
      if (f.t >= f.dur) st.fx.splice(i, 1);
    }
  }

  // Línea de píxeles entre dos puntos
  function pxLine(c, x0, y0, x1, y1, col, w) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n);
      rect(c, x - (w > 1 ? 1 : 0), y - (w > 1 ? 1 : 0), w, w, col);
    }
  }

  function drawArrows(c, t) {
    for (const a of st.arrows) {
      if (a.kind) continue;
      // Estela: de blanco (cerca de la punta) a azul violeta (cola), cada vez más fina y transparente
      const tr = a.trail, n = tr.length;
      for (let k = n - 1; k > 0; k--) {
        const age = (n - 1 - k) / 21;
        const ci = Math.min(ARROW_COLS.length - 1, Math.floor(age * ARROW_COLS.length));
        const al = Math.max(0, 1 - age * 1.05);
        c.globalAlpha = al;
        pxLine(c, tr[k - 1].x, tr[k - 1].y, tr[k].x, tr[k].y, ARROW_COLS[ci], age < 0.3 ? 2 : 1);
        // Halo ondulante alrededor de la estela
        if (age > 0.1 && age < 0.8 && k % 2 === 0) {
          const off = Math.sin(t * 30 + k) * 2;
          rect(c, Math.round(tr[k].x - a.dy * off), Math.round(tr[k].y + a.dx * off), 1, 1, '#bff0ff');
        }
      }
      c.globalAlpha = 1;
      // Asta de luz y punta
      const hx = Math.round(a.x), hy = Math.round(a.y);
      for (let k = 1; k <= 5; k++) rect(c, Math.round(a.x - a.dx * k), Math.round(a.y - a.dy * k), 1, 1, k < 3 ? '#ffffff' : '#fff6c8');
      rect(c, Math.round(a.x + a.dx), Math.round(a.y + a.dy), 1, 1, '#ffffff');
      // Estrella de cuatro puntas que gira (alterna + y ×)
      const s = 2 + (Math.floor((t + a.spin) * 20) % 2);
      rect(c, hx - 1, hy - 1, 2, 2, '#ffffff');
      if (Math.floor((t + a.spin) * 12) % 2 === 0) {
        rect(c, hx - s, hy, s * 2, 1, 'rgba(255,255,255,0.9)');
        rect(c, hx, hy - s, 1, s * 2, 'rgba(255,255,255,0.9)');
      } else {
        for (let k = 1; k < s; k++) {
          rect(c, hx - k, hy - k, 1, 1, '#bff0ff'); rect(c, hx + k, hy - k, 1, 1, '#bff0ff');
          rect(c, hx - k, hy + k, 1, 1, '#bff0ff'); rect(c, hx + k, hy + k, 1, 1, '#bff0ff');
        }
      }
    }
    // Ondas expansivas y rayos de impacto
    for (const f of st.fx) {
      if (f.t < 0) continue;
      const p = f.t / f.dur, ease = 1 - Math.pow(1 - p, 3);
      if (f.kind === 'ring') {
        const r = f.r0 + (f.r1 - f.r0) * ease, al = (1 - p) * 0.95;
        const steps = Math.max(12, Math.round(r * 6));
        for (let k = 0; k < steps; k++) {
          const an = (k / steps) * Math.PI * 2;
          rect(c, Math.round(f.x + Math.cos(an) * r), Math.round(f.y + Math.sin(an) * r * 0.8), 1, 1, `rgba(${f.col},${al.toFixed(2)})`);
        }
      } else if (f.kind === 'rays') {
        const al = 1 - p;
        for (let k = 0; k < f.n; k++) {
          const an = ((k + f.rot) / f.n) * Math.PI * 2;
          const r0 = 3 + f.len * ease * 0.5, r1 = 3 + f.len * ease * (k % 2 ? 0.7 : 1);
          c.globalAlpha = al;
          pxLine(c, f.x + Math.cos(an) * r0, f.y + Math.sin(an) * r0, f.x + Math.cos(an) * r1, f.y + Math.sin(an) * r1, k % 2 ? '#3fb4ff' : '#ffd34a', 1);
        }
        c.globalAlpha = 1;
      }
    }
  }

  // Brillos aditivos (se dibujan en modo «lighter»)
  function drawArrowLight(c) {
    for (const a of st.arrows) {
      if (a.kind) continue;
      const ag = c.createRadialGradient(a.x, a.y, 0, a.x, a.y, 20);
      ag.addColorStop(0, 'rgba(190,235,255,0.55)');
      ag.addColorStop(0.4, 'rgba(120,190,255,0.18)');
      ag.addColorStop(1, 'rgba(120,190,255,0)');
      c.fillStyle = ag;
      c.fillRect(a.x - 20, a.y - 20, 40, 40);
      // luz tenue a lo largo de la estela
      for (let k = 0; k < a.trail.length; k += 4) {
        const q = a.trail[k], r = 4 + k * 0.5;
        const tg = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        tg.addColorStop(0, `rgba(140,200,255,${(0.05 + k * 0.012).toFixed(3)})`);
        tg.addColorStop(1, 'rgba(140,200,255,0)');
        c.fillStyle = tg;
        c.fillRect(q.x - r, q.y - r, r * 2, r * 2);
      }
    }
    for (const f of st.fx) {
      if (f.kind !== 'flash' || f.t < 0) continue;
      const al = 1 - f.t / f.dur;
      const fg2 = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      fg2.addColorStop(0, `rgba(${f.col},${(0.45 * al).toFixed(2)})`);
      fg2.addColorStop(1, `rgba(${f.col},0)`);
      c.fillStyle = fg2;
      c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    if (st.bowT > 0) {
      const bx = PLAYER.x + 6, by = PLAYER.y - 8, al = st.bowT / 0.25;
      const bg2 = c.createRadialGradient(bx, by, 0, bx, by, 16);
      bg2.addColorStop(0, `rgba(170,225,255,${(0.4 * al).toFixed(2)})`);
      bg2.addColorStop(1, 'rgba(170,225,255,0)');
      c.fillStyle = bg2;
      c.fillRect(bx - 16, by - 16, 32, 32);
    }
  }

  // ---------------------------------------------------------------------------
  // Hackbeil: se lanza girando como un bumerán, golpea y vuelve girando a la mano
  // ---------------------------------------------------------------------------
  function weapon() { return G.Hero ? G.Hero.equipped().weapon : 'bogen'; }
  function HAND() { return { x: PLAYER.x + 7, y: PLAYER.y - 10 }; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Posición sobre una curva cuadrática desde (sx, sy) hasta (tx, ty) con el control desplazado «lift»
  function bez(a, u, tx, ty) {
    const mx = (a.sx + tx) / 2, my = (a.sy + ty) / 2 + a.lift;
    a.x = (1 - u) * (1 - u) * a.sx + 2 * (1 - u) * u * mx + u * u * tx;
    a.y = (1 - u) * (1 - u) * a.sy + 2 * (1 - u) * u * my + u * u * ty;
  }

  function launchCleaver(target) {
    const h = HAND();
    const tx = target.x, ty = target.y - target.T.h * 0.55;
    const dist = Math.hypot(tx - h.x, ty - h.y);
    st.arrows.push({
      kind: 'cleaver', phase: 'out', e: target, sx: h.x, sy: h.y, x: h.x, y: h.y, tx, ty, t: 0,
      dur: clamp(dist / 230, 0.28, 0.6),
      lift: -(16 + Math.random() * 10) * Math.min(1, dist / 100), // sale por arriba…
      rot: 0, spin: 22, ghosts: [],
    });
    st.fx.push({ kind: 'ring', x: h.x, y: h.y, t: 0, dur: 0.2, r0: 1, r1: 7, col: '230,236,245' });
  }

  function cleaverImpact(x, y, big) {
    st.fx.push({ kind: 'ring', x, y, t: 0, dur: 0.28, r0: 2, r1: big ? 16 : 12, col: '255,255,255' });
    st.fx.push({ kind: 'rays', x, y, t: 0, dur: 0.2, len: big ? 13 : 10, n: 6, rot: Math.random() });
    st.fx.push({ kind: 'flash', x, y, t: 0, dur: 0.16, r: 22, col: '255,240,210' });
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 70;
      st.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.3 + Math.random() * 0.35, max: 0.65, col: ['#ffffff', '#ffd34a', '#ffb02e', '#c9d1db'][i % 4], gr: 160, drag: 1.5, tw: true });
    }
    st.shake = Math.max(st.shake, 0.08);
    G.Sfx.clang();
  }

  function updateCleaver(a, i, dt) {
    a.t += dt;
    a.rot += a.spin * dt;
    a.ghosts.unshift({ x: a.x, y: a.y, rot: a.rot });
    if (a.ghosts.length > 5) a.ghosts.pop();
    if (a.phase === 'out') {
      const alive = st.enemies.includes(a.e);
      if (alive) { a.tx = a.e.x; a.ty = a.e.y - a.e.T.h * 0.55; }
      const p = Math.min(1, a.t / a.dur);
      bez(a, 1 - Math.pow(1 - p, 1.3), a.tx, a.ty); // sale rápido y frena un poco al llegar
      if (p >= 1 || !alive) {
        if (alive) { cleaverImpact(a.x, a.y, a.e.type === 'chief'); hit(a.e); }
        // …y vuelve por debajo: la trayectoria completa dibuja un bucle, como un bumerán
        const h = HAND();
        a.phase = 'back'; a.sx = a.x; a.sy = a.y; a.t = 0;
        a.dur = clamp(Math.hypot(h.x - a.x, h.y - a.y) / 210, 0.32, 0.7);
        a.lift = 16 + Math.random() * 10;
        a.spin = -26; // gira al revés al volver
        G.Sfx.throwSpin();
      }
    } else {
      const h = HAND();
      const p = Math.min(1, a.t / a.dur);
      bez(a, Math.pow(p, 1.6), h.x, h.y); // vuelve despacio y acelera al final
      if (p >= 1) {
        st.arrows.splice(i, 1);
        st.catchT = 0.25;
        G.Sfx.catchIt();
        for (let k = 0; k < 6; k++) st.parts.push({ x: h.x, y: h.y, vx: (Math.random() - 0.5) * 40, vy: -Math.random() * 30, life: 0.25, max: 0.25, col: k % 2 ? '#ffd34a' : '#ffffff', gr: 40, drag: 3, tw: true });
        return;
      }
    }
    if (Math.random() < 0.35) st.parts.push({ x: a.x, y: a.y, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, life: 0.2 + Math.random() * 0.2, max: 0.4, col: Math.random() < 0.5 ? '#eef2f7' : '#ffd34a', gr: 0, drag: 4, tw: true });
  }

  function drawCleavers(c, t) {
    for (const a of st.arrows) {
      if (a.kind !== 'cleaver') continue;
      // Imágenes fantasma del giro
      a.ghosts.forEach((gh, k) => {
        if (k === 0) return;
        c.globalAlpha = 0.32 - k * 0.06;
        c.drawImage(G.Hero.cleaverAt(gh.rot), Math.round(gh.x) - 9, Math.round(gh.y) - 9);
      });
      // Remolino de aire alrededor (arco blanco que sigue al giro)
      const dir = Math.sign(a.spin);
      for (let s = 0; s < 12; s++) {
        const an = a.rot - dir * s * 0.17;
        c.globalAlpha = 0.75 * (1 - s / 12);
        rect(c, Math.round(a.x + Math.cos(an) * 9), Math.round(a.y + Math.sin(an) * 9), 1, 1, '#ffffff');
        if (s < 6) rect(c, Math.round(a.x + Math.cos(an + Math.PI) * 9), Math.round(a.y + Math.sin(an + Math.PI) * 9), 1, 1, '#dfe6ee');
      }
      c.globalAlpha = 1;
      c.drawImage(G.Hero.cleaverAt(a.rot), Math.round(a.x) - 9, Math.round(a.y) - 9);
      // Destello en el filo una vez por vuelta
      const ph = ((a.rot % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (ph < 0.9) {
        const gx = Math.round(a.x + Math.cos(a.rot) * 5 + Math.sin(a.rot) * 2), gy = Math.round(a.y + Math.sin(a.rot) * 5 - Math.cos(a.rot) * 2);
        rect(c, gx - 2, gy, 5, 1, 'rgba(255,255,255,0.95)');
        rect(c, gx, gy - 2, 1, 5, 'rgba(255,255,255,0.95)');
      }
    }
  }

  function burst(x, y, cols, n, sp) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = sp * (0.4 + Math.random() * 0.8);
      st.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0.4 + Math.random() * 0.5, col: cols[i % cols.length], gr: 60 });
    }
  }
  function floatText(x, y, text, kind) {
    const d = document.createElement('div');
    d.className = 'bt-float ' + kind;
    d.textContent = text;
    const cb = canvasBox();
    d.style.left = cb.x + x * scale + 'px';
    d.style.top = cb.y + y * scale + 'px';
    floatsEl.appendChild(d);
    setTimeout(() => d.remove(), 1600);
  }

  // ---------------------------------------------------------------------------
  // Bucle
  // ---------------------------------------------------------------------------
  function update(dt) {
    st.t += dt;
    for (const s of st.snow) {
      s.y += s.v * dt; s.x += (s.d + Math.sin(st.t * 1.3 + s.p) * 6) * dt;
      if (s.y > H) { s.y = -2; s.x = Math.random() * W; }
      if (s.x < -2) s.x = W; else if (s.x > W + 2) s.x = 0;
    }
    if (st.phase === 'paused' || st.phase === 'end') return;
    st.bowT = Math.max(0, st.bowT - dt);
    st.catchT = Math.max(0, st.catchT - dt);
    st.hurtT = Math.max(0, st.hurtT - dt);
    st.shake = Math.max(0, st.shake - dt);

    if (st.phase === 'intro') {
      st.bannerT -= dt;
      if (st.bannerT <= 0) st.phase = 'fight';
    } else if (st.phase === 'fight') {
      const w = st.waves[st.wave];
      const alive = st.enemies.length;
      if (st.queue.length && alive < w.max) {
        st.spawnT -= dt;
        if (st.spawnT <= 0 || alive === 0) { spawn(st.queue.shift()); st.spawnT = rand(w.gap) * st.cfg.gap; }
      }
      if (!st.queue.length && !st.enemies.length && !st.arrows.length && st.hp > 0) {
        if (st.wave + 1 < st.waves.length) startWave(st.wave + 1);
        else { st.phase = 'end'; setTimeout(() => finish(true), 600); }
      }
    }

    for (let i = st.enemies.length - 1; i >= 0; i--) {
      const e = st.enemies[i];
      e.flash = Math.max(0, e.flash - dt);
      e.kx = Math.max(0, e.kx - dt * 40);
      e.t += dt;
      if (e.state === 'walk') {
        const tx = PLAYER.x + 13, ty = PLAYER.y;
        const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
        if (d < 2) { e.state = 'attack'; e.t = 0; continue; }
        const v = Math.min(d, e.speed * dt * (st.phase === 'fight' ? 1 : 0.3));
        e.x += (dx / d) * v; e.y += (dy / d) * v;
        e.anim += dt * (e.type === 'goblin' ? 8 : 5);
      } else if (e.state === 'attack') {
        if (e.t > 0.3 && !e.struck) { e.struck = true; if (!e.targeted) hurtPlayer(e); }
        if (e.t > 0.75 && !e.targeted) {
          // Se esfuma en una nube de nieve; sus palabras vuelven a la cola
          burst(e.x, e.y - 6, ['#ffffff', '#c9d6e3'], 14, 30);
          for (const w of e.words.slice(e.wi)) st.queue.splice(Math.min(2, st.queue.length), 0, { item: w, type: e.type === 'chief' ? 'orc' : e.type });
          e.label.remove();
          st.enemies.splice(i, 1);
        }
      } else if (e.state === 'dying') {
        if (e.t > 0.3) {
          burst(e.x, e.y - e.T.h / 2, e.type === 'goblin' ? ['#6aa83f', '#457a28', '#6b4426'] : ['#4f8a32', '#6d6f78', '#4a3426'], 22, 55);
          G.Sfx.die();
          st.enemies.splice(i, 1);
        }
      }
    }

    updateArrows(dt);

    for (let i = st.parts.length - 1; i >= 0; i--) {
      const p = st.parts[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gr * dt;
      if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
      if (p.life <= 0) st.parts.splice(i, 1);
    }
  }

  function render() {
    const t = st.t;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(bg, 0, 0);
    drawRunes(g, t);
    const list = st.enemies.map((e) => ({ y: e.y, d: () => (e.type === 'goblin' ? drawGoblin(g, Math.round(e.x + e.kx), Math.round(e.y), e) : drawOrc(g, Math.round(e.x + e.kx), Math.round(e.y), e, e.type === 'chief')) }));
    list.push({ y: PLAYER.y, d: () => drawHero(g, t) }, { y: PLAYER.y - 6, d: () => drawBrazier(g, t) });
    list.sort((a, b) => a.y - b.y).forEach((o) => o.d());
    for (const p of st.parts) {
      if (p.tw && Math.random() < 0.25) continue; // titilan
      if (p.max) g.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
      rect(g, Math.round(p.x), Math.round(p.y), 1, 1, p.col);
      // las chispas más jóvenes brillan en cruz
      if (p.tw && p.max && p.life / p.max > 0.7) {
        rect(g, Math.round(p.x) - 1, Math.round(p.y), 3, 1, 'rgba(255,255,255,0.5)');
        rect(g, Math.round(p.x), Math.round(p.y) - 1, 1, 3, 'rgba(255,255,255,0.5)');
      }
      g.globalAlpha = 1;
    }
    drawArrows(g, t);
    drawCleavers(g, t);
    g.drawImage(fg, 0, 0);
    for (const s of st.snow) rect(g, Math.round(s.x), Math.round(s.y), s.s, s.s, s.s > 1 ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.75)');
    g.drawImage(shade, 0, 0);
    // Luz cálida del brasero y del arco
    g.globalCompositeOperation = 'lighter';
    const fl = 1 + 0.04 * Math.sin(t * 9) + 0.03 * Math.sin(t * 17);
    const grd = g.createRadialGradient(PLAYER.x - 22, PLAYER.y - 16, 0, PLAYER.x - 22, PLAYER.y - 16, 60 * fl);
    grd.addColorStop(0, 'rgba(255,150,60,0.22)');
    grd.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    drawArrowLight(g);
    g.globalCompositeOperation = 'source-over';

    // Temblor de pantalla al recibir un golpe
    const sh = st.shake > 0 ? st.shake * 10 : 0;
    canvas.style.transform = sh ? `translate(${(Math.random() - 0.5) * sh}px, ${(Math.random() - 0.5) * sh}px)` : '';

    // Etiquetas encima de cada enemigo (texto nítido en HTML)
    const cb = canvasBox();
    const front = closest(targetable());
    const sw = stage.clientWidth;
    for (const e of st.enemies) {
      if (e.state === 'dying') continue;
      const half = e.label.offsetWidth / 2 + 4; // que no se salga por los bordes
      e.label.style.left = Math.max(half, Math.min(sw - half, cb.x + (e.x + e.kx) * scale)) + 'px';
      e.label.style.top = cb.y + (e.y - e.T.h - 3) * scale + 'px';
      e.label.classList.toggle('front', e === front);
      e.label.classList.toggle('locked', e.targeted > 0);
      e.label.classList.toggle('danger', e.x - PLAYER.x < 60);
    }

    drawFace(t);
  }

  function drawFace(t) {
    fctx.clearRect(0, 0, 20, 20);
    G.drawCharacter(fctx, 10, 19, 'down', t * 4, false, G.palettes.player);
  }

  function hud() {
    const pct = st.hp / MAX_HP;
    hpBar.style.width = pct * 100 + '%';
    hpBar.style.background = pct > 0.55 ? 'linear-gradient(#5fd34a,#2f8a24)' : pct > 0.25 ? 'linear-gradient(#f0d040,#b08a10)' : 'linear-gradient(#f05a40,#a02010)';
    hpText.textContent = `${st.hp} / ${MAX_HP}`;
    const total = st.waves.length;
    infoEl.innerHTML =
      `<div><span>Welle</span><b>${Math.max(1, st.wave + 1)}/${total}</b></div>` +
      `<div><span>Besiegt</span><b>${st.kills}</b></div>` +
      `<div><span>Racha</span><b>${st.streak}</b></div>`;
    topEl.innerHTML = `<b>Schneewald</b> · ${st.cfg.label} · ${esc(opts.topic.short)} · ${opts.mode === 'artikel' ? 'Artikel: escribe der/die/das o pulsa 1-2-3' : 'Schreiben: escribe la palabra en alemán'} · <b>Esc</b> pausa`;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    update(dt);
    render();
  }

  // ---------------------------------------------------------------------------
  // Teclado
  // ---------------------------------------------------------------------------
  function onInputKey(e) {
    if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
    if (opts && opts.mode === 'artikel' && !input.value && ['1', '2', '3'].includes(e.key)) {
      e.preventDefault();
      if (st.phase === 'fight') shoot(['der', 'die', 'das'][+e.key - 1]);
    }
  }
  function onGlobalKey(e) {
    if (!active || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (st.phase === 'paused') resume();
    else if (st.phase === 'fight' || st.phase === 'intro') pause();
  }

  // ---------------------------------------------------------------------------
  // Pausa y resultados
  // ---------------------------------------------------------------------------
  let phaseBeforePause = 'fight';
  function pause() {
    phaseBeforePause = st.phase;
    st.phase = 'paused';
    root.classList.add('paused');
    showOverlay(`<div class="pr-title"><span>Pausa</span></div>
      <div class="bt-ov-body">
        <button class="pr-btn big" data-act="resume">Weiter<span class="pr-btn-sub">Seguir luchando</span></button>
        <button class="pr-btn" data-act="menu">Aufgeben<span class="pr-btn-sub">Volver al menú Üben</span></button>
      </div>`);
  }
  function resume() {
    st.phase = phaseBeforePause;
    root.classList.remove('paused');
    overlay.classList.add('hidden');
    input.focus();
  }

  function finish(won) {
    if (!active || overlay.dataset.result) return;
    st.phase = 'end';
    root.classList.add('ended');
    G.Stats.add('battles');
    if (won) G.Stats.add('wins');
    G.Sfx[won ? 'victory' : 'defeat']();
    const acc = st.shots ? Math.round((100 * st.hits) / st.shots) : 0;
    const review = [...st.missed.values()];
    overlay.dataset.result = won ? 'win' : 'lose';
    // EXP solo al completar (ganar) la batalla
    const reward = won && opts.reward ? opts.reward({ words: st.words, acc, hp: st.hp }) : null;
    const rewardBlock = G.Hero ? G.Hero.rewardHTML(reward) : '';
    showOverlay(`<div class="pr-title ${won ? '' : 'lose'}"><span>${won ? 'Sieg!' : 'Niederlage'}</span></div>
      <div class="bt-ov-body">
        <p class="pr-lead center">${won ? '¡Has defendido el bosque! Wunderbar.' : `Los orcos te han vencido en la oleada ${st.wave + 1} de ${st.waves.length}… ¡Weiter üben!`}<br><small>Dificultad: ${st.cfg.label}</small></p>
        <div class="pr-summary three">
          <div>Palabras<b>${st.words}</b></div>
          <div>Precisión<b>${acc}%</b></div>
          <div>Vida<b>${st.hp}</b></div>
        </div>
        ${rewardBlock}
        ${review.length ? `<h3>Para repasar</h3><ul class="pr-list cols">${review.map((it) => `<li>${it.t === 'n' ? `<span class="art-${it.g}">${it.g}</span> ${esc(it.de)}` : esc(it.de)} <em>${esc(it.es)}</em></li>`).join('')}</ul>` : '<p class="pr-small">Ninguna palabra te alcanzó. ¡Perfecto!</p>'}
        <button class="pr-btn big" data-act="retry">Nochmal<span class="pr-btn-sub">Volver a luchar en el bosque</span></button>
        <button class="pr-btn" data-act="menu">Menú Üben</button>
        <button class="pr-btn quiet" data-act="leave">Volver al pasillo</button>
      </div>`);
  }

  function showOverlay(html) {
    overlay.innerHTML = `<div class="pr-box bt-panel"><i class="pr-c tl"></i><i class="pr-c tr"></i><i class="pr-c bl"></i><i class="pr-c br"></i>${html}</div>`;
    overlay.classList.remove('hidden');
    const first = overlay.querySelector('.pr-btn');
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
  }

  const overlayActions = {
    resume,
    retry() { begin(); },
    menu() { exit('menu'); },
    leave() { exit('leave'); },
  };

  // ---------------------------------------------------------------------------
  // Empezar / salir
  // ---------------------------------------------------------------------------
  function begin() {
    labelsEl.innerHTML = '';
    floatsEl.innerHTML = '';
    overlay.classList.add('hidden');
    if (opts.onBegin) opts.onBegin();
    delete overlay.dataset.result;
    root.classList.remove('paused', 'ended');
    st = newState();
    st.cfg = DIFFS[opts.difficulty] || DIFFS.normal;
    st.waves = st.cfg.waves;
    for (let i = 0; i < 90; i++) st.snow.push({ x: Math.random() * 600, y: Math.random() * H, v: 8 + Math.random() * 14, d: -4 - Math.random() * 6, p: Math.random() * 6, s: Math.random() < 0.15 ? 2 : 1 });
    input.value = '';
    input.placeholder = opts.mode === 'artikel' ? 'der / die / das  (o 1 · 2 · 3)' : 'Escribe la palabra en alemán y pulsa Enter';
    root.querySelector('.bt-umlauts').style.display = opts.mode === 'artikel' ? 'none' : '';
    message(opts.mode === 'artikel' ? 'Elige el artículo del enemigo más cercano (marcado en dorado).' : 'Escribe la palabra de cualquier enemigo. Sustantivos con artículo: «das Bett».', '');
    startWave(0);
    input.focus();
  }

  function start(o) {
    if (!root) build();
    opts = o;
    active = true;
    root.classList.remove('hidden');
    root.classList.add('warping');
    setTimeout(() => root.classList.remove('warping'), 1100);
    G.Sfx.warp();
    layout();
    begin();
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function exit(choice) {
    active = false;
    cancelAnimationFrame(raf);
    root.classList.add('hidden');
    overlay.classList.add('hidden');
    labelsEl.innerHTML = '';
    floatsEl.innerHTML = '';
    if (document.activeElement) document.activeElement.blur();
    G.Input.reset();
    if (opts && opts.onExit) opts.onExit(choice);
  }

  G.Battle = { start, DIFFS, isActive: () => active, matches, whyWrong, _state: () => st, _finish: (won) => finish(won), _step: (dt) => { update(dt); render(); } };
})();
