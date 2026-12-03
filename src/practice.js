// Menú de práctica «Üben». Se abre al cruzar la puerta de la pared izquierda del pasillo.
// A la izquierda se exhibe el personaje; a la derecha, las opciones (estilo menú de estrategia clásico:
// paneles de metal y piedra que entran deslizándose, botones dorados, sonidos mecánicos).
// Modos: Artikel (der/die/das) y Schreiben (escribir la palabra). Temas: G.Themen.
(function () {
  const SAVE_KEY = 'ws423.practice';
  const ROUND = 10;
  const ARTS = ['der', 'die', 'das'];
  const MODES = {
    artikel: { title: 'Artikel', sub: 'der · die · das', desc: 'Elige el artículo correcto de cada sustantivo.' },
    schreiben: { title: 'Schreiben', sub: 'Escribe la palabra', desc: 'Ves la traducción y escribes la palabra en alemán.' },
  };
  const TYPE_ES = { n: 'sustantivo · escríbelo con su artículo', v: 'verbo / expresión', adj: 'adjetivo' };

  // ---------------------------------------------------------------------------
  // Progreso guardado: progress[modo][tema][clave] = { box, ok, fail }
  // ---------------------------------------------------------------------------
  function load() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch (e) { /* sin almacenamiento */ }
  }
  const progress = load();
  const bucket = (mode, topic) => ((progress[mode] = progress[mode] || {})[topic.id] = progress[mode][topic.id] || {});

  // Elementos de práctica de un tema según el modo
  function itemsFor(mode, topic) {
    const nouns = topic.nouns.map((n) => ({ ...n, t: 'n', key: n.g + ' ' + n.de, answer: n.g + ' ' + n.de }));
    if (mode === 'artikel') return nouns;
    return nouns
      .concat(topic.verbs.map((v) => ({ ...v, t: 'v', key: v.de, answer: v.de })))
      .concat(topic.adjs.map((a) => ({ ...a, t: 'adj', key: a.de, answer: a.de })));
  }
  const boxOf = (b, it) => (b[it.key] ? b[it.key].box : -1);
  const masteredCount = (mode, topic) => {
    const b = bucket(mode, topic);
    return itemsFor(mode, topic).filter((it) => boxOf(b, it) >= 3).length;
  };

  // ---------------------------------------------------------------------------
  // Comprobación de lo escrito
  // ---------------------------------------------------------------------------
  const norm = (s) => s.trim().replace(/\s+/g, ' ');
  const translit = (s) => norm(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return d[a.length][b.length];
  }
  function check(it, input) {
    const given = norm(input);
    const alts = [it.answer].concat((it.alt || []).map((a) => (it.t === 'n' ? it.g + ' ' : '') + a));
    if (alts.includes(given)) return { ok: true };
    if (alts.some((a) => a.toLowerCase() === given.toLowerCase())) {
      return { ok: true, note: it.t === 'n' ? 'Ojo: en alemán los sustantivos se escriben con mayúscula.' : 'Ojo con las mayúsculas.' };
    }
    if (alts.some((a) => translit(a) === translit(given))) {
      return { ok: true, note: 'Bien, pero intenta usar ä, ö, ü y ß (tienes los botones debajo).' };
    }
    if (it.t === 'n') {
      const parts = given.split(' ');
      const noun = translit(it.de);
      if (parts.length === 1 && translit(parts[0]) === noun) return { ok: false, note: 'La palabra está bien, pero falta el artículo.' };
      if (parts.length === 2 && translit(parts[1]) === noun) return { ok: false, note: `Artículo incorrecto: no es «${parts[0]}».` };
    }
    if (lev(translit(it.answer), translit(given)) <= 2 && given.length > 2) return { ok: false, note: '¡Casi! Revisa la ortografía.' };
    return { ok: false };
  }

  // ---------------------------------------------------------------------------
  // DOM
  // ---------------------------------------------------------------------------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const corners = '<i class="pr-c tl"></i><i class="pr-c tr"></i><i class="pr-c bl"></i><i class="pr-c br"></i>';

  let root, frame, body, titleEl, keysEl, statsEl, portrait, pctx;
  function build() {
    root = document.createElement('div');
    root.id = 'practice';
    root.className = 'hidden';
    root.innerHTML = `
      <div class="pr-backdrop"></div>
      <div class="pr-frame">
        <section class="pr-box pr-hero">${corners}
          <div class="pr-plate">Held</div>
          <div class="pr-stage">
            <div class="pr-glow"></div>
            <canvas class="pr-portrait" width="32" height="34"></canvas>
          </div>
          <div class="pr-name">Abenteurer</div>
          <div class="pr-stats"></div>
        </section>
        <section class="pr-box pr-panel">${corners}
          <header class="pr-title"></header>
          <div class="pr-body"></div>
          <footer class="pr-keys"></footer>
        </section>
      </div>`;
    document.body.appendChild(root);
    frame = root.querySelector('.pr-frame');
    body = root.querySelector('.pr-body');
    titleEl = root.querySelector('.pr-title');
    keysEl = root.querySelector('.pr-keys');
    statsEl = root.querySelector('.pr-stats');
    portrait = root.querySelector('.pr-portrait');
    pctx = portrait.getContext('2d');

    root.addEventListener('mouseover', (e) => {
      const b = e.target.closest('.pr-btn');
      if (b && b !== lastHover) { lastHover = b; G.Sfx.hover(); }
      if (!b) lastHover = null;
    });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      G.Sfx.click();
      actions[b.dataset.act](b.dataset.arg);
    });
    addEventListener('keydown', onKey);
  }
  let lastHover = null;

  // ---------------------------------------------------------------------------
  // Estado y pantallas
  // ---------------------------------------------------------------------------
  let isOpen = false, closing = false, onCloseCb = null;
  const sel = { mode: null, topic: null };
  let quiz = null;          // ronda en curso
  let screen = null;        // función que pinta la pantalla actual
  let backFn = null;        // a dónde vuelve Esc

  function show(fn, back) {
    screen = fn;
    backFn = back || null;
    const swap = () => {
      body.classList.remove('out');
      fn();
      body.scrollTop = 0;
      // Cada elemento entra con un pequeño retraso, uno detrás de otro
      body.querySelectorAll('.pr-item').forEach((el, i) => el.style.setProperty('--i', i));
      body.classList.add('in');
      setTimeout(() => body.classList.remove('in'), 700);
      const first = body.querySelector('input, .pr-btn:not([disabled])');
      if (first && !matchMedia('(pointer: coarse)').matches) first.focus({ preventScroll: true });
      updateStats();
    };
    if (body.childElementCount) {
      body.classList.add('out');
      G.Sfx.swish();
      setTimeout(swap, 170);
    } else swap();
  }

  const btn = (act, label, sub, arg, cls = '') =>
    `<button class="pr-btn pr-item ${cls}" data-act="${act}"${arg != null ? ` data-arg="${esc(arg)}"` : ''}>` +
    `<span class="pr-btn-label">${label}</span>${sub ? `<span class="pr-btn-sub">${sub}</span>` : ''}</button>`;

  function setHeader(title, keys) {
    titleEl.innerHTML = `<span>${title}</span>`;
    keysEl.innerHTML = keys;
  }

  // --- Menú principal ---
  function screenMain() {
    setHeader('Üben', '<b>↑↓</b> elegir · <b>Enter</b> aceptar · <b>Esc</b> salir');
    body.innerHTML =
      `<p class="pr-lead pr-item">«üben» = practicar. Elige cómo quieres entrenar.</p>` +
      btn('mode', 'Artikel', 'der · die · das — elige el artículo correcto', 'artikel', 'big') +
      btn('mode', 'Schreiben', 'Escribe la palabra correctamente', 'schreiben', 'big') +
      btn('vocab', 'Wortschatz', 'Ver el vocabulario y frases de cada tema', null, 'big') +
      `<div class="pr-spacer"></div>` +
      btn('close', 'Verlassen', 'Volver al pasillo', null, 'quiet');
  }

  // --- Elegir tema ---
  function screenTopics() {
    const mode = sel.mode;
    setHeader(mode ? MODES[mode].title + ' · Thema' : 'Wortschatz · Thema', '<b>↑↓</b> elegir · <b>Enter</b> aceptar · <b>Esc</b> atrás');
    body.innerHTML =
      `<p class="pr-lead pr-item">${mode ? esc(MODES[mode].desc) + ' ' : ''}Elige el tema:</p>` +
      G.Themen.map((tp, i) => {
        const total = mode ? itemsFor(mode, tp).length : tp.nouns.length + tp.verbs.length + tp.adjs.length;
        const done = mode ? masteredCount(mode, tp) : null;
        const sub = `${esc(tp.es)}<span class="pr-meta">${tp.level} · ${total} palabras${done != null ? ` · dominadas ${done}/${total}` : ''}</span>` +
          (done != null ? `<span class="pr-bar"><span style="width:${(100 * done) / total}%"></span></span>` : '');
        return btn(mode ? 'start' : 'list', `«${esc(tp.title)}»`, sub, i, 'topic');
      }).join('') +
      `<div class="pr-spacer"></div>` +
      btn('back', 'Zurück', null, null, 'quiet');
  }

  // --- Vocabulario de un tema ---
  function screenList() {
    const tp = sel.topic;
    setHeader('Wortschatz', '<b>Esc</b> atrás · rueda / dedo para desplazarte');
    const noun = (n) => `<li><span class="art-${n.g}">${n.g}</span> ${esc(n.de)} <em>${esc(n.es)}</em>${n.ex ? `<small>${esc(n.ex)}</small>` : ''}</li>`;
    const word = (w) => `<li>${esc(w.de)} <em>${esc(w.es)}</em>${w.ex ? `<small>${esc(w.ex)}</small>` : ''}</li>`;
    body.innerHTML =
      `<div class="pr-q pr-item">«${esc(tp.title)}»<em>${esc(tp.es)}</em></div>` +
      `<div class="pr-tip pr-item">${esc(tp.tip)}</div>` +
      `<h3 class="pr-item">Redemittel · frases para responder</h3><ul class="pr-list pr-item">${tp.phrases.map(word).join('')}</ul>` +
      `<h3 class="pr-item">Nomen · sustantivos (${tp.nouns.length})</h3><ul class="pr-list cols pr-item">${tp.nouns.map(noun).join('')}</ul>` +
      `<h3 class="pr-item">Verben · verbos (${tp.verbs.length})</h3><ul class="pr-list cols pr-item">${tp.verbs.map(word).join('')}</ul>` +
      `<h3 class="pr-item">Adjektive · adjetivos (${tp.adjs.length})</h3><ul class="pr-list cols pr-item">${tp.adjs.map(word).join('')}</ul>` +
      tp.answers.map((a) => `<h3 class="pr-item">${esc(a.label)}</h3><p class="pr-answer pr-item">${esc(a.text)}</p>`).join('') +
      btn('back', 'Zurück', null, null, 'quiet');
  }

  // --- Elegir dónde practicar: batalla en el bosque o ronda tranquila ---
  // Dificultad elegida (se recuerda entre visitas)
  const DIFF_KEY = 'ws423.difficulty';
  const DIFF_TEXT = {
    facil: 'Enemigos lentos y de uno en uno · 2 oleadas · jefe con 2 palabras de vida',
    normal: 'Velocidad media · 3 oleadas · jefe con 3 palabras de vida',
    dificil: 'Enemigos rápidos y en grupo · 4 oleadas · jefe con 5 palabras de vida',
  };
  let difficulty = 'normal';
  try { difficulty = localStorage.getItem(DIFF_KEY) || 'normal'; } catch (e) { /* sin almacenamiento */ }
  if (!DIFF_TEXT[difficulty]) difficulty = 'normal';

  function screenArena() {
    const tp = sel.topic, m = MODES[sel.mode];
    const total = itemsFor(sel.mode, tp).length, done = masteredCount(sel.mode, tp);
    setHeader(m.title + ' · Arena', '<b>↑↓</b> elegir · <b>Enter</b> aceptar · <b>Esc</b> atrás');
    body.innerHTML =
      `<div class="pr-q pr-item">«${esc(tp.title)}»<em>${esc(tp.es)}</em></div>` +
      btn('words', 'Palabras y progreso',
        `Dominadas ${done}/${total} — mira cuántos aciertos seguidos te faltan en cada una` +
        `<span class="pr-bar"><span style="width:${(100 * done) / total}%"></span></span>`, null) +
      `<p class="pr-lead pr-item">Dificultad de la batalla:</p>` +
      `<div class="pr-diff pr-item">${Object.keys(DIFF_TEXT).map((d) =>
        `<button class="pr-btn diff diff-${d}${d === difficulty ? ' active' : ''}" data-act="diff" data-arg="${d}">${G.Battle.DIFFS[d].label}</button>`).join('')}</div>` +
      `<p class="pr-small pr-diff-text pr-item">${DIFF_TEXT[difficulty]}</p>` +
      btn('battle', 'Schneewald · Kampf',
        'Bosque nevado: goblins y orcos avanzan hacia ti. ' +
        (sel.mode === 'artikel' ? 'Escribe el artículo del más cercano (o pulsa 1-2-3)' : 'Escribe su palabra en alemán') +
        ' para dispararles con tu arco de luz. Tienes 100 de vida; cada golpe quita 20.', null, 'big arena') +
      btn('quiet', 'Ronda tranquila', '10 preguntas sin enemigos ni prisa', null, 'big') +
      `<div class="pr-spacer"></div>` +
      btn('back', 'Zurück', null, null, 'quiet');
  }

  // --- Palabras del tema con su progreso hacia «dominada» ---
  const MASTER = 3; // aciertos seguidos (sin pista) para dominar una palabra
  function screenWords() {
    const tp = sel.topic, mode = sel.mode, b = bucket(mode, tp);
    const items = itemsFor(mode, tp);
    const done = masteredCount(mode, tp);
    setHeader('Palabras · progreso', '<b>Esc</b> atrás · rueda / dedo para desplazarte');
    const row = (it) => {
      const p = b[it.key], box = p ? p.box : -1;
      const n = Math.max(0, Math.min(MASTER, box));
      const state = box >= MASTER ? 'done' : box < 0 ? 'new' : n > 0 ? 'going' : 'reset';
      const word = it.t === 'n' ? `<span class="art-${it.g}">${it.g}</span> ${esc(it.de)}` : esc(it.de);
      const status = state === 'done' ? 'Dominada' : state === 'new' ? 'Nueva' : `${n}/${MASTER}`;
      const pips = Array.from({ length: MASTER }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      const tally = p ? `<small>${p.ok} ✓ · ${p.fail} ✗</small>` : '';
      return `<li class="pr-w ${state}"><div class="pr-w-word">${word}<em>${esc(it.es)}</em></div>` +
        `<div class="pr-w-prog"><span class="pr-pips">${pips}</span><b>${status}</b>${tally}</div></li>`;
    };
    const group = (title, list) => (list.length ? `<h3 class="pr-item">${title} (${list.length})</h3><ul class="pr-wlist pr-item">${list.map(row).join('')}</ul>` : '');
    body.innerHTML =
      `<div class="pr-q pr-item">«${esc(tp.title)}»<em>Modo ${MODES[mode].title}</em></div>` +
      `<div class="pr-mastery pr-item"><b>${done}/${items.length}</b> dominadas<span class="pr-bar"><span style="width:${(100 * done) / items.length}%"></span></span></div>` +
      `<p class="pr-small pr-item left">Cada palabra necesita <b>${MASTER} aciertos seguidos</b> (sin pista) para quedar dominada. Un fallo la devuelve a 0. ` +
      `El progreso de Artikel y de Schreiben se cuenta por separado.</p>` +
      group('Nomen · sustantivos', items.filter((it) => it.t === 'n')) +
      group('Verben · verbos', items.filter((it) => it.t === 'v')) +
      group('Adjektive · adjetivos', items.filter((it) => it.t === 'adj')) +
      btn('back', 'Zurück', null, null, 'quiet');
  }

  // --- Lanzar la batalla: los paneles se retiran y el héroe se teletransporta ---
  let inBattle = false, m0 = 0;
  function launchBattle() {
    inBattle = true;
    G.Sfx.clank(true);
    root.classList.add('closing');
    if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
    const mode = sel.mode, topic = sel.topic;
    setTimeout(() => {
      root.classList.add('hidden');
      root.classList.remove('closing');
      cancelAnimationFrame(raf);
      G.Battle.start({
        mode, topic, difficulty,
        choose: (exclude) => chooseItem(mode, topic, exclude),
        // EXP al ganar: se cuentan las palabras dominadas por primera vez durante esta batalla
        onBegin() { m0 = stats().mastered; },
        reward: (r) => G.Hero.complete({ kind: difficulty, words: r.words, acc: r.acc, hp: r.hp, newMastered: Math.max(0, stats().mastered - m0) }),
        onWord: (it, ok, clean) => gradeWord(mode, topic, it, ok, clean),
        onExit(choice) {
          inBattle = false;
          if (choice === 'leave') {
            isOpen = false;
            G.Input.reset();
            if (onCloseCb) onCloseCb();
            return;
          }
          // Volver al menú «Üben», en la lista de temas
          root.classList.remove('hidden');
          void root.offsetWidth;
          root.classList.add('opening');
          G.Sfx.clank();
          setTimeout(() => root.classList.remove('opening'), 900);
          body.innerHTML = '';
          sel.mode = mode; sel.topic = topic;
          show(screenArena, () => show(screenTopics, () => show(screenMain)));
          lastT = performance.now();
          raf = requestAnimationFrame(drawPortrait);
        },
      });
    }, 420);
  }

  // ---------------------------------------------------------------------------
  // Rondas de preguntas
  // ---------------------------------------------------------------------------
  function newRound() {
    quiz = { n: 0, correct: 0, streak: 0, best: 0, recent: [], item: null, phase: 'ask', hint: 0, timer: 0, m0: stats().mastered, reward: null };
    nextItem();
  }

  // Elige una palabra al azar, dando más peso a las nuevas y a las falladas (repaso espaciado)
  function chooseItem(mode, topic, exclude) {
    const b = bucket(mode, topic);
    const all = itemsFor(mode, topic);
    let pool = all.filter((it) => !exclude.includes(it.key));
    if (!pool.length) pool = all;
    const weights = pool.map((it) => { const x = boxOf(b, it); return x < 0 ? 16 : Math.pow(6 - Math.min(x, 5), 2); });
    let r = Math.random() * weights.reduce((a, c) => a + c, 0);
    for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  const choose = () => chooseItem(sel.mode, sel.topic, quiz.recent);

  // Guarda el resultado de una palabra (usado también por la batalla)
  function gradeWord(mode, topic, it, ok, clean) {
    const b = bucket(mode, topic);
    const p = b[it.key] || (b[it.key] = { box: 0, ok: 0, fail: 0 });
    if (ok) { if (clean) p.box = Math.min(5, p.box + 1); p.ok++; }
    else { p.box = 0; p.fail++; }
    save();
  }

  function nextItem() {
    clearTimeout(quiz.timer);
    if (quiz.n >= ROUND) { G.Sfx.round(); show(screenSummary, () => show(screenTopics, () => show(screenMain))); return; }
    quiz.item = choose();
    quiz.recent.push(quiz.item.key);
    if (quiz.recent.length > 6) quiz.recent.shift();
    quiz.phase = 'ask';
    quiz.hint = 0;
    quiz.result = null;
    show(screenQuiz, () => show(screenTopics, () => show(screenMain)));
  }

  function grade(ok, usedHint) {
    const b = bucket(sel.mode, sel.topic), it = quiz.item;
    const p = b[it.key] || (b[it.key] = { box: 0, ok: 0, fail: 0 });
    if (ok) {
      if (!usedHint) p.box = Math.min(5, p.box + 1);
      p.ok++; quiz.correct++; quiz.streak++; quiz.best = Math.max(quiz.best, quiz.streak);
      G.Sfx.ok(); react('cheer');
    } else {
      p.box = 0; p.fail++; quiz.streak = 0;
      G.Sfx.bad(); react('hurt');
    }
    save();
    quiz.n++;
    quiz.phase = 'result';
    updateStats();
  }

  function progressGems() {
    let s = '';
    for (let i = 0; i < ROUND; i++) s += `<i class="${i < quiz.n ? 'done' : i === quiz.n ? 'now' : ''}"></i>`;
    return `<div class="pr-gems pr-item">${s}<span>${Math.min(quiz.n + 1, ROUND)}/${ROUND}</span></div>`;
  }

  function screenQuiz() {
    const it = quiz.item;
    if (sel.mode === 'artikel') {
      setHeader('Artikel', '<b>1</b> der · <b>2</b> die · <b>3</b> das · <b>Esc</b> salir de la ronda');
      body.innerHTML = progressGems() +
        `<div class="pr-card pr-item"><div class="pr-word">${esc(it.de)}</div><div class="pr-es">${esc(it.es)}</div></div>` +
        `<div class="pr-arts pr-item">${ARTS.map((a, i) => `<button class="pr-btn pr-art art-${a}" data-act="art" data-arg="${a}"><kbd>${i + 1}</kbd>${a}</button>`).join('')}</div>` +
        `<div class="pr-feedback pr-item"></div>`;
    } else {
      setHeader('Schreiben', '<b>Enter</b> comprobar / siguiente · <b>Esc</b> salir de la ronda');
      body.innerHTML = progressGems() +
        `<div class="pr-card pr-item"><div class="pr-es big">${esc(it.es)}</div><div class="pr-type">${TYPE_ES[it.t]}</div></div>` +
        `<div class="pr-write pr-item">` +
        `<input class="pr-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${it.t === 'n' ? 'der / die / das + palabra' : 'escribe en alemán'}" />` +
        `<div class="pr-umlauts">${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map((c) => `<button class="pr-key" data-act="char" data-arg="${c}">${c}</button>`).join('')}</div>` +
        `<div class="pr-row"><button class="pr-btn" data-act="hint">Pista</button><button class="pr-btn primary" data-act="submit">Prüfen</button></div>` +
        `</div><div class="pr-hintline pr-item"></div><div class="pr-feedback pr-item"></div>`;
      const input = body.querySelector('.pr-input');
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); quiz.phase === 'ask' ? actions.submit() : actions.next(); }
      });
    }
  }

  function feedback(ok, extra) {
    const it = quiz.item, fb = body.querySelector('.pr-feedback');
    const shown = it.t === 'n' ? `<span class="art-${it.g}">${it.g}</span> ${esc(it.de)}` : esc(it.de);
    fb.className = 'pr-feedback show ' + (ok ? 'ok' : 'bad');
    fb.innerHTML =
      `<div class="pr-verdict">${ok ? 'Richtig!' : 'Falsch'}</div>` +
      `<div class="pr-solution">${shown} <em>${esc(it.es)}</em></div>` +
      (extra ? `<div class="pr-note">${esc(extra)}</div>` : '') +
      (it.hint ? `<div class="pr-rule">${esc(it.hint)}</div>` : '') +
      (it.ex ? `<div class="pr-ex">«${esc(it.ex)}»</div>` : '') +
      `<button class="pr-btn primary pr-next" data-act="next">Weiter <kbd>Enter</kbd></button>`;
    if (!matchMedia('(pointer: coarse)').matches && sel.mode === 'artikel') fb.querySelector('.pr-next').focus({ preventScroll: true });
  }

  function screenSummary() {
    const total = itemsFor(sel.mode, sel.topic).length;
    const perfect = quiz.correct === ROUND;
    // EXP al completar la ronda (una sola vez por ronda)
    if (!quiz.reward) quiz.reward = G.Hero.complete({ kind: 'ruhig', correct: quiz.correct, total: ROUND, newMastered: Math.max(0, stats().mastered - quiz.m0) });
    setHeader('Ronda terminada', '<b>↑↓</b> elegir · <b>Enter</b> aceptar');
    body.innerHTML =
      `<div class="pr-score pr-item"><b>${quiz.correct}</b><span>/ ${ROUND}</span></div>` +
      `<div class="pr-lead pr-item center">${perfect ? '¡Ronda perfecta! Wunderbar.' : quiz.correct >= 7 ? 'Sehr gut! Las que fallaste volverán pronto.' : 'Weiter üben! Las que fallaste volverán antes.'}</div>` +
      `<div class="pr-summary pr-item"><div>Mejor racha<b>${quiz.best}</b></div><div>Dominadas<b>${masteredCount(sel.mode, sel.topic)}/${total}</b></div></div>` +
      `<div class="pr-item">${G.Hero.rewardHTML(quiz.reward)}</div>` +
      `<p class="pr-small pr-item">Una palabra cuenta como dominada tras acertarla 3 veces seguidas (sin pista).</p>` +
      btn('again', 'Otra ronda', null, null, 'big') +
      btn('back', 'Cambiar tema', null, null) +
      btn('home', 'Menú principal', null, null, 'quiet');
    react(perfect ? 'cheer' : null);
  }

  // ---------------------------------------------------------------------------
  // Acciones de los botones
  // ---------------------------------------------------------------------------
  const actions = {
    mode(m) { sel.mode = m; show(screenTopics, () => show(screenMain)); },
    vocab() { sel.mode = null; show(screenTopics, () => show(screenMain)); },
    list(i) { sel.topic = G.Themen[+i]; show(screenList, () => show(screenTopics, () => show(screenMain))); },
    start(i) { sel.topic = G.Themen[+i]; show(screenArena, () => show(screenTopics, () => show(screenMain))); },
    quiet() { newRound(); },
    words() { show(screenWords, () => show(screenArena, () => show(screenTopics, () => show(screenMain)))); },
    diff(d) {
      difficulty = d;
      try { localStorage.setItem(DIFF_KEY, d); } catch (e) { /* sin almacenamiento */ }
      body.querySelectorAll('.pr-btn.diff').forEach((b) => b.classList.toggle('active', b.dataset.arg === d));
      body.querySelector('.pr-diff-text').textContent = DIFF_TEXT[d];
    },
    battle() { launchBattle(); },
    again() { newRound(); },
    home() { sel.mode = null; show(screenMain); },
    back() { if (backFn) backFn(); else show(sel.mode ? screenTopics : screenMain, () => show(screenMain)); },
    close() { close(); },
    art(a) {
      if (quiz.phase !== 'ask') return;
      const ok = a === quiz.item.g;
      grade(ok, false);
      body.querySelectorAll('.pr-art').forEach((b) => {
        b.disabled = true;
        if (b.dataset.arg === quiz.item.g) b.classList.add('right');
        else if (b.dataset.arg === a) b.classList.add('wrong');
      });
      feedback(ok);
      if (ok) quiz.timer = setTimeout(() => { if (quiz.phase === 'result' && screen === screenQuiz) actions.next(); }, 1600);
    },
    char(c) {
      const input = body.querySelector('.pr-input');
      if (!input || quiz.phase !== 'ask') return;
      const s = input.selectionStart, e = input.selectionEnd;
      input.value = input.value.slice(0, s) + c + input.value.slice(e);
      input.focus();
      input.setSelectionRange(s + 1, s + 1);
    },
    hint() {
      if (quiz.phase !== 'ask') return;
      const ans = quiz.item.answer;
      quiz.hint = Math.min(ans.length, quiz.hint + Math.max(1, Math.ceil(ans.length / 5)));
      const shown = [...ans].map((ch, i) => (i < quiz.hint || ch === ' ' ? ch : '_')).join('');
      const line = body.querySelector('.pr-hintline');
      line.textContent = shown;
      line.classList.add('show');
      body.querySelector('.pr-input').focus();
    },
    submit() {
      if (quiz.phase !== 'ask') return;
      const input = body.querySelector('.pr-input');
      if (!input.value.trim()) { input.focus(); return; }
      const res = check(quiz.item, input.value);
      const usedHint = quiz.hint > 0;
      grade(res.ok, usedHint);
      input.readOnly = true;
      input.classList.add(res.ok ? 'ok' : 'bad');
      body.querySelectorAll('.pr-write .pr-btn, .pr-key').forEach((b) => (b.disabled = true));
      let note = res.note || '';
      if (res.ok && usedHint) note = (note ? note + ' ' : '') + 'Con pista no cuenta para dominarla.';
      feedback(res.ok, note);
      input.focus();
    },
    next() { if (quiz && quiz.phase === 'result') nextItem(); },
  };

  // ---------------------------------------------------------------------------
  // Teclado
  // ---------------------------------------------------------------------------
  function onKey(e) {
    if (!isOpen || closing || inBattle) return;
    const k = e.key;
    const tgt = e.target instanceof Element ? e.target : document.body;
    const inInput = tgt.tagName === 'INPUT';
    if (k === 'Escape') {
      e.preventDefault();
      G.Sfx.click();
      if (backFn) backFn(); else close();
      return;
    }
    if (screen === screenQuiz && sel.mode === 'artikel' && quiz.phase === 'ask' && ['1', '2', '3'].includes(k)) {
      e.preventDefault();
      G.Sfx.click();
      actions.art(ARTS[+k - 1]);
      return;
    }
    if (screen === screenQuiz && quiz.phase === 'result' && (k === 'Enter' || k === ' ') && !tgt.closest('.pr-btn')) {
      e.preventDefault();
      actions.next();
      return;
    }
    if (!inInput && (k === 'ArrowDown' || k === 'ArrowUp' || k === 'ArrowLeft' || k === 'ArrowRight')) {
      e.preventDefault();
      const list = [...body.querySelectorAll('.pr-btn:not([disabled])')];
      if (!list.length) return;
      const i = list.indexOf(document.activeElement);
      const d = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1;
      const n = i < 0 ? 0 : (i + d + list.length) % list.length;
      list[n].focus();
      G.Sfx.hover();
    }
  }

  // ---------------------------------------------------------------------------
  // Retrato del personaje: gira despacio, como en una pantalla de selección de héroe
  // ---------------------------------------------------------------------------
  const DIRS = ['down', 'left', 'up', 'right'];
  let anim = { t: 0, react: null, rt: 0 }, raf = 0, lastT = 0;
  function react(kind) {
    anim.react = kind;
    anim.rt = 0;
    portrait.classList.remove('cheer', 'hurt');
    if (kind) { void portrait.offsetWidth; portrait.classList.add(kind); } // reinicia la animación CSS
  }

  function drawPortrait(now) {
    raf = requestAnimationFrame(drawPortrait);
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000 || 0));
    lastT = now;
    anim.t += dt;
    anim.rt += dt;
    const g = pctx;
    g.clearRect(0, 0, portrait.width, portrait.height);
    // Pedestal de piedra
    G.px.ell(g, 16, 29, 11, 3, '#1a0f0a');
    G.px.ell(g, 16, 28, 10, 2, '#5b554f');
    G.px.ell(g, 16, 27, 9, 1, '#77706a');
    let dir, moving, oy = 0;
    if (anim.react === 'cheer' && anim.rt < 0.9) {
      dir = 'down'; moving = true;
      oy = -Math.round(Math.abs(Math.sin(anim.rt * 10)) * 3);
    } else if (anim.react === 'hurt' && anim.rt < 0.6) {
      dir = 'down'; moving = false;
    } else {
      dir = DIRS[Math.floor(anim.t / 2.4) % 4];
      moving = anim.t % 2.4 > 1.8; // da unos pasos al girar
    }
    G.drawCharacter(g, 16, 27 + oy, dir, anim.t * 7, moving, G.palettes.player);
  }

  function updateStats() {
    if (!statsEl) return;
    const rows = [];
    if (sel.mode && sel.topic) {
      const total = itemsFor(sel.mode, sel.topic).length;
      rows.push(['Modo', MODES[sel.mode].title], ['Tema', sel.topic.short], ['Dominadas', `${masteredCount(sel.mode, sel.topic)}/${total}`]);
      if (quiz && screen !== screenSummary) rows.push(['Aciertos', `${quiz.correct}/${quiz.n}`], ['Racha', quiz.streak]);
    } else {
      for (const m of Object.keys(MODES)) {
        const done = G.Themen.reduce((a, tp) => a + masteredCount(m, tp), 0);
        const total = G.Themen.reduce((a, tp) => a + itemsFor(m, tp).length, 0);
        rows.push([MODES[m].title, `${done}/${total}`]);
      }
      rows.push(['Temas', G.Themen.length]);
    }
    statsEl.innerHTML = rows.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('');
  }

  // ---------------------------------------------------------------------------
  // Abrir / cerrar
  // ---------------------------------------------------------------------------
  function open(onClose) {
    if (isOpen) return;
    if (!root) build();
    root.querySelector('.pr-name').textContent = G.Account ? G.Account.nickname : 'Abenteurer';
    isOpen = true;
    closing = false;
    onCloseCb = onClose || null;
    G.Input.reset();
    sel.mode = null; sel.topic = null; quiz = null;
    body.innerHTML = '';
    root.classList.remove('hidden', 'closing');
    void root.offsetWidth;
    root.classList.add('opening');
    G.Sfx.clank();
    setTimeout(() => root.classList.remove('opening'), 900);
    show(screenMain);
    lastT = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(drawPortrait);
  }

  function close() {
    if (!isOpen || closing) return;
    closing = true;
    if (quiz) clearTimeout(quiz.timer);
    G.Sfx.clank(true);
    root.classList.add('closing');
    if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
    setTimeout(() => {
      root.classList.add('hidden');
      root.classList.remove('closing');
      cancelAnimationFrame(raf);
      isOpen = false;
      closing = false;
      G.Input.reset();
      if (onCloseCb) onCloseCb();
    }, 420);
  }

  // Resumen para la tabla de clasificación: palabras dominadas por modo y en total
  function stats() {
    const modes = {};
    let mastered = 0, total = 0;
    for (const m of Object.keys(MODES)) {
      const done = G.Themen.reduce((a, tp) => a + masteredCount(m, tp), 0);
      const all = G.Themen.reduce((a, tp) => a + itemsFor(m, tp).length, 0);
      modes[m] = { title: MODES[m].title, done, all };
      mastered += done; total += all;
    }
    return { mastered, total, modes };
  }

  G.Practice = { open, close, isOpen: () => isOpen, check, stats };
})();
