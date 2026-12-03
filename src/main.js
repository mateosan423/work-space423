// Bucle principal. El mundo se dibuja en un lienzo pequeño (1 píxel = 1 píxel de arte)
// y luego se amplía con un zoom entero y sin suavizado: pixel art nítido.
(function () {
  const screen = document.getElementById('game');
  const sctx = screen.getContext('2d');
  const low = document.createElement('canvas');
  const ctx = low.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lctx = lightCanvas.getContext('2d');

  const promptEl = document.getElementById('prompt');
  const dialogEl = document.getElementById('dialog');
  const dialogName = dialogEl.querySelector('.name');
  const dialogText = dialogEl.querySelector('.text');

  const world = G.World.create();
  const player = new G.Player(world.spawn.x, world.spawn.y);
  const cam = { x: player.x, y: player.y - 8 };
  G.Input.attachTouch(screen);

  let dpr = 1, zoom = 3;

  function resize() {
    dpr = window.devicePixelRatio || 1;
    screen.width = Math.round(window.innerWidth * dpr);
    screen.height = Math.round(window.innerHeight * dpr);
    zoom = Math.round(screen.height / (G.VIEW_TILES_TALL * G.TILE));
    zoom = Math.min(zoom, Math.floor(screen.width / (G.MIN_TILES_WIDE * G.TILE)));
    zoom = Math.max(1, zoom);
    low.width = lightCanvas.width = Math.ceil(screen.width / zoom);
    low.height = lightCanvas.height = Math.ceil(screen.height / zoom);
    ctx.imageSmoothingEnabled = false;
    sctx.imageSmoothingEnabled = false;
  }
  addEventListener('resize', resize);
  resize();

  // ---- Cámara: sigue al jugador con suavizado y no se sale del mapa ----
  function updateCamera(dt, snap) {
    const vw = low.width, vh = low.height;
    let tx = player.x, ty = player.y - 8;
    tx = G.WORLD_W <= vw ? G.WORLD_W / 2 : Math.max(vw / 2, Math.min(G.WORLD_W - vw / 2, tx));
    ty = G.WORLD_H <= vh ? G.WORLD_H / 2 : Math.max(vh / 2, Math.min(G.WORLD_H - vh / 2, ty));
    const k = snap ? 1 : 1 - Math.exp(-dt * G.CAMERA_SMOOTH);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  // ---- Interacción ----
  let open = null;

  function nearestInteractable() {
    let best = null, bestD = Infinity;
    for (const it of world.interactables.concat(G.Agents.interactables())) {
      const d = Math.hypot(it.x - player.x, it.y - (player.y - 4));
      if (d < it.r && d < bestD) { best = it; bestD = d; }
    }
    return best;
  }

  function openDialog(it) {
    open = it;
    dialogName.textContent = it.name;
    dialogText.textContent = it.desc;
    dialogEl.classList.remove('hidden');
    promptEl.classList.add('hidden');
  }

  function closeDialog() {
    open = null;
    dialogEl.classList.add('hidden');
  }

  function updateInteraction() {
    if (G.Input.consume('g')) G.Agents.showSeats = !G.Agents.showSeats;

    if (open) {
      const far = Math.hypot(open.x - player.x, open.y - (player.y - 4)) > open.r + 16;
      if (G.Input.consume('e', 'escape', 'enter') || far) closeDialog();
      return;
    }
    const current = nearestInteractable();
    if (current) {
      promptEl.innerHTML = `<b>E</b> ${current.name}`;
      promptEl.classList.remove('hidden');
      if (G.Input.consume('e', 'enter')) openDialog(current);
    } else {
      promptEl.classList.add('hidden');
    }
  }

  // Luz con anillos escalonados (estilo retro)
  // Más anillos y saltos pequeños entre ellos: transición suave sin perder el aire pixelado.
  const RINGS = [[0, 1], [0.25, 1], [0.25, 0.86], [0.42, 0.86], [0.42, 0.7], [0.58, 0.7], [0.58, 0.54], [0.72, 0.54], [0.72, 0.38], [0.85, 0.38], [0.85, 0.2], [0.999, 0.2], [1, 0]];
  // Mezcla el color de cada luz con un blanco cálido para que no sature.
  const soften = (c) => c.map((v, i) => Math.round(v * G.GLOW_SATURATION + [255, 236, 210][i] * (1 - G.GLOW_SATURATION))).join(',');
  function steppedLight(g, x, y, rad, alpha, rgb) {
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    for (const [stop, v] of RINGS) grd.addColorStop(stop, `rgba(${rgb},${(alpha * v).toFixed(3)})`);
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // ---- Dibujo ----
  function render(t) {
    const vw = low.width, vh = low.height;
    const ox = -Math.round(cam.x - vw / 2);
    const oy = -Math.round(cam.y - vh / 2);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0706';
    ctx.fillRect(0, 0, vw, vh);
    ctx.setTransform(1, 0, 0, 1, ox, oy);
    ctx.drawImage(world.staticCanvas, 0, 0);

    // Orden por profundidad (Y): lo que está más abajo se dibuja delante
    const list = world.objects.concat({ sortY: player.y, draw: (g) => player.draw(g) }, G.Agents.drawables());
    list.sort((a, b) => a.sortY - b.sortY);
    for (const o of list) o.draw(ctx, t);
    for (const o of world.overhead) o.draw(ctx, t);
    if (G.Agents.showSeats) G.Agents.drawSeats(ctx, t);

    // Oscuridad con "agujeros" de luz
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, vw, vh);
    lctx.fillStyle = G.DARKNESS;
    lctx.fillRect(0, 0, vw, vh);
    lctx.globalCompositeOperation = 'destination-out';
    lctx.setTransform(1, 0, 0, 1, ox, oy);

    const lights = world.lights.concat({ x: Math.round(player.x), y: Math.round(player.y - 7), r: 40, i: 0.45, c: null, flicker: false, seed: 0 });
    // Parpadeo lento y leve (6 pasos por segundo) para que no canse la vista
    const f6 = Math.floor(t * 6);
    const flick = (L) => (L.flicker ? 1 + G.FLICKER * Math.sin(f6 * 0.6 + L.seed) + G.FLICKER * 0.5 * Math.sin(f6 * 1.3 + L.seed * 2) : 1);
    for (const L of lights) steppedLight(lctx, L.x, L.y, Math.round(L.r * flick(L)), L.i * G.LIGHT_STRENGTH, '0,0,0');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lightCanvas, 0, 0);

    // Brillo cálido aditivo
    ctx.globalCompositeOperation = 'lighter';
    ctx.setTransform(1, 0, 0, 1, ox, oy);
    for (const L of lights) {
      if (L.c) steppedLight(ctx, L.x, L.y, Math.round(L.r * flick(L) * 0.8), G.GLOW_STRENGTH * L.i, soften(L.c));
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Ampliar al tamaño de pantalla sin suavizado
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(low, 0, 0, vw * zoom, vh * zoom);

    // Joystick táctil
    const tc = G.Input.touch;
    if (tc.active) {
      const dx = tc.x - tc.sx, dy = tc.y - tc.sy, len = Math.hypot(dx, dy) || 1;
      const m = Math.min(len, G.Input.JOY_MAX);
      sctx.fillStyle = 'rgba(255,230,180,0.12)';
      sctx.beginPath(); sctx.arc(tc.sx * dpr, tc.sy * dpr, G.Input.JOY_MAX * dpr, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = 'rgba(255,230,180,0.35)';
      sctx.beginPath(); sctx.arc((tc.sx + (dx / len) * m) * dpr, (tc.sy + (dy / len) * m) * dpr, 20 * dpr, 0, Math.PI * 2); sctx.fill();
    }
  }

  // ---- Bucle ----
  let last = performance.now(), t = 0;
  updateCamera(0, true);
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; t += dt;
    if (!open) player.update(dt, world);
    G.Agents.update(dt);
    updateCamera(dt, false);
    updateInteraction();
    render(t);
    G.Input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Acceso para depurar desde la consola
  G.state = { world, player, cam };
})();
