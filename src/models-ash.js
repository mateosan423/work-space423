// Modelos 3D del bosque quemado (mundo A2): árboles calcinados con grietas de brasas que laten, tocones,
// troncos caídos humeando, focos de fuego, columnas de humo, manchas de brasas en el suelo y el helicóptero
// de bomberos posado en el claro (rotor girando despacio, baliza roja), con su cubo de agua y bidones.
// Se registran en G.Models3D; src/world3d.js los añade a su catálogo de modelos.
(function () {
  G.Models3D = G.Models3D || [];
  G.Models3D.push(function (ctx) {
    const { THREE, add, B, C, mat, tex, px, noise, w, flames, group, hash } = ctx;
    const sub = (parent, x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (parent || group).add(g); return g; };
    const put = (parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz, 'YXZ'); parent.add(me); return me; };
    const flat = (key, cols, seed = 1, s = 4, ei = 0.18) => mat(key, tex(key, s, s, (g) => noise(g, s, s, cols, seed)), { emissiveIntensity: ei });
    const FIRE = ['#d9622e', '#e8923f', '#f0c46a', '#f7e4b4'];

    // Madera carbonizada: el color es casi negro y las grietas brillan (mapa emisivo) como brasas
    const charTex = () => tex('char', 8, 16, (g) => {
      noise(g, 8, 16, ['#1c1714', '#241d19', '#15110f', '#2c241f'], 81);
      for (let y = 2; y < 16; y += 4) px(g, 0, y, 8, 1, '#0c0a09');
      px(g, 2, 0, 1, 16, '#100d0b'); px(g, 6, 0, 1, 16, '#100d0b');
    });
    const emberTex = () => tex('emberCracks', 8, 16, (g) => {
      px(g, 0, 0, 8, 16, '#000000');
      for (let k = 0; k < 4; k++) { const x = Math.floor(hash(k, 83) * 8), y = Math.floor(hash(k, 84) * 16); px(g, x, y, 1, 2, '#ff6a1a'); if (k % 2) px(g, x + 1, y + 1, 1, 1, '#ffb050'); }
    });
    const charM = () => {
      if (charM.m) return charM.m;
      const m = new THREE.MeshPhongMaterial({ map: charTex(), emissive: 0xff7a2a, emissiveMap: emberTex(), emissiveIntensity: 0.55, flatShading: true, specular: 0, shininess: 0 });
      (w.flick = w.flick || []).push({ mat: m, base: 0.55, seed: 3 });
      return (charM.m = m);
    };
    const ashTop = () => flat('ashTop', ['#5a524c', '#4a433e', '#6a625b'], 85);

    return {
      // Árbol calcinado: tronco negro con brasas, ramas rotas; a veces conserva un poco de copa seca
      burntTree(m) {
        const { x, z } = m, h = m.h || 36, seed = m.seed || 0;
        const g = sub(group, x, 0, z, hash(seed, 1) * 6.28);
        const snapped = hash(seed, 2) < 0.3, th = snapped ? h * (0.4 + hash(seed, 3) * 0.25) : h;
        put(g, C(1.4, 2.8, th, 6), charM(), 0, th / 2, 0, (hash(seed, 4) - 0.5) * 0.12, 0, (hash(seed, 5) - 0.5) * 0.12);
        put(g, C(3.6, 4.2, 2, 6), charM(), 0, 1, 0);                                    // raíces
        if (snapped) put(g, B(2.6, 3, 2.6), charM(), 0.4, th + 1, 0, 0.5, 0, 0.4);       // astillado
        const nb = snapped ? 1 : 3 + Math.floor(hash(seed, 6) * 3);
        for (let k = 0; k < nb; k++) {
          const y = th * (0.45 + k * (0.45 / nb)), len = (h * 0.32) * (1 - k / (nb + 1)) * (0.6 + hash(k, seed) * 0.6);
          const br = sub(g, 0, y, 0, k * 2.3 + seed);
          put(br, B(0.9, 0.9, len), charM(), 0, len * 0.3, len * 0.45, -0.75);
          if (hash(k, seed + 7) < 0.5) put(br, B(0.6, 0.6, len * 0.5), charM(), 0, len * 0.6, len * 0.75, -1.2, 0.6);
        }
        if (!snapped && hash(seed, 8) < 0.35) {
          const dry = flat('dryNeedles', ['#6a3a1a', '#7a4a22', '#4a2a14'], 87);
          put(g, new THREE.ConeGeometry(5, 9, 6), dry, 0, th - 3, 0);
        }
      },
      stump(m) {
        const r = m.r || 4;
        add(C(r, r * 1.25, 5, 7), [charM(), mat('stumpTop', tex('stumpTop', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#1c1714'); px(g, 1, 1, 6, 6, '#3a2a20'); px(g, 3, 3, 2, 2, '#ff6a1a'); }), { emissiveIntensity: 0.4 }), charM()], m.x, 2.5, m.z, m.seed || 0);
      },
      // Tronco caído que todavía humea
      burntLog(m) {
        const len = m.len || 24;
        add(C(2.6, 3, len, 7), charM(), m.x, 2.8, m.z, m.ry || 0, 0, Math.PI / 2);
        for (let k = 0; k < 2; k++) add(B(1.2, 1.2, 5), charM(), m.x + (k ? 5 : -7) * Math.cos(m.ry || 0), 5, m.z - (k ? 5 : -7) * Math.sin(m.ry || 0), (m.ry || 0) + 1.4, -0.6);
      },
      // Mancha de brasas en el suelo (late)
      embers(m) {
        const et = tex('emberGround', 16, 16, (g) => {
          px(g, 0, 0, 16, 16, '#1a1210');
          for (let k = 0; k < 30; k++) px(g, Math.floor(hash(k, 91) * 16), Math.floor(hash(k, 92) * 16), 1, 1, k % 3 ? '#c03a12' : '#ff9a3a');
        });
        const em = new THREE.MeshPhongMaterial({ map: et, emissive: 0xffffff, emissiveMap: et, emissiveIntensity: 0.8, transparent: true, opacity: 0.95, specular: 0, shininess: 0 });
        (w.flick = w.flick || []).push({ mat: em, base: 0.8, seed: m.x * 0.3 });
        add(C(m.r || 8, m.r || 8, 0.3, 10), em, m.x, 0.25, m.z);
      },
      // Foco de fuego que sigue ardiendo entre las cenizas
      smallFire(m) {
        add(C(6, 7, 0.6, 10), new THREE.MeshBasicMaterial({ map: tex('coalsA', 8, 8, (g) => noise(g, 8, 8, ['#2a0e0a', '#6a1a10', '#c03a1a', '#1a0806'], 93)) }), m.x, 0.3, m.z);
        for (let k = 0; k < 3; k++) add(B(10, 2, 2), charM(), m.x, 1.4 + k * 0.4, m.z, k * 1.05);
        flames(m.x, 1.2, m.z, 22, 28, FIRE, m.seed || 0, m.s || 1);
      },
      // Columna de humo: bocanadas que suben, crecen y se desvanecen
      smoke(m) {
        if (!w._puffTex) {
          const t = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 7.5 - hash(x, y) * 1.5) { g.fillStyle = d < 4 ? '#8a8078' : '#6a625c'; g.fillRect(x, y, 1, 1); } } return c; })());
          t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
          w._puffTex = t;
        }
        const N = 7, H = m.h || 110, puffs = [];
        for (let i = 0; i < N; i++) {
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: w._puffTex, transparent: true, depthWrite: false, opacity: 0.5 }));
          group.add(s);
          puffs.push(s);
        }
        const sp = m.speed || 0.06, seed = m.seed || 0;
        w.anims.push((t) => puffs.forEach((s, i) => {
          const p = ((t * sp + i / N + seed * 0.13) % 1);
          s.position.set(m.x + Math.sin(p * 4 + i) * 4 + p * 30, 4 + p * H, m.z - p * 10);
          const sc = 8 + p * 30;
          s.scale.set(sc, sc, 1);
          s.material.opacity = Math.min(1, p * 6) * (1 - p) * (m.dark ? 0.75 : 0.55);
        }));
      },
      // Helicóptero de bomberos posado en el claro
      helicopter(m) {
        const g = sub(group, m.x, 0, m.z, m.ry || 0);
        const red = mat('heliRed', tex('heliRed', 16, 8, (gg) => { px(gg, 0, 0, 16, 8, '#c0281e'); px(gg, 0, 0, 16, 1, '#d8483a'); px(gg, 0, 4, 16, 2, '#f0ece4'); px(gg, 0, 7, 16, 1, '#8a1a14'); }), { emissiveIntensity: 0.22 });
        const redPlain = flat('heliRedP', ['#c0281e', '#b42418'], 95, 4, 0.22);
        const white = flat('heliWhite', ['#f0ece4', '#e0dcd4'], 96, 4, 0.25);
        const metal = flat('heliMetal', ['#4a4e56', '#3e424a', '#565a62'], 97);
        const dark = flat('heliDark', ['#18181c'], 98, 4, 0);
        const glass = new THREE.MeshPhongMaterial({ color: 0x3a5a7a, emissive: 0x6a9ac0, emissiveIntensity: 0.25, specular: 0x8ab0d0, shininess: 40, flatShading: true });
        // patines y montantes
        for (const sx of [-1, 1]) {
          put(g, B(1.8, 1.4, 46), metal, sx * 10, 0.9, 0);
          put(g, B(1.8, 1.4, 4), metal, sx * 10, 1.8, 23.5, 0.5);
          for (const sz of [-9, 9]) put(g, B(1.2, 6, 1.2), metal, sx * 8.5, 4, sz, 0, 0, sx * 0.3);
        }
        // cabina y morro
        put(g, B(17, 14, 26), [red, red, redPlain, redPlain, redPlain, redPlain], 0, 13, 2);
        put(g, B(15, 10, 10), redPlain, 0, 10.5, 19.5);
        put(g, B(15.2, 7.5, 9), glass, 0, 15.8, 18.5, -0.35);
        for (const sx of [-1, 1]) {
          put(g, B(0.4, 6, 8), glass, sx * 8.6, 15.5, 8);                  // ventanillas
          put(g, B(0.4, 9, 10), dark, sx * 8.6, 11.5, -3);                 // puerta corredera (abierta a un lado)
          put(g, B(0.6, 8, 8), white, sx * 9, 12, -12);
        }
        put(g, B(2.2, 2.2, 2.2), flat('heliLamp', ['#fff6d0'], 99, 4, 0.9), 0, 6.5, 24.6);   // foco
        // cola
        put(g, C(4.5, 2, 40, 8), redPlain, 0, 15, -30, Math.PI / 2);
        put(g, B(1.4, 11, 9), [red, red, redPlain, redPlain, redPlain, redPlain], 0, 20, -50);
        put(g, B(13, 0.8, 4), white, 0, 15, -44);
        const tail = sub(g, 1.6, 21, -51);
        for (const r of [0, Math.PI / 2]) put(tail, B(0.4, 10, 1.4), dark, 0, 0, 0, r, 0, 0);
        // motor, mástil y rotor principal (gira despacio, al ralentí)
        put(g, B(11, 5, 16), white, 0, 22.5, -1);
        put(g, C(2, 2.4, 3, 8), metal, 0, 26, 0);
        put(g, C(1.2, 1.2, 1.5, 6), dark, 0, 21.5, -10, Math.PI / 2);
        const rotor = sub(g, 0, 28, 0);
        put(rotor, C(2.4, 2.4, 1.6, 8), metal, 0, 0, 0);
        for (let k = 0; k < 4; k++) {
          const bl = sub(rotor, 0, 0, 0, k * Math.PI / 2);
          put(bl, B(3, 0.4, 38), dark, 0, 0.2, 20, 0.03, 0, 0.05);
          put(bl, B(3.1, 0.45, 3), flat('heliTip', ['#f0d030'], 100, 4, 0.3), 0, 0.25, 38);
        }
        // baliza roja que parpadea
        const bm = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
        const beacon = put(g, B(1.6, 1.6, 1.6), bm, 0, 26.2, -50);
        w.anims.push((t) => {
          rotor.rotation.y = t * 1.6;
          tail.rotation.x = t * 6;
          const on = (t * 1.3) % 1 < 0.15;
          bm.color.setHex(on ? 0xff3a2a : 0x3a0806);
          beacon.scale.setScalar(on ? 1.25 : 1);
        });
      },
      // Cubo de agua del helicóptero (bolsa naranja plegada) con su cable
      bucket(m) {
        const om = new THREE.MeshPhongMaterial({ map: tex('bucket', 8, 8, (g) => { noise(g, 8, 8, ['#e0702a', '#d0601e', '#e88038'], 101); px(g, 0, 0, 8, 1, '#2a2a2a'); }), side: THREE.DoubleSide, flatShading: true, specular: 0, shininess: 0, emissive: 0xffffff, emissiveIntensity: 0.2 });
        om.emissiveMap = om.map;
        add(C(5.5, 4, 8, 10, 1, true), om, m.x, 4, m.z, 0, 0.15, 0.1);
        add(C(5.2, 5.2, 0.6, 10), flat('water', ['#2a4a6a', '#3a5a7a'], 102, 4, 0.3), m.x, 6.5, m.z);
        add(B(0.5, 0.5, 26), flat('cable', ['#2a2a2a'], 103, 4, 0), m.x + 6, 0.5, m.z + 12, 0.4);
      },
      // Bidón de combustible rojo
      drum(m) {
        const dm = mat('drum', tex('drum', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#a8281e'); px(g, 0, 2, 8, 1, '#7a1a14'); px(g, 0, 5, 8, 1, '#7a1a14'); px(g, 2, 3, 3, 2, '#f0d030'); }), { emissiveIntensity: 0.22 });
        if (m.fallen) add(C(3.4, 3.4, 9, 10), [dm, ashTop(), ashTop()], m.x, 3.4, m.z, m.seed || 0, 0, Math.PI / 2);
        else add(C(3.4, 3.4, 9, 10), [dm, flat('drumTop', ['#5a5e66', '#4a4e56'], 104), dm], m.x, 4.5, m.z);
      },
      // Cartel de aviso clavado en un poste chamuscado
      warnSign(m) {
        add(B(1.6, 16, 1.6), charM(), m.x, 8, m.z);
        add(B(14, 9, 1), mat('warn', tex('warn', 14, 9, (g) => {
          px(g, 0, 0, 14, 9, '#f0d030'); px(g, 0, 0, 14, 1, '#1a1a1a'); px(g, 0, 8, 14, 1, '#1a1a1a'); px(g, 0, 0, 1, 9, '#1a1a1a'); px(g, 13, 0, 1, 9, '#1a1a1a');
          px(g, 6, 2, 2, 4, '#c0281e'); px(g, 6, 6, 2, 1, '#f0d030'); px(g, 6, 7, 2, 1, '#c0281e');
        }), { emissiveIntensity: 0.3 }), m.x, 15, m.z + 1, 0.1, 0, 0.12);
      },
    };
  });
})();
