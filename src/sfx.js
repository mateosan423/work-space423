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

  // Tono que se desliza de una frecuencia a otra (cuerda del arco, gritos, magia)
  function sweep(f0, f1, start, dur, type = 'square', vol = 0.04) {
    const a = audio();
    if (!a || muted) return;
    const o = a.createOscillator(), g = a.createGain();
    const t0 = a.currentTime + start;
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  G.Sfx = {
    // Batalla
    shoot() { sweep(380, 1500, 0, 0.12, 'triangle', 0.06); noise(0, 0.06, 0.05, 4000); },
    throwSpin() { noise(0, 0.1, 0.06, 1200); noise(0.12, 0.1, 0.05, 1400); noise(0.24, 0.1, 0.04, 1600); sweep(500, 260, 0, 0.3, 'triangle', 0.025); },
    clang() { tone(1180, 0, 0.18, 'square', 0.03); tone(1770, 0, 0.25, 'triangle', 0.025); noise(0, 0.05, 0.08, 3000); },
    catchIt() { tone(660, 0, 0.06, 'square', 0.03); tone(990, 0.05, 0.1, 'triangle', 0.03); },
    hit() { noise(0, 0.12, 0.14, 600); tone(140, 0, 0.1, 'square', 0.04); },
    die() { sweep(260, 70, 0, 0.35, 'sawtooth', 0.035); noise(0.05, 0.2, 0.06, 800); },
    hurt() { noise(0, 0.2, 0.18, 300); sweep(200, 90, 0, 0.25, 'square', 0.05); },
    horn() { tone(147, 0, 0.5, 'sawtooth', 0.03); tone(196, 0.45, 0.7, 'sawtooth', 0.03); tone(98, 0, 1.1, 'triangle', 0.04); },
    warp() { sweep(200, 1800, 0, 0.6, 'sine', 0.05); sweep(300, 2400, 0.1, 0.6, 'triangle', 0.03); noise(0, 0.6, 0.06, 5000); },
    victory() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, i === 4 ? 0.6 : 0.16, 'square', 0.035)); },
    defeat() { [392, 349, 311, 262].forEach((f, i) => tone(f, i * 0.28, 0.4, 'triangle', 0.05)); },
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
