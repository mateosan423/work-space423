// Tabla de clasificación («Rangliste») de la taberna. Se abre al interactuar con la pizarra junto a la entrada.
// Muestra las palabras dominadas en total y las horas de juego del jugador, y su puesto frente a los
// clientes habituales de la taberna (personajes inventados que sirven de referencia).
(function () {
  const RIVALS = [
    { name: 'Lotte die Gelehrte', desc: 'la erudita', mastered: 80, hours: 40 },
    { name: 'Greta die Bardin', desc: 'la bardo', mastered: 34, hours: 14 },
    { name: 'Hans der Wirt', desc: 'el tabernero', mastered: 12, hours: 6.5 },
    { name: 'Ulf der Schmied', desc: 'el herrero', mastered: 5, hours: 2 },
  ];
  // Títulos según las palabras dominadas
  const RANKS = [
    [100, 'Großmeister'], [60, 'Meister'], [30, 'Wortschmied'], [10, 'Geselle'], [0, 'Lehrling'],
  ];
  const rankOf = (n) => RANKS.find(([min]) => n >= min)[1];
  const nextRank = (n) => [...RANKS].reverse().find(([min]) => min > n);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hours = (sec) => (sec / 3600).toLocaleString('es', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

  let root, body, portrait, raf = 0, isOpen = false, closing = false;

  function build() {
    root = document.createElement('div');
    root.id = 'ranking';
    root.className = 'hidden';
    root.innerHTML = `
      <div class="pr-backdrop"></div>
      <section class="pr-box rk-panel">
        <i class="pr-c tl"></i><i class="pr-c tr"></i><i class="pr-c bl"></i><i class="pr-c br"></i>
        <header class="pr-title"><span>Rangliste</span></header>
        <div class="rk-body"></div>
        <footer class="pr-keys"><b>E</b> / <b>Esc</b> cerrar</footer>
      </section>`;
    document.body.appendChild(root);
    body = root.querySelector('.rk-body');
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-act=close]') || e.target.classList.contains('pr-backdrop')) { G.Sfx.click(); close(); }
    });
    addEventListener('keydown', (e) => {
      if (!isOpen || closing) return;
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'e' || k === 'enter') { e.preventDefault(); close(); }
    });
  }

  // rows: jugadores reales de la nube (null = aún cargando o sin cuenta)
  function render(rows, error) {
    const s = G.Stats.get();
    const p = G.Practice.stats();
    const acc = G.Account || { nickname: 'Abenteurer', online: false };
    const nick = acc.nickname;
    const me = { name: nick, desc: 'tú', mastered: p.mastered, hours: s.played / 3600, me: true };
    let table;
    if (acc.online && rows) {
      // Tabla global: todos los jugadores con cuenta (tus cifras locales son las más recientes)
      table = rows.map((r) => (r.id === acc.id ? me : { name: r.nickname, desc: `${r.wins} victorias`, mastered: r.mastered, hours: r.played_seconds / 3600 }));
      if (!table.includes(me)) table.push(me);
      table.sort((a, b) => b.mastered - a.mastered || b.hours - a.hours);
    } else if (acc.online) {
      table = [me];
    } else {
      table = RIVALS.concat(me).sort((a, b) => b.mastered - a.mastered || b.hours - a.hours);
    }
    const pos = table.indexOf(me) + 1;
    const note = acc.online
      ? (rows ? `Tabla de todos los jugadores · ${rows.length} con cuenta` : error ? 'No se pudo cargar la tabla global (sin conexión).' : 'Cargando la tabla de todos los jugadores…')
      : 'Juegas como invitado: estos rivales son de mentira. Crea una cuenta para entrar en la tabla de todos los jugadores.';
    const nxt = nextRank(p.mastered);
    const medal = (i) => (i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '');

    body.innerHTML = `
      <p class="rk-sub">${esc(note)}</p>
      <div class="rk-me">
        <canvas class="rk-face" width="20" height="20"></canvas>
        <div class="rk-me-info">
          <div class="rk-name">${esc(nick)} <span>${rankOf(p.mastered)}</span></div>
          <div class="rk-pos">Puesto <b>${pos}</b> de ${table.length}${G.Hero ? ` · Nivel <b>${G.Hero.levelInfo().level}</b>` : ""}</div>
          <div class="rk-next">${nxt ? `Te faltan ${nxt[0] - p.mastered} palabras para «${nxt[1]}»` : 'Has alcanzado el título más alto'}</div>
        </div>
      </div>
      <div class="rk-big">
        <div><b>${p.mastered}</b><span>palabras dominadas</span><small>de ${p.total} posibles</small></div>
        <div><b>${hours(s.played)}</b><span>horas de juego</span><small>${G.Stats.formatTime(s.played)}</small></div>
      </div>
      <div class="rk-detail">
        ${Object.values(p.modes).map((m) => `<div><span>${esc(m.title)}</span><b>${m.done}/${m.all}</b><i style="--w:${(100 * m.done) / Math.max(1, m.all)}%"></i></div>`).join('')}
        <div><span>Batallas ganadas</span><b>${s.wins}/${s.battles}</b><i style="--w:${s.battles ? (100 * s.wins) / s.battles : 0}%"></i></div>
      </div>
      <table class="rk-table">
        <thead><tr><th>#</th><th>Apodo</th><th>Dominadas</th><th>Horas</th></tr></thead>
        <tbody>${table.map((r, i) => `
          <tr class="${r.me ? 'me' : ''}">
            <td><span class="rk-medal ${medal(i)}">${i + 1}</span></td>
            <td>${esc(r.name)}<small>${esc(r.desc)} · ${rankOf(r.mastered)}</small></td>
            <td>${r.mastered}</td>
            <td>${r.hours.toLocaleString('es', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}</td>
          </tr>`).join('')}
        </tbody>
      </table>
      <p class="pr-small">Una palabra cuenta como dominada al acertarla 3 veces seguidas (Artikel y Schreiben suman por separado).</p>
      <button class="pr-btn quiet rk-close" data-act="close">Cerrar</button>`;
    portrait = body.querySelector('.rk-face');
  }

  function animate(now) {
    raf = requestAnimationFrame(animate);
    if (!portrait) return;
    const g = portrait.getContext('2d');
    g.clearRect(0, 0, 20, 20);
    G.drawCharacter(g, 10, 19, 'down', now / 140, false, G.palettes.player);
  }

  function open() {
    if (isOpen) return;
    if (!root) build();
    isOpen = true;
    closing = false;
    G.Input.reset();
    render(null);
    if (G.Account && G.Account.online) {
      // Sube tus cifras y descarga la tabla de todos los jugadores
      G.Account.sync()
        .then(() => G.Account.top(20))
        .then((rows) => { if (isOpen) render(rows); })
        .catch(() => { if (isOpen) render(null, true); });
    }
    root.classList.remove('hidden', 'closing');
    void root.offsetWidth;
    root.classList.add('opening');
    G.Sfx.clank();
    setTimeout(() => root.classList.remove('opening'), 700);
    raf = requestAnimationFrame(animate);
  }

  function close() {
    if (!isOpen || closing) return;
    closing = true;
    G.Sfx.clank(true);
    root.classList.add('closing');
    setTimeout(() => {
      root.classList.add('hidden');
      root.classList.remove('closing');
      cancelAnimationFrame(raf);
      isOpen = false;
      closing = false;
      G.Input.reset();
    }, 380);
  }

  G.Leaderboard = { open, close, isOpen: () => isOpen };
})();
