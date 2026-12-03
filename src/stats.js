// Estadísticas generales del jugador: tiempo de juego y batallas. Se guardan en el navegador.
// El tiempo solo cuenta mientras la pestaña está visible.
(function () {
  const KEY = 'ws423.stats';
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { data = {}; }
  data.played = data.played || 0;       // segundos de juego
  data.battles = data.battles || 0;     // batallas jugadas
  data.wins = data.wins || 0;           // batallas ganadas
  data.since = data.since || Date.now();

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* sin almacenamiento */ } };

  let tick = 0;
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    data.played += 1;
    if (++tick % 10 === 0) save();
  }, 1000);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });

  G.Stats = {
    get: () => ({ ...data }),
    add(key, n = 1) { data[key] = (data[key] || 0) + n; save(); },
    flush: save, // guarda ya (antes de subir la partida a la nube)
    // "1 h 32 min" / "12 min"
    formatTime(sec) {
      const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
      return h ? `${h} h ${m} min` : `${m} min`;
    },
  };
})();
