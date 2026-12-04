// Modelos 3D del mundo A1 (Atlantis): ruinas grecorromanas de mármol, el panteón, la estatua de Poseidón,
// el arrecife del Caribe colombiano (corales, abanicos de mar, esponjas, anémonas, pastos marinos) y su fauna
// animada (peces loro, ángel, cirujano, sargento, pargo, pez león, tortuga carey, raya águila, caballito de mar)
// y la ballena jorobada que lleva de vuelta a la superficie.
// Se registran en G.Models3D; src/world3d.js los añade a su catálogo de modelos (mismas texturas pixel art).
(function () {
  G.Models3D = G.Models3D || [];
  G.Models3D.push(function (ctx) {
    const { THREE, add, B, C, mat, tex, px, noise, M, w, flames, group, hash } = ctx;
    const TAU = Math.PI * 2;

    // --- utilidades: subgrupos animables ---
    const sub = (parent, x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (parent || group).add(g); return g; };
    const put = (parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz, 'YXZ'); parent.add(me); return me; };
    const rep = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
    // escala las UV de una geometría (para que las texturas pequeñas se repitan en piezas grandes)
    const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };

    // --- texturas ---
    const T = {
      marble: () => rep(tex('marble', 16, 16, (g) => {
        noise(g, 16, 16, ['#e6e1d6', '#efeae0', '#d9d3c6', '#e9e4da'], 71);
        px(g, 2, 3, 5, 1, '#c3bdb0'); px(g, 6, 4, 3, 1, '#c3bdb0'); px(g, 9, 11, 6, 1, '#c8c2b5'); px(g, 12, 12, 2, 1, '#bdb7aa');
      })),
      blocks: () => rep(tex('mblocks', 32, 16, (g) => {
        px(g, 0, 0, 32, 16, '#b9b3a6');
        for (let r = 0; r < 2; r++) for (let x = -(r * 8); x < 32; x += 16) {
          px(g, x + 1, r * 8 + 1, 14, 6, ['#e6e1d6', '#ddd7ca', '#e9e4da'][Math.floor(hash(x + 7, r) * 3)]);
          px(g, x + 1, r * 8 + 1, 14, 1, '#f4f0e8');
          if (hash(x, r + 3) < 0.4) px(g, x + 3, r * 8 + 5, 4, 2, '#5f9a78');          // algas
        }
      })),
      flute: () => rep(tex('flute', 16, 16, (g) => {
        for (let x = 0; x < 16; x++) px(g, x, 0, 1, 16, x % 4 === 0 ? '#b5afa2' : x % 4 === 1 ? '#d6d0c3' : '#ece7dd');
        px(g, 0, 13, 16, 1, '#6aa47c'); px(g, 3, 14, 2, 2, '#5f9a78'); px(g, 10, 12, 3, 3, '#5f9a78');
      })),
      patina: () => rep(tex('patina', 16, 16, (g) => {
        noise(g, 16, 16, ['#5f9a8a', '#6aa894', '#56907f', '#74b29c'], 73);
        for (let y = 3; y < 16; y += 5) px(g, 0, y, 16, 1, '#4a7d70');
      })),
      meander: () => rep(tex('meander', 16, 8, (g) => {
        px(g, 0, 0, 16, 8, '#e6e1d6');
        px(g, 0, 0, 16, 1, '#c9a227'); px(g, 0, 7, 16, 1, '#c9a227');
        const c = '#2a5a7a';
        px(g, 1, 2, 6, 1, c); px(g, 6, 2, 1, 4, c); px(g, 3, 5, 4, 1, c); px(g, 3, 4, 1, 1, c);
        px(g, 9, 2, 6, 1, c); px(g, 14, 2, 1, 4, c); px(g, 11, 5, 4, 1, c); px(g, 11, 4, 1, 1, c);
      })),
      terracotta: () => tex('terracotta', 16, 16, (g) => {
        noise(g, 16, 16, ['#b8643a', '#c06c40', '#ad5c34'], 75);
        px(g, 0, 6, 16, 4, '#1e1a18'); for (let x = 1; x < 16; x += 4) { px(g, x, 7, 2, 1, '#c06c40'); px(g, x + 1, 8, 1, 1, '#c06c40'); }
        px(g, 0, 2, 16, 1, '#1e1a18'); px(g, 0, 13, 16, 1, '#1e1a18');
      }),
      dark: () => tex('sdark', 4, 4, (g) => px(g, 0, 0, 4, 4, '#08141a')),
      gold: () => tex('sgold', 4, 4, (g) => { px(g, 0, 0, 4, 4, '#c9a227'); px(g, 0, 0, 4, 1, '#f0d060'); px(g, 3, 1, 1, 3, '#9a7a1a'); }),
    };
    const lit = (key, t, ei = 0.18, o) => mat(key, t, Object.assign({ emissiveIntensity: ei }, o || {}));
    const MM = {
      marble: () => lit('marble', T.marble(), 0.22),
      blocks: () => lit('mblocks', T.blocks(), 0.2),
      flute: () => lit('flute', T.flute(), 0.22),
      patina: () => lit('patina', T.patina(), 0.2),
      meander: () => lit('meander', T.meander(), 0.25),
      terra: () => lit('terracotta', T.terracotta(), 0.2),
      dark: () => mat('sdark', T.dark(), { emissiveIntensity: 0 }),
      gold: () => lit('sgold', T.gold(), 0.35),
    };
    const flat = (key, cols, seed = 1, s = 4) => lit(key, tex(key, s, s, (g) => noise(g, s, s, cols, seed)), 0.22);

    // Columna de mármol estriada (base, fuste, capitel). broken: fuste partido con el corte inclinado
    function column(parent, x, y0, z, h, broken, seed = 0) {
      put(parent, B(12, 3, 12), MM.marble(), x, y0 + 1.5, z);
      put(parent, C(5.4, 5.8, 2, 12), MM.marble(), x, y0 + 4, z);
      const sh = broken ? h * (0.35 + hash(seed, 3) * 0.35) : h;
      put(parent, uvScale(C(4.2, 4.6, sh, 12), 2, sh / 16), MM.flute(), x, y0 + 5 + sh / 2, z);
      if (broken) {
        put(parent, C(4.3, 4.3, 3, 12), MM.flute(), x + 0.6, y0 + 5 + sh + 0.6, z, 0.25, seed, 0.2);
      } else {
        put(parent, C(6, 4.4, 3, 12), MM.marble(), x, y0 + 5 + sh + 1.5, z);
        put(parent, B(13, 2.5, 13), MM.marble(), x, y0 + 5 + sh + 4.2, z);
      }
    }

    // Pez: cuerpo, pedúnculo, cola que se mueve, aleta dorsal y ojos. Mira hacia +z.
    const FISH = {
      loro: { L: 9, H: 4, W: 2.2, a: '#2fb5a0', b: '#f07aa0', c: '#3ad0c0' },        // pez loro
      angel: { L: 6, H: 7, W: 1.2, a: '#1a1a22', b: '#e8c830', c: '#2a2a34' },       // ángel francés
      reina: { L: 6, H: 6.5, W: 1.2, a: '#2a6ad0', b: '#f0d030', c: '#3a8ae0' },     // ángel reina
      cirujano: { L: 6, H: 4.5, W: 1.4, a: '#2a4ad8', b: '#f0d030', c: '#1a2a90' },  // cirujano azul
      sargento: { L: 4, H: 2.6, W: 1, a: '#e8e070', b: '#141418', c: '#f4f4ec' },    // sargento mayor
      pargo: { L: 7, H: 2.8, W: 1.4, a: '#c8d0d8', b: '#f0c830', c: '#9aa6b0' },     // pargo rabirrubia
      leon: { L: 7, H: 4, W: 1.6, a: '#8a2a20', b: '#f2e6d8', c: '#6a1a14' },        // pez león
    };
    function fishTex(sp) {
      const F = FISH[sp];
      return tex('fish_' + sp, 16, 8, (g) => {
        px(g, 0, 0, 16, 8, F.a);
        if (sp === 'loro') { px(g, 0, 5, 16, 1, F.b); px(g, 0, 2, 16, 1, F.c); for (let x = 1; x < 16; x += 3) px(g, x, 3, 1, 1, F.b); }
        else if (sp === 'angel') { for (let y = 1; y < 8; y += 2) for (let x = (y % 4) / 2; x < 16; x += 3) px(g, x, y, 1, 1, F.b); }
        else if (sp === 'reina') { px(g, 0, 0, 16, 1, F.b); px(g, 0, 7, 16, 1, F.b); px(g, 6, 3, 4, 2, F.c); }
        else if (sp === 'cirujano') { for (let y = 1; y < 8; y += 3) px(g, 0, y, 16, 1, F.c); }
        else if (sp === 'sargento') { px(g, 0, 0, 16, 3, F.a); px(g, 0, 3, 16, 5, F.c); for (let x = 2; x < 16; x += 4) px(g, x, 0, 1, 7, F.b); }
        else if (sp === 'pargo') { px(g, 0, 4, 16, 1, F.b); px(g, 0, 6, 16, 2, '#e8ecf0'); }
        else if (sp === 'leon') { for (let x = 0; x < 16; x += 3) px(g, x, 0, 1, 8, F.b); }
      });
    }
    function makeFish(parent, sp, s = 1) {
      const F = FISH[sp];
      const side = lit('fishm_' + sp, fishTex(sp), 0.3);
      const body = flat('fishb_' + sp, [F.a, F.c], 3);
      const fin = flat('fishf_' + sp, [F.b, F.a], 5);
      const f = sub(parent, 0, 0, 0);
      const L = F.L * s, H = F.H * s, W_ = F.W * s;
      put(f, B(W_, H, L * 0.7), [side, side, body, body, body, body], 0, 0, L * 0.1);
      put(f, B(W_ * 0.7, H * 0.55, L * 0.3), body, 0, 0, -L * 0.35);
      put(f, B(W_ * 0.5, H * 0.35, L * 0.5), fin, 0, H * 0.6, -L * 0.05);       // aleta dorsal
      const tail = sub(f, 0, 0, -L * 0.5);
      put(tail, B(0.3 * s, H * 0.95, L * 0.32), fin, 0, 0, -L * 0.14);
      for (const sx of [-1, 1]) put(f, B(0.4, 0.8 * s, 0.8 * s), MM.dark(), sx * W_ * 0.52, H * 0.12, L * 0.36);
      if (sp === 'angel' || sp === 'reina') { put(f, B(W_ * 0.4, H * 0.5, L * 0.5), fin, 0, -H * 0.62, -L * 0.1); }
      if (sp === 'leon') for (let k = 0; k < 7; k++) put(f, B(0.25, H * 0.9, 0.5), fin, 0, H * 0.55 + 1.5, L * 0.25 - k * 0.9, -0.5 + k * 0.06);
      if (sp === 'leon') for (const sx of [-1, 1]) put(f, B(H * 1.2, 0.3, L * 0.45), fin, sx * (W_ + H * 0.5), 0, L * 0.05, 0, 0, sx * 0.4);
      return { f, tail };
    }

    const BLUE_FIRE = ['#1a5a9a', '#3ab0e0', '#9ae8ff', '#e8fbff'];

    return {
      // ---- Ruinas ----
      column(m) { column(group, m.x, 0, m.z, m.h || 40, !!m.broken, m.seed || 0); },
      fallen(m) {
        const g = sub(group, m.x, 0, m.z, m.ry || 0);
        for (let k = 0; k < 3; k++) put(g, uvScale(C(4.4, 4.4, 9, 12), 2, 0.6), MM.flute(), -11 + k * 10.5 + (k === 2 ? 2 : 0), 4.4, (k - 1) * 0.8, 0, 0, Math.PI / 2 + (k - 1) * 0.06);
        put(g, B(13, 2.5, 13), MM.marble(), 20, 1.25, 3, 0, 0.4, 0);
      },
      // casa en ruinas: suelo, muros de alturas rotas, hueco de puerta, sillares caídos
      ruin(m) {
        const { x, z, w: wd = 60, d: dp = 48, seed = 0 } = m;
        const g = sub(group, x, 0, z, m.ry || 0);
        put(g, B(wd + 6, 2, dp + 6), MM.marble(), 0, 1, 0);
        const wallH = (k) => 10 + hash(seed, k) * 22;
        const seg = (x0, x1, zc, k, alongX) => {
          const len = Math.abs(x1 - x0), h = wallH(k);
          const geo = uvScale(B(alongX ? len : 4, h, alongX ? 4 : len), Math.max(1, len / 32), h / 16);
          put(g, geo, MM.blocks(), alongX ? (x0 + x1) / 2 : zc, 2 + h / 2, alongX ? zc : (x0 + x1) / 2);
          // remate escalonado (muro roto)
          if (hash(seed, k + 9) < 0.7) put(g, B(alongX ? len * 0.4 : 4, 5, alongX ? 4 : len * 0.4), MM.blocks(), alongX ? (x0 + x1) / 2 - len * 0.2 : zc, 2 + h + 2.5, alongX ? zc : (x0 + x1) / 2 + len * 0.2);
        };
        seg(-wd / 2, wd / 2, -dp / 2, 1, true);                 // fondo
        seg(-dp / 2, dp / 2, -wd / 2, 2, false);                // izquierda
        seg(-dp / 2, dp * 0.1, wd / 2, 3, false);               // derecha (rota)
        seg(-wd / 2, -9, dp / 2, 4, true);                      // frente con puerta
        seg(9, wd / 2, dp / 2, 5, true);
        // dintel caído y sillares por el suelo
        put(g, B(24, 4, 5), MM.marble(), 4, 2.5, dp / 2 + 8, 0, 0.3, 0.08);
        for (let k = 0; k < 4; k++) put(g, B(6, 4, 5), MM.blocks(), (hash(seed, k + 20) - 0.5) * wd, 2, (hash(seed, k + 30) - 0.5) * dp, 0, hash(k, seed) * 2, 0);
        // dos columnitas a la entrada
        column(g, -14, 0, dp / 2 + 3, 26, hash(seed, 40) < 0.5, seed);
        column(g, 14, 0, dp / 2 + 3, 26, hash(seed, 41) < 0.5, seed + 1);
      },
      arch(m) {
        const g = sub(group, m.x, 0, m.z, m.ry || 0);
        const sp = m.w || 40;
        for (const s of [-1, 1]) {
          put(g, B(10, 4, 10), MM.marble(), s * sp / 2, 2, 0);
          put(g, uvScale(B(8, 40, 8), 0.5, 2.5), MM.blocks(), s * sp / 2, 24, 0);
        }
        put(g, uvScale(B(sp + 14, 7, 9), (sp + 14) / 32, 0.5), MM.blocks(), 0, 47.5, 0);
        put(g, uvScale(B(sp + 14, 3, 9.4), (sp + 14) / 16, 0.4), MM.meander(), 0, 45, 0);
        put(g, B(10, 6, 9), MM.marble(), -sp / 2 + 4, 54, 0, 0, 0, 0.3);  // un sillar a punto de caer
      },
      amphora(m) {
        const pts = [[0, 0], [2.6, 0.4], [3.6, 2.5], [4.2, 5.5], [3.6, 8.5], [1.6, 10.5], [1.4, 12.5], [2.2, 13]].map(([r, y]) => new THREE.Vector2(r, y));
        const geo = new THREE.LatheGeometry(pts, 10);
        const me = add(geo, MM.terra(), m.x, m.fallen ? 4 : 0, m.z, m.seed || 0, m.fallen ? Math.PI / 2 - 0.1 : 0);
        void me;
        for (const s of [-1, 1]) add(new THREE.TorusGeometry(1.6, 0.4, 4, 8, Math.PI), MM.terra(), m.x + (m.fallen ? 0 : s * 2.2), m.fallen ? 4 + s * 2.2 : 10.5, m.z + (m.fallen ? 11 : 0), (m.seed || 0) + (m.fallen ? 0 : Math.PI / 2), 0, m.fallen ? Math.PI / 2 : 0);
      },
      // farol atlante: poste de mármol con un cristal que brilla (cian)
      orb(m) {
        const { x, z } = m, h = m.h || 26;
        add(B(7, 2, 7), MM.marble(), x, 1, z);
        add(uvScale(C(1.6, 2, h, 8), 1, h / 16), MM.flute(), x, 2 + h / 2, z);
        add(C(3.6, 1.8, 2.5, 8), MM.gold(), x, h + 3, z);
        const glow = new THREE.MeshPhongMaterial({ color: 0x9af0ff, emissive: 0x5ae0ff, emissiveIntensity: 1, flatShading: true, specular: 0, shininess: 0 });
        (w.flick = w.flick || []).push({ mat: glow, base: 1, seed: x * 0.17 });
        const orbM = add(new THREE.OctahedronGeometry(3.2, 0), glow, x, h + 7.5, z);
        w.anims.push((t) => { orbM.rotation.y = t * 0.8 + x; orbM.position.y = h + 7.5 + Math.sin(t * 1.5 + x) * 0.6; });
      },

      // ---- El panteón: pórtico de columnas con frontón y rotonda con cúpula (como el de Roma) ----
      temple(m) {
        const { x, z: z0 } = m, wd = m.w || 132;
        const g = sub(group, x, 0, 0);
        // gradas
        for (let k = 0; k < 3; k++) put(g, uvScale(B(wd + 16 - k * 4, 2.5, 46 - k * 6), (wd + 16) / 16, 2), MM.marble(), 0, 1.25 + k * 2.5, z0 - 6 * k - (46 - 6 * k) / 2);
        const FL = 7.5, CH = 42;
        // pórtico: 8 columnas al frente (con hueco ancho en el centro) y 2 por lado detrás
        for (const cx of [-63, -47, -30, -13, 13, 30, 47, 63]) column(g, cx, FL - 3, z0 - 20, CH, false);
        for (const cx of [-63, 63]) column(g, cx, FL - 3, z0 - 36, CH, false);
        // muro del fondo del pórtico con el portón (oscuro, marco dorado)
        put(g, uvScale(B(wd, CH + 8, 6), wd / 32, (CH + 8) / 16), MM.blocks(), 0, FL + (CH + 8) / 2, z0 - 46);
        put(g, B(26, 34, 1.4), MM.dark(), 0, FL + 17, z0 - 42.6);
        put(g, B(30, 2.5, 2), MM.gold(), 0, FL + 35, z0 - 42.6);
        for (const s of [-1, 1]) put(g, B(2, 34, 2), MM.gold(), s * 14, FL + 17, z0 - 42.6);
        // entablamento con friso de grecas y frontón
        const ET = FL + CH + 7;
        put(g, uvScale(B(wd + 6, 7, 48), (wd + 6) / 32, 0.5), MM.blocks(), 0, ET, z0 - 24);
        put(g, uvScale(B(wd + 7, 3.5, 48.5), (wd + 7) / 16, 0.45), MM.meander(), 0, ET - 1.6, z0 - 24);
        const r = (wd + 8) / Math.sqrt(3);
        const ped = put(g, C(r, r, 50, 3), MM.marble(), 0, ET + 3.5 + (r / 2) * 0.16, z0 - 25, -Math.PI / 2);
        ped.scale.set(1, 1, 0.16);
        // acróteras doradas
        put(g, B(4, 5, 4), MM.gold(), 0, ET + 3.5 + r * 1.5 * 0.16 + 2, z0 - 1);
        for (const s of [-1, 1]) put(g, B(4, 4, 4), MM.gold(), s * (wd / 2 + 2), ET + 5.5, z0 - 1);
        // tritón en relieve dentro del frontón (un tridente dorado)
        put(g, B(1.2, 12, 0.8), MM.gold(), 0, ET + 9, z0 + 0.4);
        put(g, B(7, 1, 0.8), MM.gold(), 0, ET + 13, z0 + 0.4);
        for (const s of [-1, 0, 1]) put(g, B(1, 3.5, 0.8), MM.gold(), s * 3, ET + 15, z0 + 0.4);
        // rotonda y cúpula
        const R = 70, RZ = z0 - 108, RH = 54;
        put(g, uvScale(C(R, R, RH, 28, 1), 14, RH / 16), MM.blocks(), 0, FL + RH / 2, RZ);
        put(g, uvScale(C(R + 3, R + 3, 4, 28), 28, 0.4), MM.meander(), 0, FL + RH, RZ);
        for (let k = 0; k < 3; k++) put(g, C(R - k * 4, R - k * 4 + 1, 3, 28), MM.marble(), 0, FL + RH + 3.5 + k * 3, RZ);
        const dome = put(g, new THREE.SphereGeometry(R - 8, 24, 8, 0, TAU, 0, Math.PI / 2), MM.patina(), 0, FL + RH + 8, RZ);
        dome.scale.set(1, 0.55, 1);
        put(g, C(9, 9, 1.4, 16), MM.dark(), 0, FL + RH + 8 + (R - 8) * 0.55, RZ);
        put(g, new THREE.TorusGeometry(9.5, 1.2, 4, 16), MM.marble(), 0, FL + RH + 8 + (R - 8) * 0.55, RZ, 0, Math.PI / 2);
      },

      // ---- Estatua de Poseidón con su tridente ----
      statue(m) {
        const { x, z } = m, s = m.s || 1;
        const g = sub(group, x, 0, z, m.ry || 0);
        const mar = MM.marble();
        put(g, uvScale(B(18, 12, 18), 1, 0.7), MM.blocks(), 0, 6, 0);
        put(g, uvScale(B(19, 2, 19), 1.2, 0.2), MM.meander(), 0, 12.5, 0);
        const st = sub(g, 0, 13.5, 0); st.scale.setScalar(s);
        for (const sx of [-1, 1]) put(st, B(3.4, 15, 3.6), mar, sx * 2.4, 7.5, sx * 0.8);       // piernas
        put(st, B(9, 6, 5), mar, 0, 17, 0);                                                     // túnica
        put(st, B(9.5, 10, 5), mar, 0, 25, 0);                                                  // torso
        put(st, B(11, 3, 5.5), mar, 0, 30.5, 0);                                                // hombros
        put(st, B(5, 5.5, 5), mar, 0, 35, 0.3);                                                 // cabeza
        put(st, B(5.2, 4, 2), mar, 0, 32.5, 2.8);                                               // barba
        for (let k = 0; k < 5; k++) put(st, B(1, 2.4, 1), MM.gold(), -2 + k, 38.6, 0);          // corona
        put(st, B(3, 9, 3), mar, -6.5, 26, 0, 0, 0, 0.15);                                     // brazo izquierdo
        put(st, B(3, 10, 3), mar, 6.6, 33, 0, 0, 0, -0.2);                                     // brazo derecho, alzado
        // tridente
        put(st, B(1.2, 46, 1.2), MM.gold(), 8.2, 30, 1.5);
        put(st, B(8, 1.2, 1.2), MM.gold(), 8.2, 52, 1.5);
        for (const dx of [-3.4, 0, 3.4]) put(st, B(1.2, 5, 1.2), MM.gold(), 8.2 + dx, 55, 1.5);
        for (const dx of [-3.4, 3.4]) put(st, B(1.6, 1, 1.2), MM.gold(), 8.2 + dx * 1.15, 57, 1.5);
      },

      // ---- Arrecife del Caribe colombiano ----
      brain(m) {
        const r = m.r || 6;
        const bt = lit('brain', tex('brain', 16, 16, (g) => {
          px(g, 0, 0, 16, 16, '#8a7a3e');
          for (let y = 0; y < 16; y += 3) for (let x = 0; x < 16; x++) px(g, x, y + Math.round(Math.sin((x + y) * 0.9)), 1, 1, '#c4b26a');
        }), 0.22);
        const me = add(new THREE.SphereGeometry(r, 10, 6, 0, TAU, 0, Math.PI / 2), bt, m.x, -0.5, m.z, m.seed || 0);
        me.scale.set(1, 0.72, 0.9);
      },
      // coral cuerno de alce: ramas planas y anchas que se abren hacia arriba
      elkhorn(m) {
        const s = m.s || 1, seed = m.seed || 0;
        const cm = flat('elk', ['#c8864a', '#b87638', '#d49458'], 7), tip = flat('elkt', ['#ecc890', '#e0b878'], 8);
        const g = sub(group, m.x, 0, m.z, seed);
        put(g, C(1.8 * s, 2.4 * s, 6 * s, 6), cm, 0, 3 * s, 0);
        const n = 5 + Math.floor(hash(seed, 2) * 3);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU + hash(seed, k) * 0.6, len = (9 + hash(k, seed) * 7) * s;
          const br = sub(g, 0, 5.5 * s, 0, a);
          put(br, B(4 * s, 1.4 * s, len), cm, 0, len * 0.28, len * 0.45, -0.6);
          put(br, B(3 * s, 1.2 * s, len * 0.45), tip, 1.2 * s, len * 0.62, len * 0.85, -0.9, 0.4);
          put(br, B(2.6 * s, 1.2 * s, len * 0.4), tip, -1.4 * s, len * 0.56, len * 0.8, -1.0, -0.5);
        }
      },
      // coral cuerno de ciervo: ramitas finas en todas direcciones
      staghorn(m) {
        const s = m.s || 1, seed = m.seed || 0;
        const cm = flat('stag', ['#d8a070', '#c89060', '#e0b080'], 9), tip = flat('stagt', ['#f4e0c0', '#ecd4b0'], 10);
        const g = sub(group, m.x, 0, m.z);
        for (let k = 0; k < 11; k++) {
          const a = hash(seed, k + 3) * TAU, tilt = 0.2 + hash(k, seed + 4) * 0.8, len = (7 + hash(k, seed + 5) * 8) * s;
          const br = sub(g, (hash(k, 6) - 0.5) * 6 * s, 0, (hash(k, 7) - 0.5) * 6 * s, a);
          put(br, C(0.7 * s, 1 * s, len, 5), cm, 0, len / 2 * Math.cos(tilt), len / 2 * Math.sin(tilt), tilt);
          put(br, C(0.75 * s, 0.75 * s, 1.6 * s, 5), tip, 0, len * Math.cos(tilt), len * Math.sin(tilt), tilt);
        }
      },
      // abanico de mar (gorgonia morada): celosía plana que se mece con la corriente
      fan(m) {
        const s = m.s || 1, seed = m.seed || 0;
        const col = m.col || (hash(seed, 1) < 0.6 ? ['#8a3aa0', '#b864cc'] : ['#c84a4a', '#e88070']);
        const key = 'fan' + col[0];
        const ft = tex(key, 32, 32, (g) => {
          // ramas que salen del pie y se abren en abanico, unidas por una red fina
          const inFan = (x, y) => { const dx = (x - 16) / 15, dy = (31 - y) / 30; return dy > 0.08 && dx * dx + (dy - 0.55) * (dy - 0.55) * 2.6 < 0.62; };
          for (let k = 0; k < 9; k++) {
            const a = -1.15 + k * (2.3 / 8);
            for (let s = 0; s < 34; s++) {
              const x = Math.round(16 + Math.sin(a) * s * 0.95), y = Math.round(31 - Math.cos(a) * s);
              if (inFan(x, y)) px(g, x, y, 1, 1, col[1]);
            }
          }
          for (let y = 2; y < 30; y += 3) for (let x = 0; x < 32; x++) if (inFan(x, y) && (x + y) % 2 === 0) px(g, x, y, 1, 1, col[0]);
          px(g, 15, 24, 2, 8, col[0]);
        });
        const fm = new THREE.MeshPhongMaterial({ map: ft, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 0.3, specular: 0, shininess: 0 });
        const pv = sub(group, m.x, 0, m.z, m.ry !== undefined ? m.ry : hash(seed, 2) * Math.PI);
        const geo = new THREE.PlaneGeometry(18 * s, 18 * s); geo.translate(0, 9 * s, 0);
        put(pv, geo, fm, 0, 0, 0);
        w.anims.push((t) => { pv.rotation.x = Math.sin(t * 0.9 + seed) * 0.12; pv.rotation.z = Math.sin(t * 0.7 + seed * 2) * 0.05; });
      },
      // esponjas de tubo (amarillas, moradas o naranjas) y esponja de barril
      sponge(m) {
        const cols = { y: ['#e8c440', '#d4ae2c'], p: ['#8a4aa0', '#74388a'], o: ['#e07a30', '#c8662a'] }[m.col || 'y'];
        const sm = new THREE.MeshPhongMaterial({ map: tex('sp' + cols[0], 4, 8, (g) => { noise(g, 4, 8, cols, 13); }), side: THREE.DoubleSide, flatShading: true, specular: 0, shininess: 0, emissive: 0xffffff, emissiveIntensity: 0.25, emissiveMap: tex('sp' + cols[0], 4, 8, () => {}) });
        const seed = m.seed || 0, s = m.s || 1;
        if (m.barrel) {
          add(C(7 * s, 5 * s, 10 * s, 10, 1, true), sm, m.x, 5 * s, m.z);
          add(C(6.4 * s, 6.4 * s, 0.4, 10), MM.dark(), m.x, 8 * s, m.z);
          return;
        }
        for (let k = 0; k < 4; k++) {
          const h = (8 + hash(seed, k) * 10) * s, a = (k / 4) * TAU + seed, d = k ? 3.2 * s : 0;
          add(C(1.9 * s, 1.5 * s, h, 8, 1, true), sm, m.x + Math.cos(a) * d, h / 2, m.z + Math.sin(a) * d, 0, (hash(k, seed) - 0.5) * 0.3);
          add(C(1.6 * s, 1.6 * s, 0.3, 8), MM.dark(), m.x + Math.cos(a) * d, h - 1, m.z + Math.sin(a) * d);
        }
      },
      // anémona: disco y tentáculos que ondean
      anemone(m) {
        const col = m.col || ['#e868a0', '#ffd0e4'];
        const am = flat('an' + col[0], col, 15), tip = flat('ant' + col[1], [col[1], '#ffffff'], 16);
        const g = sub(group, m.x, 0, m.z);
        put(g, C(3, 3.6, 2.5, 8), flat('anb', ['#8a5a4a', '#7a4a3a'], 17), 0, 1.25, 0);
        const tents = [];
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * TAU, rr = k % 2 ? 2.4 : 1.2;
          const tp = sub(g, Math.cos(a) * rr, 2.5, Math.sin(a) * rr, -a);
          put(tp, B(0.7, 5, 0.7), am, 0, 2.5, 0);
          put(tp, B(0.9, 0.9, 0.9), tip, 0, 5.2, 0);
          tents.push(tp);
        }
        w.anims.push((t) => tents.forEach((tp, i) => { tp.rotation.z = Math.sin(t * 1.8 + i) * 0.3; tp.rotation.x = Math.cos(t * 1.4 + i * 0.7) * 0.2; }));
      },
      // pradera de pastos marinos (Thalassia): hojas cruzadas que se mecen
      seagrass(m) {
        const gt = tex('grass', 8, 16, (g) => { for (let x = 0; x < 8; x += 2) { const h = 6 + Math.floor(hash(x, 3) * 10); px(g, x, 16 - h, 1, h, x % 4 ? '#3f8a4a' : '#5aa85a'); } });
        const gm = new THREE.MeshPhongMaterial({ map: gt, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: gt, emissiveIntensity: 0.3, specular: 0, shininess: 0 });
        const n = m.n || 6, seed = m.seed || 0, tufts = [];
        for (let k = 0; k < n; k++) {
          const tp = sub(group, m.x + (hash(seed, k) - 0.5) * (m.r || 16) * 2, 0, m.z + (hash(k, seed) - 0.5) * (m.r || 16) * 2, hash(k, 9) * Math.PI);
          const geo = new THREE.PlaneGeometry(8, 12); geo.translate(0, 6, 0);
          put(tp, geo, gm, 0, 0, 0); put(tp, geo, gm, 0, 0, 0, 0, Math.PI / 2);
          tufts.push(tp);
        }
        w.anims.push((t) => tufts.forEach((tp, i) => { tp.rotation.x = Math.sin(t * 1.3 + i + seed) * 0.16; }));
      },
      starfish(m) {
        const sm = flat('star', ['#e0602a', '#c84a20', '#f08040'], 19);
        const g = sub(group, m.x, 0.6, m.z, m.seed || 0);
        for (let k = 0; k < 5; k++) put(g, B(1.8, 1, 5), sm, Math.sin(k * TAU / 5) * 2.4, 0, Math.cos(k * TAU / 5) * 2.4, 0, k * TAU / 5);
        put(g, C(1.8, 1.8, 1.3, 5), sm, 0, 0.1, 0);
      },
      // caracol pala (Strombus gigas): concha con el labio rosado
      conch(m) {
        const g = sub(group, m.x, 0, m.z, m.seed || 0);
        put(g, C(0.4, 3, 7, 7), flat('conch', ['#e8d8b8', '#d8c098', '#c8a878'], 21), 0, 2.4, 0, 0, 0, Math.PI / 2 - 0.25);
        put(g, B(5, 0.6, 3.5), flat('conchl', ['#f0a0a0', '#f8c0b8'], 22), 0.5, 1.2, 1.8, 0.4, 0, 0);
      },

      // ---- Fauna animada ----
      // banco de peces que da vueltas: { sp, n, r, h, speed }
      school(m) {
        const { x, z, n = 6, r = 30, h = 14, sp = 'sargento' } = m;
        const dir = m.dir || (hash(x, z) < 0.5 ? 1 : -1), spd = (m.speed || 0.35) * dir;
        const fish = [];
        for (let i = 0; i < n; i++) {
          const F = makeFish(group, sp, m.s || 1);
          fish.push({ ...F, a0: (i / n) * TAU * (m.spread || 0.35) + hash(i, x) * 0.3, rr: r * (0.8 + hash(i, z) * 0.4), hh: h + (hash(i, 5) - 0.5) * 6, ph: i * 1.7 });
        }
        w.anims.push((t) => {
          for (const F of fish) {
            const a = F.a0 + t * spd;
            const fx = x + Math.cos(a) * F.rr, fz = z + Math.sin(a) * F.rr * 0.8;
            F.f.position.set(fx, F.hh + Math.sin(t * 1.3 + F.ph) * 1.2, fz);
            F.f.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * 0.8 * dir);
            F.tail.rotation.y = Math.sin(t * 9 + F.ph) * 0.5;
          }
        });
      },
      // tortuga carey: caparazón ámbar, aletas que reman, nada en un círculo grande
      turtle(m) {
        const { x, z, r = 90, h = 24 } = m;
        const g = sub(group, x, h, z);
        const shell = lit('carey', tex('carey', 16, 16, (gg) => {
          px(gg, 0, 0, 16, 16, '#6a3e1a');
          for (let k = 0; k < 9; k++) { const cx = (k % 3) * 5 + 1, cy = Math.floor(k / 3) * 5 + 1; px(gg, cx, cy, 4, 4, ['#a8682a', '#c08038', '#8a5222'][k % 3]); px(gg, cx + 1, cy + 1, 1, 2, '#e0a858'); }
        }), 0.25);
        const skin = flat('tskin', ['#8a8a5a', '#a0a070', '#6e6e46'], 23);
        const sh = put(g, new THREE.SphereGeometry(7, 8, 5, 0, TAU, 0, Math.PI / 2), shell, 0, 0, 0);
        sh.scale.set(1, 0.45, 1.3);
        put(g, B(11, 1.4, 15), flat('plas', ['#e8d8a8', '#d8c898'], 24), 0, -0.3, 0);
        put(g, B(3.6, 2.8, 4.4), skin, 0, 0.6, 10.5);
        put(g, B(0.6, 0.6, 0.6), MM.dark(), 1.6, 1.2, 11.6); put(g, B(0.6, 0.6, 0.6), MM.dark(), -1.6, 1.2, 11.6);
        const fl = [];
        for (const sx of [-1, 1]) {
          const fp = sub(g, sx * 5.5, 0, 5); put(fp, B(10, 0.8, 3.6), skin, sx * 5, 0, 0, 0, sx * 0.4); fl.push({ fp, sx, big: true });
          const rp = sub(g, sx * 4.5, 0, -7); put(rp, B(4, 0.7, 3), skin, sx * 2, 0, -1); fl.push({ fp: rp, sx, big: false });
        }
        w.anims.push((t) => {
          const a = t * 0.12 + (m.seed || 0);
          g.position.set(x + Math.cos(a) * r, h + Math.sin(t * 0.7) * 2, z + Math.sin(a) * r * 0.7);
          g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 0.7);
          for (const F of fl) F.fp.rotation.z = F.sx * Math.sin(t * 2.2 + (F.big ? 0 : 1.5)) * (F.big ? 0.55 : 0.3);
        });
      },
      // raya águila moteada: planea con las alas, cola larga
      ray(m) {
        const { x, z, r = 140, h = 34 } = m;
        const g = sub(group, x, h, z);
        const top = lit('rayt', tex('rayt', 8, 8, (gg) => { px(gg, 0, 0, 8, 8, '#2a3040'); for (let k = 0; k < 6; k++) px(gg, Math.floor(hash(k, 1) * 8), Math.floor(hash(k, 2) * 8), 1, 1, '#e8ecf0'); }), 0.3);
        const belly = flat('rayb', ['#e8ecf0', '#d8dce0'], 25);
        const mm = [top, top, top, belly, top, top];
        put(g, B(4, 2, 12), mm, 0, 0, 0);
        put(g, B(2.6, 1.6, 4), mm, 0, 0, 7.5);
        const wings = [];
        for (const sx of [-1, 1]) {
          const wp = sub(g, sx * 2, 0, 0);
          put(wp, B(13, 0.8, 8), mm, sx * 6.5, 0, -0.5, 0, sx * 0.25);
          put(wp, B(6, 0.6, 4), mm, sx * 15, 0, -2.5, 0, sx * 0.5);
          wings.push({ wp, sx });
        }
        put(g, B(0.4, 0.4, 22), MM.dark(), 0, 0, -16);
        w.anims.push((t) => {
          const a = -t * 0.09 + (m.seed || 0);
          g.position.set(x + Math.cos(a) * r, h + Math.sin(t * 0.5) * 4, z + Math.sin(a) * r * 0.6);
          g.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a) * 0.6);
          g.rotation.z = Math.sin(t * 0.4) * 0.12;
          for (const W_ of wings) W_.wp.rotation.z = W_.sx * Math.sin(t * 1.7) * 0.42;
        });
      },
      // caballito de mar que sube y baja junto a los pastos
      seahorse(m) {
        const g = sub(group, m.x, 6, m.z, m.ry || 0);
        const sk = flat('shorse', ['#e8a030', '#f0c050', '#d08820'], 27);
        put(g, B(2.2, 5, 2), sk, 0, 2, 0, 0.2);
        put(g, B(2, 2.4, 2), sk, 0, 5.2, 0.6);
        put(g, B(1, 1, 3), sk, 0, 5.4, 2.4);
        put(g, B(1.4, 3, 1.4), sk, 0, -1.4, -0.6, -0.5);
        put(g, B(1, 1.6, 1), sk, 0, -3, 0.4, 0.8);
        put(g, B(0.4, 2.4, 1.6), flat('shf', ['#f8e0a0'], 28), 0, 2.4, -1.4);
        w.anims.push((t) => { g.position.y = 6 + Math.sin(t * 1.1 + m.x) * 2; g.rotation.y = (m.ry || 0) + Math.sin(t * 0.5) * 0.5; });
      },
      // morena verde asomada en un hueco de roca
      moray(m) {
        const g = sub(group, m.x, 0, m.z, m.ry || 0);
        const rk = flat('mrock', ['#5b6070', '#646a7a', '#50556a'], 29);
        put(g, B(16, 9, 12), rk, 0, 4.5, 0, 0, 0.1);
        put(g, B(6, 6, 1), MM.dark(), 0, 4, 6.1);
        const head = sub(g, 0, 4, 6);
        const sk = flat('moray', ['#3a7a3a', '#4a8a40', '#2e6a30'], 30);
        put(head, B(3.4, 3.6, 6), sk, 0, 0, 2.6);
        put(head, B(0.6, 0.6, 0.6), flat('meye', ['#e8d040'], 31), 1.5, 1, 4.4);
        put(head, B(0.6, 0.6, 0.6), flat('meye', ['#e8d040'], 31), -1.5, 1, 4.4);
        const jaw = put(head, B(3, 1, 4.5), sk, 0, -1.8, 3.2);
        w.anims.push((t) => { head.position.z = 6 + Math.max(0, Math.sin(t * 0.6 + m.x)) * 3; jaw.rotation.x = Math.max(0, Math.sin(t * 2.4)) * 0.35; });
      },
      // ballena jorobada: flota sobre la calle; tocarla lleva a la superficie
      whale(m) {
        const { x, z, h = 24 } = m;
        const g = sub(group, x, h, z, m.ry || 0);
        const dark = lit('whale', tex('whale', 16, 16, (gg) => { noise(gg, 16, 16, ['#2a3a52', '#2e4058', '#26344a'], 33); for (let k = 0; k < 5; k++) px(gg, Math.floor(hash(k, 3) * 16), Math.floor(hash(k, 4) * 16), 1, 1, '#9aa8b8'); }), 0.28);
        const belly = lit('wbelly', tex('wbelly', 16, 16, (gg) => { px(gg, 0, 0, 16, 16, '#d8dee6'); for (let x2 = 1; x2 < 16; x2 += 3) px(gg, x2, 0, 1, 16, '#9aa8b8'); }), 0.3);
        const fin = lit('wfin', tex('wfin', 8, 8, (gg) => { noise(gg, 8, 8, ['#c8d0d8', '#b8c2cc', '#d8dee6'], 35); px(gg, 0, 0, 8, 2, '#3a4a62'); }), 0.3);
        const body = put(g, C(13, 6, 72, 12), dark, 0, 0, 0, Math.PI / 2);
        body.scale.set(1, 1, 0.82);
        put(g, B(21, 11, 24), dark, 0, -0.5, 44);                                // cabeza
        put(g, B(19, 4, 26), belly, 0, -7, 42);                                   // mandíbula con surcos
        put(g, B(17, 4, 40), belly, 0, -8.5, 14);                                 // vientre
        for (let k = 0; k < 7; k++) put(g, B(1.6, 1.4, 1.6), dark, (hash(k, 1) - 0.5) * 12, 5.4, 36 + k * 2.6);   // tubérculos
        for (const sx of [-1, 1]) put(g, B(0.8, 1.6, 1.6), MM.dark(), sx * 10.6, -1, 36);                        // ojos
        put(g, B(3, 4, 7), dark, 0, 9, -22);                                      // aleta dorsal
        const pecs = [];
        for (const sx of [-1, 1]) {
          const pp = sub(g, sx * 10, -5, 26, sx * 2.15);
          put(pp, B(5, 1.4, 40), fin, 0, 0, 20, 0, 0, sx * 0.25);
          pecs.push({ pp, sx });
        }
        put(g, C(6, 3, 26, 8), dark, 0, 1, -47, Math.PI / 2);                     // pedúnculo
        const fl = sub(g, 0, 1, -60);
        for (const sx of [-1, 1]) put(fl, B(18, 1.4, 10), [dark, dark, dark, belly, dark, dark], sx * 9, 0, -3, 0, sx * 0.45);
        w.anims.push((t) => {
          g.position.y = h + Math.sin(t * 0.55) * 2.5;
          g.rotation.z = Math.sin(t * 0.35) * 0.04;
          fl.rotation.x = Math.sin(t * 0.8) * 0.28;
          for (const P of pecs) P.pp.rotation.z = P.sx * (0.15 + Math.sin(t * 0.6) * 0.12);
        });
      },
      // banco de mármol (panteón)
      mbench(m) {
        const g = sub(group, m.x, 0, m.z, m.ry || 0);
        for (const s of [-1, 1]) put(g, B(4, 6, 7), MM.marble(), s * 9, 3, 0);
        put(g, uvScale(B(26, 2.5, 8.5), 1.6, 0.5), MM.marble(), 0, 7.2, 0);
      },
      // haz de luz que entra por el óculo del panteón
      shaft(m) {
        const st = tex('shaft', 4, 32, (g) => { for (let y = 0; y < 32; y++) px(g, 0, y, 4, 1, `rgba(200,240,255,${(0.05 + (1 - y / 32) * 0.35).toFixed(2)})`); });
        const sm = new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
        const hh = m.h || 70;
        const me = add(new THREE.CylinderGeometry(m.r || 14, (m.r || 14) * 1.3, hh, 16, 1, true), sm, m.x, hh / 2, m.z);
        w.anims.push((t) => { sm.opacity = 0.45 + Math.sin(t * 0.8) * 0.12; me.rotation.y = t * 0.05; });
      },
      // pebetero con fuego azul (panteón)
      bluefire(m) {
        const { x, z } = m;
        add(B(9, 2, 9), MM.marble(), x, 1, z);
        add(uvScale(C(1.6, 2, 10, 8), 1, 0.6), MM.flute(), x, 7, z);
        add(C(6.5, 4, 4, 10), [MM.gold(), new THREE.MeshBasicMaterial({ color: 0x1a4a7a }), MM.gold()], x, 14, z);
        flames(x, 16, z, 20, 26, BLUE_FIRE, m.seed || 0);
      },
    };
  });
})();
