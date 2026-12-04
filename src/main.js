// Bucle principal. El mundo se dibuja en un lienzo pequeño (1 píxel = 1 píxel de arte)
// y luego se amplía con un zoom entero y sin suavizado: pixel art nítido.
// El juego tiene varias salas (G.Rooms) y se pasa de una a otra por las puertas.
(function () {
  const screen = document.getElementById('game');
  const sctx = screen.getContext('2d');
  const low = document.createElement('canvas');
  const ctx = low.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lctx = lightCanvas.getContext('2d');

  const titleEl = document.getElementById('room-title');
  const promptEl = document.getElementById('prompt');
  const dialogEl = document.getElementById('dialog');
  const fadeEl = document.getElementById('fade');
  const dialogName = dialogEl.querySelector('.name');
  const dialogText = dialogEl.querySelector('.text');

  // ---- Salas: se construyen la primera vez que se visitan ----
  const rooms = {};
  const getRoom = (id) => rooms[id] || (rooms[id] = G.Rooms[id]());

  let room = getRoom('taberna');
  const start = room.spawns.inicio;
  const player = new G.Player(start.x, start.y);
  const cam = { x: player.x, y: player.y - 8 };
  G.Input.attachTouch(screen);
  titleEl.textContent = room.name;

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

  // ---- Cámara: sigue al jugador con suavizado y no se sale de la sala ----
  function updateCamera(dt, snap) {
    const vw = low.width, vh = low.height;
    let tx = player.x, ty = player.y - 8;
    tx = room.pw <= vw ? room.pw / 2 : Math.max(vw / 2, Math.min(room.pw - vw / 2, tx));
    ty = room.ph <= vh ? room.ph / 2 : Math.max(vh / 2, Math.min(room.ph - vh / 2, ty));
    const k = snap ? 1 : 1 - Math.exp(-dt * G.CAMERA_SMOOTH);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  // ---- Cambio de sala con fundido a negro ----
  // Cada nivel es un mundo (A1: el infierno · A2: Atlantis · B1: la taberna, donde se empieza). Al pasar de uno a otro sale una pantalla de carga.
  const WORLDS = {
    a1: { title: 'Die Hölle', sub: 'Mundo A1 · Deutsch für Anfänger', cls: 'hell' },
    a2: { title: 'Atlantis', sub: 'Mundo A2 · Deutsch für Fortgeschrittene Anfänger', cls: 'sea' },
    b1: { title: 'La Taberna', sub: 'Mundo B1 · Deutsch für die Mittelstufe', cls: 'tavern' },
  };
  const worldOf = (r) => r.world || 'b1';
  const loadEl = document.createElement('div');
  loadEl.id = 'loadcard';
  loadEl.innerHTML = '<div class="lc-title"></div><div class="lc-sub"></div><div class="lc-dots"><i></i><i></i><i></i></div>';
  document.body.appendChild(loadEl);

  let changing = false;
  function goTo(roomId, spawnId) {
    if (changing) return;
    changing = true;
    closeDialog();
    promptEl.classList.add('hidden');
    fadeEl.classList.add('on');
    const cross = worldOf(getRoom(roomId)) !== worldOf(room);
    if (cross) {
      const Wd = WORLDS[worldOf(getRoom(roomId))];
      loadEl.className = 'on ' + Wd.cls;
      loadEl.querySelector('.lc-title').textContent = Wd.title;
      loadEl.querySelector('.lc-sub').textContent = Wd.sub;
    }
    setTimeout(() => {
      if (room.onLeave) room.onLeave();
      room = getRoom(roomId);
      if (room.onEnter) room.onEnter(api);
      const s = room.spawns[spawnId] || Object.values(room.spawns)[0];
      player.x = s.x; player.y = s.y; player.dir = s.dir || 'down';
      player.moving = false;
      updateCamera(0, true);
      titleEl.textContent = room.name;
      // entre mundos, la pantalla de carga se queda un poco más (y da tiempo a montar la escena 3D)
      setTimeout(() => {
        fadeEl.classList.remove('on');
        loadEl.className = '';
        setTimeout(() => { changing = false; }, 200);
      }, cross ? 1400 : 0);
    }, 260);
  }

  function checkExits() {
    const b = player.box();
    for (const e of room.exits) {
      if (b.x < e.x + e.w && b.x + b.w > e.x && b.y < e.y + e.h && b.y + b.h > e.y) {
        goTo(e.to, e.spawn);
        return;
      }
    }
  }

  // ---- Interacción ----
  let open = null;

  function nearestInteractable() {
    let best = null, bestD = Infinity;
    for (const it of room.interactables.concat(G.Agents.interactables(room.id))) {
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

  // Lo que las salas pueden usar desde su lógica (room.update / room.onEnter)
  const api = {
    openDialog: (name, text) => openDialog({ name, desc: text, x: player.x, y: player.y - 4, r: 1e9 }),
    // Menú de práctica (no cambia de sala): el juego se pausa mientras está abierto
    openPractice: (onClose) => {
      closeDialog();
      promptEl.classList.add('hidden');
      player.moving = false;
      G.Practice.open(onClose);
    },
    // Schreibstube de la mazmorra (redacciones que se califican)
    openSchreiben: (onClose) => {
      closeDialog();
      promptEl.classList.add('hidden');
      player.moving = false;
      G.Schreiben.open(onClose);
    },
  };

  function updateInteraction() {
    if (G.Input.consume('g')) G.Agents.showSeats = !G.Agents.showSeats;
    if (G.Input.consume('m')) G.Sfx.toggle();

    if (open) {
      const far = Math.hypot(open.x - player.x, open.y - (player.y - 4)) > open.r + 16;
      if (G.Input.consume('e', 'escape', 'enter') || far) closeDialog();
      return;
    }
    const current = nearestInteractable();
    if (current) {
      promptEl.innerHTML = `<b>E</b> ${current.name}`;
      promptEl.classList.remove('hidden');
      if (G.Input.consume('e', 'enter')) {
        if (typeof current.action === 'function') {
          current.action(api);
        } else if (current.action) {
          const [to, spawn] = current.action.split(':'); // 'sala:entrada'
          goTo(to, spawn);
        } else {
          openDialog(current);
        }
      }
    } else {
      promptEl.classList.add('hidden');
    }
  }

  // Luz con anillos escalonados (estilo retro), con saltos pequeños para que sea suave
  const RINGS = [[0, 1], [0.25, 1], [0.25, 0.86], [0.42, 0.86], [0.42, 0.7], [0.58, 0.7], [0.58, 0.54], [0.72, 0.54], [0.72, 0.38], [0.85, 0.38], [0.85, 0.2], [0.999, 0.2], [1, 0]];
  const soften = (c) => c.map((v, i) => Math.round(v * G.GLOW_SATURATION + [255, 236, 210][i] * (1 - G.GLOW_SATURATION))).join(',');
  function steppedLight(g, x, y, rad, alpha, rgb) {
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    for (const [stop, v] of RINGS) grd.addColorStop(stop, `rgba(${rgb},${(alpha * v).toFixed(3)})`);
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // ---- Dibujo ----
  function render(t, dt) {
    // Salas en 3D (las afueras): las dibuja G.World3D con los mismos datos de la sala
    if (room.mode3d && G.World3D && G.World3D.available()) {
      screen.style.visibility = 'hidden';
      G.World3D.render(room, player, t, dt);
      return;
    }
    if (room.mode3d && G.World3D && G.World3D.loading && G.World3D.loading()) { screen.style.visibility = 'hidden'; return; }
    if (G.World3D) G.World3D.hide();
    screen.style.visibility = '';
    const vw = low.width, vh = low.height;
    const ox = -Math.round(cam.x - vw / 2);
    const oy = -Math.round(cam.y - vh / 2);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0706';
    ctx.fillRect(0, 0, vw, vh);
    ctx.setTransform(1, 0, 0, 1, ox, oy);
    ctx.drawImage(room.staticCanvas, 0, 0);
    for (const o of room.under) o.draw(ctx, t, player, dt);

    // Orden por profundidad (Y): lo que está más abajo se dibuja delante
    const list = room.objects.concat({ sortY: player.y, draw: (g) => player.draw(g) }, G.Agents.drawables(room.id));
    list.sort((a, b) => a.sortY - b.sortY);
    for (const o of list) o.draw(ctx, t);
    for (const o of room.overhead) o.draw(ctx, t);
    if (G.Agents.showSeats) G.Agents.drawSeats(ctx, t, room.id);

    // Oscuridad con "agujeros" de luz
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, vw, vh);
    lctx.fillStyle = room.darkness;
    lctx.fillRect(0, 0, vw, vh);
    lctx.globalCompositeOperation = 'destination-out';
    lctx.setTransform(1, 0, 0, 1, ox, oy);

    const lights = room.lights.concat({ x: Math.round(player.x), y: Math.round(player.y - 7), r: 40, i: 0.45, c: null, flicker: false, seed: 0 });
    const f6 = Math.floor(t * 6);
    const flick = (L) => (L.flicker ? 1 + G.FLICKER * Math.sin(f6 * 0.6 + L.seed) + G.FLICKER * 0.5 * Math.sin(f6 * 1.3 + L.seed * 2) : 1);
    for (const L of lights) steppedLight(lctx, L.x, L.y, Math.round(L.r * flick(L)), L.i * G.LIGHT_STRENGTH, '0,0,0');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lightCanvas, 0, 0);

    // Brillo cálido aditivo (muy sutil)
    ctx.globalCompositeOperation = 'lighter';
    ctx.setTransform(1, 0, 0, 1, ox, oy);
    for (const L of lights) {
      if (L.c) steppedLight(ctx, L.x, L.y, Math.round(L.r * flick(L) * 0.8), G.GLOW_STRENGTH * L.i, soften(L.c));
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Ampliar al tamaño de pantalla sin suavizado
    sctx.imageSmoothingEnabled = false;
    sctx.fillStyle = '#0b0706';
    sctx.fillRect(0, 0, screen.width, screen.height);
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
  function step(dt) {
    t += dt;
    const inMenu = G.Practice.isOpen() || G.Leaderboard.isOpen() || G.Hero.isOpen() || G.Schreiben.isOpen();
    if (!open && !changing && !inMenu) {
      player.update(dt, room);
      checkExits();
      if (room.update) room.update(dt, player, t, api);
      if (G.Input.consume('i')) G.Hero.open();
    }
    G.Agents.update(dt);
    updateCamera(dt, false);
    if (!changing && !inMenu) updateInteraction();
    if (inMenu) promptEl.classList.add('hidden');
    render(t, dt);
    G.Input.endFrame();
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Acceso para depurar desde la consola
  G.state = { get room() { return room; }, rooms, player, cam, goTo, step };
})();
