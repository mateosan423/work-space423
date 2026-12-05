// Pantalla de entrada: crear cuenta (register) o entrar (login) antes de cargar el juego.
// Las cuentas y las partidas viven en Supabase. El apodo se convierte en un email interno
// (apodo@jugadores.ws423.app) porque Supabase Auth trabaja con emails; nunca se envía ningún correo.
// Tras entrar, se descarga la partida de la cuenta, se cargan los scripts del juego y se guarda
// el progreso en la nube cada 30 segundos (y al salir).
(function () {
  const GAME = [
    'src/stats.js', 'src/input.js', 'src/agents.js',
    'src/rooms/kit.js', 'src/rooms/taberna.js', 'src/rooms/pasillo.js', 'src/rooms/demon-art.js', 'src/rooms/afueras.js', 'src/rooms/costa.js', 'src/rooms/atlantis.js', 'src/rooms/panteon.js', 'src/rooms/quemado.js', 'src/rooms/infierno.js', 'src/rooms/posada.js',
    'src/rooms/mazmorra.js',
    'src/data/artikel-words.js', 'src/rooms/artikel.js', 'src/data/themen.js', 'src/data/schreiben-themen.js',
    'src/practice.js', 'src/battle.js', 'src/leaderboard.js', 'src/hero.js', 'src/schreiben.js', 'src/models-sea.js', 'src/models-ash.js', 'src/models-hell.js', 'src/models-npc.js', 'src/world3d.js', 'src/player.js', 'src/main.js',
  ];
  const KEYS = ['ws423.practice', 'ws423.stats', 'ws423.difficulty', 'ws423.artikel', 'ws423.hero', 'ws423.schreiben']; // datos de la partida
  const OWNER = 'ws423.owner';       // de quién son los datos guardados en este navegador
  const DOMAIN = 'jugadores.ws423.app';
  const NICK_RE = /^[A-Za-z0-9_-]{3,16}$/;
  const SYNC_EVERY = 30000;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const emailOf = (nick) => `${nick.toLowerCase()}@${DOMAIN}`;
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } },
  };
  const snapshot = () => { const o = {}; KEYS.forEach((k) => { const v = ls.get(k); if (v != null) o[k] = v; }); return o; };
  const hasLocalProgress = () => KEYS.some((k) => ls.get(k) != null);
  const clearLocal = () => KEYS.forEach(ls.del);

  let sb = null;            // cliente de Supabase (null = cuentas no configuradas)
  let user = null, nickname = null, guest = false;
  let root, panel, face, raf = 0;

  // ---------------------------------------------------------------------------
  // Configuración: primero /api/config (Vercel), si no, src/supabase-config.js
  // ---------------------------------------------------------------------------
  async function getConfig() {
    if (location.protocol.startsWith('http')) {
      try {
        const r = await fetch('/api/config', { cache: 'no-store' });
        if (r.ok) { const j = await r.json(); if (j.url && j.key) return j; }
      } catch (e) { /* sin función de Vercel */ }
    }
    const c = window.WS423_SUPABASE || {};
    return c.url && c.anonKey ? { url: c.url, key: c.anonKey } : null;
  }

  // ---------------------------------------------------------------------------
  // Interfaz
  // ---------------------------------------------------------------------------
  const corners = '<i class="pr-c tl"></i><i class="pr-c tr"></i><i class="pr-c bl"></i><i class="pr-c br"></i>';
  function build() {
    root = document.createElement('div');
    root.id = 'auth';
    root.innerHTML = `
      <canvas class="au-sky"></canvas>
      <div class="au-wrap">
        <div class="au-logo">
          <div class="au-title">La Taberna</div>
          <div class="au-sub">Aprende alemán jugando · work-space423</div>
        </div>
        <section class="pr-box au-panel">${corners}
          <canvas class="au-face" width="20" height="20"></canvas>
          <div class="au-body"></div>
        </section>
      </div>`;
    document.body.appendChild(root);
    panel = root.querySelector('.au-body');
    face = root.querySelector('.au-face');
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      e.preventDefault();
      G.Sfx.click();
      actions[b.dataset.act](b);
    });
    root.addEventListener('submit', (e) => {
      e.preventDefault();
      G.Sfx.click();
      const form = e.target;
      if (form.dataset.form === 'login') doLogin(form);
      else if (form.dataset.form === 'register') doRegister(form);
    });
    root.addEventListener('mouseover', (e) => { if (e.target.closest('.pr-btn')) G.Sfx.hover(); });
    raf = requestAnimationFrame(animate);
  }

  // Cielo nocturno con nieve y brasas que suben
  const flakes = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.05, s: Math.random() < 0.2 ? 2 : 1, ember: Math.random() < 0.12 }));
  function animate(now) {
    raf = requestAnimationFrame(animate);
    const c = root.querySelector('.au-sky');
    const w = Math.ceil(innerWidth / 3), h = Math.ceil(innerHeight / 3);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d');
    g.clearRect(0, 0, w, h);
    for (const f of flakes) {
      if (f.ember) { f.y -= f.v * 0.016 * 1.5; if (f.y < 0) { f.y = 1; f.x = 0.3 + Math.random() * 0.4; } }
      else { f.y += f.v * 0.016; if (f.y > 1) { f.y = 0; f.x = Math.random(); } }
      const x = Math.round(f.x * w + Math.sin(now / 900 + f.y * 9) * 3), y = Math.round(f.y * h);
      g.fillStyle = f.ember ? `rgba(255,${150 + Math.floor(Math.random() * 60)},60,0.9)` : 'rgba(235,242,255,0.8)';
      g.fillRect(x, y, f.s, f.s);
    }
    const fg = face.getContext('2d');
    fg.clearRect(0, 0, 20, 20);
    const dirs = ['down', 'left', 'up', 'right'];
    G.drawCharacter(fg, 10, 19, dirs[Math.floor(now / 2400) % 4], now / 140, now % 2400 > 1800, G.palettes.player);
  }

  function show(html) {
    panel.innerHTML = html;
    panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in');
    const first = panel.querySelector('input, .pr-btn');
    if (first && !matchMedia('(pointer: coarse)').matches) first.focus();
  }

  const tabs = (active) => `
    <div class="au-tabs">
      <button class="au-tab ${active === 'login' ? 'on' : ''}" data-act="toLogin" type="button">Entrar</button>
      <button class="au-tab ${active === 'register' ? 'on' : ''}" data-act="toRegister" type="button">Crear cuenta</button>
    </div>`;
  const guestBtn = '<button class="pr-btn quiet au-guest" data-act="guest" type="button">Jugar como invitado<span class="pr-btn-sub">Sin cuenta: el progreso solo se guarda en este navegador</span></button>';

  function screenLogin(msg) {
    show(`${tabs('login')}
      <form data-form="login" class="au-form" autocomplete="on">
        <label>Apodo<input name="nick" autocomplete="username" maxlength="16" required /></label>
        <label>Contraseña<input name="pass" type="password" autocomplete="current-password" required /></label>
        <div class="au-msg ${msg ? 'bad' : ''}">${msg ? esc(msg) : ''}</div>
        <button class="pr-btn big primary" type="submit">Entrar</button>
      </form>
      ${guestBtn}`);
  }

  function screenRegister(msg) {
    const local = hasLocalProgress() && !isAccountId(ls.get(OWNER)); // progreso de invitado que se puede importar
    show(`${tabs('register')}
      <form data-form="register" class="au-form" autocomplete="on">
        <label>Elige tu apodo<input name="nick" autocomplete="username" maxlength="16" required placeholder="3-16 letras, números, - o _" /></label>
        <label>Contraseña<input name="pass" type="password" autocomplete="new-password" required placeholder="Mínimo 6 caracteres" /></label>
        <label>Repite la contraseña<input name="pass2" type="password" autocomplete="new-password" required /></label>
        ${local ? '<p class="au-note">Tu progreso de este navegador se pasará a la nueva cuenta.</p>' : ''}
        <div class="au-msg ${msg ? 'bad' : ''}">${msg ? esc(msg) : ''}</div>
        <button class="pr-btn big primary" type="submit">Crear cuenta</button>
      </form>
      ${guestBtn}`);
  }

  function screenContinue() {
    show(`
      <p class="au-hello">Bienvenido de nuevo</p>
      <div class="au-nick">${esc(nickname)}</div>
      <button class="pr-btn big primary" data-act="enter" type="button">Continuar como ${esc(nickname)}</button>
      <button class="pr-btn quiet" data-act="switch" type="button">Usar otra cuenta</button>`);
  }

  function screenNoConfig() {
    show(`
      <p class="au-hello">Cuentas no disponibles</p>
      <p class="au-note">Todavía no se ha conectado la base de datos (Supabase). Puedes jugar como invitado;
      tu progreso se guardará en este navegador.</p>
      ${guestBtn}`);
  }

  function busy(form, on, text) {
    form.querySelectorAll('input, button').forEach((el) => (el.disabled = on));
    const m = form.querySelector('.au-msg');
    m.className = 'au-msg';
    m.textContent = on ? text : '';
  }

  // ---------------------------------------------------------------------------
  // Register / login
  // ---------------------------------------------------------------------------
  async function doRegister(form) {
    const nick = form.nick.value.trim(), pass = form.pass.value, pass2 = form.pass2.value;
    if (!NICK_RE.test(nick)) return screenRegisterKeep(form, 'El apodo debe tener 3-16 caracteres: letras, números, - o _.');
    if (pass.length < 6) return screenRegisterKeep(form, 'La contraseña debe tener al menos 6 caracteres.');
    if (pass !== pass2) return screenRegisterKeep(form, 'Las contraseñas no coinciden.');
    busy(form, true, 'Creando tu cuenta…');
    const importLocal = hasLocalProgress() && !isAccountId(ls.get(OWNER));
    const { data, error } = await sb.auth.signUp({ email: emailOf(nick), password: pass, options: { data: { nickname: nick } } });
    if (error) {
      busy(form, false);
      // «Database error saving new user» = el apodo ya existe (índice único en profiles)
      const m = /registered|exists|duplicate|database error/i.test(error.message) ? 'Ese apodo ya está ocupado. Elige otro.' : traducir(error.message);
      return screenRegisterKeep(form, m);
    }
    if (!data.session) {
      busy(form, false);
      return screenRegisterKeep(form, 'La cuenta se creó, pero Supabase pide confirmar el email. Desactiva «Confirm email» en Authentication → Sign In / Providers → Email y vuelve a entrar.');
    }
    user = data.user;
    nickname = nick;
    if (importLocal) await uploadSave(snapshot());
    else clearLocal();
    await enterGame(true);
  }

  async function doLogin(form) {
    const nick = form.nick.value.trim(), pass = form.pass.value;
    if (!NICK_RE.test(nick)) { setMsg(form, 'Apodo no válido.'); return; }
    busy(form, true, 'Entrando…');
    const { data, error } = await sb.auth.signInWithPassword({ email: emailOf(nick), password: pass });
    if (error) {
      busy(form, false);
      setMsg(form, /invalid/i.test(error.message) ? 'Apodo o contraseña incorrectos.' : traducir(error.message));
      return;
    }
    user = data.user;
    nickname = (user.user_metadata && user.user_metadata.nickname) || nick;
    await enterGame(false);
  }

  function screenRegisterKeep(form, msg) { setMsg(form, msg); }
  function setMsg(form, msg) { const m = form.querySelector('.au-msg'); m.className = 'au-msg bad'; m.textContent = msg; G.Sfx.bad(); }
  const isAccountId = (v) => !!v && v !== 'guest';
  function traducir(msg) {
    if (/network|fetch/i.test(msg)) return 'No hay conexión con el servidor. Inténtalo de nuevo.';
    if (/rate|too many/i.test(msg)) return 'Demasiados intentos. Espera un momento.';
    if (/password/i.test(msg)) return 'La contraseña no es válida: ' + msg;
    return msg;
  }

  // ---------------------------------------------------------------------------
  // Partida en la nube
  // ---------------------------------------------------------------------------
  async function downloadSave() {
    const { data, error } = await sb.from('saves').select('data').eq('id', user.id).maybeSingle();
    if (error) throw error;
    return (data && data.data) || {};
  }
  async function uploadSave(data) {
    await sb.from('saves').upsert({ id: user.id, data, updated_at: new Date().toISOString() });
  }

  let syncing = false, lastSync = 0;
  async function sync() {
    if (!user || !sb || syncing || !G.Practice) return;
    syncing = true;
    try {
      if (G.Stats.flush) G.Stats.flush();
      const s = G.Stats.get(), p = G.Practice.stats();
      await uploadSave(snapshot());
      await sb.from('profiles').update({
        mastered: p.mastered, played_seconds: s.played, wins: s.wins, updated_at: new Date().toISOString(),
      }).eq('id', user.id);
      lastSync = Date.now();
    } catch (e) { /* se reintentará en la próxima sincronización */ }
    syncing = false;
  }

  async function top(limit = 20) {
    if (!sb) return null;
    const { data, error } = await sb.from('profiles')
      .select('id, nickname, mastered, played_seconds, wins')
      .order('mastered', { ascending: false }).order('played_seconds', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data;
  }

  // ---------------------------------------------------------------------------
  // Entrar al juego
  // ---------------------------------------------------------------------------
  async function enterGame(fresh) {
    if (user && !fresh) {
      try {
        const cloud = await downloadSave();
        clearLocal();
        Object.entries(cloud).forEach(([k, v]) => { if (KEYS.includes(k) && typeof v === 'string') ls.set(k, v); });
      } catch (e) {
        // Sin conexión: si los datos locales son de esta misma cuenta, se usan; si no, se empieza de cero
        if (ls.get(OWNER) !== user.id) clearLocal();
      }
    }
    ls.set(OWNER, user ? user.id : 'guest');
    loadGame();
  }

  function loadGame() {
    root.classList.add('leaving');
    G.Sfx.clank(true);
    let left = GAME.length;
    for (const src of GAME) {
      const s = document.createElement('script');
      s.src = (window.WS423_BASE || '') + src;
      s.async = false; // se ejecutan en orden
      s.onload = () => { if (--left === 0) started(); };
      document.body.appendChild(s);
    }
  }

  function started() {
    setTimeout(() => { cancelAnimationFrame(raf); root.remove(); }, 600);
    addHud();
    if (user) {
      sync();
      setInterval(sync, SYNC_EVERY);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sync(); });
      addEventListener('pagehide', sync);
    }
  }

  // Chapa con el apodo arriba a la derecha (y botón para salir)
  function addHud() {
    const d = document.createElement('div');
    d.id = 'account';
    d.innerHTML = guest
      ? `<span>Invitado</span><button data-act="login">Crear cuenta / Entrar</button>`
      : `<span>${esc(nickname)}</span><button data-act="logout">Salir</button>`;
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      b.disabled = true;
      if (b.dataset.act === 'logout') await logout();
      else location.reload();
    });
    document.body.appendChild(d);
  }

  async function logout() {
    await sync();
    // A partir de aquí no se vuelve a sincronizar (al recargar, «pagehide» subiría una partida vacía)
    user = null;
    try { await sb.auth.signOut(); } catch (e) { /* ya estaba fuera */ }
    clearLocal(); // OWNER sigue apuntando a la cuenta: un invitado posterior empezará limpio
    location.reload();
  }

  const actions = {
    toLogin: () => screenLogin(),
    toRegister: () => screenRegister(),
    enter: (b) => { b.disabled = true; enterGame(false); },
    async switch() { try { await sb.auth.signOut(); } catch (e) { /* nada */ } user = null; screenLogin(); },
    guest() {
      guest = true;
      user = null;
      // Si en este navegador había datos de una cuenta, no se mezclan con los del invitado
      if (isAccountId(ls.get(OWNER))) clearLocal();
      enterGame(true);
    },
  };

  // ---------------------------------------------------------------------------
  // Arranque
  // ---------------------------------------------------------------------------
  async function boot() {
    build();
    show('<p class="au-hello">Cargando…</p>');
    const cfg = await getConfig();
    if (!cfg || !window.supabase) return screenNoConfig();
    sb = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, storageKey: 'ws423.auth' } });
    try {
      const { data } = await sb.auth.getSession();
      if (data && data.session) {
        user = data.session.user;
        nickname = (user.user_metadata && user.user_metadata.nickname) || 'Abenteurer';
        return screenContinue();
      }
    } catch (e) { /* sin sesión */ }
    screenLogin();
  }

  G.Account = {
    get nickname() { return nickname || 'Abenteurer'; },
    get id() { return user ? user.id : null; },
    get guest() { return guest || !user; },
    get online() { return !!(sb && user); },
    sync, top, logout,
    // Token de la sesión, para las funciones de /api que necesitan saber quién juega
    async token() {
      if (!sb || !user) return null;
      try { const { data } = await sb.auth.getSession(); return data && data.session ? data.session.access_token : null; } catch (e) { return null; }
    },
    lastSync: () => lastSync,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
