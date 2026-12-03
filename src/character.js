// Personajes en pixel art (jugador y, en el futuro, agentes).
// Sprite de 12x15. (x, y) son los pies. dir: 'down' | 'up' | 'left' | 'right'.
(function () {
  // Claves: O contorno, H pelo, h pelo oscuro, S piel, s piel sombra, E ojos,
  //         B camisa, L camisa clara, D camisa oscura, K cinturón, P pantalón, X botas
  const TOP = {
    down: [
      '...OOOOOO...',
      '..OHHHHHHO..',
      '.OHHHHHHHHO.',
      '.OHHHHHHHHO.',
      '.OHSSSSSSHO.',
      '.OSESSSSESO.',
      '.OsSSSSSSsO.',
      '..OOSSSSOO..',
      '.OBBBBBBBBO.',
      'OBOBBLLBBOBO',
      'OBOBBLLBBOBO',
      'OSOKKKKKKOSO',
    ],
    up: [
      '...OOOOOO...',
      '..OHHHHHHO..',
      '.OHHHHHHHHO.',
      '.OHHHHHHHHO.',
      '.OHHHHHHHHO.',
      '.OHHHHHHHHO.',
      '.OhHHHHHHhO.',
      '..OOhhhhOO..',
      '.OBBBBBBBBO.',
      'OBOBBDDBBOBO',
      'OBOBBDDBBOBO',
      'OSOKKKKKKOSO',
    ],
    right: [
      '...OOOOOO...',
      '..OHHHHHHO..',
      '.OHHHHHHHHO.',
      '.OHHHHHHHHO.',
      '.OHHHHSSSSO.',
      '.OHHHSSSESO.',
      '.OhHHSSSSsO.',
      '..OOOSSSOO..',
      '..OBBBBBBO..',
      '..OBDDBBLO..',
      '..OBDDBBBO..',
      '..OKSSKKKO..',
    ],
  };

  const LEGS = {
    idle: ['..OPPOOPPO..', '..OPPOOPPO..', '..OXXOOXXO..'],
    stepL: ['..OPPOOPPO..', '..OXXOOPPO..', '...OO.OXXO..'],
    stepR: ['..OPPOOPPO..', '..OPPOOXXO..', '..OXXO.OO...'],
    sideIdle: ['...OPPPPO...', '...OPPPPO...', '...OXXXXXO..'],
    sideWalk: ['..OPPOOPPO..', '.OPPO..OPPO.', '.OXXO..OXXXO'],
  };

  const CYCLE = {
    front: ['stepL', 'idle', 'stepR', 'idle'],
    side: ['sideWalk', 'sideIdle', 'sideWalk', 'sideIdle'],
  };

  const cache = new Map();

  function build(pal) {
    const p = { O: G.OUTLINE, E: G.OUTLINE, ...pal };
    const frames = { down: [], up: [], right: [], left: [] };
    const idle = {};
    for (const dir of ['down', 'up', 'right']) {
      const side = dir === 'right';
      const names = side ? CYCLE.side : CYCLE.front;
      const make = (legs) => G.px.sprite(TOP[dir].concat(LEGS[legs]), p);
      frames[dir] = names.map(make);
      idle[dir] = make(side ? 'sideIdle' : 'idle');
    }
    frames.left = frames.right.map(G.px.flip);
    idle.left = G.px.flip(idle.right);
    return { frames, idle };
  }

  G.drawCharacter = function (g, x, y, dir, anim, moving, pal) {
    let set = cache.get(pal);
    if (!set) { set = build(pal); cache.set(pal, set); }
    const img = moving ? set.frames[dir][Math.floor(anim) % 4] : set.idle[dir];
    const fx = Math.round(x), fy = Math.round(y);
    G.px.ell(g, fx, fy, 5, 1, G.SHADOW);
    g.drawImage(img, fx - 6, fy - 15);
  };

  G.palettes = {
    player: {
      H: '#4a2a18', h: '#2e190e',
      S: '#f1c27d', s: '#d9a066',
      B: '#2f6f9f', L: '#5a9fd4', D: '#1f4c6e',
      K: '#5c3a20', P: '#2b2b38', X: '#1d1410',
    },
  };
})();
