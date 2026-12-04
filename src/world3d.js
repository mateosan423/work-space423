// Mundo 3D con texturas 2D (estilo «HD-2D») para las salas con room.mode3d (por ahora, solo las afueras).
// El suelo es la misma textura de nieve del mapa 2D; árboles, faroles, hoguera, etc. son sus mismos sprites
// de pixel art puestos de pie como carteles; la fachada de la taberna es una pared con tejado de verdad.
// Hay luces puntuales reales, niebla nocturna y nieve 3D cayendo.
// Al salir de la taberna la cámara empieza cenital (igual que la vista 2D) y se inclina mientras los
// sprites se levantan del suelo como un libro desplegable.
// La lógica (movimiento, colisiones, interacción) es la del juego 2D: aquí solo se dibuja.
(function () {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  const RES = 2;                       // se renderiza a media resolución y se amplía sin suavizado
  const FOV = 45;
  const PITCH0 = 1.56, PITCH1 = 0.72;  // ángulo de la cámara: casi cenital → inclinada (~41°)
  const DIST1 = 175;                   // distancia final de la cámara al jugador
  const TRANSITION = 1.9;              // segundos que dura la transformación
  const YAW1 = 0.38;                   // giro final de la cámara (~22°): así se ve la fachada de la taberna

  let loading = null, failed = false;
  function loadThree() {
    if (window.THREE) return Promise.resolve();
    if (!loading) {
      loading = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = THREE_URL;
        s.onload = res;
        s.onerror = () => { failed = true; rej(new Error('three.js no se pudo cargar')); };
        document.head.appendChild(s);
      });
    }
    return loading;
  }
  loadThree().catch(() => { /* sin 3D: las afueras se ven en 2D */ });

  let renderer = null, scene, camera, canvas, world = null;
  const worlds = new Map(); // escenas ya construidas, por sala
  let k = 0, active = false, enterAt = 0;
  let drag = null, userYaw = 0, userPitch = 0, userZoom = 1, hintEl = null;
  const camT = { x: 0, z: 0 };

  let glOk = null;
  function webglOk() {
    if (glOk !== null) return glOk;
    try { const c = document.createElement('canvas'); glOk = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { glOk = false; }
    return glOk;
  }

  function setup() {
    canvas = document.createElement('canvas');
    canvas.id = 'game3d';
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;image-rendering:pixelated;display:none;touch-action:none';
    const game = document.getElementById('game');
    game.after(canvas);
    G.Input.attachTouch(canvas);
    // Clic derecho + arrastrar: girar la cámara (y subirla o bajarla)
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 2) return;
      e.preventDefault();
      drag = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = 'grabbing';
    });
    addEventListener('mousemove', (e) => {
      if (!drag) return;
      userYaw -= (e.clientX - drag.x) * 0.006;
      userPitch = Math.max(-0.38, Math.min(0.62, userPitch + (e.clientY - drag.y) * 0.004));
      drag = { x: e.clientX, y: e.clientY };
      if (hintEl) hintEl.classList.add('gone');
    });
    addEventListener('mouseup', (e) => { if (e.button === 2 && drag) { drag = null; canvas.style.cursor = ''; } });
    addEventListener('blur', () => { drag = null; canvas.style.cursor = ''; });
    // Rueda: acercar o alejar la cámara
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); userZoom = Math.max(0.6, Math.min(1.6, userZoom * (e.deltaY > 0 ? 1.08 : 0.93))); }, { passive: false });
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    renderer.setPixelRatio(1);
    camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1200);
    const resize = () => {
      renderer.setSize(Math.ceil(innerWidth / RES), Math.ceil(innerHeight / RES), false);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
    };
    addEventListener('resize', resize);
    resize();
  }

  // ---------------------------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------------------------
  function canvasTex(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    return { c, g: c.getContext('2d'), tex };
  }
  const spriteMat = (tex) => new THREE.MeshPhongMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, specular: 0x000000, shininess: 0 });

  // Plano de pie con el pivote abajo; normales inclinadas hacia arriba para que las luces de los faroles
  // (que están en lo alto) iluminen bien los sprites
  function standGeo(w, h, below) {
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h / 2 - below, 0);
    const n = geo.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.62, 0.78);
    return geo;
  }

  let blobTex = null;
  function blob() {
    if (!blobTex) {
      const { c, g, tex } = canvasTex(32, 32);
      const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grd.addColorStop(0, 'rgba(10,16,40,0.55)'); grd.addColorStop(0.6, 'rgba(10,16,40,0.3)'); grd.addColorStop(1, 'rgba(10,16,40,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
      tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
      blobTex = tex; void c;
    }
    return blobTex;
  }
  function addBlob(group, x, z, rx, rz) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.3, z);
    group.add(m);
    return m;
  }

  let glowTex = null;
  function glowSprite(color, size) {
    if (!glowTex) {
      const { g, tex } = canvasTex(64, 64);
      const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(255,255,255,0.9)'); grd.addColorStop(0.25, 'rgba(255,255,255,0.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
      tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
      glowTex = tex;
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
    s.scale.set(size, size, 1);
    return s;
  }

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ---------------------------------------------------------------------------
  // Construir la escena a partir de la sala 2D
  // ---------------------------------------------------------------------------
  function build(room) {
    scene = new THREE.Scene();
    const W = room.pw, H = room.ph, d = room.w3d;
    const indoor = d.kind === 'indoor';
    const FOG = indoor ? 0x0b0706 : 0x0a1324;
    scene.background = new THREE.Color(FOG);
    scene.fog = indoor ? new THREE.Fog(FOG, 230, 600) : new THREE.Fog(FOG, 170, 520);
    const w = { room, scene, indoor, stands: [], anims: [], lights: [], glows: [], k: 0 };

    if (indoor) {
      // Interior: penumbra cálida (las antorchas hacen el resto)
      scene.add(new THREE.HemisphereLight(0x9a8aa0, 0x2a1c14, 0.5));
    } else {
      // Luz ambiente de noche (azulada) y luna
      scene.add(new THREE.HemisphereLight(0x7f93c8, 0x1c2234, 0.62));
      const moon = new THREE.DirectionalLight(0xa8b8ff, 0.32);
      moon.position.set(-160, 300, -220);
      scene.add(moon);
    }

    // Suelo: la textura del mapa 2D (fuera se redibuja para las huellas; dentro, para las puertas animadas)
    const gr = canvasTex(W, H);
    gr.g.drawImage(room.staticCanvas, 0, 0);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhongMaterial({ map: gr.tex, specular: 0x000000, shininess: 0 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(W / 2, 0, H / 2);
    scene.add(ground);
    w.ground = { ...gr, lastDraw: -1, count: -1 };

    // Interior: paredes de verdad (fondo con sus puertas, laterales y un murete delante)
    if (indoor) w.walls = buildWalls(room, d);

    // Nieve alrededor del mapa (hasta perderse en la niebla)
    if (!indoor) {
      const { g, tex } = canvasTex(64, 64);
      for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) {
        const n = hash(x, y);
        g.fillStyle = n < 0.33 ? '#cdd9e6' : n < 0.66 ? '#d3dfeb' : '#c7d4e2';
        g.fillRect(x, y, 2, 2);
        if (n > 0.97) { g.fillStyle = '#f2f7fc'; g.fillRect(x, y, 1, 1); }
      }
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(40, 40);
      const outer = new THREE.Mesh(new THREE.PlaneGeometry(2560, 2560), new THREE.MeshPhongMaterial({ map: tex, specular: 0x000000, shininess: 0 }));
      outer.rotation.x = -Math.PI / 2;
      outer.position.set(W / 2, -0.4, H / 2);
      scene.add(outer);
    }

    // Sprites de la sala puestos de pie
    const stands = new THREE.Group();
    scene.add(stands);
    const blobs = new THREE.Group();
    scene.add(blobs);
    w.blobs = blobs;
    for (const o of room.objects) {
      if (!o.bb) continue;
      const [x0, y0, x1, y1] = o.bb;
      const bw = x1 - x0, bh = y1 - y0;
      const ct = canvasTex(bw, bh);
      const paint = (t) => {
        ct.g.clearRect(0, 0, bw, bh);
        ct.g.save(); ct.g.translate(-x0, -y0); o.draw(ct.g, t); ct.g.restore();
        ct.tex.needsUpdate = true;
      };
      paint(0);
      const below = y1 - o.sortY;
      const mesh = new THREE.Mesh(standGeo(bw, bh, below), spriteMat(ct.tex));
      mesh.position.set((x0 + x1) / 2, 0, o.sortY);
      mesh.rotation.order = 'YXZ';
      stands.add(mesh);
      w.stands.push(mesh);
      mesh.userData.fixed = !!o.fixed;          // fijo: no gira con la cámara (la puerta de la mazmorra)
      if (o.anim) w.anims.push(paint);
      addBlob(blobs, (x0 + x1) / 2, o.sortY, Math.max(4, bw * 0.32), Math.max(2, bw * 0.14));
    }

    // Árboles de decoración fuera del mapa, para que el bosque siga hasta la niebla
    if (!indoor) {
      let seed = 7;
      const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      const ring = [];
      for (let i = 0; i < 260; i++) {
        const x = -260 + r() * (W + 520), z = -300 + r() * (H + 520);
        const inside = x > -6 && x < W + 6 && z > -6 && z < H + 6;
        if (inside || x < d.FW - 20) continue; // el lado izquierdo es la taberna
        ring.push({ x: Math.round(x), z: Math.round(z), h: 30 + Math.floor(r() * 18) });
      }
      for (const t of ring) {
        const tw = Math.max(5, Math.round(t.h * 0.4));
        const bw = tw * 2 + 10, bh = t.h + 8;
        const ct = canvasTex(bw, bh);
        ct.g.save(); ct.g.translate(-(t.x - tw - 3), -(t.z - t.h - 6)); d.pine(ct.g, t.x, t.z, t.h, r() < 0.5 ? '#1b3529' : '#1f3d30'); ct.g.restore();
        ct.tex.needsUpdate = true;
        const mesh = new THREE.Mesh(standGeo(bw, bh, 2), spriteMat(ct.tex));
        mesh.position.set(t.x + 2, 0, t.z);
        mesh.rotation.order = 'YXZ';
        stands.add(mesh);
        w.stands.push(mesh);
      }
    }

    // Jugador (se redibuja cada fotograma con su dirección y animación)
    {
      const ct = canvasTex(20, 24);
      const mesh = new THREE.Mesh(standGeo(20, 24, 2), spriteMat(ct.tex));
      mesh.rotation.order = 'YXZ';
      scene.add(mesh);
      w.player = { ...ct, mesh, blob: addBlob(scene, 0, 0, 6, 3) };
    }

    // Fachada de la taberna: pared de troncos con ventanas iluminadas, puerta y tejado nevado
    if (!indoor) {
      w.facade = buildFacade(d, H);
      scene.add(w.facade.group);
    }
    // Mausoleo de piedra detrás de la puerta de la mazmorra
    if (!indoor && d.crypt) {
      w.crypt = buildCrypt(d.crypt);
      scene.add(w.crypt);
    }

    // Luces
    for (const L of d.lights) {
      const pl = new THREE.PointLight(L.color, L.intensity, L.distance, 1.6);
      pl.position.set(L.x, L.h, L.z);
      scene.add(pl);
      w.lights.push({ pl, base: L.intensity, flicker: L.flicker || 0, seed: L.x * 0.37 + L.z * 0.11 });
      if (L.glow) {
        const s = glowSprite(L.color, L.glow);
        s.position.set(L.x, L.h + (L.h > 20 ? 2 : 4), L.z + 1);
        scene.add(s);
        w.glows.push({ s, size: L.glow, flicker: L.flicker || 0, seed: L.x * 0.21 });
      }
    }

    // Nieve 3D alrededor de la cámara
    if (!indoor) {
      const N = 2400;
      const pos = new Float32Array(N * 3), vel = new Float32Array(N), ph = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 600;
        pos[i * 3 + 1] = Math.random() * 200;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 600;
        vel[i] = 10 + Math.random() * 16;
        ph[i] = Math.random() * 6;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ color: 0xf0f6ff, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      scene.add(pts);
      w.snow = { pts, pos, vel, ph, N };
    }
    return w;
  }

  // Paredes de una sala interior (el pasillo). La pared del fondo usa la franja de arriba del mapa 2D,
  // con sus puertas y antorchas animadas (se redibuja cada fotograma); el murete de delante usa la franja
  // de abajo (puertas cerradas); las paredes laterales son de piedra y la izquierda tiene la puerta «Üben».
  function buildWalls(room, d) {
    const T = G.TILE, W = room.pw, H = room.ph, HW = d.wallH || 44, FRONT = 18;
    const group = new THREE.Group();
    scene.add(group);
    const comp = document.createElement('canvas');
    comp.width = W; comp.height = H;
    const cg = comp.getContext('2d');
    const wallMat = (tex) => new THREE.MeshPhongMaterial({ map: tex, specular: 0x000000, shininess: 0, side: THREE.DoubleSide });

    // Pared del fondo (de cara a la cámara) y murete de delante
    const back = canvasTex(W, 2 * T);
    const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, HW), wallMat(back.tex));
    backMesh.position.set(W / 2, HW / 2, 2 * T);
    group.add(backMesh);
    const front = canvasTex(W, T);
    // el murete mira a la cámara y ninguna antorcha lo ilumina de frente: brilla un poco por sí mismo
    const frontMat = wallMat(front.tex);
    frontMat.emissive = new THREE.Color(0xffffff); frontMat.emissiveMap = front.tex; frontMat.emissiveIntensity = 0.45;
    const frontMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, FRONT), frontMat);
    frontMesh.position.set(W / 2, FRONT / 2, H - T);
    group.add(frontMesh);

    // Paredes laterales de piedra
    function stones(g, len, h, seed) {
      g.fillStyle = '#2e2a27'; g.fillRect(0, 0, len, h);
      for (let y = 0, row = 0; y < h; y += 6, row++) {
        let x = -Math.floor(hash(row, seed) * 10) - (row % 2) * 6;
        while (x < len) {
          const bw = 10 + Math.floor(hash(x + 500, row + seed) * 9);
          const n = hash(x, row * 7 + seed);
          g.fillStyle = n < 0.33 ? '#57524e' : n < 0.66 ? '#4d4844' : '#615b56';
          g.fillRect(x, y, bw - 1, 5);
          g.fillStyle = '#6a645f'; g.fillRect(x, y, bw - 1, 1);
          x += bw;
        }
      }
      g.fillStyle = '#1e1b19'; g.fillRect(0, h - 3, len, 3);
    }
    const SZ0 = 2 * T, SZ1 = H - T, SL = SZ1 - SZ0;  // las laterales van de la pared del fondo al murete
    const left = canvasTex(SL, HW), right = canvasTex(SL, HW);
    stones(right.g, SL, HW, 11); right.tex.needsUpdate = true;
    const lcol = (z) => SZ1 - z;                     // pared izquierda: la textura va de sur a norte
    function paintLeft(open) {
      const g = left.g;
      stones(g, SL, HW, 3);
      if (d.leftDoor) {
        const c0 = lcol(d.leftDoor.y1), c1 = lcol(d.leftDoor.y0), top = HW - 32;
        g.fillStyle = '#1a0f0a'; g.fillRect(c0 - 3, top - 3, c1 - c0 + 6, HW - top + 3);
        g.fillStyle = '#77706a'; g.fillRect(c0 - 3, top - 3, c1 - c0 + 6, 3);
        g.fillStyle = '#77706a'; g.fillRect(c0 - 3, top, 2, HW - top); g.fillRect(c1 + 1, top, 2, HW - top);
        if (open > 0.05) {
          g.fillStyle = '#0b0706'; g.fillRect(c0, top, c1 - c0, HW - top);
          g.fillStyle = 'rgba(255,190,110,0.35)'; g.fillRect(c0, HW - 10, c1 - c0, 10);
          const leaf = Math.round((1 - open) * (c1 - c0));
          g.fillStyle = '#4e2f19'; g.fillRect(c0, top, leaf, HW - top);
        } else {
          g.fillStyle = '#6b4426'; g.fillRect(c0, top, c1 - c0, HW - top);
          for (let x = c0 + 3; x < c1; x += 4) { g.fillStyle = '#4e2f19'; g.fillRect(x, top, 1, HW - top); }
          g.fillStyle = '#2a2a2a'; g.fillRect(c0, top + 5, c1 - c0, 1); g.fillRect(c0, HW - 7, c1 - c0, 1);
          // placa con las tres gemas (der · die · das)
          const px = Math.round((c0 + c1) / 2) - 3;
          g.fillStyle = '#1a0f0a'; g.fillRect(px - 1, top + 8, 8, 6);
          g.fillStyle = '#efe6cf'; g.fillRect(px, top + 9, 6, 4);
          ['#3f7fd0', '#d04848', '#4fa04f'].forEach((c, i) => { g.fillStyle = c; g.fillRect(px + 1 + i * 2, top + 10, 1, 2); });
          g.fillStyle = '#c9a227'; g.fillRect(c1 - 4, top + 17, 2, 2);
        }
      }
      left.tex.needsUpdate = true;
    }
    paintLeft(0);
    const leftMesh = new THREE.Mesh(new THREE.PlaneGeometry(SL, HW), wallMat(left.tex));
    leftMesh.rotation.y = Math.PI / 2;               // mira hacia +x (hacia el pasillo)
    leftMesh.position.set(T, HW / 2, (SZ0 + SZ1) / 2);
    group.add(leftMesh);
    const rightMesh = new THREE.Mesh(new THREE.PlaneGeometry(SL, HW), wallMat(right.tex));
    rightMesh.rotation.y = -Math.PI / 2;             // mira hacia -x
    rightMesh.position.set(W - T, HW / 2, (SZ0 + SZ1) / 2);
    group.add(rightMesh);

    // Si la cámara gira y una pared queda entre ella y el jugador, se vuelve casi transparente
    function fade(mesh, on) {
      const m = mesh.material, target = on ? 0.15 : 1;
      m.opacity += (target - m.opacity) * 0.2;
      m.transparent = m.opacity < 0.99;
      m.depthWrite = !m.transparent;
    }

    let doorOpen = 0, drawn = 0;
    function update(t, player, dt, cam, ground) {
      // Mapa compuesto: estático + capas «under» (puertas que se abren al acercarse, antorchas)
      cg.drawImage(room.staticCanvas, 0, 0);
      for (const o of room.under) o.draw(cg, t, player, dt);
      back.g.clearRect(0, 0, W, 2 * T);
      back.g.drawImage(comp, 0, 0, W, 2 * T, 0, 0, W, 2 * T);
      back.tex.needsUpdate = true;
      front.g.drawImage(comp, 0, H - T, W, T, 0, 0, W, T);
      front.tex.needsUpdate = true;
      // Suelo: el mapa compuesto con las franjas de pared oscurecidas (las paredes ya son 3D)
      const fg = ground.g;
      fg.drawImage(comp, 0, 0);
      fg.fillStyle = '#0b0706';
      fg.fillRect(0, 0, W, 2 * T); fg.fillRect(0, H - T, W, T); fg.fillRect(0, 0, T, H); fg.fillRect(W - T, 0, T, H);
      ground.tex.needsUpdate = true;
      // Puerta «Üben» de la pared izquierda
      if (d.leftDoor) {
        const cy = (d.leftDoor.y0 + d.leftDoor.y1) / 2;
        const near = Math.abs(player.y - cy) < 22 && player.x < T + 28;
        doorOpen = Math.max(0, Math.min(1, doorOpen + (near ? 1 : -1) * dt * 6));
        const o = Math.round(doorOpen * 4) / 4;
        if (o !== drawn) { drawn = o; paintLeft(o); }
      }
      fade(backMesh, cam.z < 2 * T);
      fade(leftMesh, cam.x < T);
      fade(rightMesh, cam.x > W - T);
    }
    return { group, update };
  }

  // Mausoleo de la mazmorra: un bloque de piedra azulada (como el arco de la puerta) metido en el bosque,
  // con cornisa nevada, tejado a cuatro aguas cubierto de nieve y dos pináculos con calaveras.
  // c = { x, z0 (fondo), z1 (frente, justo detrás de la puerta), w (ancho), h (alto de los muros) }
  function buildCrypt(c) {
    const group = new THREE.Group();
    const W = c.w, H = c.h, D = c.z1 - c.z0, cz = (c.z0 + c.z1) / 2;
    const STONE = ['#4b5160', '#57606e', '#434856', '#505868'];
    // un poco de brillo propio: los muros que no miran a ninguna luz no se quedan negros
    const phong = (tex, extra) => new THREE.MeshPhongMaterial(Object.assign({ map: tex, specular: 0x000000, shininess: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.2 }, extra || {}));

    function stoneTex(w, h, seed, snowTop) {
      const t = canvasTex(w, h), g = t.g;
      g.fillStyle = '#262a33'; g.fillRect(0, 0, w, h);
      for (let y = h - 7, row = 0; y > -7; y -= 7, row++) {
        let x = -Math.floor(hash(row, seed) * 12) - (row % 2) * 6;
        while (x < w) {
          const bw = 9 + Math.floor(hash(x + 300, row + seed) * 8);
          g.fillStyle = STONE[Math.floor(hash(x, row * 5 + seed) * 4)];
          g.fillRect(x, y, bw - 1, 6);
          g.fillStyle = '#79828f'; g.fillRect(x, y, bw - 1, 1);
          if (hash(x + 7, row + seed) < 0.35) { g.fillStyle = '#353a46'; g.fillRect(x + 2 + Math.floor(hash(x, row) * (bw - 5)), y + 3, 3, 1); }
          x += bw;
        }
      }
      g.fillStyle = '#1a1d24'; g.fillRect(0, h - 2, w, 2);                       // zócalo en sombra
      for (let x = 0; x < w; x += 3) {                                            // nieve amontonada al pie
        const sh = 2 + Math.floor(hash(x, seed + 9) * 3);
        g.fillStyle = '#dfe8f2'; g.fillRect(x, h - sh, 3, sh);
      }
      if (snowTop) {
        g.fillStyle = '#eef4f9'; g.fillRect(0, 0, w, 3);
        for (let x = 0; x < w; x += 2) if (hash(x, seed + 3) < 0.4) { g.fillStyle = '#d8e4f0'; g.fillRect(x, 3, 1, 1 + Math.floor(hash(x, seed) * 3)); }
      }
      // musgo helado y grietas
      for (let i = 0; i < w * h / 60; i++) { g.fillStyle = hash(i, seed + 1) < 0.5 ? '#2f3540' : '#5e6878'; g.fillRect(Math.floor(hash(i, seed + 2) * w), Math.floor(hash(i, seed + 4) * h), 1, 1); }
      t.tex.needsUpdate = true;
      return t.tex;
    }
    function snowTex(w, h, seed) {
      const t = canvasTex(w, h), g = t.g;
      for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
        const n = hash(x + seed, y);
        g.fillStyle = n < 0.33 ? '#dfe8f2' : n < 0.66 ? '#e8eff7' : '#d4dfeb';
        g.fillRect(x, y, 2, 2);
        if (n > 0.96) { g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); }
      }
      t.tex.needsUpdate = true;
      return t.tex;
    }
    const dark = new THREE.MeshBasicMaterial({ color: 0x0a0c12 });

    // Cuerpo: muros laterales, trasero y frontal (el frontal asoma por los huecos de la puerta)
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [
      phong(stoneTex(D, H, 11)), phong(stoneTex(D, H, 23)), phong(snowTex(W, D, 5)), dark,
      phong(stoneTex(W, H, 37)), phong(stoneTex(W, H, 41)),
    ]);
    body.position.set(c.x, H / 2, cz);
    group.add(body);

    // Contrafuertes en las esquinas de atrás y en medio de los lados
    for (const [bx, bz] of [[-W / 2, c.z0 + 4], [W / 2, c.z0 + 4], [-W / 2, cz], [W / 2, cz]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(8, H + 4, 8), [
        phong(stoneTex(8, H + 4, 51)), phong(stoneTex(8, H + 4, 52)), phong(snowTex(8, 8, 9)), dark,
        phong(stoneTex(8, H + 4, 53)), phong(stoneTex(8, H + 4, 54)),
      ]);
      b.position.set(c.x + bx, (H + 4) / 2, bz);
      group.add(b);
    }

    // Cornisa nevada
    const corn = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 5, D + 4), [
      phong(stoneTex(D + 4, 5, 61, true)), phong(stoneTex(D + 4, 5, 62, true)), phong(snowTex(W + 6, D + 4, 7)), dark,
      phong(stoneTex(W + 6, 5, 63, true)), phong(stoneTex(W + 6, 5, 64, true)),
    ]);
    corn.position.set(c.x, H + 2.5, cz - 1);
    group.add(corn);

    // Tejado a cuatro aguas (pirámide de 4 caras) cubierto de nieve
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1), phong(snowTex(64, 64, 13), { flatShading: true }));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(W - 2, 20, D - 4);
    roof.position.set(c.x, H + 5 + 10, cz - 2);
    group.add(roof);
    // vigas de piedra que asoman en las aristas del tejado
    const ridgeMat = phong(stoneTex(4, 32, 71));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const A = new THREE.Vector3(c.x + sx * (W - 2) / 2, H + 5, cz - 2 + sz * (D - 4) / 2);
      const B = new THREE.Vector3(c.x, H + 25, cz - 2);
      const dir = B.clone().sub(A);
      const r = new THREE.Mesh(new THREE.BoxGeometry(3, dir.length(), 3), ridgeMat);
      r.position.copy(A).add(B).multiplyScalar(0.5);
      r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      group.add(r);
    }

    // Pináculos en las esquinas de delante, con una calavera de piedra encima
    const skullTex = (() => {
      const t = canvasTex(8, 8), g = t.g;
      g.fillStyle = '#d8cdb5'; g.fillRect(1, 0, 6, 6); g.fillRect(2, 6, 4, 2);
      g.fillStyle = '#1a1210'; g.fillRect(2, 2, 1, 2); g.fillRect(5, 2, 1, 2); g.fillRect(3, 6, 1, 1); g.fillRect(4, 5, 1, 1);
      t.tex.needsUpdate = true;
      return t.tex;
    })();
    for (const sx of [-1, 1]) {
      const px = c.x + sx * (W / 2 - 1), pz = c.z1 - 4;
      const col = new THREE.Mesh(new THREE.BoxGeometry(7, 16, 7), [
        phong(stoneTex(7, 16, 81, true)), phong(stoneTex(7, 16, 82, true)), phong(snowTex(7, 7, 3)), dark,
        phong(stoneTex(7, 16, 83, true)), phong(stoneTex(7, 16, 84, true)),
      ]);
      col.position.set(px, H + 8, pz);
      group.add(col);
      const sk = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 6), phong(skullTex));
      sk.position.set(px, H + 19, pz);
      group.add(sk);
    }
    return group;
  }

  function buildFacade(d, H) {
    const group = new THREE.Group();
    const HW = 46;                         // alto de la pared
    const z0 = -60, z1 = H + 60, len = z1 - z0;
    const col = (z) => z1 - z;             // columna de la textura para una z del mundo
    const ct = canvasTex(len, HW);
    let doorDrawn = -1;

    function paint(open) {
      const g = ct.g;
      g.clearRect(0, 0, len, HW);
      g.fillStyle = '#3a2416'; g.fillRect(0, 0, len, HW);
      for (let y = 0; y < HW; y += 5) { g.fillStyle = '#2b1a10'; g.fillRect(0, y, len, 1); }
      for (let y = 2; y < HW; y += 5) for (let x = (y % 10) * 2; x < len; x += 23) { g.fillStyle = '#4a2e1c'; g.fillRect(x, y, 9, 1); }
      g.fillStyle = '#5a5450'; g.fillRect(0, HW - 6, len, 6);                // zócalo de piedra
      for (let x = 0; x < len; x += 7) { g.fillStyle = '#3c3835'; g.fillRect(x, HW - 6, 1, 6); }
      g.fillStyle = '#dfe9f2'; g.fillRect(0, 0, len, 2);                      // nieve en el alero
      for (let x = 2; x < len; x += 5) { const l = 2 + Math.floor(hash(x, 3) * 4); g.fillStyle = '#cfe2f2'; g.fillRect(x, 2, 1, l); } // carámbanos
      // ventanas
      for (const [a, b] of d.windows) {
        const c0 = col(b), c1 = col(a);
        g.fillStyle = '#1a0f0a'; g.fillRect(c0 - 1, 12, c1 - c0 + 2, 18);
        g.fillStyle = '#ffd27a'; g.fillRect(c0, 13, c1 - c0, 16);
        g.fillStyle = '#fff0c0'; g.fillRect(c0, 13, c1 - c0, 4);
        g.fillStyle = '#1a0f0a'; g.fillRect(Math.round((c0 + c1) / 2), 13, 1, 16); g.fillRect(c0, 21, c1 - c0, 1);
        g.fillStyle = '#e8f0f8'; g.fillRect(c0 - 2, 30, c1 - c0 + 4, 2);
      }
      // puerta
      const dc0 = col(d.DY1), dc1 = col(d.DY0);
      g.fillStyle = '#1a0f0a'; g.fillRect(dc0 - 2, HW - 36, dc1 - dc0 + 4, 36);
      g.fillStyle = '#77706a'; g.fillRect(dc0 - 2, HW - 36, dc1 - dc0 + 4, 3);
      if (open > 0.05) {
        g.fillStyle = '#ffcf8a'; g.fillRect(dc0, HW - 33, dc1 - dc0, 33);
        g.fillStyle = '#f0a050'; g.fillRect(dc0, HW - 12, dc1 - dc0, 12);
        const leaf = Math.round((1 - open) * (dc1 - dc0) / 2);
        g.fillStyle = '#4e2f19'; g.fillRect(dc0, HW - 33, leaf, 33); g.fillRect(dc1 - leaf, HW - 33, leaf, 33);
      } else {
        g.fillStyle = '#6b4426'; g.fillRect(dc0, HW - 33, dc1 - dc0, 33);
        for (let x = dc0 + 3; x < dc1; x += 4) { g.fillStyle = '#4e2f19'; g.fillRect(x, HW - 33, 1, 33); }
        g.fillStyle = '#2a2a2a'; g.fillRect(dc0, HW - 27, dc1 - dc0, 1); g.fillRect(dc0, HW - 10, dc1 - dc0, 1);
        g.fillStyle = '#1a0f0a'; g.fillRect(Math.round((dc0 + dc1) / 2), HW - 33, 1, 33);
        g.fillStyle = '#c9a227'; g.fillRect(Math.round((dc0 + dc1) / 2) - 3, HW - 18, 2, 2); g.fillRect(Math.round((dc0 + dc1) / 2) + 2, HW - 18, 2, 2);
      }
      // letrero con la jarra y farol de pared
      const sc = dc0 + 4;
      g.fillStyle = '#1a0f0a'; g.fillRect(sc - 1, 4, 14, 10);
      g.fillStyle = '#8b5a32'; g.fillRect(sc, 5, 12, 8);
      g.fillStyle = '#c9b48a'; g.fillRect(sc + 4, 7, 4, 4); g.fillStyle = '#f4ecd8'; g.fillRect(sc + 4, 7, 4, 1); g.fillRect(sc + 8, 8, 1, 2);
      const lc = col(d.DY1 + 8);
      g.fillStyle = '#1a0f0a'; g.fillRect(lc - 3, HW - 30, 6, 9);
      g.fillStyle = '#ffd27a'; g.fillRect(lc - 2, HW - 29, 4, 7);
      g.fillStyle = '#fff3b0'; g.fillRect(lc - 1, HW - 28, 2, 4);
      ct.tex.needsUpdate = true;
    }
    paint(0);

    const wall = new THREE.Mesh(new THREE.PlaneGeometry(len, HW), new THREE.MeshPhongMaterial({ map: ct.tex, specular: 0x000000, shininess: 0 }));
    wall.rotation.y = Math.PI / 2;           // mira hacia +x (hacia el bosque)
    wall.position.set(d.FW, HW / 2, (z0 + z1) / 2);
    group.add(wall);

    // Cuerpo del edificio (detrás de la pared) y tejado nevado a dos aguas
    const body = new THREE.Mesh(new THREE.BoxGeometry(120, HW, len), new THREE.MeshPhongMaterial({ color: 0x2b1a10, specular: 0 }));
    body.position.set(d.FW - 60.5, HW / 2, (z0 + z1) / 2);
    group.add(body);
    const rt = canvasTex(64, 64);
    // Tejas bajo la nieve: hileras paralelas al alero (el alero es el borde derecho de la textura)
    for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) { const n = hash(x + 99, y); rt.g.fillStyle = n < 0.5 ? '#e4ecf5' : n < 0.85 ? '#dbe5ef' : '#cfdbe8'; rt.g.fillRect(x, y, 2, 2); }
    for (let x = 4; x < 60; x += 8) {
      rt.g.fillStyle = '#9fb0c6'; rt.g.fillRect(x, 0, 1, 64);                       // sombra bajo cada hilera
      for (let y = (x % 16 ? 0 : 4); y < 64; y += 8) { rt.g.fillStyle = '#7d6a5a'; rt.g.fillRect(x - 2, y, 2, 1); } // tejas asomando
    }
    rt.g.fillStyle = '#5a3a22'; rt.g.fillRect(60, 0, 4, 64);                         // borde del alero
    rt.g.fillStyle = '#f4f8fb'; rt.g.fillRect(58, 0, 2, 64);
    rt.tex.wrapS = rt.tex.wrapT = THREE.RepeatWrapping;
    rt.tex.repeat.set(1, len / 64);
    const slope = new THREE.Mesh(new THREE.PlaneGeometry(58, len), new THREE.MeshPhongMaterial({ map: rt.tex, specular: 0x000000, shininess: 0, side: THREE.DoubleSide }));
    slope.rotation.x = -Math.PI / 2;
    slope.rotation.order = 'YXZ';
    slope.rotation.z = 0;
    const roof = new THREE.Group();
    roof.add(slope);
    slope.position.set(-29, 0, 0);
    roof.rotation.z = -0.62;                 // inclinado: sube hacia el interior del edificio
    roof.position.set(d.FW + 6, HW - 1, (z0 + z1) / 2);
    group.add(roof);

    // Chimenea de piedra con humo
    const chz = d.DCY - 70, chx = d.FW - 30, chy = HW - 1 + Math.sin(0.62) * 36;
    const chim = new THREE.Mesh(new THREE.BoxGeometry(12, 30, 12), new THREE.MeshPhongMaterial({ color: 0x5f5955, specular: 0 }));
    chim.position.set(chx, chy + 6, chz);
    group.add(chim);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(15, 3, 15), new THREE.MeshPhongMaterial({ color: 0xe8f0f8, specular: 0 }));
    cap.position.set(chx, chy + 22, chz);
    group.add(cap);
    const puffs = [];
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite(0xffffff, 1).material.map, color: 0x8a92a8, transparent: true, depthWrite: false, opacity: 0.4 }));
      group.add(s);
      puffs.push(s);
    }
    function smoke(t, rise) {
      puffs.forEach((s, i) => {
        const p = (t * 0.22 + i / puffs.length) % 1;
        s.position.set(chx + Math.sin(t * 0.8 + i) * 3 + p * 22, chy + 26 + p * 70, chz - p * 14);
        const sz = 8 + p * 26;
        s.scale.set(sz, sz, 1);
        s.material.opacity = (1 - p) * 0.38 * rise;
      });
    }

    return {
      group, HW, smoke,
      setDoor(open) {
        const o = Math.round(open * 4) / 4;
        if (o !== doorDrawn) { doorDrawn = o; paint(o); }
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Dibujo de cada fotograma
  // ---------------------------------------------------------------------------
  const ease = (x) => x * x * (3 - 2 * x);

  // Hacia dónde se ve al personaje según la cámara: se pasa su dirección en el mundo
  // (player.fx, player.fy) al espacio de la pantalla. Si la cámara gira, el sprite gira con ella.
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function viewDir(player, yaw) {
    const [fx, fy] = player.fx !== undefined ? [player.fx, player.fy] : DIRV[player.dir];
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const sx = fx * c - fy * s, sy = fx * s + fy * c;
    if (Math.abs(sx) > Math.abs(sy)) return sx > 0 ? 'right' : 'left';
    return sy > 0 ? 'down' : 'up';
  }

  // Aviso de los controles de cámara al salir
  function showHint() {
    if (matchMedia('(pointer: coarse)').matches) return;
    if (!hintEl) {
      hintEl = document.createElement('div');
      hintEl.id = 'cam-hint';
      hintEl.innerHTML = '<b>Clic derecho</b> + arrastrar: girar la cámara · <b>Rueda</b>: acercar';
      document.body.appendChild(hintEl);
    }
    hintEl.classList.remove('gone');
    clearTimeout(showHint.t);
    showHint.t = setTimeout(() => hintEl.classList.add('gone'), 7000);
  }

  function render(room, player, t, dt) {
    if (!renderer) setup();
    if (!world || world.room !== room) {
      world = worlds.get(room.id) || build(room);   // cada sala construye su escena una sola vez
      worlds.set(room.id, world);
    }
    scene = world.scene;
    if (!active) {
      active = true;
      showHint();
      enterAt = t;
      camT.x = player.x; camT.z = player.y;
      userYaw = 0; userPitch = 0;
    }
    canvas.style.display = 'block';
    const w = world, d = room.w3d;

    // Progreso de la transformación 2D → 3D
    k = Math.min(1, (t - enterAt) / TRANSITION);
    const e = ease(k);
    const lie = (1 - ease(Math.min(1, k * 1.25))) * (Math.PI / 2);   // los sprites se levantan un poco antes
    const yaw = (d.yaw !== undefined ? d.yaw : YAW1) * e + userYaw;
    G.Input.yaw = yaw;
    for (const m of w.stands) { m.rotation.x = -lie; m.rotation.y = m.userData.fixed ? 0 : yaw; m.position.y = lie > 0.01 ? 0.25 : 0; }
    w.player.mesh.rotation.x = -lie; w.player.mesh.rotation.y = yaw;
    const rise = ease(Math.min(1, k * 1.15));
    const shell = w.indoor ? w.walls.group : w.facade.group;
    shell.scale.y = Math.max(0.02, rise);
    shell.visible = rise > 0.06;
    if (w.facade && w.facade.smoke) w.facade.smoke(t, rise);
    if (w.crypt) { w.crypt.scale.y = Math.max(0.02, rise); w.crypt.visible = rise > 0.06; }
    w.blobs.visible = k > 0.6;

    // Cámara: sigue al jugador con suavizado
    const sm = 1 - Math.exp(-dt * 6);
    camT.x += (player.x - camT.x) * sm;
    camT.z += (player.y - camT.z) * sm;
    // Zonas de cámara: cerca de algo muy alto (la puerta del demonio) la cámara baja y mira más arriba
    let zt = 0, zPitch = 0, zLift = 0;
    for (const Z of d.camZones || []) {
      const dd = Math.hypot(player.x - Z.x, player.y - Z.z);
      const f = Math.max(0, Math.min(1, (Z.r - dd) / (Z.r * 0.5)));
      if (f > zt) { zt = f; zPitch = Z.pitch; zLift = Z.lift; }
    }
    w.zone = (w.zone || 0) + (zt - (w.zone || 0)) * (1 - Math.exp(-dt * 2.5));
    if (zt > 0) { w.zPitch = zPitch; w.zLift = zLift; }
    const zk = w.zone * e;
    const basePitch = PITCH1 + ((w.zPitch || PITCH1) - PITCH1) * zk;
    const pitch = Math.max(0.3, Math.min(PITCH0, PITCH0 + (basePitch + userPitch * e - PITCH0) * e));
    // Distancia inicial: la que encuadra lo mismo que la vista 2D (12 casillas de alto)
    const dist0 = (G.VIEW_TILES_TALL * G.TILE / 2) / Math.tan((FOV / 2) * Math.PI / 180);
    const dist = (dist0 + (DIST1 - dist0) * e) * (1 + (userZoom - 1) * e);
    const ty = 10 * e + (w.zLift || 0) * zk;
    const hd = Math.cos(pitch) * dist;
    camera.position.set(camT.x + Math.sin(yaw) * hd, ty + Math.sin(pitch) * dist, camT.z + Math.cos(yaw) * hd);
    camera.lookAt(camT.x, ty, camT.z - 8 * (1 - e));

    // Jugador
    {
      const p = w.player;
      p.g.clearRect(0, 0, 20, 24);
      G.drawCharacter(p.g, 10, 22, viewDir(player, yaw), player.anim, player.moving, G.palettes.player);
      p.tex.needsUpdate = true;
      p.mesh.position.set(player.x, 0, player.y);
      p.blob.position.set(player.x, 0.35, player.y);
    }

    // Sprites animados (faroles, hoguera, muñeco de nieve)
    for (const paint of w.anims) paint(t);

    if (w.indoor) {
      // Interior: paredes, puertas animadas y suelo
      w.walls.update(t, player, dt, camera.position, w.ground);
    } else {
      // Puerta de la taberna
      const near = Math.abs(player.y - d.DCY) < 22 && player.x < d.FW + 28;
      w.doorOpen = Math.max(0, Math.min(1, (w.doorOpen || 0) + (near ? 1 : -1) * dt * 6));
      w.facade.setDoor(w.doorOpen);
    }

    // Huellas en el suelo (se redibuja unas pocas veces por segundo)
    if (d.prints && (d.prints.length !== w.ground.count || t - w.ground.lastDraw > 0.6)) {
      const g = w.ground.g;
      g.drawImage(room.staticCanvas, 0, 0);
      for (const p of d.prints) {
        const a = 1 - (t - p.t) / 30;
        if (a <= 0) continue;
        g.globalAlpha = a * 0.55;
        g.fillStyle = '#8597b0';
        g.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
      }
      g.globalAlpha = 1;
      w.ground.tex.needsUpdate = true;
      w.ground.count = d.prints.length;
      w.ground.lastDraw = t;
    }

    // Luces que titilan
    const f6 = t * 9;
    for (const L of w.lights) L.pl.intensity = L.base * (1 + L.flicker * (Math.sin(f6 + L.seed) * 0.6 + Math.sin(f6 * 1.7 + L.seed * 2) * 0.4)) * (0.3 + 0.7 * e);
    for (const G2 of w.glows) { const s = G2.size * (1 + G2.flicker * Math.sin(f6 * 1.3 + G2.seed)); G2.s.scale.set(s, s, 1); G2.s.material.opacity = 0.55 * e; }

    // Nieve
    if (w.snow) {
      const s = w.snow, pos = s.pos;
      for (let i = 0; i < s.N; i++) {
        let y = pos[i * 3 + 1] - s.vel[i] * dt;
        let x = pos[i * 3] + (-4 + Math.sin(t * 1.2 + s.ph[i]) * 6) * dt;
        let z = pos[i * 3 + 2];
        if (y < 0) { y += 200; x = camT.x + (Math.random() - 0.5) * 600; z = camT.z + (Math.random() - 0.5) * 600; }
        if (x < camT.x - 300) x += 600; else if (x > camT.x + 300) x -= 600;
        if (z < camT.z - 300) z += 600; else if (z > camT.z + 300) z -= 600;
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      }
      s.pts.geometry.attributes.position.needsUpdate = true;
      s.pts.material.opacity = 0.9 * e + 0.2;
    }

    renderer.render(scene, camera);
  }

  function hide() {
    if (!active) return;
    active = false;
    k = 0;
    if (canvas) canvas.style.display = 'none';
    if (hintEl) hintEl.classList.add('gone');
    drag = null;
    G.Input.yaw = 0;
  }

  G.World3D = {
    // ¿Se puede dibujar en 3D? (three.js cargado y WebGL disponible)
    available: () => !failed && !!window.THREE && webglOk(),
    render, hide,
    progress: () => k,
    isActive: () => active,
  };
})();
