// Dibujo de personajes (jugador y, en el futuro, agentes).
// (x, y) son los pies del personaje. dir: 'down' | 'up' | 'left' | 'right'.
(function () {
  function ellipse(g, cx, cy, rx, ry) {
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  }

  G.drawCharacter = function (g, x, y, dir, anim, moving, p) {
    const step = moving ? Math.sin(anim) : 0;
    const bob = moving ? Math.abs(Math.sin(anim)) * 1.5 : 0;
    const side = dir === 'left' || dir === 'right';
    const flip = dir === 'left' ? -1 : 1;

    // Sombra
    g.fillStyle = 'rgba(0,0,0,0.32)';
    ellipse(g, x, y, 9, 3.5);
    g.fill();

    // Piernas
    const legTop = y - 9;
    if (side) {
      const a = step * 3;
      g.fillStyle = p.pants;
      g.fillRect(x - 2 + a, legTop, 4, 8);
      g.fillRect(x - 2 - a, legTop, 4, 8);
      g.fillStyle = p.boots;
      g.fillRect(x - 2 + a, y - 2, 4 + flip, 2);
      g.fillRect(x - 2 - a, y - 2, 4 + flip, 2);
    } else {
      const lL = Math.max(0, step) * 2, lR = Math.max(0, -step) * 2;
      g.fillStyle = p.pants;
      g.fillRect(x - 5, legTop - lL, 4, 8);
      g.fillRect(x + 1, legTop - lR, 4, 8);
      g.fillStyle = p.boots;
      g.fillRect(x - 5, y - 2 - lL, 4, 2);
      g.fillRect(x + 1, y - 2 - lR, 4, 2);
    }

    const by = y - 21 - bob; // parte alta del torso

    // Brazo trasero (de perfil)
    if (side) {
      g.fillStyle = p.shirtDark;
      g.fillRect(x - 2 - step * 3 * flip, by + 3, 4, 9);
    }

    // Torso
    g.fillStyle = p.shirt;
    g.beginPath();
    g.roundRect(x - 7, by, 14, 13, 3);
    g.fill();
    g.fillStyle = p.shirtDark;
    g.fillRect(x - 7, by + 10, 14, 2); // cinturón
    if (!side && dir === 'down') {
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x - 1, by + 1, 2, 9);
    }

    // Brazos
    if (side) {
      g.fillStyle = p.shirt;
      g.fillRect(x - 2 + step * 3 * flip, by + 3, 4, 9);
      g.fillStyle = p.skin;
      g.fillRect(x - 2 + step * 3 * flip, by + 11, 4, 2);
    } else {
      const s = step * 2;
      g.fillStyle = p.shirt;
      g.fillRect(x - 10, by + 2 + s, 3, 9);
      g.fillRect(x + 7, by + 2 - s, 3, 9);
      g.fillStyle = p.skin;
      g.fillRect(x - 10, by + 10 + s, 3, 2);
      g.fillRect(x + 7, by + 10 - s, 3, 2);
    }

    // Cabeza
    const hy = by - 6;
    g.fillStyle = p.skin;
    ellipse(g, x, hy, 7, 7);
    g.fill();

    // Pelo
    g.fillStyle = p.hair;
    if (dir === 'up') {
      ellipse(g, x, hy - 0.5, 7.3, 7.3);
      g.fill();
    } else if (dir === 'down') {
      g.beginPath();
      g.ellipse(x, hy - 1, 7.4, 6.5, 0, Math.PI, Math.PI * 2);
      g.fill();
      g.fillRect(x - 7.4, hy - 2, 3, 4);
      g.fillRect(x + 4.4, hy - 2, 3, 4);
    } else {
      g.beginPath();
      g.ellipse(x, hy - 1, 7.4, 6.5, 0, Math.PI, Math.PI * 2);
      g.fill();
      g.fillRect(x - 7.4 * flip - (flip > 0 ? 0 : 0), hy - 2, 4 * flip, 6);
    }

    // Ojos
    g.fillStyle = '#1b1210';
    if (dir === 'down') {
      g.fillRect(x - 3.5, hy + 0.5, 2, 2);
      g.fillRect(x + 1.5, hy + 0.5, 2, 2);
    } else if (side) {
      g.fillRect(x + 3 * flip - 1, hy + 0.5, 2, 2);
    }
  };

  G.palettes = {
    player: { skin: '#f1c27d', hair: '#3b2416', shirt: '#2f6f9f', shirtDark: '#1f4c6e', pants: '#2b2b38', boots: '#1d1410' },
  };
})();
