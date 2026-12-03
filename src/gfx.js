// Utilidades de pixel art: todo se dibuja en coordenadas enteras, sin antialiasing.
(function () {
  const R = Math.round;

  function rect(g, x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(R(x), R(y), R(w), R(h));
  }

  // Elipse rellena "pixelada": filas de píxeles, sin bordes suavizados.
  function ell(g, cx, cy, rx, ry, c) {
    g.fillStyle = c;
    cx = R(cx); cy = R(cy);
    for (let y = -ry; y <= ry; y++) {
      const t = y / (ry + 0.5);
      const h = Math.floor(rx * Math.sqrt(1 - t * t) + 0.5);
      if (h > 0) g.fillRect(cx - h, cy + y, h * 2, 1);
    }
  }

  // Sprite a partir de un mapa de caracteres: cada carácter es un color de la paleta, '.' es transparente.
  function sprite(rows, pal) {
    const h = rows.length, w = Math.max(...rows.map((r) => r.length));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const col = pal[rows[y][x]];
        if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      }
    }
    return c;
  }

  function flip(src) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const g = c.getContext('2d');
    g.translate(src.width, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    return c;
  }

  G.px = { rect, ell, sprite, flip };
})();
