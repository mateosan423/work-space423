// Sonidos retro generados con Web Audio (sin archivos). M silencia/activa.
(function () {
  let ac = null, muted = false;

  function audio() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  // El navegador solo permite sonido después de una interacción del usuario
  addEventListener('keydown', audio, { once: true });
  addEventListener('pointerdown', audio, { once: true });

  function tone(freq, start, dur, type = 'square', vol = 0.035) {
    const a = audio();
    if (!a || muted) return;
    const o = a.createOscillator(), g = a.createGain();
    const t0 = a.currentTime + start;
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  G.Sfx = {
    ok() { tone(660, 0, 0.09); tone(880, 0.08, 0.16); },
    bad() { tone(220, 0, 0.16, 'triangle', 0.05); tone(165, 0.12, 0.24, 'triangle', 0.05); },
    round() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.14)); },
    toggle() { muted = !muted; return muted; },
  };
})();
