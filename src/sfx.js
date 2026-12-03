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

  // Ruido breve filtrado (golpes metálicos, roce de los paneles)
  function noise(start, dur, vol, freq) {
    const a = audio();
    if (!a || muted) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination);
    src.start(a.currentTime + start);
  }

  G.Sfx = {
    ok() { tone(660, 0, 0.09); tone(880, 0.08, 0.16); },
    bad() { tone(220, 0, 0.16, 'triangle', 0.05); tone(165, 0.12, 0.24, 'triangle', 0.05); },
    round() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.14)); },
    // Sonidos del menú de práctica
    hover() { tone(1400, 0, 0.025, 'square', 0.01); },
    click() { tone(330, 0, 0.04, 'square', 0.03); noise(0, 0.05, 0.08, 2400); },
    swish() { noise(0, 0.14, 0.05, 900); },
    // Paneles de metal que encajan (al abrir) o se retiran (al cerrar)
    clank(reverse) {
      noise(0, 0.25, 0.12, reverse ? 500 : 700);
      tone(reverse ? 98 : 110, 0.18, 0.18, 'triangle', 0.07);
      tone(reverse ? 73 : 82, 0.26, 0.22, 'triangle', 0.06);
      noise(0.2, 0.08, 0.1, 3000);
    },
    toggle() { muted = !muted; return muted; },
  };
})();
