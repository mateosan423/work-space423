// Modelos 3D del mundo A1 (el infierno): lava que fluye, agujas de basalto con grietas de lava, pilares de
// calaveras, géiseres de fuego, jaulas colgantes, la estatua del demonio, un puente de piedra, cristales de
// obsidiana, la escalera de mano que sube al mar y la fachada de la posada infernal (la «casa» del A1).
// Dentro de la posada: barra de basalto con runas, hogar de lava, mesas de piedra con velas de calavera,
// taburetes de hueso, un caldero que burbujea y cadenas colgando. Y en Atlantis, la grieta que baja aquí.
// Se registran en G.Models3D; src/world3d.js los añade a su catálogo de modelos.
(function () {
  G.Models3D = G.Models3D || [];
  G.Models3D.push(function (ctx) {
    const { THREE, add, B, C, mat, tex, px, noise, w, flames, group, hash } = ctx;
    const TAU = Math.PI * 2;
    const sub = (parent, x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (parent || group).add(g); return g; };
    const put = (parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz, 'YXZ'); parent.add(me); return me; };
    const flat = (key, cols, seed = 1, s = 4, ei = 0.18) => mat(key, tex(key, s, s, (g) => noise(g, s, s, cols, seed)), { emissiveIntensity: ei });
    const glowM = (hex) => new THREE.MeshBasicMaterial({ color: hex });
    const RED_FIRE = ['#9a1a1a', '#e0402a', '#ff9a5a', '#ffe0b0'];
    const FIRE = ['#d9622e', '#e8923f', '#f0c46a', '#f7e4b4'];

    // Basalto con grietas de lava que laten (mapa emisivo)
    let basaltM = null;
    const basalt = () => {
      if (basaltM) return basaltM;
      const t = tex('basalt', 16, 16, (g) => { noise(g, 16, 16, ['#241614', '#2c1a17', '#1c100e', '#34201c'], 151); for (let y = 3; y < 16; y += 5) px(g, 0, y, 16, 1, '#140a08'); });
      const e = tex('basaltCracks', 16, 16, (g) => {
        px(g, 0, 0, 16, 16, '#000000');
        for (let k = 0; k < 3; k++) { let x = Math.floor(hash(k, 152) * 16); for (let y = 0; y < 16; y++) { x = (x + (hash(k, y) < 0.3 ? 1 : hash(k, y) > 0.7 ? -1 : 0) + 16) % 16; px(g, x, y, 1, 1, y % 4 ? '#ff4a10' : '#ffa030'); } }
      });
      basaltM = new THREE.MeshPhongMaterial({ map: t, emissive: 0xff6a20, emissiveMap: e, emissiveIntensity: 0.75, flatShading: true, specular: 0, shininess: 0 });
      (w.flick = w.flick || []).push({ mat: basaltM, base: 0.75, seed: 5 });
      return basaltM;
    };
    const iron = () => flat('hiron', ['#2a2a30', '#34343c', '#222228'], 153, 4, 0.15);
    const bone = () => flat('hbone', ['#d8cdb5', '#c8bca2', '#e6dcc4'], 154, 4, 0.3);
    const skullM = () => mat('hskull', tex('hskull', 6, 6, (g) => { px(g, 0, 0, 6, 6, '#d8cdb5'); px(g, 0, 0, 6, 1, '#efe6d0'); px(g, 1, 2, 2, 2, '#1a0806'); px(g, 4, 2, 1, 2, '#1a0806'); px(g, 1, 5, 4, 1, '#9a8f78'); }), { emissiveIntensity: 0.3 });
    // Lava: una textura que se repite y fluye (se desplaza), compartida por todos los charcos y ríos
    const lavaTex = () => {
      if (w._lavaTex) return w._lavaTex;
      const t = tex('lavaFlow', 32, 32, (g) => {
        for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
          const v = Math.sin(x * 0.4 + Math.sin(y * 0.3) * 2) + Math.sin(y * 0.5 + x * 0.15) + (hash(x, y) - 0.5);
          px(g, x, y, 1, 1, v > 1.2 ? '#fff0a0' : v > 0.5 ? '#ffb030' : v > -0.4 ? '#f05a10' : v > -1.1 ? '#b02a08' : '#3a0c06');
        }
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
      w._lavaTex = t;
      w.anims.push((tt) => { t.offset.set(tt * 0.02, tt * 0.035); });
      return t;
    };

    return {
      // ---- El infierno ----
      // Charco o tramo de río de lava (elipse); brilla sola
      lava(m) {
        const t = lavaTex();
        const lm = new THREE.MeshBasicMaterial({ map: t });
        const me = add(C(1, 1, 0.6, 24), lm, m.x, 0.35, m.z);
        me.scale.set(m.rx || 20, 1, m.rz || 20);
        // costra oscura en el borde
        const rim = add(C(1, 1, 0.4, 24), flat('lavaRim', ['#1a0c0a', '#241210'], 155, 4, 0.1), m.x, 0.2, m.z);
        rim.scale.set((m.rx || 20) + 3, 1, (m.rz || 20) + 3);
      },
      // Aguja de basalto con grietas de lava
      spire(m) {
        const h = m.h || 50, seed = m.seed || 0;
        const g = sub(group, m.x, 0, m.z, hash(seed, 1) * 6);
        put(g, new THREE.ConeGeometry(9, h, 6), basalt(), 0, h / 2, 0, (hash(seed, 2) - 0.5) * 0.15, 0, (hash(seed, 3) - 0.5) * 0.15);
        put(g, new THREE.ConeGeometry(5, h * 0.55, 5), basalt(), 7, h * 0.27, 3, 0, 0, -0.25);
        put(g, new THREE.ConeGeometry(4, h * 0.4, 5), basalt(), -6, h * 0.2, -4, 0.2, 0, 0.2);
      },
      // Pilar de calaveras apiladas con una vela encima
      skullPillar(m) {
        const h = m.h || 5;
        add(B(12, 3, 12), basalt(), m.x, 1.5, m.z);
        for (let k = 0; k < h; k++) for (let j = 0; j < 4; j++) {
          const a = j * Math.PI / 2 + k * 0.4;
          add(B(4.4, 4.2, 4.4), [bone(), bone(), bone(), bone(), skullM(), bone()], m.x + Math.sin(a) * 2.6, 5 + k * 4.4, m.z + Math.cos(a) * 2.6, a);
        }
        add(C(1, 1, 3, 8), flat('redwax', ['#8a1a1a', '#a02020'], 156, 4, 0.3), m.x, 5 + h * 4.4, m.z);
        flames(m.x, 6.5 + h * 4.4, m.z, 8, 12, FIRE, m.x * 0.1, 0.8);
      },
      // Géiser de fuego: cada pocos segundos lanza una columna de llamas
      geyser(m) {
        for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; add(B(5, 4, 5), basalt(), m.x + Math.cos(a) * 8, 2, m.z + Math.sin(a) * 8, a); }
        add(C(6, 6, 0.6, 12), new THREE.MeshBasicMaterial({ map: lavaTex() }), m.x, 0.6, m.z);
        const fm = new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
        const fm2 = new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
        const col = add(new THREE.CylinderGeometry(2, 6, 1, 8, 1, true), fm, m.x, 0, m.z);
        const core = add(new THREE.CylinderGeometry(0.8, 3, 1, 8, 1, true), fm2, m.x, 0, m.z);
        const ph = m.seed || 0, period = m.period || 4;
        w.anims.push((t) => {
          const p = ((t + ph) % period) / period;
          const hh = p < 0.35 ? Math.sin(p / 0.35 * Math.PI) * 60 : 0.5;
          for (const me of [col, core]) { me.scale.y = Math.max(0.5, hh); me.position.y = me.scale.y / 2; me.rotation.y = t * 3; }
          fm.opacity = 0.85 * Math.min(1, hh / 10 + 0.1);
        });
      },
      // Horca con una jaula colgando que se balancea
      cage(m) {
        const g = sub(group, m.x, 0, m.z, m.ry || 0);
        const wood = flat('hwood', ['#2a1a12', '#1e120c'], 157, 4, 0.12);
        put(g, B(3, 46, 3), wood, -12, 23, 0);
        put(g, B(26, 3, 3), wood, -1, 45, 0);
        put(g, B(2, 14, 2), wood, -8, 38, 0, 0, 0, 0.7);
        const sw = sub(g, 9, 44, 0);
        put(sw, B(0.6, 8, 0.6), iron(), 0, -4, 0);
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; put(sw, B(0.6, 16, 0.6), iron(), Math.cos(a) * 5, -16, Math.sin(a) * 5); }
        put(sw, C(5.5, 5.5, 1, 8), iron(), 0, -8, 0);
        put(sw, C(5.5, 5.5, 1, 8), iron(), 0, -24, 0);
        put(sw, B(3.5, 3.5, 3.5), skullM(), 0, -22, 0, 0, 0.6);
        w.anims.push((t) => { sw.rotation.z = Math.sin(t * 0.9 + m.x) * 0.12; sw.rotation.y = Math.sin(t * 0.4) * 0.3; });
      },
      // Estatua del demonio: cuernos, alas, ojos que brillan
      demonStatue(m) {
        const g = sub(group, m.x, 0, m.z, m.ry || 0);
        const st = basalt();
        put(g, B(26, 10, 22), st, 0, 5, 0);
        for (const sx of [-1, 1]) { put(g, B(6, 18, 7), st, sx * 5, 19, 0); put(g, B(7, 4, 10), st, sx * 5, 11, 2); }
        put(g, B(20, 20, 12), st, 0, 38, 0);
        put(g, B(10, 10, 10), st, 0, 53, 1);
        for (const sx of [-1, 1]) {
          put(g, B(3, 10, 3), st, sx * 6, 61, 1, 0, 0, -sx * 0.5);
          put(g, B(2.4, 7, 2.4), st, sx * 9.5, 66, 1, 0, 0, -sx * 1.1);
          put(g, B(6, 20, 6), st, sx * 14, 36, 2, 0.3, 0, sx * 0.3);                 // brazos
          const wing = sub(g, sx * 9, 44, -6, 0);
          put(wing, B(30, 26, 1.4), flat('hwing', ['#1a0c0a', '#2a1410'], 158, 4, 0.15), sx * 16, 2, 0, 0, sx * 0.4, sx * 0.2);
          put(g, B(2, 2, 0.6), glowM(0xff3a10), sx * 2.4, 54, 6.2);                    // ojos
        }
        put(g, B(6, 2, 1), glowM(0xff6a20), 0, 50, 6.2);
      },
      // Puente de piedra sobre la lava (largo a lo largo de x, girado con ry)
      lavaBridge(m) {
        const g = sub(group, m.x, 0, m.z, m.ry || 0);
        const L = m.len || 60, W = m.w || 24;
        const stone = flat('bridgeStone', ['#3a2a26', '#44322c', '#30221e'], 159, 4, 0.18);
        put(g, B(L, 3, W), stone, 0, 2.5, 0);
        for (const s of [-1, 1]) {
          put(g, B(L, 4, 2), stone, 0, 6, s * (W / 2 - 1));
          for (let k = -2; k <= 2; k++) put(g, B(3, 7, 3), basalt(), k * (L / 4.5), 7.5, s * (W / 2 - 1));
        }
        for (const s of [-1, 1]) put(g, B(8, 6, W + 4), stone, s * (L / 2 - 2), 1, 0);
      },
      // Cristales de obsidiana
      obsidian(m) {
        const om = new THREE.MeshPhongMaterial({ color: 0x1a0a20, emissive: 0x3a0a3a, emissiveIntensity: 0.4, specular: 0xff8aff, shininess: 80, flatShading: true });
        for (let k = 0; k < 5; k++) {
          const me = add(new THREE.OctahedronGeometry(3 + hash(k, m.x) * 3, 0), om, m.x + (hash(k, 1) - 0.5) * 10, 5, m.z + (hash(k, 2) - 0.5) * 8, k, (hash(k, 3) - 0.5) * 0.6);
          me.scale.set(0.6, 2 + hash(k, 4) * 1.5, 0.6);
        }
      },
      // Escalera de mano que sube hasta un círculo de agua: el mar (vuelve a Atlantis)
      ladder(m) {
        const g = sub(group, m.x, 0, m.z, m.ry || 0);
        const h = m.h || 210;
        const wood = flat('ladderWood', ['#6b4426', '#5a361e', '#7a4c2a'], 160, 4, 0.25);
        for (const sx of [-1, 1]) put(g, B(1.8, h, 1.8), wood, sx * 7, h / 2, 0);
        for (let y = 6; y < h; y += 8) put(g, B(14, 1.2, 1.4), wood, 0, y, 0);
        // círculo de agua del mar arriba (con ondas) y un haz de luz azul que baja
        const wt = tex('seaPortal', 32, 32, (gg) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = Math.sin(Math.hypot(x - 16, y - 16) * 0.8); px(gg, x, y, 1, 1, v > 0.6 ? '#9ae8ff' : v > -0.2 ? '#2a8ab0' : '#0a4a6a'); } });
        wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
        const wm = new THREE.MeshBasicMaterial({ map: wt, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
        put(g, C(26, 26, 1, 24), wm, 0, h + 2, 0);
        put(g, new THREE.TorusGeometry(26, 1.6, 4, 24), flat('portalRock', ['#241614', '#2c1a17'], 161, 4, 0.2), 0, h + 2, 0, Math.PI / 2);
        const beam = put(g, new THREE.CylinderGeometry(22, 12, h, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x5ac8ff, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, h / 2, 0);
        void beam;
        // gotas de agua que caen junto a la escalera
        const drops = [];
        const dm = glowM(0x9ae8ff);
        for (let k = 0; k < 8; k++) drops.push(put(g, B(0.7, 2.4, 0.7), dm, (hash(k, 7) - 0.5) * 30, 0, (hash(k, 8) - 0.5) * 30));
        w.anims.push((t) => { wt.offset.set(Math.sin(t * 0.5) * 0.05, t * 0.03); drops.forEach((d, k) => { d.position.y = h - ((t * 60 + k * 37) % h); }); });
      },
      // Fachada de la posada infernal: muros de basalto, tejado con cuernos, ventanas rojas, letrero
      hellInn(m) {
        const g = sub(group, m.x, 0, m.z);
        const wd = m.w || 120, h = m.h || 56, dp = 70;
        const st = basalt();
        put(g, B(wd, h, dp), st, 0, h / 2, -dp / 2);
        const roof = flat('hroof', ['#140808', '#1e0c0a'], 162, 4, 0.12);
        for (const s of [-1, 1]) put(g, B(wd + 10, 3, dp * 0.62), roof, 0, h + 9, -dp / 2 + s * dp * 0.25, -s * 0.5);
        put(g, B(wd + 10, 2, 3), roof, 0, h + 18, -dp / 2);
        for (const sx of [-1, 1]) {                                                      // cuernos en el tejado
          for (let k = 0; k < 5; k++) put(g, B(4 - k * 0.6, 7, 4 - k * 0.6), bone(), sx * (wd / 2 - 8 + k * 2.4 * 0), h + 20 + k * 5.5, -dp / 2 + k * 1.6, -0.25 * k, 0, sx * (0.35 + k * 0.12));
        }
        // chimenea con fuego
        put(g, B(10, 26, 10), st, wd * 0.3, h + 14, -dp * 0.6);
        flames(wd * 0.3, h + 27, -dp * 0.6, 16, 22, RED_FIRE, 3);
        // ventanas que brillan en rojo
        const win = new THREE.MeshPhongMaterial({ color: 0xff7a3a, emissive: 0xff4a10, emissiveIntensity: 0.9, flatShading: true });
        (w.flick = w.flick || []).push({ mat: win, base: 0.9, seed: 2 });
        for (const wx of [-wd * 0.33, wd * 0.33]) { put(g, B(16, 14, 1), win, wx, 24, 0.6); put(g, B(1.4, 14, 1.4), iron(), wx, 24, 1.1); put(g, B(16, 1.4, 1.4), iron(), wx, 24, 1.1); }
        // puerta con una calavera encima
        put(g, B(20, 30, 1.4), flat('hdoor', ['#1a0806', '#240c08'], 163, 4, 0.1), 0, 15, 0.8);
        put(g, B(24, 3, 2), bone(), 0, 31.5, 1);
        put(g, B(7, 7, 6), [bone(), bone(), bone(), bone(), skullM(), bone()], 0, 36, 2);
        // letrero colgante «Gasthaus zur Hölle»
        const sc = tex('innSign', 64, 16, (gg) => { px(gg, 0, 0, 64, 16, '#2a0c08'); px(gg, 0, 0, 64, 1, '#c9a227'); px(gg, 0, 15, 64, 1, '#c9a227'); gg.font = 'bold 9px serif'; gg.textAlign = 'center'; gg.fillStyle = '#ffb050'; gg.fillText('Gasthaus zur Hölle', 32, 11); });
        put(g, B(2, 2, 14), iron(), wd * 0.2, 40, 7);
        put(g, B(30, 8, 1), mat('innSignM', sc, { emissiveIntensity: 0.6 }), wd * 0.2, 34, 13);
        for (const sx of [-1, 1]) { put(g, B(3, 6, 3), iron(), sx * 15, 28, 2); flames(sx * 15, 31, 2.6, 10, 14, RED_FIRE, sx + 4, 0.9); }
      },

      // ---- Atlantis: la grieta del fondo del mar que baja al infierno ----
      abyss(m) {
        const r = m.r || 24;
        add(C(r, r * 0.6, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x0a0202, side: THREE.DoubleSide }), m.x, -6.8, m.z);
        add(C(r, r, 0.3, 20), new THREE.MeshBasicMaterial({ color: 0x120404 }), m.x, -13, m.z);
        // la boca de la grieta sobre la arena: negro en el centro, rojo encendido en el borde
        const ht = tex('abyssMouth', 32, 32, (g) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5) / 16; px(g, x, y, 1, 1, d > 0.92 ? '#ff6a1a' : d > 0.8 ? '#a01a08' : d > 0.6 ? '#3a0604' : '#080202'); } });
        add(C(r, r, 0.3, 24), new THREE.MeshBasicMaterial({ map: ht }), m.x, 0.25, m.z);
        add(new THREE.TorusGeometry(r, 1.4, 4, 24), glowM(0xff3a10), m.x, 0.4, m.z, 0, Math.PI / 2);
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; const me = add(new THREE.DodecahedronGeometry(3 + hash(k, 5) * 3, 0), flat('abyssRock', ['#2a1a18', '#3a2420'], 164, 4, 0.2), m.x + Math.cos(a) * (r + 4), 1.5, m.z + Math.sin(a) * (r + 4), a); me.scale.y = 0.6; }
        const glow = add(new THREE.CylinderGeometry(r * 0.9, r * 0.5, 50, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4a1a, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), m.x, 24, m.z);
        w.anims.push((t) => { glow.material.opacity = 0.1 + Math.sin(t * 1.5) * 0.04; glow.rotation.y = t * 0.2; });
      },

      // ---- Dentro de la posada ----
      hellBar(m) {
        const { x0, x1, z } = m, wd = x1 - x0, cx = (x0 + x1) / 2;
        add(B(wd, 14, 10), basalt(), cx, 7, z);
        add(B(wd + 2, 2, 12), flat('hbartop', ['#120808', '#1a0c0a'], 165, 4, 0.12), cx, 15, z);
        add(B(wd - 4, 0.6, 0.4), glowM(0xff3a10), cx, 9, z + 5.2);                          // runas
        for (let k = 0; k < Math.floor(wd / 18); k++) {
          const gx = x0 + 9 + k * 18;
          add(B(4, 4, 4), [bone(), bone(), bone(), bone(), skullM(), bone()], gx, 18, z + 1, k * 0.4);   // jarras-calavera
          add(C(1.4, 1.4, 0.4, 8), new THREE.MeshBasicMaterial({ color: 0xa01a10 }), gx, 20.1, z + 1);
        }
      },
      lavaHearth(m) {
        const { x, z } = m;
        const st = basalt();
        for (const sx of [-1, 1]) add(B(8, 34, 10), st, x + sx * 18, 17, z);
        add(B(46, 8, 12), st, x, 36, z);
        add(B(30, 3, 10), new THREE.MeshBasicMaterial({ map: lavaTex() }), x, 1.5, z + 1);
        flames(x, 2, z + 1, 30, 34, RED_FIRE, 1, 1.1);
        for (let k = -1; k <= 1; k++) add(B(5, 5, 5), [bone(), bone(), bone(), bone(), skullM(), bone()], x + k * 12, 42.5, z + 2, k * 0.3);
      },
      hellTable(m) {
        add(B(26, 3, 16), flat('hslab', ['#3a2a26', '#30221e'], 166, 4, 0.18), m.x, 11, m.z);
        for (const [dx, dz] of [[-10, -5], [10, -5], [-10, 5], [10, 5]]) add(B(2, 10, 2), bone(), m.x + dx, 5, m.z + dz);
        add(B(4, 4, 4), [bone(), bone(), bone(), bone(), skullM(), bone()], m.x + 4, 14.5, m.z);
        add(C(0.8, 0.8, 3, 6), flat('hcandle', ['#e8dcc0'], 167, 4, 0.4), m.x + 4, 18, m.z);
        flames(m.x + 4, 19.5, m.z, 6, 9, FIRE, m.x * 0.1, 0.7);
      },
      boneStool(m) {
        add(C(4, 4, 1.4, 8), flat('hseat', ['#3a1a14', '#4a2018'], 168, 4, 0.2), m.x, 8, m.z);
        for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; add(B(1.4, 8, 1.4), bone(), m.x + Math.cos(a) * 2.6, 4, m.z + Math.sin(a) * 2.6, 0, (Math.cos(a)) * 0.2, (Math.sin(a)) * 0.2); }
      },
      cauldron(m) {
        const { x, z } = m;
        add(C(9, 7, 11, 12, 1, true), iron(), x, 9, z);
        add(C(7, 7, 2, 12), iron(), x, 3.5, z);
        add(new THREE.TorusGeometry(9, 1, 4, 16), iron(), x, 14.5, z, 0, Math.PI / 2);
        const liq = new THREE.MeshBasicMaterial({ color: 0xc02a14 });
        add(C(8.4, 8.4, 0.6, 12), liq, x, 13.6, z);
        const bubbles = [];
        for (let k = 0; k < 5; k++) bubbles.push(add(new THREE.IcosahedronGeometry(1.2, 0), new THREE.MeshBasicMaterial({ color: 0xff6a3a }), x, 14, z));
        flames(x, 0, z, 20, 14, RED_FIRE, 2, 1);
        w.anims.push((t) => bubbles.forEach((b, k) => { const p = (t * 0.8 + k * 0.2) % 1; b.position.set(x + Math.cos(k * 1.7) * 4, 14 + p * 3, z + Math.sin(k * 1.7) * 4); b.scale.setScalar(1 - p); }));
      },
      chains(m) {
        const h = m.h || 30, top = m.top || 60;
        for (let y = top - h; y < top; y += 2.4) add(new THREE.TorusGeometry(1, 0.35, 4, 8), iron(), m.x, y, m.z, (y * 3) % 2 ? Math.PI / 2 : 0);
        add(new THREE.TorusGeometry(2.4, 0.5, 4, 10), iron(), m.x, top - h - 2, m.z, 0, 0, Math.PI / 2);
      },
    };
  });
})();
