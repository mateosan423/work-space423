// «Schreibstube» de la mazmorra: el jugador elige un tema, escribe un texto en alemán y el demonio lo califica.
// Con cuenta, la corrección la hace Claude a través de /api/grade; como invitado (o si falla), una evaluación
// básica sin IA. Los textos quedan guardados para volver a ver su corrección más tarde.
(function () {
  const SAVE_KEY = 'ws423.schreiben';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const corners = '<i class="pr-c tl"></i><i class="pr-c tr"></i><i class="pr-c bl"></i><i class="pr-c br"></i>';
  const CRIT = [
    ['aufgabe', 'Aufgabe', 'Responde a la tarea'],
    ['aufbau', 'Aufbau', 'Estructura y conectores'],
    ['wortschatz', 'Wortschatz', 'Vocabulario'],
    ['grammatik', 'Grammatik', 'Gramática y ortografía'],
  ];

  // ---------------------------------------------------------------------------
  // Guardado: borradores por tema y dificultad, e historial de textos calificados
  // ---------------------------------------------------------------------------
  function load() {
    try { return Object.assign({ drafts: {}, history: [], seen: [] }, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); } catch (e) { return { drafts: {}, history: [], seen: [] }; }
  }
  const data = load();
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* sin almacenamiento */ } }

  const topicById = (id) => G.SchreibThemen.find((t) => t.id === id);
  const countWords = (s) => (s.match(/[A-Za-zÄÖÜäöüß]+(?:[-'][A-Za-zÄÖÜäöüß]+)*/g) || []).length;
  const textHash = (s) => { let h = 0; const n = s.toLowerCase().replace(/\s+/g, ' ').trim(); for (let i = 0; i < n.length; i++) h = (Math.imul(h, 31) + n.charCodeAt(i)) | 0; return String(h); };
  const best = (id) => data.history.filter((h) => h.topic === id).reduce((a, h) => Math.max(a, h.result.score), -1);

  // ---------------------------------------------------------------------------
  // Evaluación básica sin IA (invitados o sin conexión)
  // ---------------------------------------------------------------------------
  const CONNECT = ['und', 'aber', 'oder', 'denn', 'weil', 'dass', 'wenn', 'deshalb', 'deswegen', 'trotzdem', 'obwohl', 'dann', 'danach', 'zuerst', 'außerdem', 'also', 'sondern', 'als', 'damit', 'zum beispiel', 'meiner meinung nach', 'einerseits', 'andererseits'];
  const GERMAN = ['ich', 'und', 'der', 'die', 'das', 'ist', 'nicht', 'ein', 'eine', 'zu', 'mit', 'in', 'es', 'auch', 'sehr', 'mein', 'meine', 'habe', 'bin', 'gern', 'wir', 'sie', 'du', 'auf', 'für', 'mir', 'mich', 'aber', 'weil', 'dass'];
  const NOUNS = ['Stadt', 'Dorf', 'Freund', 'Freundin', 'Freunde', 'Hobby', 'Hobbys', 'Urlaub', 'Wetter', 'Winter', 'Sommer', 'Schnee', 'Essen', 'Arbeit', 'Familie', 'Zeit', 'Jahr', 'Jahre', 'Tag', 'Woche', 'Wochenende', 'Handy', 'Internet', 'Deutsch', 'Sprache', 'Musik', 'Buch', 'Bücher', 'Film', 'Filme', 'Sport', 'Haus', 'Wohnung', 'Schule', 'Universität', 'Studium', 'Beruf', 'Geburtstag', 'Party', 'Feier', 'Tür', 'Tor', 'Dämon', 'Angst', 'Feuer', 'Mutter', 'Vater', 'Bruder', 'Schwester', 'Kinder', 'Kind', 'Land', 'Leben', 'Meinung', 'Morgen', 'Abend', 'Frühstück', 'Kaffee', 'Tee', 'Wasser', 'Brot', 'Strand', 'Meer', 'Berge', 'Hotel', 'Reise', 'Zug', 'Auto', 'Kollegen', 'Kollege', 'Kollegin', 'Chef', 'Firma', 'Lehrer', 'Lehrerin', 'Kurs', 'Ziel', 'Wörter', 'Grammatik', 'Mazmorra', 'Kerker', 'Licht', 'Dunkelheit', 'Stimme', 'Grüße', 'Uhr', 'Samstag', 'Sonntag', 'Montag', 'Freitag', 'Mantel', 'Mütze', 'Schal', 'Jacke', 'Handschuhe', 'Weihnachten', 'Eis', 'Kälte', 'Sonne'];
  let nounMap = null;
  function nouns() {
    if (nounMap) return nounMap;
    nounMap = new Map();
    const add = (w) => { if (w && w.length > 2) nounMap.set(w.toLowerCase(), w); };
    NOUNS.forEach(add);
    (G.Themen || []).forEach((tp) => tp.nouns.forEach((n) => add(n.de)));
    return nounMap;
  }
  const UMLAUT = [['ae', 'ä'], ['oe', 'ö'], ['ue', 'ü']];

  function localGrade(text, topic, stufe) {
    const words = text.match(/[A-Za-zÄÖÜäöüß]+/g) || [];
    const n = words.length, low = words.map((w) => w.toLowerCase());
    const min = G.SchreibStufen[stufe].min;
    const fehler = [];
    let corrected = text;

    const germanHits = low.filter((w) => GERMAN.includes(w)).length;
    const german = n ? germanHits / n : 0;

    // Aufgabe: extensión y palabras del tema
    const topicWords = new Set((topic.points.join(' ') + ' ' + topic.words.join(' ') + ' ' + topic.task).toLowerCase().match(/[a-zäöüß]{5,}/g) || []);
    const hits = new Set(low.filter((w) => topicWords.has(w))).size;
    let aufgabe = Math.round(25 * Math.min(1, n / min) * (0.6 + 0.4 * Math.min(1, hits / 3)));

    // Aufbau: frases y conectores
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().split(/\s+/).length >= 2);
    const lowText = ' ' + text.toLowerCase().replace(/[^a-zäöüß ]/g, ' ') + ' ';
    const conns = CONNECT.filter((c) => lowText.includes(' ' + c + ' '));
    let aufbau = Math.min(25, 7 + conns.length * 3 + (sentences.length >= 3 ? 3 : 0) + (sentences.length >= 6 ? 2 : 0));

    // Wortschatz: variedad
    const ttr = n ? new Set(low).size / n : 0;
    let wortschatz = Math.round(Math.max(5, Math.min(25, 25 * Math.min(1, (ttr - 0.3) / 0.4) * Math.min(1, n / (min * 0.8)))));

    // Grammatik / Rechtschreibung: mayúsculas de sustantivos, inicio de frase, umlauts, puntuación
    const map = nouns();
    const seenFix = new Set();
    for (const w of words) {
      const key = w.toLowerCase();
      if (map.has(key) && w[0] !== w[0].toUpperCase() && !seenFix.has(key)) {
        seenFix.add(key);
        fehler.push({ original: w, korrektur: map.get(key), erklaerung: 'En alemán todos los sustantivos se escriben con mayúscula.', typ: 'Rechtschreibung' });
        corrected = corrected.replace(new RegExp(`\\b${w}\\b`, 'g'), map.get(key));
      }
      for (const [a, b] of UMLAUT) {
        if (key.includes(a)) {
          const cand = key.replace(a, b);
          if (map.has(cand) && !seenFix.has(cand)) {
            seenFix.add(cand);
            fehler.push({ original: w, korrektur: map.get(cand), erklaerung: `Usa la letra «${b}» en lugar de «${a}».`, typ: 'Rechtschreibung' });
          }
        }
      }
    }
    text.split(/(?<=[.!?])\s+/).forEach((s) => {
      const tt = s.trim();
      if (tt && /^[a-zäöü]/.test(tt) && fehler.length < 12) {
        const first = tt.split(/\s+/)[0];
        fehler.push({ original: first, korrektur: first[0].toUpperCase() + first.slice(1), erklaerung: 'La frase empieza con mayúscula.', typ: 'Rechtschreibung' });
      }
    });
    if (text.trim() && !/[.!?]\s*$/.test(text.trim())) fehler.push({ original: text.trim().split(/\s+/).slice(-2).join(' '), korrektur: text.trim().split(/\s+/).slice(-2).join(' ') + '.', erklaerung: 'Termina el texto con un punto.', typ: 'Zeichensetzung' });
    let grammatik = Math.max(5, 22 - fehler.length * 2);

    if (german < 0.12) { aufgabe = Math.min(aufgabe, 3); aufbau = Math.min(aufbau, 3); wortschatz = Math.min(wortschatz, 3); grammatik = Math.min(grammatik, 3); }
    const k = { aufgabe, aufbau, wortschatz, grammatik };
    const score = aufgabe + aufbau + wortschatz + grammatik;
    const tipps = [];
    if (n < min) tipps.push(`Escribe al menos ${min} palabras: te faltan ${min - n}.`);
    if (conns.length < 3) tipps.push('Une tus frases con conectores: weil, dass, deshalb, aber, dann…');
    if (hits < 3) tipps.push('Usa palabras del tema y trata todos los puntos de la tarea.');
    if (ttr < 0.5) tipps.push('Varía el vocabulario: intenta no repetir las mismas palabras.');
    if (!tipps.length) tipps.push('¡Buen trabajo! Para la nota máxima, prueba frases subordinadas (weil / dass + verbo al final).');
    const com = (v, good, mid, bad) => (v >= 19 ? good : v >= 12 ? mid : bad);
    return {
      by: 'local', score, note: band(score),
      kriterien: {
        aufgabe: { punkte: aufgabe, kommentar: com(aufgabe, 'Respondes bien a la tarea.', 'Tratas el tema, pero falta extensión o algún punto.', 'El texto es muy corto o no trata el tema.') },
        aufbau: { punkte: aufbau, kommentar: `${sentences.length} frases · conectores: ${conns.length ? conns.join(', ') : 'ninguno'}.` },
        wortschatz: { punkte: wortschatz, kommentar: com(wortschatz, 'Vocabulario variado.', 'Vocabulario correcto, algo repetitivo.', 'Vocabulario muy limitado.') },
        grammatik: { punkte: grammatik, kommentar: 'Solo se revisan mayúsculas, umlauts y puntuación: la gramática completa la corrige la IA.' },
      },
      fehler: fehler.slice(0, 12),
      korrigiert: corrected,
      zusammenfassung: 'Evaluación básica sin IA: cuenta palabras, conectores, vocabulario del tema y errores de ortografía sencillos.',
      tipps,
      niveau: '',
    };
  }
  function band(score) {
    if (score >= 92) return 'Sehr gut (1)';
    if (score >= 81) return 'Gut (2)';
    if (score >= 67) return 'Befriedigend (3)';
    if (score >= 50) return 'Ausreichend (4)';
    if (score >= 30) return 'Mangelhaft (5)';
    return 'Ungenügend (6)';
  }

  // Corrección con IA (solo con cuenta). Devuelve null si no se puede (y se usa la evaluación básica).
  async function aiGrade(text, topic, stufe) {
    if (!G.Account || !G.Account.online || !G.Account.token) return { fail: 'guest' };
    const token = await G.Account.token();
    if (!token) return { fail: 'guest' };
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 70000);
      const r = await fetch('/api/grade', {
        method: 'POST',
        signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text, task: topic.task, points: topic.points, level: topic.level, minWords: G.SchreibStufen[stufe].min }),
      });
      clearTimeout(timer);
      if (!r.ok) return { fail: r.status === 503 ? 'no-ai' : 'error' };
      const out = await r.json();
      return out && out.kriterien ? out : { fail: 'error' };
    } catch (e) {
      return { fail: 'error' };
    }
  }

  // ---------------------------------------------------------------------------
  // DOM
  // ---------------------------------------------------------------------------
  let root, body, titleEl, keysEl, statsEl, portrait, pctx;
  function build() {
    root = document.createElement('div');
    root.id = 'schreiben';
    root.className = 'hidden';
    root.innerHTML = `
      <div class="pr-backdrop"></div>
      <div class="pr-frame">
        <section class="pr-box pr-hero">${corners}
          <div class="pr-plate">Der Prüfer</div>
          <div class="pr-stage sc-stage">
            <div class="pr-glow sc-glow"></div>
            <canvas class="sc-portrait" width="48" height="38"></canvas>
          </div>
          <div class="pr-name sc-say">«Schreib… wenn du dich traust.»</div>
          <div class="pr-stats"></div>
        </section>
        <section class="pr-box pr-panel">${corners}
          <header class="pr-title"></header>
          <div class="pr-body"></div>
          <footer class="pr-keys"></footer>
        </section>
      </div>`;
    document.body.appendChild(root);
    body = root.querySelector('.pr-body');
    titleEl = root.querySelector('.pr-title');
    keysEl = root.querySelector('.pr-keys');
    statsEl = root.querySelector('.pr-stats');
    portrait = root.querySelector('.sc-portrait');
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
      actions[b.dataset.act](b.dataset.arg, b);
    });
    root.addEventListener('input', (e) => { if (e.target.classList.contains('sc-text')) onType(); });
    addEventListener('keydown', onKey);
  }
  let lastHover = null;

  let isOpen = false, closing = false, onCloseCb = null;
  let screen = null, backFn = null;
  const sel = { topic: null, stufe: 'normal', entry: null, grading: false };
  const anim = { t: 0, flare: 0 };
  let raf = 0, lastT = 0;

  function show(fn, back) {
    screen = fn;
    backFn = back || null;
    const swap = () => {
      body.classList.remove('out');
      fn();
      body.scrollTop = 0;
      body.querySelectorAll('.pr-item').forEach((el, i) => el.style.setProperty('--i', Math.min(i, 12)));
      body.classList.add('in');
      setTimeout(() => body.classList.remove('in'), 700);
      const first = body.querySelector('textarea, .pr-btn:not([disabled])');
      if (first && !matchMedia('(pointer: coarse)').matches) first.focus({ preventScroll: true });
      updateStats();
    };
    if (body.childElementCount) { body.classList.add('out'); G.Sfx.swish(); setTimeout(swap, 170); } else swap();
  }
  const btn = (act, label, sub, arg, cls = '') =>
    `<button class="pr-btn pr-item ${cls}" data-act="${act}"${arg != null ? ` data-arg="${esc(arg)}"` : ''}>` +
    `<span class="pr-btn-label">${label}</span>${sub ? `<span class="pr-btn-sub">${sub}</span>` : ''}</button>`;
  function setHeader(title, keys) { titleEl.innerHTML = `<span>${title}</span>`; keysEl.innerHTML = keys; }
  const say = (s) => { root.querySelector('.sc-say').textContent = s; };

  // --- Menú principal ---
  function screenMain() {
    setHeader('Schreibstube', '<b>Enter</b> aceptar · <b>Esc</b> salir');
    say('«Schreib… wenn du dich traust.»');
    const ai = G.Account && G.Account.online;
    body.innerHTML =
      `<p class="pr-lead pr-item">«schreiben» = escribir. Elige un tema, escribe un texto en alemán y el demonio lo calificará sobre 100.</p>` +
      btn('topics', 'Escribir un texto', 'Elige el tema y la dificultad', null, 'big') +
      btn('history', `Mis textos (${data.history.length})`, 'Vuelve a ver la corrección de tus textos', null, 'big') +
      `<div class="pr-spacer"></div>` +
      `<p class="pr-small pr-item">${ai ? 'Corrección con IA: errores, explicaciones y texto corregido.' : 'Como invitado la corrección es básica (sin IA). Entra con tu cuenta para que el demonio corrija con IA.'}<br>La EXP solo se gana al entregar un texto que llegue al mínimo de palabras.</p>`;
  }

  // --- Temas ---
  function screenTopics() {
    setHeader('Elige el tema', '<b>Esc</b> volver');
    say('«Worüber willst du schreiben?»');
    body.innerHTML = G.SchreibThemen.map((tp) => {
      const b = best(tp.id);
      const draft = Object.keys(data.drafts).some((k) => k.startsWith(tp.id + '|') && data.drafts[k].trim());
      const meta = `${tp.level}${b >= 0 ? ` · mejor nota ${b}/100` : ''}${draft ? ' · borrador guardado' : ''}`;
      return btn('topic', `<span class="sc-icon">${tp.icon}</span> ${esc(tp.short)}`, `${esc(tp.task)}<span class="pr-meta">${meta}</span>`, tp.id, 'topic');
    }).join('');
  }

  // --- Tarea y dificultad ---
  function screenTopic() {
    const tp = sel.topic;
    setHeader(esc(tp.short), '<b>Esc</b> volver');
    say('«Zeig mir, was du kannst.»');
    body.innerHTML =
      `<div class="pr-card pr-item sc-task"><div class="sc-de">${esc(tp.task)}</div><div class="pr-es">${esc(tp.es)}</div>` +
      `<ul class="sc-points">${tp.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` +
      `<div class="sc-chips">${tp.words.map((w) => `<span>${esc(w)}</span>`).join('')}</div></div>` +
      `<p class="pr-lead pr-item">Dificultad (más palabras, más EXP):</p>` +
      `<div class="sc-stufen pr-item">${Object.entries(G.SchreibStufen).map(([id, s]) => {
        const d = data.drafts[tp.id + '|' + id];
        return `<button class="pr-btn sc-stufe" data-act="start" data-arg="${id}"><span class="pr-btn-label">${s.label}</span><span class="pr-btn-sub">${s.desc}${d && d.trim() ? ' · borrador' : ''}</span></button>`;
      }).join('')}</div>`;
  }

  // --- Escribir ---
  let lastSave = 0;
  function screenWrite() {
    const tp = sel.topic, st = G.SchreibStufen[sel.stufe];
    setHeader(`${esc(tp.short)} · ${st.label}`, '<b>Esc</b> guardar borrador y volver');
    say('«Ich warte…»');
    const draft = data.drafts[tp.id + '|' + sel.stufe] || '';
    body.innerHTML =
      `<div class="sc-brief pr-item"><b>${esc(tp.task)}</b><span>${tp.points.map(esc).join(' · ')}</span></div>` +
      `<textarea class="sc-text pr-item" spellcheck="false" autocapitalize="sentences" placeholder="Schreib hier deinen Text…">${esc(draft)}</textarea>` +
      `<div class="sc-tools pr-item"><div class="pr-umlauts">${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map((c) => `<button class="pr-key" data-act="char" data-arg="${c}">${c}</button>`).join('')}</div>` +
      `<div class="sc-count"><span class="sc-count-n"></span><span class="pr-bar"><span></span></span></div></div>` +
      `<div class="sc-chips pr-item">${tp.words.map((w) => `<button class="sc-chip" data-act="phrase" data-arg="${esc(w)}">${esc(w)}</button>`).join('')}</div>` +
      `<div class="pr-row pr-item sc-actions">${btn('saveExit', 'Guardar', 'borrador', null, 'quiet')}${btn('submit', 'Entregar y calificar', '', null, 'primary sc-submit')}</div>`;
    onType();
    const ta = body.querySelector('.sc-text');
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }
  function onType() {
    const ta = body.querySelector('.sc-text');
    if (!ta) return;
    const n = countWords(ta.value), min = G.SchreibStufen[sel.stufe].min;
    body.querySelector('.sc-count-n').innerHTML = `<b>${n}</b> / ${min} palabras`;
    body.querySelector('.sc-count .pr-bar span').style.width = Math.min(100, (n / min) * 100) + '%';
    body.querySelector('.sc-count').classList.toggle('ok', n >= min);
    const sub = body.querySelector('.sc-submit .pr-btn-label');
    const sb = body.querySelector('.sc-submit');
    sb.disabled = n < 5;
    sub.textContent = n >= min ? 'Entregar y calificar' : `Entregar (faltan ${min - n} palabras: sin EXP)`;
    if (performance.now() - lastSave > 800) saveDraft();
  }
  function saveDraft() {
    const ta = body && body.querySelector('.sc-text');
    if (!ta || !sel.topic) return;
    lastSave = performance.now();
    data.drafts[sel.topic.id + '|' + sel.stufe] = ta.value;
    save();
  }
  function insert(s) {
    const ta = body.querySelector('.sc-text');
    if (!ta) return;
    const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value;
    const pre = /\.\.\.|…/.test(s) ? s.replace(/\s*(\.\.\.|…)\s*/g, ' ').trim() + ' ' : s;
    const space = a > 0 && !/\s$/.test(v.slice(0, a)) && pre.length > 1 ? ' ' : '';
    ta.value = v.slice(0, a) + space + pre + v.slice(b);
    ta.focus();
    ta.setSelectionRange(a + space.length + pre.length, a + space.length + pre.length);
    onType();
  }

  // --- Calificando ---
  function screenGrading() {
    setHeader('Der Prüfer liest…', '');
    say('«Hmm… interessant…»');
    body.innerHTML =
      `<div class="sc-grading pr-item"><div class="sc-runes">${'ᚱᚢᚾᛖ'.split('').map((c) => `<i>${c}</i>`).join('')}</div>` +
      `<p class="pr-lead center">El demonio está leyendo tu texto…</p><p class="pr-small">Esto puede tardar unos segundos.</p></div>`;
  }
  async function submit() {
    const ta = body.querySelector('.sc-text');
    if (!ta || sel.grading) return;
    const text = ta.value.trim();
    const words = countWords(text);
    if (words < 5) return;
    saveDraft();
    sel.grading = true;
    anim.flare = 1;
    const tp = sel.topic, stufe = sel.stufe;
    show(screenGrading);
    const t0 = performance.now();
    let result = await aiGrade(text, tp, stufe);
    let note = '';
    if (result.fail) {
      note = result.fail === 'guest' ? '' : 'No se pudo usar la IA ahora mismo: esta es la evaluación básica.';
      result = localGrade(text, tp, stufe);
    }
    // una pequeña pausa dramática si la evaluación fue instantánea
    const wait = Math.max(0, 1400 - (performance.now() - t0));
    await new Promise((res) => setTimeout(res, wait));
    if (!isOpen) { sel.grading = false; return; }

    // EXP: solo si llega al mínimo y no es un texto ya entregado
    const min = G.SchreibStufen[stufe].min, h = textHash(text);
    let reward = null, why = '';
    if (words < min) why = `Sin EXP: el texto no llega al mínimo de ${min} palabras.`;
    else if (data.seen.includes(h)) why = 'Sin EXP: este texto ya se había entregado antes.';
    else {
      reward = G.Hero.complete({ kind: stufe, text: true, score: result.score, words });
      data.seen.push(h);
      if (data.seen.length > 200) data.seen.shift();
    }
    const entry = { id: Date.now().toString(36), at: Date.now(), topic: tp.id, stufe, text, words, result, note };
    data.history.unshift(entry);
    data.history.length = Math.min(data.history.length, 40);
    delete data.drafts[tp.id + '|' + stufe];
    save();
    sel.grading = false;
    sel.entry = entry;
    G.Sfx[result.score >= 50 ? 'victory' : 'defeat']();
    showResult(entry, reward, why);
  }

  // --- Resultado ---
  function resultHTML(e) {
    const r = e.result, tp = topicById(e.topic) || { short: e.topic, task: '' };
    const grade = r.score >= 81 ? 'good' : r.score >= 50 ? 'ok' : 'bad';
    const date = new Date(e.at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `<div class="sc-stamp pr-item ${grade}"><div class="sc-score"><b>${r.score}</b><span>/100</span></div>` +
      `<div class="sc-note"><b>${esc(r.note)}</b><span>${esc(tp.short)} · ${G.SchreibStufen[e.stufe].label} · ${e.words} palabras · ${date}</span>` +
      `<span class="sc-by">${r.by === 'ai' ? 'Corregido por IA' : 'Evaluación básica (sin IA)'}${r.niveau ? ` · nivel demostrado: ${esc(r.niveau)}` : ''}</span></div></div>` +
      (e.note ? `<p class="pr-small pr-item">${esc(e.note)}</p>` : '') +
      `<p class="pr-lead pr-item">${esc(r.zusammenfassung)}</p>` +
      `<div class="sc-crit pr-item">${CRIT.map(([k, de, es]) => {
        const c = r.kriterien[k];
        return `<div><span class="sc-crit-name"><b>${de}</b> ${es}</span><span class="sc-crit-pts">${c.punkte}/25</span>` +
          `<span class="pr-bar"><span style="width:${(c.punkte / 25) * 100}%"></span></span><span class="sc-crit-com">${esc(c.kommentar)}</span></div>`;
      }).join('')}</div>` +
      (r.fehler && r.fehler.length
        ? `<h4 class="sc-h pr-item">Fehler · errores (${r.fehler.length})</h4><div class="sc-errors pr-item">${r.fehler.map((f) =>
          `<div><span class="sc-typ">${esc(f.typ)}</span><span class="sc-orig">${esc(f.original)}</span> → <span class="sc-fix">${esc(f.korrektur)}</span><small>${esc(f.erklaerung)}</small></div>`).join('')}</div>`
        : `<p class="pr-lead pr-item center">No se encontraron errores. Sehr gut!</p>`) +
      (r.tipps && r.tipps.length ? `<h4 class="sc-h pr-item">Consejos</h4><ul class="sc-tips pr-item">${r.tipps.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '') +
      `<details class="sc-texts pr-item"><summary>Ver texto corregido y original</summary>` +
      `<h5>Korrigiert</h5><p>${esc(r.korrigiert)}</p><h5>Tu texto</h5><p class="orig">${esc(e.text)}</p></details>`;
  }
  function showResult(entry, reward, why) {
    show(() => {
      const tp = topicById(entry.topic);
      setHeader('Bewertung', '<b>Esc</b> volver');
      const r = entry.result.score;
      say(r >= 92 ? '«…Beeindruckend.»' : r >= 81 ? '«Nicht schlecht, Sterblicher.»' : r >= 50 ? '«Das reicht… gerade so.»' : '«Ha! Versuch es noch einmal.»');
      body.innerHTML = resultHTML(entry) +
        (reward !== undefined ? `<div class="pr-item">${reward ? G.Hero.rewardHTML(reward) : `<div class="hr-reward none">${esc(why)}</div>`}</div>` : '') +
        `<div class="pr-row pr-item">${btn('topics', 'Otro tema', '', null, 'quiet')}${tp ? btn('again', 'Reescribir este tema', '', null, 'primary') : ''}</div>`;
    }, () => show(screenMain));
  }

  // --- Historial ---
  function screenHistory() {
    setHeader('Mis textos', '<b>Esc</b> volver');
    say('«Ich vergesse nichts.»');
    if (!data.history.length) {
      body.innerHTML = `<p class="pr-lead pr-item center">Todavía no has entregado ningún texto.</p>` + btn('topics', 'Escribir el primero', '', null, 'primary');
      return;
    }
    body.innerHTML = data.history.map((e) => {
      const tp = topicById(e.topic);
      const date = new Date(e.at).toLocaleDateString('es', { day: 'numeric', month: 'short' });
      return btn('view', `${tp ? tp.icon + ' ' + esc(tp.short) : esc(e.topic)} · <b class="sc-hs ${e.result.score >= 81 ? 'good' : e.result.score >= 50 ? 'ok' : 'bad'}">${e.result.score}</b>/100`,
        `${esc(e.result.note)} · ${G.SchreibStufen[e.stufe].label} · ${e.words} palabras · ${date}${e.result.by === 'ai' ? ' · IA' : ''}`, e.id, 'topic');
    }).join('');
  }

  const actions = {
    topics: () => show(screenTopics, () => show(screenMain)),
    history: () => show(screenHistory, () => show(screenMain)),
    topic: (id) => { sel.topic = topicById(id); show(screenTopic, () => show(screenTopics, () => show(screenMain))); },
    start: (stufe) => { sel.stufe = stufe; show(screenWrite, leaveWrite); },
    char: (c) => insert(c),
    phrase: (p) => insert(p),
    saveExit: () => leaveWrite(),
    submit: () => submit(),
    again: () => { const tp = topicById(sel.entry.topic); sel.topic = tp; sel.stufe = sel.entry.stufe; show(screenWrite, leaveWrite); },
    view: (id) => {
      const e = data.history.find((h) => h.id === id);
      if (!e) return;
      sel.entry = e;
      show(() => { setHeader('Bewertung', '<b>Esc</b> volver'); body.innerHTML = resultHTML(e) + `<div class="pr-row pr-item">${btn('history', 'Volver', '', null, 'quiet')}${btn('again', 'Reescribir este tema', '', null, 'primary')}</div>`; },
        () => show(screenHistory, () => show(screenMain)));
    },
  };
  function leaveWrite() { saveDraft(); show(screenTopic, () => show(screenTopics, () => show(screenMain))); }

  function onKey(e) {
    if (!isOpen || closing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (sel.grading) return;
      G.Sfx.click();
      if (backFn) backFn(); else close();
    }
  }

  function updateStats() {
    if (!statsEl) return;
    const h = data.history;
    const avg = h.length ? Math.round(h.reduce((a, e) => a + e.result.score, 0) / h.length) : 0;
    const top = h.reduce((a, e) => Math.max(a, e.result.score), 0);
    const rows = [['Textos', h.length], ['Nota media', h.length ? avg : '—'], ['Mejor nota', h.length ? top : '—'], ['Palabras', h.reduce((a, e) => a + e.words, 0)]];
    statsEl.innerHTML = rows.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('');
  }

  // Retrato animado del demonio
  function drawPortrait(now) {
    raf = requestAnimationFrame(drawPortrait);
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000 || 0));
    lastT = now;
    anim.t += dt;
    const target = sel.grading ? 1 : 0;
    anim.flare += (target - anim.flare) * Math.min(1, dt * 3);
    pctx.clearRect(0, 0, portrait.width, portrait.height);
    const bob = Math.round(Math.sin(anim.t * 1.6) * 1);
    G.DemonArt.head(pctx, 24, 19 + bob, anim.t * (sel.grading ? 3 : 1), anim.flare);
  }

  function open(onClose) {
    if (isOpen) return;
    if (!root) build();
    isOpen = true; closing = false; onCloseCb = onClose || null;
    G.Input.reset();
    sel.topic = null; sel.entry = null; sel.grading = false;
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
    saveDraft();
    closing = true;
    G.Sfx.clank(true);
    root.classList.add('closing');
    if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
    setTimeout(() => {
      root.classList.add('hidden');
      root.classList.remove('closing');
      cancelAnimationFrame(raf);
      isOpen = false; closing = false;
      G.Input.reset();
      if (onCloseCb) onCloseCb();
    }, 420);
  }

  G.Schreiben = { open, close, isOpen: () => isOpen, localGrade };
})();
