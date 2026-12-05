// Personajes (NPC) de la taberna del mundo B1: figuras articuladas del mismo estilo que el héroe
// (cajas con texturas pixel art pequeñas, sombreado plano). Cada uno tiene su ropa, su postura
// (de pie, sentado en silla, taburete, banco o mecedora) y su animación: el tabernero seca jarras,
// la camarera recorre la sala con una bandeja, dos jugadores de cartas, un bardo con laúd, el abuelo
// con su pipa junto a la chimenea, un caballero en la barra, un mercader contando monedas y una
// viajera leyendo un mapa. Cuando el jugador se acerca, giran la cabeza para mirarlo.
// Se registran en G.Models3D; src/world3d.js los añade a su catálogo de modelos (kind: 'npc').
(function () {
  G.Models3D = G.Models3D || [];
  G.Models3D.push(function (ctx) {
    const { THREE, B, C, mat, tex, px, w, group } = ctx;

    // --- Utilidades ---
    const shade = (hex, f) => {
      const n = parseInt(hex.slice(1), 16);
      const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
      return '#' + ((1 << 24) | (ch(n >> 16) << 16) | (ch((n >> 8) & 255) << 8) | ch(n & 255)).toString(16).slice(1);
    };
    const solid = (col) => mat('npc' + col, tex('npc' + col, 4, 4, (g) => { px(g, 0, 0, 4, 4, col); px(g, 0, 0, 4, 1, shade(col, 1.15)); px(g, 0, 3, 4, 1, shade(col, 0.8)); }));
    const front = (side, f) => [side, side, side, side, f, side];          // otra cara delante (+z)
    const box = (parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); parent.add(me); return me;
    };
    const pivot = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const wrap = (a) => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    const lerpAng = (a, b, k) => a + wrap(b - a) * k;
    let shadowM = null;
    const shadow = (parent, r) => {
      shadowM = shadowM || new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
      const me = new THREE.Mesh(new THREE.CircleGeometry(r, 12), shadowM);
      me.rotation.x = -Math.PI / 2; me.position.y = 0.3; parent.add(me); return me;
    };
    // Reloj propio de cada personaje (las animaciones de la sala solo reciben t)
    const clock = () => { let last = null; return (t) => { const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; return dt; }; };

    // Cara 8x8: piel, flequillo, cejas, ojos, nariz, boca y, si lleva, barba
    const faceM = (s) => mat('npcFace_' + s.id, tex('npcFace_' + s.id, 8, 8, (g) => {
      px(g, 0, 0, 8, 8, s.skin);
      if (s.hairStyle !== 'bald') px(g, 0, 0, 8, s.fringe || 1, s.hair);
      if (s.wrinkles) { px(g, 1, 2, 2, 1, shade(s.skin, 0.86)); px(g, 5, 2, 2, 1, shade(s.skin, 0.86)); }
      const brow = s.browCol || shade(s.hair, 0.75);
      px(g, 1, 3, 2, 1, brow); px(g, 5, 3, 2, 1, brow);
      px(g, 1, 4, 2, 1, '#ffffff'); px(g, 5, 4, 2, 1, '#ffffff');
      px(g, 2, 4, 1, 1, s.eyes || '#2a2a3a'); px(g, 5, 4, 1, 1, s.eyes || '#2a2a3a');
      px(g, 3, 5, 2, 1, shade(s.skin, 0.84));
      if (s.blush) { px(g, 1, 5, 1, 1, '#e8948a'); px(g, 6, 5, 1, 1, '#e8948a'); }
      if (s.beard) {
        const bc = s.beardCol || s.hair;
        px(g, 0, 5, 1, 3, bc); px(g, 7, 5, 1, 3, bc); px(g, 1, 6, 6, 2, bc); px(g, 2, 5, 4, 1, bc);
        px(g, 3, 6, 2, 1, '#5a2a1a');
      } else if (s.mustache) {
        px(g, 2, 5, 4, 1, s.mustache); px(g, 3, 6, 2, 1, '#9a5a44');
      } else {
        px(g, 3, 6, 2, 1, s.lips || '#a0604a');
      }
    }));

    // ---------------------------------------------------------------------------
    // Figura articulada. Mira hacia +z. Brazo 0 = derecho (x negativa), brazo 1 = izquierdo.
    // ---------------------------------------------------------------------------
    function person(s) {
      const root = new THREE.Group();
      const body = pivot(root, 0, 0, 0);
      body.scale.setScalar(s.scale || 0.9);
      const skin = solid(s.skin), hair = solid(s.hair), shirt = solid(s.shirt), sleeve = solid(s.sleeve || s.shirt);
      const pants = solid(s.pants), boots = solid(s.boots || '#3a2416');
      const chestFront = s.front ? mat('npcFront_' + s.id, tex('npcFront_' + s.id, 16, 12, (g) => { px(g, 0, 0, 16, 12, s.shirt); s.front(g); })) : shirt;
      const HIP = 11.2;

      const hips = pivot(body, 0, HIP, 0);
      box(hips, B(6.6, 2.6, 4), pants, 0, 0, 0);
      box(hips, B(7, 1.1, 4.3), solid(s.belt || '#3a2416'), 0, 1, 0);
      let skirt = null;
      if (s.skirt) { skirt = pivot(hips, 0, 0.8, 0); box(skirt, C(3.7, 5.6, 9.2, 10), solid(s.skirt), 0, -4.4, 0); }
      if (s.apron) box(hips, B(5.4, s.skirt ? 7.6 : 7, 0.4), solid(s.apron), 0, -3.2, s.skirt ? 4.2 : (s.belly ? 2.6 : 2.3), s.skirt ? -0.28 : 0);

      const legs = [-1, 1].map((sd) => {
        const thigh = pivot(hips, sd * 1.7, -1, 0);
        box(thigh, B(2.5, 5, 2.7), pants, 0, -2.4, 0);
        const knee = pivot(thigh, 0, -4.9, 0);
        box(knee, B(2.3, 2.4, 2.5), pants, 0, -1.2, 0);
        box(knee, B(2.5, 2.6, 2.7), boots, 0, -3.4, 0);
        const foot = pivot(knee, 0, -4.6, 0);
        box(foot, B(2.6, 1.6, 4), boots, 0, -0.5, 0.7);
        return { thigh, knee, foot };
      });

      const torso = pivot(hips, 0, 1.4, 0);
      box(torso, B(6.2, 2.6, 3.8), shirt, 0, 1, 0);
      if (s.belly) box(torso, B(6.4, 3.8, 2.2), shirt, 0, 1.6, 1.8);
      const chest = pivot(torso, 0, 2.2, 0);
      box(chest, B(7.6, 5.6, 4.6), front(shirt, chestFront), 0, 2.8, 0);
      box(chest, B(1.6, 1, 1.6), skin, 0, 6, 0);                                  // cuello
      if (s.cape) box(chest, B(7.8, 10, 0.5), solid(s.cape), 0, 0.8, -2.6);
      if (s.tabard) { box(chest, B(4.4, 8.6, 0.4), solid(s.tabard), 0, 1.6, 2.45); box(chest, B(4.4, 8.6, 0.4), solid(s.tabard), 0, 1.6, -2.45); }

      // Cabeza
      const head = pivot(chest, 0, 6.2, 0.1);
      box(head, B(3.6, 4, 3.6), front(skin, faceM(s)), 0, 2, 0);
      const st = s.hairStyle || 'short';
      if (st === 'bald') {
        box(head, B(3.8, 1.6, 0.7), hair, 0, 2.6, -1.8);
        for (const sd of [-1, 1]) box(head, B(0.6, 1.6, 2.6), hair, sd * 1.85, 2.6, -0.5);
      } else {
        box(head, B(4, 1.2, 4), hair, 0, 4.3, -0.1);
        box(head, B(4, 2.8, 0.8), hair, 0, 3, -1.8);
        for (const sd of [-1, 1]) box(head, B(0.6, st === 'long' ? 4.4 : 2.2, 3), hair, sd * 1.9, st === 'long' ? 2.4 : 3.4, -0.3);
        if (st === 'long') box(head, B(4.2, 5.6, 0.9), hair, 0, 1.4, -1.9);
        if (st === 'bun') box(head, B(2.2, 2.2, 2.2), hair, 0, 4.4, -2.3);
        if (st === 'braid') { box(head, B(4.2, 3, 0.9), hair, 0, 2.6, -1.9); box(head, B(1.2, 6, 1.2), hair, 0, -1.4, -2.2, 0.15); box(head, B(1.4, 0.8, 1.4), solid('#c84a3a'), 0, -4.2, -2.6); }
      }
      if (s.bigBeard) box(head, B(3.4, 2.6, 1), solid(s.beardCol || s.hair), 0, 0.3, 1.7);
      if (s.hat === 'feather') {
        const hc = solid(s.hatCol || '#2a5a3a');
        box(head, B(5.4, 0.5, 5.4), hc, 0, 4.4, 0, 0, 0, 0.08);
        box(head, B(4.2, 1.8, 4.2), hc, 0, 5.2, -0.1, 0, 0, 0.08);
        box(head, B(0.4, 5.6, 1.2), solid('#d84a3a'), 1.9, 7, -1.4, -0.5, 0, -0.35);
      } else if (s.hat === 'hood') {
        const hc = solid(s.hatCol || '#3a5a2e');
        box(head, B(4.6, 0.8, 4.6), hc, 0, 4.6, -0.1);
        box(head, B(4.6, 4.8, 0.8), hc, 0, 2.4, -2.1);
        for (const sd of [-1, 1]) box(head, B(0.7, 4.6, 4.2), hc, sd * 2.2, 2.4, -0.2);
        box(head, B(4.6, 1, 1), hc, 0, 0.1, -1.8);
      } else if (s.hat === 'cap') {
        const hc = solid(s.hatCol || '#7a2a2a');
        box(head, B(4.4, 1.6, 4.4), hc, 0, 4.7, -0.1);
        box(head, B(4.6, 0.6, 4.6), solid(s.hatTrim || '#c9a227'), 0, 4, -0.1);
      } else if (s.hat === 'kerchief') {
        const hc = solid(s.hatCol || '#c8584a');
        box(head, B(4.3, 1, 4.3), hc, 0, 4.5, -0.1);
        box(head, B(4.3, 2, 0.6), hc, 0, 3.6, -2);
      }

      // Brazos
      const arms = [-1, 1].map((sd) => {
        const shoulder = pivot(chest, sd * 4.7, 4.8, 0);
        box(shoulder, B(2.4, 4.2, 2.5), sleeve, 0, -1.8, 0);
        const elbow = pivot(shoulder, 0, -3.9, 0);
        box(elbow, B(2.2, 3.6, 2.3), s.rolled ? skin : sleeve, 0, -1.7, 0);
        const hand = pivot(elbow, 0, -3.7, 0);
        box(hand, B(1.9, 1.9, 2.1), skin, 0, -0.6, 0);
        return { shoulder, elbow, hand };
      });
      return { root, body, hips, legs, torso, chest, head, arms, skirt, HIP };
    }

    // Sentado: la cadera baja hasta el asiento, muslos hacia delante y espinillas hacia abajo
    function sit(p, seatH) {
      p.hips.position.y = seatH / p.body.scale.x + 1.1;
      p.legs.forEach((L) => { L.thigh.rotation.x = -1.3; L.knee.rotation.x = 1.3; });
    }
    // Ciclo de caminar (como el del héroe, más sencillo)
    function walkPose(p, ph, amp) {
      const sn = Math.sin(ph), cs = Math.cos(ph);
      p.hips.position.y = p.HIP - 0.2 * amp + 0.45 * amp * Math.abs(cs);
      p.legs.forEach((L, i) => {
        const a = i ? -sn : sn, c = i ? -cs : cs;
        L.thigh.rotation.x = -a * 0.55 * amp;
        L.knee.rotation.x = amp * (0.1 + 0.8 * Math.max(0, c));
        L.foot.rotation.x = 0.12 * amp * Math.max(0, c);
      });
      if (p.skirt) p.skirt.rotation.x = Math.sin(ph * 2) * 0.03 * amp;
      p.torso.rotation.y = -sn * 0.1 * amp;
      return sn;
    }
    // Gira la cabeza hacia el jugador si está cerca y delante; si no, hacia idleYaw
    function look(p, st, x, z, yaw, idleYaw, dt, range = 64) {
      const pl = w.pl;
      let tgt = idleYaw, tx = st.idleX || 0;
      if (pl) {
        const dx = pl.x - x, dz = pl.y - z;
        if (dx * dx + dz * dz < range * range) {
          const rel = wrap(Math.atan2(dx, dz) - yaw);
          if (Math.abs(rel) < 2.1) { tgt = Math.max(-1.1, Math.min(1.1, rel)); tx = -0.08; }
        }
      }
      st.hy = (st.hy || 0) + (tgt - (st.hy || 0)) * Math.min(1, dt * 4);
      st.hx = (st.hx || 0) + (tx - (st.hx || 0)) * Math.min(1, dt * 4);
      p.head.rotation.y = st.hy;
      p.head.rotation.x = st.hx;
    }

    // --- Objetos que llevan en la mano o tienen delante ---
    const mugM = () => [solid('#8a5a33'), solid('#f4ecd8'), solid('#5a361e')];
    const mug = (parent, x, y, z) => {
      const g = pivot(parent, x, y, z);
      box(g, C(0.95, 0.95, 2, 8), mugM(), 0, 0, 0);
      box(g, B(0.4, 1.2, 0.8), solid('#5a361e'), 1.1, 0, 0);
      return g;
    };
    const card = (parent, x, y, z, rz, red) => box(parent, B(1.3, 1.9, 0.12), front(solid('#f4ecd8'), mat('npcCard' + (red ? 'R' : 'B'), tex('npcCard' + (red ? 'R' : 'B'), 4, 6, (g) => { px(g, 0, 0, 4, 6, '#f4ecd8'); px(g, 1, 1, 2, 3, red ? '#c83a3a' : '#2a2a3a'); px(g, 0, 0, 4, 1, '#d8cfb8'); }))), x, y, z, 0, 0, rz);
    // Sprite que sube y se desvanece (notas musicales, humo de la pipa)
    const floater = (map, size) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }));
      s.scale.set(size, size, 1); group.add(s); return s;
    };
    const noteTex = () => tex('npcNote', 8, 8, (g) => {
      px(g, 5, 0, 1, 6, '#ffe9a0'); px(g, 5, 0, 3, 1, '#ffe9a0'); px(g, 7, 1, 1, 2, '#ffe9a0');
      px(g, 2, 5, 4, 2, '#ffe9a0'); px(g, 3, 4, 2, 1, '#ffe9a0'); px(g, 3, 7, 2, 1, '#ffe9a0');
    });
    const puffTex = () => tex('npcPuff', 8, 8, (g) => { px(g, 2, 1, 4, 6, '#c8c4c0'); px(g, 1, 2, 6, 4, '#c8c4c0'); px(g, 3, 2, 2, 2, '#e8e4e0'); });

    // Coloca la figura en el mundo: grupo en (x, z) girado hacia yaw
    const place = (p, x, z, yaw, dz = 0) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; group.add(g);
      g.add(p.root); p.root.position.z = dz;
      return g;
    };
    const YAW = { down: 0, up: Math.PI, right: Math.PI / 2, left: -Math.PI / 2 };

    // ---------------------------------------------------------------------------
    // Los nueve personajes
    // ---------------------------------------------------------------------------
    const WHO = {
      // Bruno, el tabernero: detrás de la barra, seca una jarra con un trapo
      wirt(m) {
        const p = person({
          id: 'wirt', scale: 0.98, skin: '#e3a882', hair: '#6a3a1e', hairStyle: 'bald', beard: true, bigBeard: true, beardCol: '#7a4422',
          eyes: '#3a2a1a', shirt: '#cdbd9c', rolled: true, pants: '#4a3626', belly: true, apron: '#ece4d0',
          front: (g) => { px(g, 4, 0, 8, 12, '#ece4d0'); px(g, 4, 0, 1, 12, '#d6cdb8'); px(g, 11, 0, 1, 12, '#d6cdb8'); px(g, 2, 0, 2, 12, '#6a3a1e'); px(g, 12, 0, 2, 12, '#6a3a1e'); px(g, 7, 2, 2, 1, '#c9a227'); },
        });
        const yaw = YAW.down;
        place(p, m.x, m.z, yaw);
        const [R, L] = p.arms;
        mug(L.hand, 0, -1.4, 0.6);
        box(R.hand, B(1.6, 2.6, 1.6), solid('#e8e8e0'), 0, -1.6, 0.4, 0.3);   // trapo
        const st = {}, tick = clock();
        w.anims.push((t) => {
          const dt = tick(t);
          const br = Math.sin(t * 2);
          p.chest.position.y = 2.2 + br * 0.12;
          L.shoulder.rotation.set(-0.8, 0, -0.35); L.elbow.rotation.x = -1.05;
          R.shoulder.rotation.set(-0.85 + Math.sin(t * 5) * 0.16, 0, 0.42 + Math.cos(t * 5) * 0.14); R.elbow.rotation.x = -1.0;
          look(p, st, m.x, m.z, yaw, Math.sin(t * 0.4) * 0.35, dt, 80);
        });
      },

      // Greta, la camarera: recorre la sala con una bandeja; se para un momento en cada esquina
      // y, si el jugador se le pone delante, se detiene y lo mira
      kellnerin(m) {
        const p = person({
          id: 'kellnerin', scale: 0.86, skin: '#f0c8a8', hair: '#e8c060', hairStyle: 'bun', fringe: 2, eyes: '#3a6a3a', blush: true, lips: '#c06a5a',
          shirt: '#f2ece0', sleeve: '#f2ece0', pants: '#f0c8a8', boots: '#4a2e1a', skirt: '#2f6a4a', apron: '#f4f0e6', belt: '#2f6a4a',
          front: (g) => { px(g, 2, 3, 12, 9, '#2f6a4a'); px(g, 5, 3, 6, 9, '#f2ece0'); px(g, 6, 4, 4, 1, '#2f6a4a'); px(g, 6, 6, 4, 1, '#2f6a4a'); px(g, 6, 8, 4, 1, '#2f6a4a'); },
        });
        const path = m.path, n = path.length;
        const g = place(p, path[0][0], path[0][1], 0);
        shadow(g, 4.2);
        const [R, L] = p.arms;
        // bandeja con dos jarras, sujeta en alto con la mano izquierda
        const tray = pivot(p.chest, 5.4, 8.2, 6);
        box(tray, C(3.6, 3.4, 0.5, 12), solid('#a8a8b0'), 0, 0, 0);
        mug(tray, -1.2, 1.2, 0.6); mug(tray, 1.3, 1.2, -0.8);
        const st = { seg: 0, d: 0, wait: 0, yaw: 0, ph: 0, amp: 0 }, tick = clock();
        w.anims.push((t) => {
          const dt = tick(t);
          const a = path[st.seg], b = path[(st.seg + 1) % n];
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const pl = w.pl, x = g.position.x, z = g.position.z;
          const near = pl && Math.hypot(pl.x - x, pl.y - z) < 20;
          let moving = false, tgtYaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
          if (near) tgtYaw = Math.atan2(pl.x - x, pl.y - z);
          else if (st.wait > 0) st.wait -= dt;
          else {
            moving = true;
            st.d += 26 * dt;
            if (st.d >= len) { st.d = 0; st.seg = (st.seg + 1) % n; st.wait = 1.4; }
          }
          const k = len ? st.d / len : 0;
          const ca = path[st.seg], cb = path[(st.seg + 1) % n];
          if (!near) g.position.set(ca[0] + (cb[0] - ca[0]) * k, 0, ca[1] + (cb[1] - ca[1]) * k);
          st.yaw = lerpAng(st.yaw, tgtYaw, Math.min(1, dt * 8));
          g.rotation.y = st.yaw;
          st.amp += ((moving ? 1 : 0) - st.amp) * Math.min(1, dt * 8);
          st.ph += dt * 8.4 * st.amp;
          const sn = walkPose(p, st.ph, st.amp);
          p.chest.position.y = 2.2 + Math.sin(t * 2.3) * 0.1 * (1 - st.amp);
          R.shoulder.rotation.set(sn * 0.45 * st.amp, 0, 0.1); R.elbow.rotation.x = -0.3 - 0.2 * st.amp;
          L.shoulder.rotation.set(-1.3, 0, -0.08); L.elbow.rotation.x = -1.2;
          look(p, st, g.position.x, g.position.z, st.yaw, 0, dt, 40);
          if (m.it) { m.it.x = g.position.x; m.it.y = g.position.z; }
        });
      },

      // Jörg y Paul juegan a las cartas en una mesa redonda: abanico de cartas en la mano izquierda,
      // de vez en cuando uno tira una carta sobre la mesa; Paul se ríe echando la cabeza atrás
      karten(m) {
        const v = m.v || 0;
        const p = person(v === 0
          ? { id: 'karten0', scale: 0.9, skin: '#d8a07a', hair: '#3a2a1e', hairStyle: 'short', mustache: '#3a2a1e', eyes: '#2a2a2a', shirt: '#8a3a2a', sleeve: '#8a3a2a', pants: '#3e3428', hat: 'kerchief', hatCol: '#d8a040',
              front: (g) => { px(g, 7, 0, 2, 5, '#f0e0c0'); px(g, 6, 0, 4, 1, '#f0e0c0'); px(g, 0, 10, 16, 2, '#5a2418'); } }
          : { id: 'karten1', scale: 0.92, skin: '#b07850', hair: '#1e1a18', hairStyle: 'short', beard: true, beardCol: '#2a2420', eyes: '#2a1a10', shirt: '#4a6a8a', sleeve: '#4a6a8a', pants: '#3a3a40',
              front: (g) => { px(g, 0, 0, 3, 12, '#3a3020'); px(g, 13, 0, 3, 12, '#3a3020'); px(g, 7, 1, 2, 1, '#d8d0b0'); px(g, 7, 4, 2, 1, '#d8d0b0'); } });
        const yaw = YAW[m.facing];
        place(p, m.x, m.z, yaw, -0.8);
        sit(p, 7.2);
        const [R, L] = p.arms;
        for (let k = 0; k < 4; k++) card(L.hand, -0.9 + k * 0.6, -1.6, 1.3, (k - 1.5) * 0.3, (k + v) % 2 === 0);
        if (v === 0 && m.table) {     // cartas boca abajo y un par de monedas en la mesa
          const tg = pivot(group, m.table.x, 14.65, m.table.z);
          [[-3, 2, 0.3], [-1.5, 3, -0.4], [3, -2, 1.1], [4, 1, 0.2]].forEach(([cx, cz, r]) => box(tg, B(1.9, 0.12, 2.6), solid(r > 1 ? '#f4ecd8' : '#7a2a2a'), cx, 0, cz, 0, r, 0));
          box(tg, C(0.8, 0.8, 0.5, 8), solid('#e0b030'), 1, 0.2, 4);
          box(tg, C(0.8, 0.8, 0.5, 8), solid('#e0b030'), 1.3, 0.7, 4.2);
        }
        const st = {}, tick = clock();
        w.anims.push((t) => {
          const dt = tick(t);
          const ph = (t + v * 3.3) % 7;
          const slap = ph < 0.9 ? Math.sin((ph / 0.9) * Math.PI) : 0;
          p.chest.position.y = 2.2 + Math.sin(t * 2 + v) * 0.1;
          L.shoulder.rotation.set(-1.05, 0, -0.25); L.elbow.rotation.x = -1.0;
          R.shoulder.rotation.set(-1.1 - slap * 0.9, 0, 0.12); R.elbow.rotation.x = -0.45 + slap * 0.25;
          const laugh = v === 1 ? Math.max(0, Math.sin(t * 0.9) - 0.82) * 5.5 : 0;
          st.idleX = -laugh * 0.35 + 0.08;
          p.torso.rotation.x = 0.12 - laugh * 0.15;
          p.chest.rotation.z = laugh * Math.sin(t * 30) * 0.03;
          look(p, st, m.x, m.z, yaw, Math.sin(t * 0.3 + v) * 0.2, dt, 50);
        });
      },

      // Fritz, el bardo: de pie junto a la ventana tocando el laúd; las notas salen flotando
      barde(m) {
        const p = person({
          id: 'barde', scale: 0.9, skin: '#f0c098', hair: '#a84a22', hairStyle: 'long', eyes: '#2a4a7a', mustache: '#a84a22',
          shirt: '#c8a030', sleeve: '#b83a3a', pants: '#3a3a6a', boots: '#5a3a1e', hat: 'feather', hatCol: '#2a5a3a', belt: '#5a3a1e',
          front: (g) => { px(g, 0, 0, 8, 12, '#b83a3a'); px(g, 8, 0, 8, 12, '#c8a030'); px(g, 7, 0, 2, 12, '#5a3a1e'); for (let y = 1; y < 12; y += 3) px(g, 7, y, 2, 1, '#e8d080'); },
        });
        const yaw = m.ry;
        const g = place(p, m.x, m.z, yaw);
        shadow(g, 4.2);
        const [R, L] = p.arms;
        // laúd delante del pecho, con el mástil hacia su izquierda
        const lute = pivot(p.chest, 0.4, 1.8, 3.2);
        lute.rotation.set(0.15, 0, 0.75);
        const lw = solid('#b0702e');
        const bodyL = box(lute, new THREE.SphereGeometry(2.3, 8, 6), lw, 0, 0, 0); bodyL.scale.set(1, 1.25, 0.55);
        box(lute, C(0.7, 0.7, 0.2, 8), solid('#2a1a10'), 0, 0.6, 1.2, Math.PI / 2);
        box(lute, B(0.9, 6.4, 0.5), solid('#6a3a1a'), 0, 5.6, 0.2);
        box(lute, B(1.2, 1.6, 0.6), solid('#4a2a12'), 0, 9.2, 0, -0.5);
        box(lute, B(0.5, 7.5, 0.1), solid('#e8e0c0'), 0, 4.4, 0.6);
        const notes = [0, 1, 2].map(() => floater(noteTex(), 3.2));
        const st = {}, tick = clock();
        w.anims.push((t) => {
          const dt = tick(t);
          const sway = Math.sin(t * 2.4);
          p.hips.position.y = p.HIP + Math.abs(Math.sin(t * 4.8)) * 0.2;
          p.hips.rotation.z = sway * 0.04;
          p.chest.rotation.z = -sway * 0.04;
          p.legs[0].foot.rotation.x = -0.3 * Math.max(0, Math.sin(t * 4.8));
          R.shoulder.rotation.set(-0.55, 0, 0.6); R.elbow.rotation.x = -1.25 + Math.sin(t * 15) * 0.16;
          R.hand.rotation.z = Math.sin(t * 15) * 0.2;
          L.shoulder.rotation.set(-1.25, 0, -0.55); L.elbow.rotation.x = -0.9 + Math.sin(t * 3.1) * 0.08;
          st.idleX = Math.sin(t * 4.8) * 0.06;
          look(p, st, m.x, m.z, yaw, sway * 0.25, dt, 70);
          notes.forEach((s, k) => {
            const ph = (t * 0.45 + k / 3) % 1;
            s.position.set(m.x + Math.sin(ph * 6 + k * 2) * 4 + (k - 1) * 2, 27 + ph * 22, m.z + 2);
            s.material.opacity = Math.min(1, ph * 6) * (1 - ph) * 0.95;
            s.material.rotation = Math.sin(ph * 5 + k) * 0.3;
          });
        });
      },

      // Opa Otto: en una mecedora junto a la chimenea, fumando en pipa
      opa(m) {
        const p = person({
          id: 'opa', scale: 0.86, skin: '#e0b090', hair: '#e8e8e8', hairStyle: 'bald', beard: true, bigBeard: true, beardCol: '#f0f0f0', wrinkles: true,
          browCol: '#d8d8d8', eyes: '#4a4a5a', shirt: '#6a5a4a', sleeve: '#6a5a4a', pants: '#4a4038', boots: '#3a2a1e',
          front: (g) => { px(g, 0, 0, 5, 12, '#8a3a3a'); px(g, 11, 0, 5, 12, '#8a3a3a'); for (let y = 1; y < 12; y += 2) { px(g, 1, y, 3, 1, '#a85a4a'); px(g, 12, y, 3, 1, '#a85a4a'); } },
        });
        const yaw = m.ry;
        const g = place(p, m.x, m.z, yaw, -1);
        // mecedora: el conjunto entero se mece
        const chair = pivot(g, 0, 0, 0);
        chair.add(p.root);
        const wd = solid('#5a3a22'), cush = solid('#8a2a2a');
        for (const sd of [-1, 1]) {
          box(chair, B(1, 1.2, 13), wd, sd * 4.2, 0.9, -0.5);
          for (const lz of [-3.6, 3]) box(chair, B(1, 5, 1), wd, sd * 4.2, 3.6, lz);
          box(chair, B(1.2, 1, 8), wd, sd * 4.8, 10.5, -0.2);
          box(chair, B(1, 4, 1), wd, sd * 4.8, 8.5, 3.2);
        }
        box(chair, B(9.6, 1.2, 8.2), wd, 0, 6.6, -0.4);
        box(chair, B(8.6, 0.8, 7.4), cush, 0, 7.4, -0.4);
        box(chair, B(9.6, 14, 1.2), wd, 0, 13.4, -4.6, -0.12);
        box(chair, B(8.2, 9, 0.6), cush, 0, 13, -3.9, -0.12);
        sit(p, 7.6);
        p.torso.rotation.x = -0.12;
        const [R, L] = p.arms;
        // pipa en la mano derecha, con brasa
        const pipe = pivot(R.hand, 0, -1.2, 1);
        box(pipe, B(0.4, 0.4, 2.6), solid('#3a2416'), 0, 0, 0.6);
        box(pipe, C(0.6, 0.5, 1.3, 6), solid('#4a2e1a'), 0, 0.5, 2);
        const ember = box(pipe, B(0.7, 0.2, 0.7), new THREE.MeshBasicMaterial({ color: 0xff7a2a }), 0, 1.2, 2);
        const puffs = [0, 1, 2, 3].map(() => floater(puffTex(), 2.6));
        const tip = new THREE.Vector3();
        const st = {}, tick = clock();
        w.anims.push((t) => {
          const dt = tick(t);
          chair.rotation.x = Math.sin(t * 1.3) * 0.06;
          p.chest.position.y = 2.2 + Math.sin(t * 1.4) * 0.12;
          const ph = t % 9, up = ph < 2.6 ? Math.sin((ph / 2.6) * Math.PI) : 0;
          R.shoulder.rotation.set(-0.7 - up * 1.0, 0, 0.25 + up * 0.15); R.elbow.rotation.x = -0.9 - up * 1.0;
          L.shoulder.rotation.set(-0.55, 0, -0.1); L.elbow.rotation.x = -0.5;
          ember.material.color.setHex(up > 0.6 ? 0xffb050 : 0xc8501a);
          st.idleX = 0.15 - up * 0.1;
          look(p, st, m.x, m.z, yaw, Math.sin(t * 0.25) * 0.3, dt, 60);
          ember.getWorldPosition(tip);
          puffs.forEach((s, k) => {
            const q = (t * 0.35 + k / 4) % 1;
            s.position.set(tip.x + Math.sin(q * 4 + k) * 2, tip.y + 1 + q * 16, tip.z);
            s.material.opacity = Math.min(1, q * 5) * (1 - q) * 0.55;
            const sc = 1.6 + q * 3; s.scale.set(sc, sc, 1);
          });
        });
      },

      // Ritter Konrad: sentado en un taburete de la barra, con el yelmo al lado; bebe de vez en cuando
      ritter(m) {
        const p = person({
          id: 'ritter', scale: 0.93, skin: '#e8b890', hair: '#2a2420', hairStyle: 'short', eyes: '#3a5a8a', mustache: '#2a2420',
          shirt: '#8d96a2', sleeve: '#8d96a2', pants: '#5a5f68', boots: '#3a3a40', tabard: '#2a4a8a', cape: '#7a1e1e', belt: '#3a2416',
          front: (g) => { for (let y = 0; y < 12; y += 2) for (let x = (y / 2) % 2; x < 16; x += 2) px(g, x, y, 1, 1, '#a8b0bc'); px(g, 4, 0, 8, 12, '#2a4a8a'); px(g, 7, 2, 2, 7, '#e0c040'); px(g, 5, 4, 6, 2, '#e0c040'); },
        });
        const yaw = YAW[m.facing];
        place(p, m.x, m.z, yaw, -0.4);
        sit(p, 9.4);
        p.legs.forEach((L) => { L.thigh.rotation.x = -1.1; L.knee.rotation.x = 1.5; });
        // espada envainada en la cadera
        const sword = pivot(p.hips, 3.6, -0.5, 0);
        box(sword, B(0.9, 9, 1.4), solid('#3a2416'), 0, -3, 0.5, 0.35);
        box(sword, B(3, 0.6, 0.8), solid('#c9a227'), 0, 1.6, -0.6, 0.35);
        box(sword, B(0.7, 2.2, 0.7), solid('#5a3a22'), 0, 2.8, -1, 0.35);
        // yelmo sobre la barra, a su izquierda
        if (m.helm) {
          const hg = pivot(group, m.helm.x, 14, m.helm.z);
          const steel = solid('#9aa3ad');
          box(hg, C(2.6, 2.8, 4, 8), steel, 0, 2.2, 0);
          box(hg, new THREE.SphereGeometry(2.6, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), steel, 0, 4.2, 0);
          box(hg, B(3.6, 0.5, 0.4), solid('#1a1a20'), 0, 3, 2.6);
          box(hg, B(0.5, 2.8, 2.8), solid('#c83a3a'), 0, 7.2, -0.4);
        }
        const [R, L] = p.arms;
        const mg = mug(R.hand, 0, -1.4, 0.5);
        mg.rotation.y = Math.PI / 2;
        const st = {}, tick = clock();
        w.anims.push((t) => {
          const dt = tick(t);
          p.chest.position.y = 2.2 + Math.sin(t * 1.8) * 0.12;
          const ph = (t + 2) % 8, dr = ph < 2.2 ? Math.sin((ph / 2.2) * Math.PI) : 0;
          p.torso.rotation.x = 0.25 - dr * 0.2;
          R.shoulder.rotation.set(-1.15 - dr * 0.95, 0, 0.15 + dr * 0.15); R.elbow.rotation.x = -0.55 - dr * 1.2;
          L.shoulder.rotation.set(-0.6, 0, -0.15); L.elbow.rotation.x = -0.7;
          st.idleX = -dr * 0.35;
          look(p, st, m.x, m.z, yaw, Math.sin(t * 0.35) * 0.4, dt, 60);
        });
      },

      // Kaufmann Friedrich: en el banco de la mesa larga, contando monedas
      haendler(m) {
        const p = person({
          id: 'haendler', scale: 0.9, skin: '#e8b890', hair: '#8a8a8a', hairStyle: 'short', mustache: '#9a9a9a', eyes: '#3a2a1a', belly: true,
          shirt: '#5a2e6a', sleeve: '#5a2e6a', pants: '#3a2a3e', boots: '#2a1a14', hat: 'cap', hatCol: '#7a1e2a', hatTrim: '#c9a227', belt: '#c9a227',
          front: (g) => { px(g, 6, 0, 4, 12, '#c9a227'); px(g, 7, 0, 2, 12, '#7a3a8a'); px(g, 0, 0, 16, 1, '#e0c060'); },
        });
        const yaw = YAW[m.facing];
        place(p, m.x, m.z, yaw, -0.6);
        sit(p, 7.4);
        const [R, L] = p.arms;
        if (m.table) {      // montones de monedas y una bolsa delante
          const tg = pivot(group, m.table.x || m.x, 14, m.table.z);
          const gold = solid('#e0b030');
          [[-2.5, 0, 4], [0, -1, 6], [2.6, 0.5, 3]].forEach(([cx, cz, h]) => { for (let k = 0; k < h; k++) box(tg, C(0.9, 0.9, 0.45, 8), gold, cx + (k % 2) * 0.15, 0.25 + k * 0.45, cz); });
          box(tg, new THREE.SphereGeometry(1.8, 6, 5), solid('#8a6a3a'), 5.5, 1.5, -0.5);
          box(tg, C(0.5, 0.9, 1, 6), solid('#8a6a3a'), 5.5, 3.3, -0.5);
          box(tg, B(4, 0.1, 3), solid('#e8dcb8'), -6, 0.1, 0, 0, 0.2);   // libro de cuentas
        }
        const st = {}, tick = clock();
        w.anims.push((t) => {
          const dt = tick(t);
          p.torso.rotation.x = 0.38;
          p.chest.position.y = 2.2 + Math.sin(t * 1.9) * 0.1;
          const tap = Math.max(0, Math.sin(t * 3.2));
          const ph = t % 11, scratch = ph > 8 && ph < 10 ? Math.sin(((ph - 8) / 2) * Math.PI) : 0;
          R.shoulder.rotation.set(-1.25 + tap * 0.12 - scratch * 1.6, 0, 0.1 + scratch * 0.3); R.elbow.rotation.x = -0.35 - tap * 0.1 - scratch * 1.4;
          L.shoulder.rotation.set(-1.2, 0, -0.2); L.elbow.rotation.x = -0.45;
          st.idleX = 0.35 - scratch * 0.2;
          look(p, st, m.x, m.z, yaw, Math.sin(t * 0.5) * 0.15, dt, 50);
        });
      },

      // Anja, la viajera: con capa y capucha, estudia un mapa en una mesa
      reisende(m) {
        const p = person({
          id: 'reisende', scale: 0.86, skin: '#c89070', hair: '#5a3220', hairStyle: 'braid', fringe: 2, eyes: '#4a3a1a', lips: '#a85a4a',
          shirt: '#7a6a4a', sleeve: '#7a6a4a', pants: '#4a3e30', boots: '#4a2e1a', hat: 'hood', hatCol: '#3a5a2e', cape: '#3a5a2e', belt: '#5a3a1e',
          front: (g) => { px(g, 0, 0, 3, 12, '#3a5a2e'); px(g, 13, 0, 3, 12, '#3a5a2e'); px(g, 6, 0, 4, 2, '#e8d8b0'); px(g, 3, 9, 10, 1, '#5a3a1e'); px(g, 7, 9, 2, 1, '#c9a227'); },
        });
        const yaw = YAW[m.facing];
        place(p, m.x, m.z, yaw, -0.8);
        sit(p, 7.2);
        const [R, L] = p.arms;
        // mapa abierto entre las dos manos
        const map = pivot(p.chest, 0, 1.4, 6.4);
        map.rotation.x = -0.9;
        box(map, B(7.4, 4.8, 0.12), front(solid('#e8dcb8'), mat('npcMap', tex('npcMap', 12, 8, (g) => {
          px(g, 0, 0, 12, 8, '#e8dcb8'); px(g, 1, 1, 4, 3, '#7aa0c0'); px(g, 6, 4, 5, 3, '#8aa860'); px(g, 3, 5, 6, 1, '#a0522d'); px(g, 8, 2, 1, 1, '#c83a3a'); px(g, 0, 0, 12, 1, '#c8b890');
        }))), 0, 0, 0);
        const st = {}, tick = clock();
        w.anims.push((t) => {
          const dt = tick(t);
          p.chest.position.y = 2.2 + Math.sin(t * 2.1) * 0.1;
          p.torso.rotation.x = 0.1;
          const tr = Math.sin(t * 0.7) * 0.04;
          R.shoulder.rotation.set(-1.0 + tr, 0, 0.3); R.elbow.rotation.x = -0.75;
          L.shoulder.rotation.set(-1.0 - tr, 0, -0.3); L.elbow.rotation.x = -0.75;
          map.rotation.z = tr;
          st.idleX = 0.38;
          look(p, st, m.x, m.z, yaw, Math.sin(t * 0.2) * 0.15, dt, 60);
        });
      },
    };

    return {
      npc(m) { if (WHO[m.who]) WHO[m.who](m); },
    };
  });
})();
