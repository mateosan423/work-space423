// Sala: Mazmorra «Artikel» (20x14 casillas).
// Aparece una palabra; pisa la losa del artículo correcto: DER (azul), DIE (roja) o DAS (verde).
// Las palabras que fallas vuelven antes (repaso espaciado). El progreso se guarda en el navegador.
(function () {
  const K = G.RoomKit;
  const { T, C, OL, SH, rect, ell, rng, pick } = K;
  const MW = 20, MH = 14;
  const WW = MW * T, WH = MH * T;
  const DOOR_TX = 9;                 // salida al pasillo (casillas 9-10 de la pared de abajo)
  const ROUND = 10;                  // palabras por ronda
  const SAVE_KEY = 'ws423.artikel';

  const ARTS = [
    { id: 'der', x: 5 * T, color: '#3f7fd0', dark: '#22457a', light: '#8bb8f0', rgb: [90, 150, 255] },
    { id: 'die', x: 10 * T, color: '#c84a4a', dark: '#702626', light: '#f09494', rgb: [255, 110, 110] },
    { id: 'das', x: 15 * T, color: '#4c9c4c', dark: '#285a28', light: '#94d894', rgb: [110, 220, 110] },
  ];
  const PLATE_Y = 6 * T;             // centro de las losas
  const PW = 30, PH = 20;
  const PED = { x: 10 * T, y: Math.round(9.6 * T) }; // atril con el libro de reglas

  // Letras pixeladas 3x5
  const GLYPH = {
    D: ['110', '101', '101', '101', '110'],
    E: ['111', '100', '110', '100', '111'],
    R: ['110', '101', '110', '101', '101'],
    I: ['111', '010', '010', '010', '111'],
    A: ['010', '101', '111', '101', '101'],
    S: ['011', '100', '010', '001', '110'],
  };
  function pixelWord(g, text, cx, cy, s, col, shadow) {
    const w = text.length * 3 * s + (text.length - 1) * s;
    const x0 = Math.round(cx - w / 2), y0 = Math.round(cy - (5 * s) / 2);
    const paint = (dx, dy, c) => {
      [...text].forEach((ch, i) => {
        GLYPH[ch].forEach((row, ry) => [...row].forEach((bit, rx) => {
          if (bit === '1') rect(g, x0 + dx + (i * 4 + rx) * s, y0 + dy + ry * s, s, s, c);
        }));
      });
    };
    if (shadow) paint(1, 1, shadow);
    paint(0, 0, col);
  }

  // ---------------------------------------------------------------------------
  // Progreso guardado
  // ---------------------------------------------------------------------------
  function load() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; }
  }
  function save(p) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(p)); } catch (e) { /* sin almacenamiento */ }
  }

  // ---------------------------------------------------------------------------
  // Capa estática
  // ---------------------------------------------------------------------------
  function buildStatic() {
    const c = document.createElement('canvas');
    c.width = WW; c.height = WH;
    const g = c.getContext('2d');
    const r = rng(404);
    const FLOOR = ['#3c3e46', '#42444d', '#383a41'];

    // Suelo de losas frías
    for (let ty = 2; ty < MH - 1; ty++) {
      for (let tx = 1; tx < MW - 1; tx++) {
        const x = tx * T, y = ty * T;
        rect(g, x, y, T, T, pick(r, FLOOR));
        rect(g, x, y, T, 1, '#4d505a');
        rect(g, x, y, 1, T, '#4d505a');
        rect(g, x, y + T - 1, T, 1, '#24252b');
        rect(g, x + T - 1, y, 1, T, '#24252b');
        if (r() < 0.3) { const cx = x + 3 + Math.floor(r() * 9), cy = y + 3 + Math.floor(r() * 9); rect(g, cx, cy, 2, 1, '#24252b'); }
      }
    }

    // Círculo de runas alrededor del atril
    for (let a = 0; a < Math.PI * 2; a += 0.06) {
      rect(g, Math.round(PED.x + Math.cos(a) * 34), Math.round(PED.y - 2 + Math.sin(a) * 16), 1, 1, 'rgba(140,170,230,0.35)');
      rect(g, Math.round(PED.x + Math.cos(a) * 30), Math.round(PED.y - 2 + Math.sin(a) * 13), 1, 1, 'rgba(140,170,230,0.2)');
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.round(PED.x + Math.cos(a) * 32), y = Math.round(PED.y - 2 + Math.sin(a) * 14.5);
      rect(g, x - 1, y, 3, 1, 'rgba(160,190,240,0.45)'); rect(g, x, y - 1, 1, 3, 'rgba(160,190,240,0.45)');
    }

    // Camino desde la puerta hasta las losas
    for (let y = PLATE_Y + PH / 2 + 4; y < WH - T; y += 6) rect(g, 10 * T - 1, y, 2, 2, 'rgba(160,190,240,0.18)');

    // Pared del fondo: bloques de piedra
    rect(g, 0, 0, WW, 2 * T, C.mortar);
    for (let y = 4, row = 0; y < 2 * T - 3; y += 6, row++) {
      let x = -Math.floor(r() * 10) - (row % 2) * 6;
      while (x < WW) {
        const w = 10 + Math.floor(r() * 9);
        rect(g, x, y, w - 1, 5, pick(r, ['#4d4c52', '#45444a', '#56555b']));
        rect(g, x, y, w - 1, 1, '#615f66');
        x += w;
      }
    }
    rect(g, 0, 0, WW, 4, '#26252a');
    rect(g, 0, 3, WW, 1, '#36353b');
    rect(g, 0, 2 * T - 3, WW, 3, '#1b1a1e');
    rect(g, 0, 2 * T, WW, 2, 'rgba(0,0,0,0.35)');

    // Estandartes de cada artículo sobre su losa
    for (const a of ARTS) {
      const x = a.x;
      rect(g, x - 8, 4, 16, 1, C.iron);
      rect(g, x - 7, 5, 14, 22, OL);
      rect(g, x - 6, 5, 12, 20, a.color);
      rect(g, x - 6, 5, 12, 2, a.dark);
      rect(g, x - 6, 23, 12, 2, a.dark);
      rect(g, x - 6, 25, 4, 2, a.color); rect(g, x + 2, 25, 4, 2, a.color);
      rect(g, x - 2, 25, 4, 1, a.dark);
      pixelWord(g, a.id.toUpperCase(), x, 15, 1, '#f4ecd8', a.dark);
    }

    // Paredes laterales e inferior
    rect(g, 0, 0, T, WH, '#1b1a1e');
    rect(g, WW - T, 0, T, WH, '#1b1a1e');
    rect(g, 0, WH - T, WW, T, '#1b1a1e');
    for (let y = 0; y < WH; y += 6) { rect(g, 0, y, T - 2, 1, OL); rect(g, WW - T + 2, y, T - 2, 1, OL); }
    for (let x = 5; x < WW; x += 10) rect(g, x, WH - T + 2, 1, T - 2, OL);
    rect(g, T - 2, 2 * T, 2, WH - 3 * T + 2, '#36353b');
    rect(g, WW - T, 2 * T, 2, WH - 3 * T + 2, '#36353b');
    rect(g, T, WH - T, WW - 2 * T, 2, '#36353b');

    // Marco de piedra de las losas
    for (const a of ARTS) {
      rect(g, a.x - PW / 2 - 3, PLATE_Y - PH / 2 - 3, PW + 6, PH + 6, OL);
      rect(g, a.x - PW / 2 - 2, PLATE_Y - PH / 2 - 2, PW + 4, PH + 4, '#6d6a72');
      rect(g, a.x - PW / 2 - 2, PLATE_Y - PH / 2 - 2, PW + 4, 1, '#87848c');
      rect(g, a.x - PW / 2 - 1, PLATE_Y + PH / 2 + 2, PW + 2, 1, '#4a484e');
    }
    return c;
  }

  // ---------------------------------------------------------------------------
  // Sala
  // ---------------------------------------------------------------------------
  G.Rooms.artikel = function () {
    const room = K.makeRoom('artikel', 'Mazmorra: Artikel', MW, MH);
    room.darkness = 'rgba(12, 10, 26, 0.5)';
    room.staticCanvas = buildStatic();
    room.spawns = { desdePasillo: { x: (DOOR_TX + 1) * T, y: WH - T - 6, dir: 'up' } };

    // --- Salida al pasillo ---
    room.open(DOOR_TX, MH - 1); room.open(DOOR_TX + 1, MH - 1);
    room.exit(DOOR_TX * T, WH - T + 5, 2 * T, T - 5, 'pasillo', 'desdeArtikel');
    let doorOpen = 0;
    room.under.push({
      draw(g, t, player, dt) {
        const near = Math.abs(player.x - (DOOR_TX + 1) * T) < 22 && player.y > WH - T - 26;
        doorOpen = Math.max(0, Math.min(1, doorOpen + (near ? 1 : -1) * dt * 6));
        K.bottomDoor(g, DOOR_TX * T, WH - T, doorOpen, false);
      },
    });
    room.interact('Volver al pasillo', '', (DOOR_TX + 1) * T, WH - T - 6, 20, 'pasillo:desdeArtikel');

    // --- Estado del juego ---
    const words = G.ArtikelWords;
    const progress = load();      // { palabra: { box, ok, fail } }
    const st = { word: null, phase: 'ask', round: 0, correct: 0, streak: 0, best: 0, result: null, recent: [], blink: 0 };
    const particles = [];

    const boxOf = (w) => (progress[w.w] ? progress[w.w].box : -1); // -1 = nunca vista
    const mastered = () => words.filter((w) => boxOf(w) >= 3).length;

    function choose() {
      const pool = words.filter((w) => !st.recent.includes(w.w));
      const weights = pool.map((w) => { const b = boxOf(w); return b < 0 ? 16 : Math.pow(6 - Math.min(b, 5), 2); });
      let n = Math.random() * weights.reduce((a, b) => a + b, 0);
      for (let i = 0; i < pool.length; i++) { n -= weights[i]; if (n <= 0) return pool[i]; }
      return pool[pool.length - 1];
    }

    function nextWord() {
      st.word = choose();
      st.recent.push(st.word.w);
      if (st.recent.length > 5) st.recent.shift();
      st.phase = 'ask';
      st.result = null;
      hud();
    }

    function answer(art) {
      const w = st.word, ok = art.id === w.g;
      const p = progress[w.w] || (progress[w.w] = { box: 0, ok: 0, fail: 0 });
      if (ok) { p.box = Math.min(5, p.box + 1); p.ok++; st.correct++; st.streak++; st.best = Math.max(st.best, st.streak); }
      else { p.box = 0; p.fail++; st.streak = 0; }
      save(progress);
      st.round++;
      st.phase = 'result';
      st.result = { ok, chosen: art.id, t: 0 };
      if (ok) {
        G.Sfx.ok();
        for (let i = 0; i < 22; i++) {
          particles.push({ x: art.x + (Math.random() - 0.5) * PW, y: PLATE_Y + (Math.random() - 0.5) * PH, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 40, life: 0.6 + Math.random() * 0.6, col: Math.random() < 0.5 ? art.light : '#f0d060' });
        }
      } else {
        G.Sfx.bad();
        st.blink = 1.6;
      }
      hud();
    }

    // --- Panel de la palabra (HTML) ---
    const el = document.getElementById('quest');
    const elWord = el.querySelector('.q-word'), elEs = el.querySelector('.q-es');
    const elFb = el.querySelector('.q-feedback'), elStats = el.querySelector('.q-stats');
    function hud() {
      if (!st.word) return;
      const w = st.word;
      elWord.textContent = st.phase === 'result' ? `${w.g} ${w.w}` : w.w;
      elWord.className = 'q-word' + (st.phase === 'result' ? ' art-' + w.g : '');
      elEs.textContent = w.es;
      if (st.phase === 'ask') {
        elFb.className = 'q-feedback';
        elFb.textContent = 'Pisa la losa del artículo correcto';
      } else if (st.result.ok) {
        elFb.className = 'q-feedback ok';
        elFb.textContent = '¡Richtig! ' + (w.hint ? '· ' + w.hint : '');
      } else {
        elFb.className = 'q-feedback bad';
        elFb.textContent = `Falsch: es «${w.g}». ` + (w.hint ? w.hint : '');
      }
      elStats.textContent = `Ronda ${Math.min(st.round + (st.phase === 'ask' ? 1 : 0), ROUND)}/${ROUND} · Racha ${st.streak} · Dominadas ${mastered()}/${words.length}`;
    }

    room.onEnter = () => { el.classList.remove('hidden'); if (!st.word) nextWord(); else hud(); };
    room.onLeave = () => { el.classList.add('hidden'); };

    room.update = (dt, player, t, api) => {
      const on = ARTS.find((a) => Math.abs(player.x - a.x) <= PW / 2 && Math.abs(player.y - PLATE_Y) <= PH / 2);
      st.pressed = on ? on.id : null;
      if (st.phase === 'ask' && on) answer(on);
      else if (st.phase === 'result') {
        st.result.t += dt;
        if (!on && st.result.t > 0.4) {
          if (st.round >= ROUND) {
            G.Sfx.round();
            api.openDialog('Ronda terminada',
              `Aciertos: ${st.correct}/${ROUND}\nMejor racha: ${st.best}\nPalabras dominadas: ${mastered()}/${words.length}\n\n` +
              (st.correct === ROUND ? '¡Ronda perfecta! Wunderbar.' : 'Las que fallaste volverán pronto.') +
              '\nUna palabra cuenta como dominada al acertarla 3 veces seguidas.');
            st.round = 0; st.correct = 0; st.best = st.streak;
          }
          nextWord();
        }
      }
      st.blink = Math.max(0, st.blink - dt);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
    };

    // --- Losas (se dibujan cada fotograma: se hunden al pisarlas y parpadean) ---
    room.under.push({
      draw(g, t) {
        for (const a of ARTS) {
          const x0 = a.x - PW / 2, y0 = PLATE_Y - PH / 2;
          const pressed = st.pressed === a.id;
          const dim = st.phase === 'result' && !st.result.ok && st.result.chosen === a.id;
          const correctBlink = st.blink > 0 && st.word && st.word.g === a.id && Math.floor(st.blink * 6) % 2 === 0;
          const off = pressed ? 1 : 0;
          rect(g, x0, y0, PW, PH, a.dark);
          rect(g, x0 + 1, y0 + 1 + off, PW - 2, PH - 3, dim ? '#55535a' : a.color);
          rect(g, x0 + 1, y0 + 1 + off, PW - 2, 1, dim ? '#6a686f' : a.light);
          pixelWord(g, a.id.toUpperCase(), a.x, PLATE_Y + off, 2, dim ? '#8a888f' : '#f4ecd8', a.dark);
          if (correctBlink) {
            rect(g, x0 - 2, y0 - 2, PW + 4, 1, '#fff3b0'); rect(g, x0 - 2, y0 + PH + 1, PW + 4, 1, '#fff3b0');
            rect(g, x0 - 2, y0 - 2, 1, PH + 4, '#fff3b0'); rect(g, x0 + PW + 1, y0 - 2, 1, PH + 4, '#fff3b0');
          }
        }
      },
    });
    for (const a of ARTS) room.light(a.x, PLATE_Y, 44, 0.55, a.rgb, false);

    // Partículas de acierto
    room.overhead.push({ draw(g) { for (const p of particles) rect(g, p.x, p.y, 1, 1, p.col); } });

    // --- Atril con el libro de reglas ---
    room.solid(PED.x - 6, PED.y - 4, 12, 4);
    room.objects.push({
      sortY: PED.y,
      draw(g, t) {
        ell(g, PED.x, PED.y, 7, 2, SH);
        rect(g, PED.x - 6, PED.y - 3, 12, 3, OL);
        rect(g, PED.x - 5, PED.y - 3, 10, 2, '#6d6a72');
        rect(g, PED.x - 3, PED.y - 13, 6, 11, OL);
        rect(g, PED.x - 2, PED.y - 13, 4, 10, '#7d7a82');
        rect(g, PED.x - 9, PED.y - 19, 18, 7, OL);
        rect(g, PED.x - 8, PED.y - 18, 8, 5, C.paper);
        rect(g, PED.x + 0, PED.y - 18, 8, 5, '#e2d8bf');
        for (let l = 0; l < 3; l++) { rect(g, PED.x - 7, PED.y - 17 + l * 2, 6, 1, '#a89878'); rect(g, PED.x + 1, PED.y - 17 + l * 2, 6, 1, '#a89878'); }
        rect(g, PED.x - 1, PED.y - 19, 1, 7, '#7a2424');
        K.candle(g, PED.x + 11, PED.y - 3, t, 3);
      },
    });
    room.light(PED.x, PED.y - 14, 55, 0.6, [255, 190, 120]);
    room.interact('Libro de reglas',
      'Pistas para adivinar el artículo:\n' +
      '· -ung, -heit, -keit, -schaft, -tät, -ion → die\n' +
      '· La mayoría en -e → die (die Lampe, die Schule)\n' +
      '· -chen, -lein → das (das Mädchen)\n' +
      '· Días, meses, estaciones → der\n' +
      '· Hombres → der · Mujeres → die\n' +
      '· Verbos como sustantivo → das (das Essen)\n\n' +
      'Truco: aprende siempre la palabra CON su artículo.',
      PED.x, PED.y - 4, 22);

    // --- Antorchas ---
    [2.5, 7.5, 12.5, 17.5].forEach((tx, i) => {
      const x = Math.round(tx * T), y = 14;
      room.under.push({ draw(g, t) { K.torch(g, x, y, t, i * 1.7); } });
      room.light(x, y + 4, 70, 0.7, [255, 170, 90]);
    });

    room.seat('artikel-maestro', 10 * T, 3.4 * T, 'down');
    return room;
  };
})();
