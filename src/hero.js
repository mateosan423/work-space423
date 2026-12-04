// Héroe: niveles de experiencia, inventario y logros.
// La EXP se gana SOLO al completar una práctica: ganar una batalla del bosque (fácil < normal < difícil)
// o terminar una ronda tranquila de 10 preguntas. Cada nivel da oro y algunos niveles dan objetos.
// Se abre con la tecla I o con la barra de nivel de arriba a la derecha. Se guarda en «ws423.hero».
(function () {
  const KEY = 'ws423.hero';
  const MAX_LEVEL = 60;

  // ---------------------------------------------------------------------------
  // Reglas de experiencia
  // ---------------------------------------------------------------------------
  // EXP necesaria para pasar del nivel L al L+1 (crece cada vez más rápido)
  const need = (L) => 5 * Math.round((60 * Math.pow(L, 1.4) + 40) / 5);

  const KINDS = {
    facil: { label: 'Fácil', base: 60, mult: 0.75, gold: 5 },
    normal: { label: 'Normal', base: 100, mult: 1, gold: 10 },
    dificil: { label: 'Difícil', base: 140, mult: 1.35, gold: 18 },
    ruhig: { label: 'Ronda tranquila', base: 40, mult: 0.75, gold: 3 },
  };

  // Títulos según el nivel
  const TITLES = [
    [60, 'Legende'], [50, 'Held'], [40, 'Paladin'], [30, 'Ritter'], [25, 'Krieger'],
    [20, 'Waldläufer'], [15, 'Bogenschütze'], [10, 'Späher'], [5, 'Knappe'], [1, 'Rekrut'],
  ];
  const titleOf = (L) => TITLES.find(([min]) => L >= min)[1];

  // ---------------------------------------------------------------------------
  // Objetos (de colección por ahora: no cambian la batalla)
  // ---------------------------------------------------------------------------
  const ICON_PAL = {
    O: '#120a06', Y: '#f0d060', y: '#c9a227', s: '#e8f4ff', w: '#f4ecd8', R: '#e04848', r: '#a8282c',
    g: '#9aa0a8', c: '#b8d8ff', P: '#efe6cf', p: '#b89c6a', l: '#6b5a40', b: '#7a2a20', B: '#4a1812',
    C: '#2f6f9f', f: '#d8d8d8', S: '#8b5a32', E: '#3f7a3a', V: '#6a3f9b', v: '#9a6fd0',
  };
  // ---------------------------------------------------------------------------
  // Hackbeil (cuchilla arrojadiza). Se define con formas (hoja, abrazadera dorada, mango)
  // en coordenadas locales y se rasteriza a píxeles para cada ángulo, con contorno de 1 px:
  // así cada rotación del giro de bumerán queda limpia, sin deformarse.
  // ---------------------------------------------------------------------------
  const CLEAVER_PAL = {
    O: '#120a06', w: '#f2f5f9', s: '#aab1bc', m: '#8d95a1', d: '#636a75', e: '#dfe7ef',
    Y: '#e0ad28', y: '#9a6f12', h: '#7a4322', H: '#4a2612',
  };
  const CS = 19, CC = CS / 2; // tamaño del lienzo y centro
  // Color del punto local (u a lo largo del arma, v perpendicular; v negativo = lomo)
  function cleaverPx(u, v) {
    if (u >= -0.5 && u <= 6.5 && v >= -3.6 && v <= 2.6) {            // hoja
      if (Math.hypot(u - 4.7, v + 1.9) < 0.75) return null;           // agujero para colgarla
      if (v < -2.6) return 'w';                                       // lomo brillante
      if (v > 1.6) return 'e';                                        // filo
      if (v > 0.6) return 'd';
      return u > 4.5 ? 'm' : 's';
    }
    if (u >= -1.7 && u < -0.5 && v >= -1.7 && v <= 1.7) return v > 0.6 ? 'y' : 'Y'; // abrazadera
    if (u >= -7.2 && u < -1.7 && v >= -1.15 && v <= 1.15) return v > 0.2 ? 'H' : 'h'; // mango
    return null;
  }
  let cleaverRot = null;
  function rasterCleaver(angle) {
    const grid = [];
    const ca = Math.cos(angle), sa = Math.sin(angle);
    for (let y = 0; y < CS; y++) {
      grid.push([]);
      for (let x = 0; x < CS; x++) {
        const dx = x + 0.5 - CC, dy = y + 0.5 - CC;
        grid[y].push(cleaverPx(dx * ca + dy * sa, -dx * sa + dy * ca)); // rotación inversa
      }
    }
    const c = document.createElement('canvas');
    c.width = c.height = CS;
    const g = c.getContext('2d');
    for (let y = 0; y < CS; y++) {
      for (let x = 0; x < CS; x++) {
        let k = grid[y][x];
        if (!k) {
          const n = (yy, xx) => grid[yy] && grid[yy][xx];
          if (n(y - 1, x) || n(y + 1, x) || n(y, x - 1) || n(y, x + 1)) k = 'O'; // contorno
          else continue;
        }
        g.fillStyle = CLEAVER_PAL[k];
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }
  function cleaverFrames() {
    if (!cleaverRot) cleaverRot = Array.from({ length: 16 }, (_, i) => rasterCleaver((i * Math.PI) / 8));
    return cleaverRot;
  }
  // Frame para un ángulo cualquiera (radianes); se dibuja centrado: drawImage(img, x - 9, y - 9)
  const cleaverAt = (rot) => cleaverFrames()[((Math.round(rot / (Math.PI / 8)) % 16) + 16) % 16];

  // Arma en la mano del personaje (mirando a la derecha; x, y = pies)
  function drawHeld(g, x, y, t, weapon) {
    if (weapon === 'hackbeil') {
      const bob = Math.round(Math.sin(t * 3) * 0.6);
      // empuñada: el mango en la mano y la hoja hacia arriba, en diagonal
      g.drawImage(cleaverAt(-Math.PI / 4), x + 7 - 9, y - 10 - 9 + bob);
      return;
    }
    // Arco de luz sencillo
    const cx = x + 3, cy = y - 8, R = 7;
    for (let a = -1.25; a <= 1.25; a += 0.1) G.px.rect(g, Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), 1, 1, '#fff6c8');
    const sx = Math.round(cx + Math.cos(1.25) * R);
    for (let yy = Math.round(cy - Math.sin(1.25) * R); yy <= Math.round(cy + Math.sin(1.25) * R); yy++) G.px.rect(g, sx, yy, 1, 1, 'rgba(200,240,255,0.85)');
  }

  // Icono girado del Hackbeil (como en un inventario clásico: en diagonal)
  function cleaverIcon() {
    const c = document.createElement('canvas');
    c.width = c.height = CS;
    const g = c.getContext('2d');
    g.drawImage(cleaverAt(-Math.PI / 4), 0, 0);
    return c;
  }

  // Pechera de acero: se ve sobre el personaje cambiando los colores de la camisa
  const ARMOR_PAL = { O: '#120a06', s: '#d4d9e0', g: '#9aa1ab', d: '#5d636d', Y: '#d8a520', y: '#8a6510' };

  const ITEMS = {
    bogen: {
      de: 'Lichtbogen', es: 'Arco de luz', desc: 'Dispara flechas de luz que vuelan en arco y estallan al impactar.', rarity: 'rare', slot: 'weapon',
      attack: 'Flecha de luz en arco',
      icon: ['..OO......', '.OYYO..s..', '.O.YYO.s..', '....OYOs..', '.....OYs..', '.....OYs..', '....OYOs..', '.O.YYO.s..', '.OYYO..s..', '..OO......'],
    },
    hackbeil: {
      de: 'Hackbeil', es: 'Cuchilla arrojadiza', desc: 'Una cuchilla de carnicero pesada y bien afilada. La lanzas girando como un bumerán y vuelve sola a tu mano.', rarity: 'epic', slot: 'weapon',
      attack: 'Lanzamiento bumerán: va girando y vuelve',
      canvas: cleaverIcon,
    },
    brustpanzer: {
      de: 'Stahlbrustpanzer', es: 'Pechera de acero', desc: 'Una coraza de placas con remaches dorados. Los golpes de los orcos duelen menos.', rarity: 'rare', slot: 'chest',
      armor: 5,
      pal: ARMOR_PAL,
      icon: ['.OOO..OOO.', 'OsgsOOsgsO', 'OsgggggssO', '.OsgYYgsO.', '.OsgggsgO.', '.OsgYYgsO.', '.OsgggggO.', '.OddddddO.', '..OOOOOO..', '..........'],
    },
    trank: {
      de: 'Heiltrank', es: 'Poción de vida', desc: 'Una poción roja que huele a canela. Algún día te curará en la batalla.', rarity: 'common',
      icon: ['....OO....', '...OppO...', '....OO....', '...OcgO...', '..OrrrrO..', '.OrRwrrrO.', '.OrRrrrrO.', '.OrrrrrrO.', '..OrrrrO..', '...OOOO...'],
    },
    rolle: {
      de: 'Vokabelrolle', es: 'Pergamino de vocabulario', desc: 'Un pergamino con palabras alemanas escritas a mano.', rarity: 'common',
      icon: ['.OOOOOOOO.', 'OpPPPPPPpO', '.OPPPPPPO.', '.OPllllPO.', '.OPPPPPPO.', '.OPllllPO.', '.OPPPPPPO.', '.OPlllPPO.', 'OpPPPPPPpO', '.OOOOOOOO.'],
    },
    umhang: {
      de: 'Wollumhang', es: 'Capa de lana', desc: 'Abriga en el bosque nevado. Tejida en la taberna.', rarity: 'common',
      icon: ['...OOOO...', '..OyCCyO..', '..OCCCCO..', '.OCCCCCCO.', '.OCCCCCCO.', 'OCCCCCCCCO', 'OCCCCCCCCO', 'OCCCCCCCCO', 'OCCOCCOCCO', '.OO.OO.OO.'],
    },
    pfeile: {
      de: 'Sternpfeile', es: 'Flechas estelares', desc: 'Flechas con punta de estrella. Brillan en la oscuridad.', rarity: 'rare',
      icon: ['.......OO.', '......OYYO', '.....OSYO.', '....OSO.O.', '...OSO....', '..OSO.....', '.OfSO.....', 'OffO......', 'OfO.......', '.O........'],
    },
    buch: {
      de: 'Altes Wörterbuch', es: 'Diccionario antiguo', desc: 'Pesado y polvoriento. Tiene todas las palabras… o casi.', rarity: 'rare',
      icon: ['.OOOOOOOO.', '.ObbbbbbBO', '.ObYYYYbBO', '.ObbbbbbBO', '.ObbYYbbBO', '.ObbbbbbBO', '.ObbbbbbBO', '.ObbbbbbBO', '.OwwwwwwwO', '..OOOOOOO.'],
    },
    schild: {
      de: 'Eichenschild', es: 'Escudo de roble', desc: 'Un escudo de madera con el emblema dorado de la taberna.', rarity: 'rare',
      icon: ['OOOOOOOOOO', 'OySSSSSSyO', 'OSSSYYSSSO', 'OSSYYYYSSO', 'OSSSYYSSSO', '.OSSYYSSO.', '.OSSSSSSO.', '..OSSSSO..', '...OSSO...', '....OO....'],
    },
    amulett: {
      de: 'Amulett der Artikel', es: 'Amuleto de los artículos', desc: 'Tres gemas: una para der, otra para die y otra para das.', rarity: 'epic',
      icon: ['.O......O.', '..O....O..', '...O..O...', '....OO....', '...OyyO...', '..OyCRyO..', '..OyEvyO..', '...OyyO...', '....OO....', '..........'],
    },
    krone: {
      de: 'Krone des Wortmeisters', es: 'Corona del maestro de palabras', desc: 'Solo la llevan quienes hablan alemán sin miedo.', rarity: 'epic',
      icon: ['..........', 'O...OO...O', 'OyO.OY.OyO', 'OyyOyyOyyO', 'OYyyyyyyYO', 'OyRyyCyyRO', 'OyyyyyyyyO', 'OOOOOOOOOO', '..........', '..........'],
    },
  };
  const RARITY = { common: 'Común', rare: 'Raro', epic: 'Épico' };
  // Objetos que se ganan al llegar a cada nivel (además del oro)
  const REWARDS = { 2: 'trank', 3: 'rolle', 5: 'umhang', 6: 'trank', 7: 'pfeile', 10: 'buch', 12: 'trank', 13: 'schild', 16: 'amulett', 20: 'trank', 25: 'krone' };
  const goldFor = (L) => 10 + 5 * L;

  const iconCache = {};
  function iconURL(id) {
    const it = ITEMS[id];
    if (!iconCache[id]) iconCache[id] = (it.canvas ? it.canvas() : G.px.sprite(it.icon, it.pal || ICON_PAL)).toDataURL();
    return iconCache[id];
  }
  const iconImg = (id, cls = '') => `<img class="hr-icon ${cls}" src="${iconURL(id)}" alt="${ITEMS[id].de}" />`;

  // ---------------------------------------------------------------------------
  // Datos guardados
  // ---------------------------------------------------------------------------
  function load() {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { d = {}; }
    d.xp = d.xp || 0;
    d.gold = d.gold || 0;
    d.items = d.items || { bogen: 1, trank: 1 };
    d.done = Object.assign({ facil: 0, normal: 0, dificil: 0, ruhig: 0 }, d.done);
    d.log = d.log || [];
    d.achievements = d.achievements || {};
    // Equipo nuevo: todos los jugadores reciben la cuchilla y la pechera
    for (const id of ['bogen', 'hackbeil', 'brustpanzer']) if (!d.items[id]) d.items[id] = 1;
    d.equip = Object.assign({ weapon: 'bogen', chest: null }, d.equip);
    return d;
  }
  const data = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* sin almacenamiento */ } };

  // ---------------------------------------------------------------------------
  // Equipo
  // ---------------------------------------------------------------------------
  const SLOTS_EQ = { weapon: { de: 'Waffe', es: 'Arma' }, chest: { de: 'Brust', es: 'Pecho' } };
  const equipped = () => ({ ...data.equip });
  function equip(id) {
    const it = ITEMS[id];
    if (!it || !it.slot || !(data.items[id] > 0)) return;
    data.equip[it.slot] = id;
    save();
  }
  function unequip(slot) {
    if (slot === 'weapon') return; // siempre llevas un arma
    data.equip[slot] = null;
    save();
  }
  const armor = () => (data.equip.chest ? ITEMS[data.equip.chest].armor || 0 : 0);
  const damageTaken = (base) => Math.max(1, base - armor());

  // La pechera se ve en el personaje en todas partes (taberna, menús, batalla):
  // G.palettes.player devuelve la paleta con armadura cuando está equipada
  const basePal = G.palettes.player;
  const armoredPal = { ...basePal, B: '#9aa1ab', L: '#d4d9e0', D: '#5d636d', K: '#d8a520' };
  Object.defineProperty(G.palettes, 'player', { configurable: true, get: () => (data.equip.chest ? armoredPal : basePal) });

  // Nivel y avance a partir de la EXP total
  function levelInfo(xp = data.xp) {
    let L = 1, rest = xp;
    while (L < MAX_LEVEL && rest >= need(L)) { rest -= need(L); L++; }
    const max = L >= MAX_LEVEL;
    return { level: L, into: max ? 0 : rest, need: max ? 0 : need(L), pct: max ? 100 : (100 * rest) / need(L), max, title: titleOf(L) };
  }

  // ---------------------------------------------------------------------------
  // Recompensas al completar una práctica
  //   o = { kind: 'facil'|'normal'|'dificil'|'ruhig', words, acc, hp, correct, total, newMastered }
  // ---------------------------------------------------------------------------
  function complete(o) {
    const k = KINDS[o.kind] || KINDS.normal;
    const lines = [];
    const add = (label, xp) => { if (xp > 0) lines.push([label, Math.round(xp)]); };
    if (o.kind === 'ruhig') {
      add('Ronda completada', k.base);
      add(`Aciertos ×${o.correct}`, o.correct * 3);
      if (o.correct === o.total) add('Ronda perfecta', 20);
    } else if (o.text) {
      // Redacción de la mazmorra (Schreiben): EXP según la dificultad y la nota
      add(`Texto entregado · ${k.label}`, k.base * 0.6);
      add(`Nota ${o.score}/100`, k.base * 0.8 * (o.score / 100));
      add(`Palabras escritas ×${o.words}`, Math.min(o.words, 200) * 0.4 * k.mult);
      if (o.score >= 90) add('Texto excelente', k.base * 0.25);
    } else {
      add(`Victoria · ${k.label}`, k.base);
      add(`Palabras acertadas ×${o.words}`, o.words * 3 * k.mult);
      if (o.acc >= 90) add('Precisión de 90 % o más', k.base * 0.2);
      if (o.hp >= 100) add('Sin recibir daño', k.base * 0.25);
    }
    if (o.newMastered > 0) add(`Palabras nuevas dominadas ×${o.newMastered}`, o.newMastered * 10 * k.mult);

    const xp = lines.reduce((a, l) => a + l[1], 0);
    const before = levelInfo();
    data.xp += xp;
    data.gold += k.gold;
    data.done[o.kind] = (data.done[o.kind] || 0) + 1;
    const after = levelInfo();
    const ups = [];
    for (let L = before.level + 1; L <= after.level; L++) {
      const gold = goldFor(L), item = REWARDS[L] || null;
      data.gold += gold;
      if (item) data.items[item] = (data.items[item] || 0) + 1;
      ups.push({ level: L, gold, item, title: titleOf(L) !== titleOf(L - 1) ? titleOf(L) : null });
    }
    data.log.unshift({ at: Date.now(), kind: o.kind, xp });
    data.log.length = Math.min(data.log.length, 8);
    save();
    updateBar();
    if (ups.length) levelUpToast(ups[ups.length - 1]);
    return { xp, gold: k.gold, lines, before, after, ups };
  }

  // Bloque de recompensa para el final de una batalla o ronda (res = null: no se completó)
  function rewardHTML(res) {
    if (!res) return '<div class="hr-reward none">Sin EXP: la experiencia solo se gana al <b>completar</b> la práctica.</div>';
    const a = res.after;
    const from = res.ups.length ? 0 : res.before.pct;
    return `<div class="hr-reward">
      <div class="hr-rw-head"><b>+${res.xp} EXP</b><span>+${res.gold + res.ups.reduce((s, u) => s + u.gold, 0)} oro</span></div>
      <ul class="hr-rw-lines">${res.lines.map(([l, x]) => `<li><span>${l}</span><b>+${x}</b></li>`).join('')}</ul>
      <div class="hr-rw-bar"><span>Nv ${a.level}</span><div class="hr-xpbar"><i style="--from:${from}%;width:${a.pct}%"></i></div><small>${a.max ? 'MÁX' : `${a.into}/${a.need}`}</small></div>
      ${res.ups.map((u) => `<div class="hr-rw-up">¡Nivel ${u.level}!${u.title ? ` Nuevo título: <b>${u.title}</b>.` : ''} +${u.gold} oro${u.item ? ` · ${iconImg(u.item, 'sm')} ${ITEMS[u.item].de}` : ''}</div>`).join('')}
    </div>`;
  }

  // ---------------------------------------------------------------------------
  // Barra de nivel en pantalla y aviso de subida de nivel
  // ---------------------------------------------------------------------------
  let bar, toast;
  function addBar() {
    bar = document.createElement('button');
    bar.id = 'herobar';
    bar.title = 'Héroe, inventario y logros (I)';
    bar.addEventListener('click', () => { if (canOpen()) open(); });
    document.body.appendChild(bar);
    updateBar();
  }
  function updateBar() {
    if (!bar) return;
    const i = levelInfo();
    bar.innerHTML = `<b class="hb-lv">${i.level}</b><span class="hb-txt"><span>${i.title}</span><span class="hr-xpbar"><i style="width:${i.pct}%"></i></span></span><kbd>I</kbd>`;
  }
  function levelUpToast(u) {
    if (!toast) { toast = document.createElement('div'); toast.id = 'hero-toast'; document.body.appendChild(toast); }
    toast.innerHTML = `<div class="ht-lv">${u.level}</div><div><b>¡Nivel ${u.level}!</b><span>${u.title ? `Nuevo título: ${u.title}` : titleOf(u.level)}${u.item ? ` · ${ITEMS[u.item].de}` : ''}</span></div>`;
    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');
    if (G.Sfx.horn) G.Sfx.horn();
  }

  // ---------------------------------------------------------------------------
  // Panel «Held»: Stufe (nivel) · Inventar · Erfolge
  // ---------------------------------------------------------------------------
  const TABS = [['stufe', 'Stufe', 'Nivel'], ['ausruestung', 'Ausrüstung', 'Equipo'], ['inventar', 'Inventar', 'Inventario'], ['erfolge', 'Erfolge', 'Logros']];
  let root, body, face, doll, raf = 0, isOpen = false, closing = false, tab = 'stufe', selItem = 'bogen';

  function build() {
    root = document.createElement('div');
    root.id = 'hero';
    root.className = 'hidden';
    root.innerHTML = `
      <div class="pr-backdrop"></div>
      <section class="pr-box hr-panel">
        <i class="pr-c tl"></i><i class="pr-c tr"></i><i class="pr-c bl"></i><i class="pr-c br"></i>
        <header class="pr-title"><span>Held</span></header>
        <div class="hr-top"></div>
        <nav class="hr-tabs">${TABS.map(([id, de, es], i) => `<button class="hr-tab" data-tab="${id}"><kbd>${i + 1}</kbd>${de}<small>${es}</small></button>`).join('')}</nav>
        <div class="hr-body"></div>
        <footer class="pr-keys"><b>1</b>–<b>4</b> pestañas · <b>I</b> / <b>Esc</b> cerrar</footer>
      </section>`;
    document.body.appendChild(root);
    body = root.querySelector('.hr-body');
    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tab]');
      if (t) { G.Sfx.click(); setTab(t.dataset.tab); return; }
      const it = e.target.closest('[data-item]');
      if (it) { G.Sfx.click(); selItem = it.dataset.item; render(); return; }
      const eq = e.target.closest('[data-equip]');
      if (eq) { equip(eq.dataset.equip); G.Sfx.clank(); flashDoll(); render(); return; }
      const uq = e.target.closest('[data-unequip]');
      if (uq) { unequip(uq.dataset.unequip); G.Sfx.clank(true); render(); return; }
      if (e.target.closest('[data-act=close]') || e.target.classList.contains('pr-backdrop')) { G.Sfx.click(); close(); }
    });
    addEventListener('keydown', (e) => {
      if (!isOpen || closing) return;
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'i') { e.preventDefault(); close(); }
      else if (k >= '1' && k <= '4') { G.Sfx.click(); setTab(TABS[+k - 1][0]); }
    });
  }

  function setTab(t) { tab = t; render(); }

  function renderTop() {
    const i = levelInfo();
    root.querySelector('.hr-top').innerHTML = `
      <canvas class="rk-face hr-face" width="20" height="20"></canvas>
      <div class="hr-id">
        <div class="hr-name">${esc(G.Account ? G.Account.nickname : 'Abenteurer')}</div>
        <div class="hr-title">${i.title}</div>
        <div class="hr-xprow"><div class="hr-xpbar big"><i style="width:${i.pct}%"></i></div><small>${i.max ? 'Nivel máximo' : `${i.into} / ${i.need} EXP`}</small></div>
      </div>
      <div class="hr-badge"><small>Nivel</small><b>${i.level}</b></div>`;
    face = root.querySelector('.hr-face');
  }

  function render() {
    renderTop();
    root.querySelectorAll('.hr-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    body.innerHTML = tab === 'stufe' ? tabStufe() : tab === 'ausruestung' ? tabAusruestung() : tab === 'inventar' ? tabInventar() : tabErfolge();
    doll = body.querySelector('.hr-doll');
    body.scrollTop = 0;
  }

  function tabStufe() {
    const i = levelInfo();
    const wins = data.done.facil + data.done.normal + data.done.dificil;
    const next = [];
    for (let L = i.level + 1; L <= MAX_LEVEL && next.length < 4; L++) next.push(L);
    const nextTitle = [...TITLES].reverse().find(([min]) => min > i.level);
    const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
    return `
      <div class="hr-stats">
        <div><b>${data.xp.toLocaleString('es')}</b><span>EXP total</span></div>
        <div><b>${data.gold.toLocaleString('es')}</b><span>Oro</span></div>
        <div><b>${wins}</b><span>Batallas ganadas</span></div>
        <div><b>${data.done.ruhig}</b><span>Rondas tranquilas</span></div>
      </div>
      <p class="pr-small">${nextTitle ? `Siguiente título: <b>${nextTitle[1]}</b> en el nivel ${nextTitle[0]}.` : 'Tienes el título más alto.'}${i.max ? '' : ` Te faltan <b>${i.need - i.into}</b> EXP para el nivel ${i.level + 1}.`}</p>
      <h3>Cómo se gana EXP</h3>
      <table class="hr-table">
        <thead><tr><th>Al completar…</th><th>Base</th><th>Por palabra</th><th>Oro</th><th>Hechas</th></tr></thead>
        <tbody>
          ${['facil', 'normal', 'dificil'].map((d) => `<tr class="diff-${d}"><td>Batalla · <b>${KINDS[d].label}</b></td><td>${KINDS[d].base}</td><td>${+(3 * KINDS[d].mult).toFixed(2)}</td><td>${KINDS[d].gold}</td><td>${data.done[d]}</td></tr>`).join('')}
          <tr><td>Ronda tranquila (10)</td><td>${KINDS.ruhig.base}</td><td>3 por acierto</td><td>${KINDS.ruhig.gold}</td><td>${data.done.ruhig}</td></tr>
        </tbody>
      </table>
      <p class="pr-small">Extras en batalla: +20 % de la base con precisión de 90 % o más, +25 % sin recibir daño. Cada palabra nueva dominada da 10 EXP (×0,75 fácil, ×1,35 difícil). Perder o abandonar no da EXP.</p>
      <h3>Próximos niveles</h3>
      <ul class="hr-next">${next.map((L) => `<li><span class="hr-lv">${L}</span><span>${need(L - 1).toLocaleString('es')} EXP</span><span>+${goldFor(L)} oro</span><span>${REWARDS[L] ? `${iconImg(REWARDS[L], 'sm')} ${ITEMS[REWARDS[L]].de}` : ''}${titleOf(L) !== titleOf(L - 1) ? ` <em>«${titleOf(L)}»</em>` : ''}</span></li>`).join('') || '<li>Has llegado al nivel máximo.</li>'}</ul>
      <h3>Títulos</h3>
      <div class="hr-titles">${[...TITLES].reverse().map(([min, t]) => `<span class="${i.level >= min ? 'got' : ''}${titleOf(i.level) === t ? ' now' : ''}"><small>Nv ${min}</small>${t}</span>`).join('')}</div>
      <h3>Últimas ganancias</h3>
      ${data.log.length ? `<ul class="hr-log">${data.log.map((l) => `<li><span>${KINDS[l.kind] ? (l.kind === 'ruhig' ? KINDS.ruhig.label : `Batalla ${KINDS[l.kind].label.toLowerCase()}`) : l.kind}</span><small>${ago(l.at)}</small><b>+${l.xp}</b></li>`).join('')}</ul>` : '<p class="pr-small">Todavía nada. Completa una batalla o una ronda en el menú «Üben».</p>'}`;
  }

  const SLOTS = 24;
  function tabInventar() {
    const owned = Object.keys(ITEMS).filter((id) => data.items[id] > 0);
    if (!owned.includes(selItem)) selItem = owned[0];
    const cells = [];
    for (let s = 0; s < SLOTS; s++) {
      const id = owned[s];
      cells.push(id
        ? `<button class="hr-slot ${ITEMS[id].rarity}${id === selItem ? ' sel' : ''}" data-item="${id}" title="${ITEMS[id].de}">${iconImg(id)}${data.items[id] > 1 ? `<i>${data.items[id]}</i>` : ''}${isEquipped(id) ? '<u>E</u>' : ''}</button>`
        : '<span class="hr-slot empty"></span>');
    }
    const it = selItem && ITEMS[selItem];
    const gotAt = Object.keys(REWARDS).filter((L) => REWARDS[L] === selItem);
    return `
      <div class="hr-inv">
        <div>
          <div class="hr-gold"><span class="hr-coin"></span><b>${data.gold.toLocaleString('es')}</b> oro</div>
          <div class="hr-grid">${cells.join('')}</div>
        </div>
        <div class="hr-detail ${it ? it.rarity : ''}">
          ${it ? `${iconImg(selItem, 'big')}
            <div class="hr-dname">${it.de}</div>
            <div class="hr-des">${it.es}</div>
            <div class="hr-rar">${RARITY[it.rarity]}${isEquipped(selItem) ? ' · Equipado' : ''}${data.items[selItem] > 1 ? ` · ×${data.items[selItem]}` : ''}</div>
            <p>${it.desc}</p>
            ${it.slot ? (isEquipped(selItem)
              ? (it.slot === 'weapon' ? '<button class="pr-btn quiet hr-eqbtn" disabled>Equipado</button>' : `<button class="pr-btn quiet hr-eqbtn" data-unequip="${it.slot}">Quitar</button>`)
              : `<button class="pr-btn hr-eqbtn" data-equip="${selItem}">Equipar</button>`) : ''}
            <p class="pr-small">${gotAt.length ? `Se consigue al llegar al nivel ${gotAt.join(', ')}.` : 'Lo tienes desde el principio.'}</p>` : ''}
        </div>
      </div>
      <p class="pr-small">Los objetos se ganan subiendo de nivel. Las armas y la armadura se equipan en «Ausrüstung»; el resto, por ahora, es de colección.</p>`;
  }

  const isEquipped = (id) => !!ITEMS[id].slot && data.equip[ITEMS[id].slot] === id;

  // Pestaña de equipo: muñeco del personaje con sus ranuras y la lista de piezas para equipar
  function tabAusruestung() {
    const slotBox = (slot) => {
      const id = data.equip[slot], it = id && ITEMS[id];
      return `<div class="hr-eqslot ${it ? it.rarity : 'empty'}">
        <small>${SLOTS_EQ[slot].de} · ${SLOTS_EQ[slot].es}</small>
        <div class="hr-eqicon">${it ? iconImg(id) : '<span>vacío</span>'}</div>
        <b>${it ? it.de : '—'}</b>
      </div>`;
    };
    const card = (id) => {
      const it = ITEMS[id], on = isEquipped(id);
      const stat = it.slot === 'weapon' ? it.attack : `Armadura +${it.armor}: cada golpe te quita ${20 - it.armor} de vida en vez de 20`;
      return `<div class="hr-eqcard ${it.rarity}${on ? ' on' : ''}">
        ${iconImg(id)}
        <div><b>${it.de}</b><small>${it.es}</small><span>${stat}</span></div>
        ${on ? (it.slot === 'weapon' ? '<em>Equipado</em>' : `<button class="pr-btn quiet" data-unequip="${it.slot}">Quitar</button>`) : `<button class="pr-btn" data-equip="${id}">Equipar</button>`}
      </div>`;
    };
    const ownedOf = (slot) => Object.keys(ITEMS).filter((id) => ITEMS[id].slot === slot && data.items[id] > 0);
    const w = ITEMS[data.equip.weapon];
    return `
      <div class="hr-dollwrap">
        ${slotBox('weapon')}
        <div class="hr-dollfig"><canvas class="hr-doll" width="40" height="30"></canvas></div>
        ${slotBox('chest')}
      </div>
      <div class="hr-eqsum">
        <div><span>Ataque</span><b>${w.attack}</b></div>
        <div><span>Daño por golpe recibido</span><b>${damageTaken(20)}${armor() ? ` <s>20</s>` : ''}</b></div>
      </div>
      <h3>Armas</h3>
      <div class="hr-eqlist">${ownedOf('weapon').map(card).join('')}</div>
      <h3>Armadura de pecho</h3>
      <div class="hr-eqlist">${ownedOf('chest').map(card).join('')}</div>`;
  }

  // Destello al equipar
  let dollFlash = 0;
  function flashDoll() { dollFlash = performance.now(); }

  function tabErfolge() {
    return `
      <div class="hr-empty">
        <div class="hr-trophy"></div>
        <b>Aún no hay logros</b>
        <p>Pronto aparecerán aquí retos para completar.</p>
      </div>`;
  }

  function animate(now) {
    raf = requestAnimationFrame(animate);
    if (!face) return;
    const g = face.getContext('2d');
    g.clearRect(0, 0, 20, 20);
    G.drawCharacter(g, 10, 19, 'down', now / 140, false, G.palettes.player);
    if (doll) {
      // Muñeco: el personaje con su arma en la mano sobre un pedestal
      const d = doll.getContext('2d'), t = now / 1000;
      d.clearRect(0, 0, 40, 30);
      G.px.ell(d, 18, 27, 9, 2, 'rgba(201,162,39,0.25)');
      G.drawCharacter(d, 17, 27, 'right', 0, false, G.palettes.player);
      drawHeld(d, 17, 27, t, data.equip.weapon);
      const f = (now - dollFlash) / 400;
      if (f < 1) {
        d.globalAlpha = 1 - f;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2, r = 4 + f * 12;
          G.px.rect(d, Math.round(18 + Math.cos(a) * r), Math.round(18 + Math.sin(a) * r * 0.8), 1, 1, k % 2 ? '#fff3a0' : '#ffffff');
        }
        d.globalAlpha = 1;
      }
    }
  }

  const canOpen = () => !isOpen && !(G.Practice && G.Practice.isOpen()) && !(G.Leaderboard && G.Leaderboard.isOpen()) && !(G.Battle && G.Battle.isActive());

  function open(t) {
    if (isOpen) return;
    if (!root) build();
    if (t) tab = t;
    isOpen = true;
    closing = false;
    G.Input.reset();
    render();
    root.classList.remove('hidden', 'closing');
    void root.offsetWidth;
    root.classList.add('opening');
    G.Sfx.clank();
    setTimeout(() => root.classList.remove('opening'), 700);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(animate);
  }

  function close() {
    if (!isOpen || closing) return;
    closing = true;
    G.Sfx.clank(true);
    root.classList.add('closing');
    if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
    setTimeout(() => {
      root.classList.add('hidden');
      root.classList.remove('closing');
      cancelAnimationFrame(raf);
      isOpen = false;
      closing = false;
      G.Input.reset();
    }, 380);
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  addBar();

  G.Hero = {
    open, close, isOpen: () => isOpen, canOpen,
    complete, rewardHTML, levelInfo, need, KINDS, ITEMS,
    equipped, equip, unequip, damageTaken, armor, drawHeld, cleaverAt,
    get: () => JSON.parse(JSON.stringify(data)),
  };
})();
