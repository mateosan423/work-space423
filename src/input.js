// Entrada: teclado + joystick táctil (arrastrar el dedo en móvil).
(function () {
  const keys = new Set();
  const pressed = new Set();
  const BLOCK = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '];

  // Las teclas pulsadas dentro de menús (campos de texto, botones) no mueven al personaje
  const inUI = (e) => e.target && e.target.closest && e.target.closest('input, textarea, select, button');

  addEventListener('keydown', (e) => {
    if (inUI(e)) return;
    const k = e.key.toLowerCase();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    if (BLOCK.includes(k)) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  const touch = { active: false, id: null, sx: 0, sy: 0, x: 0, y: 0, start: 0 };
  const JOY_MAX = 50;

  G.Input = {
    touch,
    yaw: 0, // giro de la cámara 3D (radianes); 0 en las salas 2D
    JOY_MAX,

    axis() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;

      if (touch.active) {
        const dx = touch.x - touch.sx, dy = touch.y - touch.sy;
        if (Math.hypot(dx, dy) > 8) { x = dx / JOY_MAX; y = dy / JOY_MAX; }
      }
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      // En 3D la cámara puede estar girada: «arriba» en pantalla es hacia donde mira la cámara
      if (G.Input.yaw) {
        const c = Math.cos(G.Input.yaw), s = Math.sin(G.Input.yaw);
        const rx = x * c + y * s, ry = -x * s + y * c;
        x = rx; y = ry;
      }
      return { x, y };
    },

    running() {
      if (touch.active) return Math.hypot(touch.x - touch.sx, touch.y - touch.sy) > JOY_MAX * 1.2;
      return keys.has('shift');
    },

    consume(...names) {
      for (const n of names) if (pressed.has(n)) { pressed.delete(n); return true; }
      return false;
    },

    endFrame() { pressed.clear(); },

    // Olvida todas las teclas (al abrir o cerrar un menú)
    reset() { keys.clear(); pressed.clear(); },

    attachTouch(el) {
      el.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch' || touch.active) return;
        Object.assign(touch, { active: true, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, start: performance.now() });
      });
      el.addEventListener('pointermove', (e) => {
        if (e.pointerId !== touch.id) return;
        touch.x = e.clientX; touch.y = e.clientY;
      });
      const end = (e) => {
        if (e.pointerId !== touch.id) return;
        const quick = performance.now() - touch.start < 250;
        const still = Math.hypot(touch.x - touch.sx, touch.y - touch.sy) < 10;
        if (quick && still) pressed.add('e'); // un toque rápido = interactuar
        touch.active = false; touch.id = null;
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
    },
  };
})();
