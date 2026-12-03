// Bucle principal: actualizar, cámara, dibujar, luces, interfaz.
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lctx = lightCanvas.getContext('2d');

  const promptEl = document.getElementById('prompt');
  const dialogEl = document.getElementById('dialog');
  const dialogName = dialogEl.querySelector('.name');
  const dialogText = dialogEl.querySelector('.text');

  const world = G.World.create();
  const player = new G.Player(world.spawn.x, world.spawn.y);
  const cam = { x: player.x, y: player.y - 16 };
  G.Input.attachTouch(canvas);

  let dpr = 1, zoom = 2, vignette = null;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    lightCanvas.width = canvas.width;
    lightCanvas.height = canvas.height;
    zoom = h / (G.VIEW_TILES_TALL * G.TILE);
    zoom = Math.min(zoom, w / (G.MIN_TILES_WIDE * G.TILE));
    zoom = Math.max(1, Math.min(zoom, 4));

    const cx = canvas.width / 2, cy = canvas.height / 2;
    vignette = ctx.createRadialGradient(cx, cy, Math.min(cx, cy) * 0.55, cx, cy, Math.hypot(cx, cy));
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.55)');
  }
  addEventListener('resize', resize);
  resize();

  // ---- Cámara: sigue al jugador con suavizado y no se sale del mapa ----
  function updateCamera(dt, snap) {
    const viewW = window.innerWidth / zoom, viewH = window.innerHeight / zoom;
    let tx = player.x, ty = player.y - 16;
    tx = G.WORLD_W <= viewW ? G.WORLD_W / 2 : Math.max(viewW / 2, Math.min(G.WORLD_W - viewW / 2, tx));
    ty = G.WORLD_H <= viewH ? G.WORLD_H / 2 : Math.max(viewH / 2, Math.min(G.WORLD_H - viewH / 2, ty));
    const k = snap ? 1 : 1 - Math.exp(-dt * G.CAMERA_SMOOTH);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  // ---- Interacción ----
  let current = null, open = null;

  function nearestInteractable() {
    let best = null, bestD = Infinity;
    for (const it of world.interactables.concat(G.Agents.interactables())) {
      const d = Math.hypot(it.x - player.x, it.y - (player.y - 8));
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
      const far = Math.hypot(open.x - player.x, open.y - (player.y - 8)) > open.r + 30;
      if (G.Input.consume('e', 'escape', 'enter') || far) closeDialog();
      return;
    }
    current = nearestInteractable();
    if (current) {
      promptEl.innerHTML = `<b>E</b> · ${current.name}`;
      promptEl.classList.remove('hidden');
      if (G.Input.consume('e', 'enter')) openDialog(current);
    } else {
      promptEl.classList.add('hidden');
    }
  }

  // ---- Dibujo ----
  function render(t) {
    const s = zoom * dpr;
    const ox = Math.round(canvas.width / 2 - cam.x * s);
    const oy = Math.round(canvas.height / 2 - cam.y * s);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0706';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.setTransform(s, 0, 0, s, ox, oy);
    ctx.drawImage(world.staticCanvas, 0, 0, G.WORLD_W, G.WORLD_H);

    // Orden por profundidad (Y): lo que está más abajo se dibuja delante
    const list = world.objects.concat({ sortY: player.y, draw: (g) => player.draw(g) }, G.Agents.drawables());
    list.sort((a, b) => a.sortY - b.sortY);
    for (const o of list) o.draw(ctx, t);
    for (const o of world.overhead) o.draw(ctx, t);
    if (G.Agents.showSeats) G.Agents.drawSeats(ctx, t);

    // Capa de oscuridad con "agujeros" de luz
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lightCanvas.width, lightCanvas.height);
    lctx.fillStyle = G.DARKNESS;
    lctx.fillRect(0, 0, lightCanvas.width, lightCanvas.height);
    lctx.globalCompositeOperation = 'destination-out';
    lctx.setTransform(s, 0, 0, s, ox, oy);

    const lights = world.lights.concat({ x: player.x, y: player.y - 14, r: 80, i: 0.45, c: null, flicker: false, seed: 0 });
    const flick = (L) => (L.flicker ? 0.93 + 0.05 * Math.sin(t * 9 + L.seed) + 0.03 * Math.sin(t * 23 + L.seed * 2) : 1);
    for (const L of lights) {
      const rad = L.r * flick(L);
      const grd = lctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, rad);
      grd.addColorStop(0, `rgba(0,0,0,${L.i})`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = grd;
      lctx.fillRect(L.x - rad, L.y - rad, rad * 2, rad * 2);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lightCanvas, 0, 0);

    // Brillo cálido aditivo
    ctx.globalCompositeOperation = 'lighter';
    ctx.setTransform(s, 0, 0, s, ox, oy);
    for (const L of lights) {
      if (!L.c) continue;
      const f = flick(L), rad = L.r * f * 0.8;
      const grd = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, rad);
      grd.addColorStop(0, `rgba(${L.c[0]},${L.c[1]},${L.c[2]},${0.16 * L.i * f})`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(L.x - rad, L.y - rad, rad * 2, rad * 2);
    }
    ctx.globalCompositeOperation = 'source-over';

    // Viñeta
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Joystick táctil
    const tc = G.Input.touch;
    if (tc.active) {
      const dx = tc.x - tc.sx, dy = tc.y - tc.sy, len = Math.hypot(dx, dy) || 1;
      const m = Math.min(len, G.Input.JOY_MAX);
      ctx.fillStyle = 'rgba(255,230,180,0.12)';
      ctx.beginPath(); ctx.arc(tc.sx * dpr, tc.sy * dpr, G.Input.JOY_MAX * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,180,0.35)';
      ctx.beginPath(); ctx.arc((tc.sx + (dx / len) * m) * dpr, (tc.sy + (dy / len) * m) * dpr, 20 * dpr, 0, Math.PI * 2); ctx.fill();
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
