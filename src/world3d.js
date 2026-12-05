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

  // Altura del suelo bajo un modelo (m.gy la fija a mano; si no, la de la sala; 0 en las salas planas)
  const groundY = (d, m) => (m.gy !== undefined ? m.gy : d && d.heightAt ? d.heightAt(m.x, m.z) : 0);

  // ---------------------------------------------------------------------------
  // Construir la escena a partir de la sala 2D
  // ---------------------------------------------------------------------------
  function build(room) {
    scene = new THREE.Scene();
    const W = room.pw, H = room.ph, d = room.w3d;
    const indoor = d.kind === 'indoor';
    const sea = d.env === 'sea';                       // bajo el mar (Atlantis)
    const ash = d.env === 'ash';                       // bosque quemado: humo, ceniza y brasas
    const hell = d.env === 'hell';                     // el infierno: lava, roca negra y cielo rojo
    const FOG = d.fog !== undefined ? d.fog : indoor ? 0x0b0706 : sea ? 0x08384a : ash ? 0x2a1d17 : hell ? 0x3a0a06 : 0x0a1324;
    scene.background = new THREE.Color(FOG);
    scene.fog = indoor ? new THREE.Fog(FOG, 230, 600) : sea ? new THREE.Fog(FOG, 120, 430) : ash ? new THREE.Fog(FOG, 130, 450) : hell ? new THREE.Fog(FOG, 120, 440) : new THREE.Fog(FOG, 170, 520);
    const w = { room, scene, indoor, stands: [], anims: [], lights: [], glows: [], k: 0 };

    if (indoor) {
      // Interior: penumbra cálida (las antorchas hacen el resto); el panteón la pide más fría
      const hm = d.hemi || [0x9a8aa0, 0x2a1c14, 0.5];
      scene.add(new THREE.HemisphereLight(hm[0], hm[1], hm[2]));
    } else if (hell) {
      // El infierno: el cielo es humo rojo y la lava ilumina desde abajo
      scene.add(new THREE.HemisphereLight(0xff7a4a, 0x2a0604, 0.62));
      const glow = new THREE.DirectionalLight(0xff5a2a, 0.35);
      glow.position.set(100, 200, 160);
      scene.add(glow);
    } else if (ash) {
      // Bosque quemado: el cielo es humo teñido de naranja y el sol bajo se cuela entre los troncos
      scene.add(new THREE.HemisphereLight(0xb08a70, 0x1a120e, 0.72));
      const sun = new THREE.DirectionalLight(0xff9a5a, 0.42);
      sun.position.set(-300, 160, 80);
      scene.add(sun);
    } else if (sea) {
      // Bajo el mar: luz verdeazulada que baja de la superficie
      scene.add(new THREE.HemisphereLight(0x5ab8c8, 0x082028, 0.62));
      const sun = new THREE.DirectionalLight(0xb8f0ff, 0.32);
      sun.position.set(60, 400, 120);
      scene.add(sun);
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
    if (d.terrain) {
      // Terreno con alturas (la costa): bosque arriba, escalera, acantilado, playa y mar
      w.terrain = buildTerrain(room, d, gr.tex, w);
      scene.add(w.terrain.group);
    } else {
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhongMaterial({ map: gr.tex, specular: 0x000000, shininess: 0 }));
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(W / 2, 0, H / 2);
      scene.add(ground);
    }
    w.ground = { ...gr, lastDraw: -1, count: -1 };

    // Interior: paredes de verdad (fondo con sus puertas, laterales y un murete delante)
    if (indoor) w.walls = buildWalls(room, d);

    // Nieve alrededor del mapa (hasta perderse en la niebla)
    if (!indoor && !d.terrain) {
      const { g, tex } = canvasTex(64, 64);
      for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) {
        const n = hash(x, y);
        // fuera, nieve; bajo el mar, arena clara del fondo
        // (bosque quemado: ceniza)
        g.fillStyle = sea ? (n < 0.33 ? '#c9c2a2' : n < 0.66 ? '#d2cbab' : '#c2bb9b') : ash ? (n < 0.33 ? '#3a3430' : n < 0.66 ? '#433c37' : '#332d2a') : hell ? (n < 0.33 ? '#241614' : n < 0.66 ? '#2c1a17' : '#1e1210') : n < 0.33 ? '#cdd9e6' : n < 0.66 ? '#d3dfeb' : '#c7d4e2';
        g.fillRect(x, y, 2, 2);
        if (n > 0.97) { g.fillStyle = sea ? '#e8e2c8' : ash ? '#c03a12' : hell ? '#ff5a1a' : '#f2f7fc'; g.fillRect(x, y, 1, 1); }
      }
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(40, 40);
      const outer = new THREE.Mesh(new THREE.PlaneGeometry(2560, 2560), new THREE.MeshPhongMaterial({ map: tex, specular: 0x000000, shininess: 0 }));
      outer.rotation.x = -Math.PI / 2;
      outer.position.set(W / 2, -0.4, H / 2);
      scene.add(outer);
    }
    // Bajo el mar: cáusticas que bailan en el fondo y rayos de luz que bajan de la superficie
    if (sea) w.seaFx = buildSeaFx(scene, W, H);

    // Sprites de la sala puestos de pie
    const stands = new THREE.Group();
    scene.add(stands);
    const blobs = new THREE.Group();
    scene.add(blobs);
    w.blobs = blobs;
    const modelObjs = [];
    for (const o of room.objects) {
      if (o.m3d) { modelObjs.push(o); continue; }  // tiene modelo 3D propio (faroles, árboles, hoguera…)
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
        if (inside || (d.ringOk ? !d.ringOk(x, z) : x < d.FW - 20)) continue; // fuera: el lado izquierdo es la taberna
        ring.push({ m3d: { kind: 'tree', x: Math.round(x), z: Math.round(z), h: 30 + Math.floor(r() * 18), dark: r() < 0.5 } });
      }
      modelObjs.push(...ring);
    }
    for (const m of d.models || []) modelObjs.push({ m3d: m });   // modelos sin sprite 2D (antorchas, tarima de runas…)
    // Modelos 3D con texturas pixel art (fijos: no giran con la cámara)
    if (modelObjs.length) {
      w.models = buildModels(modelObjs, w);
      scene.add(w.models);
      for (const o of modelObjs) {
        const m = o.m3d;
        if (m.blob === 0) continue;
        const rr = m.blob || (m.kind === 'tree' ? Math.max(5, m.h * 0.36) : 8);
        addBlob(blobs, m.x, m.z, rr, rr * 0.8).position.y += groundY(d, m);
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
    if (!indoor && d.windows) {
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

    // Partículas alrededor de la cámara: nieve; bajo el mar, burbujas que suben; en el bosque quemado,
    // ceniza que cae despacio y chispas de brasa que suben
    if (!indoor) {
      const parts = (N, v0, v1, color, size, additive) => {
        const pos = new Float32Array(N * 3), vel = new Float32Array(N), ph = new Float32Array(N);
        for (let i = 0; i < N; i++) {
          pos[i * 3] = (Math.random() - 0.5) * 600;
          pos[i * 3 + 1] = Math.random() * 200 - (d.terrain ? d.terrain.DROP : 0);
          pos[i * 3 + 2] = (Math.random() - 0.5) * 600;
          vel[i] = v0 + Math.random() * (v1 - v0);
          ph[i] = Math.random() * 6;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({ color, size, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
        const pts = new THREE.Points(geo, mat);
        pts.frustumCulled = false;
        scene.add(pts);
        return { pts, pos, vel, ph, N };
      };
      if (sea) w.parts = [parts(900, -16, -6, 0xd0f8ff, 1.2)];
      else if (ash) w.parts = [parts(1300, 3, 8, 0x8a8580, 1.4), parts(260, -12, -4, 0xff8a3a, 1.3, true)];
      else if (hell) w.parts = [parts(600, 3, 7, 0x3a2a26, 1.5), parts(700, -22, -8, 0xff7a2a, 1.4, true)];
      else w.parts = [parts(2400, 10, 26, 0xf0f6ff, 1.6)];
    }
    return w;
  }

  // Paredes de una sala interior (la taberna, la posada…). La pared del fondo usa la franja de arriba del mapa 2D,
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
    // Paredes laterales de madera (la taberna): paneles verticales, viga arriba, zócalo y moldura
    function planks(g, len, h) {
      g.fillStyle = '#4a2c1c'; g.fillRect(0, 0, len, h);
      for (let x = 0; x < len; x += 16) { g.fillStyle = '#3a2216'; g.fillRect(x, 4, 1, h - 4); g.fillStyle = '#5a3826'; g.fillRect(x + 1, 4, 1, h - 4); }
      for (let i = 0; i < len * h / 50; i++) { g.fillStyle = '#3f2516'; g.fillRect(Math.floor(hash(i, 1) * len), Math.floor(hash(i, 2) * h), 3, 1); }
      g.fillStyle = '#2b1a10'; g.fillRect(0, 0, len, 5);
      g.fillStyle = '#3a2416'; g.fillRect(0, 4, len, 1);
      const rail = Math.round(h * 0.62);
      g.fillStyle = '#5a3826'; g.fillRect(0, rail, len, 1); g.fillStyle = '#3a2216'; g.fillRect(0, rail + 1, len, 2);
      g.fillStyle = '#24150c'; g.fillRect(0, h - 4, len, 4);
    }
    // Paredes de mármol (el panteón): sillares claros, pilastras, friso de grecas arriba y zócalo
    function marble(g, len, h) {
      g.fillStyle = '#b9b3a6'; g.fillRect(0, 0, len, h);
      for (let y = 8, row = 0; y < h - 6; y += 8, row++) {
        for (let x = -(row % 2) * 12; x < len; x += 24) {
          const n = hash(x + 3, row);
          g.fillStyle = n < 0.33 ? '#e6e1d6' : n < 0.66 ? '#ddd7ca' : '#e9e4da';
          g.fillRect(x + 1, y + 1, 22, 6);
          g.fillStyle = '#f4f0e8'; g.fillRect(x + 1, y + 1, 22, 1);
        }
      }
      for (let x = 20; x < len; x += 56) {                         // pilastras
        g.fillStyle = '#f0ece2'; g.fillRect(x, 8, 8, h - 14);
        g.fillStyle = '#c9c3b6'; g.fillRect(x + 6, 8, 2, h - 14); g.fillRect(x + 2, 8, 1, h - 14);
      }
      g.fillStyle = '#e6e1d6'; g.fillRect(0, 0, len, 8);           // friso de grecas
      g.fillStyle = '#c9a227'; g.fillRect(0, 0, len, 1); g.fillRect(0, 7, len, 1);
      g.fillStyle = '#2a5a7a';
      for (let x = 0; x < len; x += 8) { g.fillRect(x + 1, 2, 5, 1); g.fillRect(x + 5, 2, 1, 4); g.fillRect(x + 2, 5, 4, 1); }
      g.fillStyle = '#8a8478'; g.fillRect(0, h - 6, len, 6);       // zócalo
      g.fillStyle = '#a8a294'; g.fillRect(0, h - 6, len, 1);
    }
    // Paredes del infierno (la posada): bloques de basalto con grietas de lava y cadenas colgando
    function hellstone(g, len, h) {
      g.fillStyle = '#0e0606'; g.fillRect(0, 0, len, h);
      for (let y = 0, row = 0; y < h; y += 7, row++) {
        let x = -Math.floor(hash(row, 77) * 12) - (row % 2) * 7;
        while (x < len) {
          const bw = 12 + Math.floor(hash(x + 300, row) * 12), n = hash(x, row * 5 + 9);
          g.fillStyle = n < 0.33 ? '#2a1a18' : n < 0.66 ? '#22140f' : '#30201c';
          g.fillRect(x, y, bw - 1, 6);
          g.fillStyle = '#3e2a24'; g.fillRect(x, y, bw - 1, 1);
          x += bw;
        }
      }
      // grietas de lava que bajan por la pared
      for (let k = 0; k < len / 30; k++) {
        let x = Math.floor(hash(k, 81) * len);
        for (let y = Math.floor(hash(k, 82) * h * 0.4); y < h - 4; y += 2) { x += Math.round((hash(k, y) - 0.5) * 2); g.fillStyle = y % 6 ? '#ff5a1a' : '#ffb040'; g.fillRect(x, y, 1, 2); }
      }
      // cadenas
      for (let x = 24; x < len; x += 64) for (let y = 0; y < h * 0.5; y += 3) { g.fillStyle = y % 6 ? '#4a4a52' : '#2a2a30'; g.fillRect(x, y, 2, 2); }
      g.fillStyle = '#ff3a10'; g.fillRect(0, h - 6, len, 1);
      g.fillStyle = '#080404'; g.fillRect(0, h - 5, len, 5);
    }
    const sides = d.sideStyle === 'wood' ? planks : d.sideStyle === 'marble' ? marble : d.sideStyle === 'hell' ? hellstone : stones;
    const SZ0 = 2 * T, SZ1 = H - T, SL = SZ1 - SZ0;  // las laterales van de la pared del fondo al murete
    const left = canvasTex(SL, HW), right = canvasTex(SL, HW);
    const rcol = (z) => z - SZ0;                     // pared derecha: la textura va de norte a sur
    function paintRight(open, t = 0) {
      const g = right.g;
      sides(g, SL, HW, 11);
      if (d.rightDoor) {
        const c0 = rcol(d.rightDoor.y0), c1 = rcol(d.rightDoor.y1), top = HW - 32;
        g.fillStyle = '#1a0f0a'; g.fillRect(c0 - 3, top - 3, c1 - c0 + 6, HW - top + 3);
        g.fillStyle = '#77706a'; g.fillRect(c0 - 3, top - 3, c1 - c0 + 6, 3);
        g.fillStyle = '#77706a'; g.fillRect(c0 - 3, top, 2, HW - top); g.fillRect(c1 + 1, top, 2, HW - top);
        if (open > 0.05) {
          // fuera: la noche azul, nieve en el suelo y copos que caen
          g.fillStyle = '#16243f'; g.fillRect(c0, top, c1 - c0, HW - top);
          g.fillStyle = '#c9d6e4'; g.fillRect(c0, HW - 7, c1 - c0, 7);
          g.fillStyle = '#eef4ff';
          for (let k = 0; k < 10; k++) g.fillRect(c0 + 2 + ((k * 7) % (c1 - c0 - 4)), top + 2 + ((k * 11 + t * 18) % (HW - top - 10)), 1, 1);
          const leaf = Math.round((1 - open) * (c1 - c0));
          g.fillStyle = '#4e2f19'; g.fillRect(c1 - leaf, top, leaf, HW - top);
        } else {
          g.fillStyle = '#6b4426'; g.fillRect(c0, top, c1 - c0, HW - top);
          for (let x = c0 + 3; x < c1; x += 4) { g.fillStyle = '#4e2f19'; g.fillRect(x, top, 1, HW - top); }
          g.fillStyle = '#2a2a2a'; g.fillRect(c0, top + 5, c1 - c0, 1); g.fillRect(c0, HW - 7, c1 - c0, 1);
          // copo de nieve pintado y pomo
          const sx = Math.round((c0 + c1) / 2), sy = top + 12;
          g.fillStyle = '#dfe9f2'; g.fillRect(sx - 3, sy, 7, 1); g.fillRect(sx, sy - 3, 1, 7);
          g.fillRect(sx - 2, sy - 2, 1, 1); g.fillRect(sx + 2, sy + 2, 1, 1); g.fillRect(sx + 2, sy - 2, 1, 1); g.fillRect(sx - 2, sy + 2, 1, 1);
          g.fillStyle = '#c9a227'; g.fillRect(c0 + 3, top + 17, 2, 2);
        }
      }
      right.tex.needsUpdate = true;
    }
    paintRight(0);
    const lcol = (z) => SZ1 - z;                     // pared izquierda: la textura va de sur a norte
    function paintLeft(open) {
      const g = left.g;
      sides(g, SL, HW, 3);
      if (d.leftDoor) {
        const c0 = lcol(d.leftDoor.y1), c1 = lcol(d.leftDoor.y0), top = HW - 32;
        g.fillStyle = '#1a0f0a'; g.fillRect(c0 - 3, top - 3, c1 - c0 + 6, HW - top + 3);
        g.fillStyle = '#77706a'; g.fillRect(c0 - 3, top - 3, c1 - c0 + 6, 3);
        g.fillStyle = '#77706a'; g.fillRect(c0 - 3, top, 2, HW - top); g.fillRect(c1 + 1, top, 2, HW - top);
        const ashDoor = d.leftDoor.style === 'ash';   // la taberna: da al bosque quemado
        if (open > 0.05 && ashDoor) {
          // fuera: cielo de humo anaranjado, troncos negros y ceniza en el suelo
          const grd = g.createLinearGradient(0, top, 0, HW);
          grd.addColorStop(0, '#5a3020'); grd.addColorStop(0.6, '#a85a2a'); grd.addColorStop(1, '#3a2a22');
          g.fillStyle = grd; g.fillRect(c0, top, c1 - c0, HW - top);
          g.fillStyle = '#120d0b';
          for (let k = 0; k < 3; k++) g.fillRect(c0 + 3 + k * 9, top + 2 + (k % 2) * 4, 2, HW - top - 4);
          g.fillStyle = '#433c37'; g.fillRect(c0, HW - 6, c1 - c0, 6);
          g.fillStyle = '#ff7a2a'; g.fillRect(c0 + 6, HW - 4, 1, 1); g.fillRect(c0 + 17, HW - 3, 1, 1);
          const leaf = Math.round((1 - open) * (c1 - c0));
          g.fillStyle = '#4e2f19'; g.fillRect(c0, top, leaf, HW - top);
        } else if (open > 0.05) {
          g.fillStyle = '#0b0706'; g.fillRect(c0, top, c1 - c0, HW - top);
          g.fillStyle = 'rgba(255,190,110,0.35)'; g.fillRect(c0, HW - 10, c1 - c0, 10);
          const leaf = Math.round((1 - open) * (c1 - c0));
          g.fillStyle = '#4e2f19'; g.fillRect(c0, top, leaf, HW - top);
        } else if (ashDoor) {
          g.fillStyle = '#6b4426'; g.fillRect(c0, top, c1 - c0, HW - top);
          for (let x = c0 + 3; x < c1; x += 4) { g.fillStyle = '#4e2f19'; g.fillRect(x, top, 1, HW - top); }
          g.fillStyle = '#2a2a2a'; g.fillRect(c0, top + 5, c1 - c0, 1); g.fillRect(c0, HW - 7, c1 - c0, 1);
          // marcas de hollín abajo y una hoja chamuscada pintada
          g.fillStyle = 'rgba(20,14,10,0.55)'; g.fillRect(c0, HW - 12, c1 - c0, 5);
          const lx = Math.round((c0 + c1) / 2), ly = top + 12;
          g.fillStyle = '#c86a2a'; g.fillRect(lx - 1, ly - 4, 3, 8); g.fillRect(lx - 3, ly - 2, 7, 4);
          g.fillStyle = '#2a1a10'; g.fillRect(lx, ly - 4, 1, 9);
          g.fillStyle = '#c9a227'; g.fillRect(c1 - 4, top + 17, 2, 2);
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
    leftMesh.rotation.y = Math.PI / 2;               // mira hacia +x (hacia dentro de la sala)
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

    let doorOpen = 0, drawn = 0, rOpen = 0, rDrawn = 0, rLast = 0;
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
      // Puerta de la pared derecha (la taberna: hacia las afueras); abierta, la nieve sigue cayendo
      if (d.rightDoor) {
        const cy = (d.rightDoor.y0 + d.rightDoor.y1) / 2;
        const near = Math.abs(player.y - cy) < 22 && player.x > W - T - 28;
        rOpen = Math.max(0, Math.min(1, rOpen + (near ? 1 : -1) * dt * 6));
        const o = Math.round(rOpen * 4) / 4;
        if (o !== rDrawn || (o > 0 && t - rLast > 0.08)) { rDrawn = o; rLast = t; paintRight(o, t); }
      }
      fade(backMesh, cam.z < 2 * T);
      fade(leftMesh, cam.x < T);
      fade(rightMesh, cam.x > W - T);
    }
    return { group, update };
  }

  // ---------------------------------------------------------------------------
  // Paladín: el personaje del jugador en 3D. Figura articulada (cadera → piernas, torso → cabeza, brazos,
  // capa en tres tramos y martillo de guerra en la mano derecha) con texturas pixel art.
  // Animaciones: reposo (respira, mira a los lados, la capa ondea), caminar y correr (piernas, rodillas,
  // brazos a contratiempo, balanceo de la cadera, giro del torso, inclinación al correr) y giro suave.
  // Mira hacia +z; root.rotation.y lo orienta hacia donde camina el jugador.
  // ---------------------------------------------------------------------------
  function buildHero() {
    const px = (g, x, y, w_, h_, c) => { g.fillStyle = c; g.fillRect(x, y, w_, h_); };
    const texs = {};
    const tex = (key, tw, th, paint) => {
      if (texs[key]) return texs[key];
      const t = canvasTex(tw, th); paint(t.g, tw, th); t.tex.needsUpdate = true;
      return (texs[key] = t.tex);
    };
    const mats = {};
    const mat = (key, t, o) => mats[key] || (mats[key] = new THREE.MeshPhongMaterial(Object.assign(
      { map: t, specular: 0x222222, shininess: 12, flatShading: true, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.2 }, o || {})));

    // --- Texturas ---
    const steelT = tex('steel', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#9aa3ad'); px(g, 0, 0, 8, 2, '#d3dae2'); px(g, 0, 6, 8, 2, '#6a737e'); px(g, 0, 7, 8, 1, '#3e444e'); px(g, 1, 3, 2, 1, '#c0c8d2'); });
    const steelDT = tex('steelD', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#6d7580'); px(g, 0, 0, 8, 1, '#9aa3ad'); px(g, 0, 7, 8, 1, '#3a3f48'); });
    const goldT = tex('gold', 4, 4, (g) => { px(g, 0, 0, 4, 4, '#c9a227'); px(g, 0, 0, 4, 1, '#f0d060'); px(g, 0, 3, 4, 1, '#8a6a18'); });
    const tealT = tex('teal', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#1fae96'); px(g, 0, 0, 8, 2, '#5fe0c6'); px(g, 0, 5, 8, 1, '#127a6a'); px(g, 0, 6, 8, 2, '#c9a227'); px(g, 0, 7, 8, 1, '#8a6a18'); });
    const capeT = tex('cape', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#168a78'); for (let x = 1; x < 8; x += 3) px(g, x, 0, 1, 8, '#0f6658'); px(g, 0, 0, 8, 1, '#2bc4a8'); });
    const capeEndT = tex('capeEnd', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#168a78'); for (let x = 1; x < 8; x += 3) px(g, x, 0, 1, 8, '#0f6658'); px(g, 0, 6, 8, 2, '#c9a227'); });
    const chestT = tex('chest', 16, 12, (g) => {
      px(g, 0, 0, 16, 12, '#9aa3ad'); px(g, 0, 0, 16, 2, '#d3dae2'); px(g, 0, 10, 16, 2, '#6a737e');
      px(g, 0, 0, 1, 12, '#c9a227'); px(g, 15, 0, 1, 12, '#c9a227'); px(g, 0, 11, 16, 1, '#c9a227');
      px(g, 5, 3, 6, 6, '#2a2e36'); px(g, 6, 2, 4, 8, '#2a2e36');                    // medallón
      px(g, 7, 3, 2, 6, '#f0d060'); px(g, 6, 5, 4, 2, '#f0d060'); px(g, 7, 5, 2, 2, '#ffffff'); // sol dorado
      px(g, 2, 4, 2, 1, '#c0c8d2'); px(g, 12, 4, 2, 1, '#c0c8d2');
    });
    const beltT = tex('belt', 8, 4, (g) => { px(g, 0, 0, 8, 4, '#3a2416'); px(g, 3, 0, 2, 4, '#f0d060'); px(g, 3, 1, 2, 2, '#8a6a18'); });
    const faceT = tex('face', 8, 8, (g) => {
      px(g, 0, 0, 8, 8, '#e8b890'); px(g, 0, 0, 8, 2, '#f0c040');                      // flequillo
      px(g, 1, 3, 2, 1, '#5a3a20'); px(g, 5, 3, 2, 1, '#5a3a20');                       // cejas
      px(g, 1, 4, 2, 1, '#ffffff'); px(g, 5, 4, 2, 1, '#ffffff'); px(g, 2, 4, 1, 1, '#2a4a8a'); px(g, 5, 4, 1, 1, '#2a4a8a'); // ojos
      px(g, 3, 5, 2, 1, '#d09a70'); px(g, 3, 6, 2, 1, '#a0604a'); px(g, 0, 7, 8, 1, '#c8966c');
    });
    const skinT = tex('skin', 4, 4, (g) => px(g, 0, 0, 4, 4, '#e8b890'));
    const hairT = tex('hair', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#f0c040'); for (let x = 0; x < 8; x += 2) px(g, x, 0, 1, 8, '#c8901e'); px(g, 1, 0, 1, 8, '#ffe080'); px(g, 5, 0, 1, 8, '#ffe080'); });
    const leatherT = tex('leather', 4, 4, (g) => { px(g, 0, 0, 4, 4, '#4a2e1a'); px(g, 0, 0, 4, 1, '#6b4426'); });
    const hamHeadT = tex('hamHead', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#b8d4dc'); px(g, 0, 0, 8, 2, '#e8f6fa'); px(g, 0, 6, 8, 2, '#7aa0ac'); px(g, 3, 0, 2, 8, '#c9a227'); px(g, 3, 3, 2, 2, '#f0d060'); });
    const handleT = tex('handle', 4, 8, (g) => { px(g, 0, 0, 4, 8, '#5a3a22'); for (let y = 1; y < 8; y += 3) px(g, 0, y, 4, 1, '#c9a227'); });

    const M = {
      steel: mat('steel', steelT, { shininess: 30, specular: 0x555555 }), steelD: mat('steelD', steelDT), gold: mat('gold', goldT, { shininess: 40, specular: 0x886622 }),
      teal: mat('teal', tealT), cape: mat('cape', capeT, { side: THREE.DoubleSide }), capeEnd: mat('capeEnd', capeEndT, { side: THREE.DoubleSide }),
      chest: mat('chest', chestT, { shininess: 30, specular: 0x555555 }), belt: mat('belt', beltT), face: mat('face', faceT), skin: mat('skin', skinT),
      hair: mat('hair', hairT), leather: mat('leather', leatherT), hamHead: mat('hamHead', hamHeadT, { shininess: 40, specular: 0x88aabb }), handle: mat('handle', handleT),
    };
    const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
    const front = (side, f) => [side, side, side, side, f, side];   // material distinto en la cara de delante (+z)
    const box = (parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); parent.add(me); return me;
    };
    const pivot = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

    const root = new THREE.Group();
    const body = pivot(root, 0, 0, 0);           // escala general
    body.scale.setScalar(0.9);
    const HIP_Y = 11.2;
    const hips = pivot(body, 0, HIP_Y, 0);
    box(hips, B(7, 2.6, 4.2), M.steelD, 0, 0, 0);
    box(hips, B(7.6, 1.4, 4.6), front(M.leather, M.belt), 0, 1, 0);
    // faldar: placas y tabardo verde que se balancean
    const tabard = pivot(hips, 0, -0.4, 2.2);
    box(tabard, B(3.2, 5.5, 0.5), front(M.teal, M.teal), 0, -2.6, 0);
    const tassets = [-1, 1].map((s) => { const p = pivot(hips, s * 2.6, -0.5, 0.6); box(p, B(2.4, 3.6, 3.6), M.steel, 0, -1.6, 0, 0, 0, s * 0.12); return p; });

    // Piernas
    const legs = [-1, 1].map((s) => {
      const thigh = pivot(hips, s * 1.9, -1, 0);
      box(thigh, B(2.6, 5, 2.8), M.steel, 0, -2.4, 0);
      const knee = pivot(thigh, 0, -4.9, 0);
      box(knee, B(2.2, 1.6, 1.2), M.gold, 0, 0, 1.3);
      box(knee, B(2.4, 4.6, 2.6), M.steel, 0, -2.3, 0);
      const foot = pivot(knee, 0, -4.6, 0);
      box(foot, B(2.8, 1.8, 4.2), M.steelD, 0, -0.5, 0.7);
      box(foot, B(2.9, 0.6, 1.4), M.gold, 0, 0.3, 2.3);
      return { thigh, knee, foot };
    });

    // Torso
    const torso = pivot(hips, 0, 1.4, 0);
    box(torso, B(6.4, 2.6, 4), M.steelD, 0, 1, 0);
    const chest = pivot(torso, 0, 2.2, 0);
    box(chest, B(8.2, 6, 5), front(M.steel, M.chest), 0, 2.8, 0);
    box(chest, B(4.6, 1.4, 4.2), M.gold, 0, 6.2, 0);
    // Capa: tres tramos encadenados que ondean
    const cape = [];
    let cp = pivot(chest, 0, 5.6, -2.7);
    for (let i = 0; i < 3; i++) {
      box(cp, B(i === 0 ? 8.4 : 8 + i * 0.6, 4.2, 0.4), i === 2 ? M.capeEnd : M.cape, 0, -2.1, 0);
      cape.push(cp);
      cp = pivot(cp, 0, -4.2, 0);
    }
    // Cabeza con melena rubia
    const head = pivot(chest, 0, 6.8, 0.2);
    box(head, B(3.6, 4, 3.6), front(M.skin, M.face), 0, 2, 0);
    box(head, B(4.2, 1.6, 4.2), M.hair, 0, 4.4, -0.1);
    box(head, B(4.3, 2.6, 0.9), M.hair, 0, 3.4, -1.9);
    for (const s of [-1, 1]) box(head, B(0.8, 4.2, 3), M.hair, s * 2.1, 2.6, -0.4);
    const mane = pivot(head, 0, 3.2, -2);
    box(mane, B(4.4, 5, 1.2), M.hair, 0, -2.5, -0.2);

    // Brazos con hombreras grandes
    const arms = [-1, 1].map((s) => {
      const pauld = pivot(chest, s * 4.9, 5.4, 0);
      box(pauld, B(4.6, 2.6, 5.4), front(M.teal, M.teal), s * 0.4, 0.8, 0, 0, 0, -s * 0.22);
      box(pauld, B(4.8, 0.6, 5.6), M.gold, s * 0.6, -0.4, 0, 0, 0, -s * 0.22);
      const shoulder = pivot(chest, s * 5.1, 4.6, 0);
      box(shoulder, B(2.5, 4.2, 2.6), M.steel, 0, -2, 0);
      const elbow = pivot(shoulder, 0, -4, 0);
      box(elbow, B(2.8, 3.6, 3), M.steelD, 0, -1.7, 0);
      box(elbow, B(3, 0.7, 3.2), M.gold, 0, -0.1, 0);
      const hand = pivot(elbow, 0, -3.8, 0);
      box(hand, B(2.2, 2, 2.4), M.leather, 0, -0.6, 0);
      return { shoulder, elbow, hand };
    });

    // Martillo de guerra en la mano derecha (cabeza abajo y algo adelantada, como en reposo)
    const hammer = pivot(arms[0].hand, 0, -0.8, 0.2);
    hammer.rotation.set(-0.35, 0, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 17, 6), M.handle);
    shaft.position.set(0, -3.5, 0);
    hammer.add(shaft);
    box(hammer, B(3.2, 3.4, 6.6), M.hamHead, 0, -11.4, 0);
    box(hammer, B(3.6, 0.8, 1.2), M.gold, 0, -11.4, 3.5);
    box(hammer, B(3.6, 0.8, 1.2), M.gold, 0, -11.4, -3.5);
    box(hammer, B(1.2, 1.6, 1.2), M.gold, 0, 5.4, 0);

    // --- Animación ---
    const st = { phase: 0, amp: 0, run: 0, yaw: 0, init: false };
    const lerpAng = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };
    function update(player, dt, t, appear, gy = 0) {
      dt = Math.min(0.05, dt);
      const running = player.moving && G.Input.running && G.Input.running();
      st.amp += ((player.moving ? 1 : 0) - st.amp) * Math.min(1, dt * 10);
      st.run += ((running ? 1 : 0) - st.run) * Math.min(1, dt * 6);
      st.phase += dt * (player.moving ? (running ? 12.5 : 8.6) : 0);
      const A = st.amp, K = st.run, p = st.phase;
      const amp = A * (1 + 0.45 * K);

      // Orientación: hacia donde camina (gira suave por el camino más corto)
      const [fx, fy] = player.fx !== undefined ? [player.fx, player.fy] : DIRV[player.dir] || [0, 1];
      const target = Math.atan2(fx, fy);
      if (!st.init) { st.yaw = target; st.init = true; }
      st.yaw = lerpAng(st.yaw, target, Math.min(1, dt * 12));
      root.rotation.y = st.yaw;
      root.position.set(player.x, gy, player.y);
      body.scale.set(0.9, 0.9 * appear, 0.9);

      const s = Math.sin(p), c = Math.cos(p);
      const breathe = Math.sin(t * 2.2) * (1 - A);

      // Cadera: sube y baja dos veces por ciclo, se mece a los lados
      hips.position.y = HIP_Y - 0.25 * amp + 0.55 * amp * Math.abs(c) + breathe * 0.08;
      hips.rotation.y = s * 0.12 * amp;
      hips.rotation.z = c * 0.04 * amp;
      // Piernas: muslo adelante/atrás, rodilla se dobla al avanzar la pierna, pie se recoge
      legs.forEach((L, i) => {
        const ph = i === 0 ? s : -s, pc = i === 0 ? c : -c;
        L.thigh.rotation.x = -ph * 0.62 * amp - 0.12 * K;
        L.knee.rotation.x = amp * (0.12 + 0.85 * Math.max(0, pc)) + 0.25 * K * Math.max(0, pc);
        L.foot.rotation.x = -0.3 * amp * Math.max(0, -pc) + 0.15 * amp * Math.max(0, pc);
      });
      tassets.forEach((tp, i) => { tp.rotation.x = -(i === 0 ? s : -s) * 0.35 * amp; });
      tabard.rotation.x = 0.1 * amp + 0.25 * K + Math.sin(t * 5) * 0.04 * (0.4 + amp);

      // Torso: gira contra la cadera, se inclina al correr, respira en reposo
      torso.rotation.y = -s * 0.18 * amp;
      torso.rotation.x = 0.05 * amp + 0.2 * K;
      chest.position.y = 2.2 + breathe * 0.14;
      chest.rotation.x = -breathe * 0.02;
      // Cabeza: compensa el giro y, quieto, mira a los lados de vez en cuando
      head.rotation.y = s * 0.12 * amp + (1 - A) * Math.sin(t * 0.55) * Math.max(0, Math.sin(t * 0.21)) * 0.6;
      head.rotation.x = -0.12 * K + (1 - A) * Math.sin(t * 0.8) * 0.03;
      mane.rotation.x = 0.1 + 0.35 * amp * (0.5 + 0.5 * K) + Math.sin(t * 6 + 1) * 0.05 * amp;

      // Brazos a contratiempo; el derecho lleva el martillo y se mueve menos
      const [right, left] = arms;
      left.shoulder.rotation.x = s * 0.55 * amp - 0.1 * K + breathe * 0.03;
      left.shoulder.rotation.z = 0.12 + 0.05 * amp;
      left.elbow.rotation.x = -0.25 - 0.35 * amp - 0.7 * K + Math.max(0, s) * -0.3 * amp;
      right.shoulder.rotation.x = -s * 0.3 * amp * (1 - K) + 0.1 * K + breathe * 0.03;
      right.shoulder.rotation.z = -0.14 - 0.05 * amp;
      right.elbow.rotation.x = -0.35 - 0.2 * amp * (1 - K) - 0.15 * K;
      hammer.rotation.x = -0.35 + 1.5 * K + s * 0.1 * amp;      // al correr lo lleva arrastrado hacia atrás
      hammer.rotation.z = -0.3 * K + 0.08 * amp * c;            // separado de las piernas al correr

      // Capa: se levanta con la velocidad y ondea en cada tramo
      const speed = A * (0.6 + 0.8 * K);
      cape.forEach((cs, i) => {
        cs.rotation.x = (i === 0 ? 0.08 + 0.55 * speed : 0.12 * speed) + Math.sin(t * (4 + 4 * speed) - i * 1.2) * (0.05 + 0.1 * speed);
      });
    }
    return { root, update };
  }

  // ---------------------------------------------------------------------------
  // Modelos 3D de los objetos de fuera (o.m3d = { kind, x, z, … }): cajas, conos y cilindros
  // con texturas pixel art pequeñas y filtrado «nearest», sombreado plano. No giran con la cámara.
  // Los árboles se dibujan con instancias (cientos de pinos en pocas llamadas de dibujo).
  // ---------------------------------------------------------------------------
  function buildModels(objs, w) {
    const group = new THREE.Group();
    const texCache = {};
    function tex(key, tw, th, paint) {
      if (texCache[key]) return texCache[key];
      const t = canvasTex(tw, th);
      paint(t.g, tw, th);
      t.tex.needsUpdate = true;
      return (texCache[key] = t.tex);
    }
    const matCache = {};
    const mat = (key, t, o) => matCache[key] || (matCache[key] = new THREE.MeshPhongMaterial(Object.assign(
      { map: t, specular: 0x000000, shininess: 0, flatShading: true, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 }, o || {})));
    const px = (g, x, y, w_, h_, c) => { g.fillStyle = c; g.fillRect(x, y, w_, h_); };
    const noise = (g, w_, h_, cols, seed, step = 1) => { for (let y = 0; y < h_; y += step) for (let x = 0; x < w_; x += step) px(g, x, y, step, step, cols[Math.floor(hash(x + seed, y * 3 + seed) * cols.length)]); };

    // --- Texturas ---
    const T = {
      snow: () => tex('snow', 16, 16, (g) => { noise(g, 16, 16, ['#dfe8f2', '#e8eff7', '#d4dfeb', '#eef4f9'], 3, 2); px(g, 5, 7, 1, 1, '#ffffff'); px(g, 12, 2, 1, 1, '#ffffff'); }),
      wood: () => tex('wood', 16, 16, (g) => { noise(g, 16, 16, ['#6b4426', '#734a2a', '#64401f'], 5); for (let y = 3; y < 16; y += 5) px(g, 0, y, 16, 1, '#4e2f19'); px(g, 3, 1, 2, 1, '#8a5a33'); px(g, 10, 8, 3, 1, '#8a5a33'); }),
      bark: () => tex('bark', 8, 16, (g) => { noise(g, 8, 16, ['#4a2e1a', '#553520', '#3e2615'], 9); for (let x = 1; x < 8; x += 3) px(g, x, 0, 1, 16, '#2e1b10'); }),
      logEnd: () => tex('logEnd', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#4a2e1a'); px(g, 1, 1, 6, 6, '#c9a27a'); px(g, 2, 2, 4, 4, '#b48a60'); px(g, 3, 3, 2, 2, '#8a5a33'); }),
      woodpile: () => tex('woodpile', 20, 12, (g) => { px(g, 0, 0, 20, 12, '#2e1b10'); for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const x = k * 4 - (r % 2) * 2 + 1, y = r * 4; if (x < 0 || x > 17) continue; px(g, x, y, 3, 3, '#c9a27a'); px(g, x + 1, y + 1, 1, 1, '#8a5a33'); } }),
      iron: () => tex('iron', 8, 8, (g) => { noise(g, 8, 8, ['#3a3a42', '#34343c', '#40404a'], 2); px(g, 0, 0, 8, 1, '#55555f'); }),
      stone: () => tex('stone', 8, 8, (g) => { noise(g, 8, 8, ['#6d6f78', '#62646d', '#5b6070', '#777a84'], 4); px(g, 1, 1, 2, 1, '#8a8d96'); }),
      wellStone: () => tex('wellStone', 32, 8, (g) => { px(g, 0, 0, 32, 8, '#3c3835'); for (let r = 0; r < 2; r++) for (let x = -(r * 3); x < 32; x += 6) { px(g, x, r * 4, 5, 3, hash(x, r) < 0.5 ? '#6d665f' : '#5f5852'); px(g, x, r * 4, 5, 1, '#8d867f'); } }),
      glass: () => tex('glass', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#1a0f0a'); px(g, 1, 1, 6, 6, '#ffd27a'); px(g, 2, 2, 4, 3, '#fff3c0'); px(g, 4, 1, 1, 6, '#1a0f0a'); }),
      ash: () => tex('ash', 8, 8, (g) => noise(g, 8, 8, ['#3a2a22', '#2a1e18', '#4a3a30'], 6)),
      coals: () => tex('coals', 8, 8, (g) => noise(g, 8, 8, ['#2a0e0a', '#6a1a10', '#c03a1a', '#1a0806'], 8)),
      white: () => tex('white', 8, 8, (g) => { noise(g, 8, 8, ['#f4f8fb', '#eaf1f8', '#ffffff', '#dde7f1'], 1); }),
      dark: () => tex('dark', 4, 4, (g) => px(g, 0, 0, 4, 4, '#18181e')),
      red: () => tex('red', 4, 4, (g) => { px(g, 0, 0, 4, 4, '#b8322a'); px(g, 0, 0, 4, 1, '#d8483a'); }),
      orange: () => tex('orange', 4, 4, (g) => px(g, 0, 0, 4, 4, '#e8923f')),
      sign: () => tex('sign', 16, 6, (g) => { px(g, 0, 0, 16, 6, '#8b5a32'); px(g, 0, 0, 16, 1, '#a8703f'); px(g, 2, 3, 10, 1, '#4e2f19'); px(g, 14, 1, 1, 1, '#c9a227'); px(g, 14, 4, 1, 1, '#c9a227'); }),
      // Taberna: madera oscura y clara, paneles, barriles, cajas, piedra de la chimenea…
      woodDark: () => tex('woodDark', 8, 8, (g) => { noise(g, 8, 8, ['#4e2f19', '#553420', '#472a16'], 13); px(g, 0, 0, 8, 1, '#6b4426'); }),
      woodTop: () => tex('woodTop', 16, 8, (g) => { noise(g, 16, 8, ['#8b5a32', '#93603a', '#83542e'], 17); px(g, 0, 3, 16, 1, '#6b4426'); px(g, 0, 7, 16, 1, '#6b4426'); px(g, 4, 1, 4, 1, '#a8703f'); }),
      barPanel: () => tex('barPanel', 16, 12, (g) => { px(g, 0, 0, 16, 12, '#4e2f19'); px(g, 2, 2, 12, 8, '#3e2615'); px(g, 3, 3, 10, 6, '#5a361e'); px(g, 3, 3, 10, 1, '#6b4426'); }),
      cabFront: () => tex('cabFront', 16, 8, (g) => { px(g, 0, 0, 16, 8, '#3e2615'); px(g, 1, 1, 6, 6, '#4e2f19'); px(g, 9, 1, 6, 6, '#4e2f19'); px(g, 7, 3, 1, 2, '#c9a227'); px(g, 8, 3, 1, 2, '#c9a227'); }),
      barrelSide: () => tex('barrelSide', 16, 12, (g) => { noise(g, 16, 12, ['#6b4426', '#734a2a'], 19); for (let x = 1; x < 16; x += 3) px(g, x, 0, 1, 12, '#5a361e'); }),
      barrelLid: () => tex('barrelLid', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#8a5a33'); for (let y = 1; y < 8; y += 3) px(g, 0, y, 8, 1, '#6b4426'); px(g, 3, 3, 2, 2, '#4e2f19'); }),
      crate: () => tex('crate', 12, 12, (g) => { px(g, 0, 0, 12, 12, '#7a5530'); px(g, 0, 0, 12, 2, '#9a6d3e'); px(g, 0, 10, 12, 2, '#9a6d3e'); px(g, 0, 0, 2, 12, '#9a6d3e'); px(g, 10, 0, 2, 12, '#9a6d3e'); for (let i = 0; i < 9; i++) px(g, 2 + i, 2 + i, 1, 1, '#4a3018'); }),
      fstone: () => tex('fstone', 16, 16, (g) => { px(g, 0, 0, 16, 16, '#2e2a27'); for (let r = 0; r < 4; r++) for (let x = -(r % 2) * 3; x < 16; x += 6) { px(g, x, r * 4, 5, 3, ['#4a4542', '#5f5955', '#56504c'][Math.floor(hash(x, r + 2) * 3)]); px(g, x, r * 4, 5, 1, '#6a645f'); } }),
      hearth: () => tex('hearth', 8, 8, (g) => { noise(g, 8, 8, ['#6d665f', '#625b55', '#4f4944'], 23); px(g, 0, 0, 8, 1, '#8d867f'); }),
      tableTop: () => tex('tableTop', 16, 16, (g) => { noise(g, 16, 16, ['#7a4c2a', '#83532e', '#724626'], 29); for (let y = 2; y < 16; y += 5) px(g, 0, y, 16, 1, '#6a4024'); px(g, 3, 6, 5, 1, '#8a5a33'); }),
      longTop: () => tex('longTop', 32, 8, (g) => { noise(g, 32, 8, ['#7a4c2a', '#83532e', '#724626'], 31); px(g, 0, 4, 32, 1, '#6a4024'); for (let x = 7; x < 32; x += 11) px(g, x, 0, 1, 8, '#6a4024'); }),
      pot: () => tex('pot', 8, 8, (g) => { px(g, 0, 0, 8, 8, '#8a4b2e'); px(g, 0, 0, 8, 2, '#a65d39'); px(g, 0, 6, 8, 2, '#6a3a22'); }),
      dirt: () => tex('dirt', 4, 4, (g) => noise(g, 4, 4, ['#3a2416', '#2a1a10'], 37)),
      chalk: () => tex('chalk', 28, 22, (g) => {
        px(g, 0, 0, 28, 22, '#6b4426'); px(g, 2, 2, 24, 18, '#1f3a2c'); px(g, 2, 2, 24, 1, '#2c4e3c');
        [['#f0d060', 18], ['#cfd6d8', 15], ['#d89a5a', 12], ['#cfd6d8', 10], ['#cfd6d8', 13]].forEach(([col, len], i) => { px(g, 4, 5 + i * 3, 1, 1, col); px(g, 7, 5 + i * 3, len - 4, 1, '#d8e0dc'); });
      }),
      // Mazmorra: piedra oscura violácea, fuste de columna, páginas del libro, hueso
      dstone: () => tex('dstone', 16, 16, (g) => {
        px(g, 0, 0, 16, 16, '#1e1b20');
        for (let r = 0; r < 3; r++) for (let x = -(r % 2) * 4; x < 16; x += 8) { px(g, x, r * 6, 7, 5, ['#4b454d', '#433d45', '#544d56'][Math.floor(hash(x, r) * 3)]); px(g, x, r * 6, 7, 1, '#625b64'); }
      }),
      dstoneTop: () => tex('dstoneTop', 8, 8, (g) => { noise(g, 8, 8, ['#4b454d', '#433d45', '#3e3840'], 11); px(g, 0, 0, 8, 1, '#625b64'); }),
      dcol: () => tex('dcol', 16, 32, (g) => {
        for (let x = 0; x < 16; x++) px(g, x, 0, 1, 32, x < 4 ? '#544d56' : x > 11 ? '#37323a' : '#433d45');
        for (let y = 3; y < 32; y += 7) px(g, 0, y, 16, 1, '#2a262c');
        px(g, 6, 12, 1, 4, '#26222a'); px(g, 7, 15, 1, 3, '#26222a');
      }),
      page: () => tex('page', 10, 8, (g) => { px(g, 0, 0, 10, 8, '#e8dcbc'); for (let y = 1; y < 8; y += 2) px(g, 1, y, 7 - (y % 3), 1, '#a89a7a'); }),
      pageGlow: () => tex('pageGlow', 10, 8, (g) => { px(g, 0, 0, 10, 8, '#2a2418'); px(g, 1, 1, 3, 1, '#ff7a4a'); px(g, 5, 3, 3, 1, '#ff7a4a'); px(g, 2, 5, 4, 1, '#ff9a6a'); }),
      paper: () => tex('paper', 4, 4, (g) => { px(g, 0, 0, 4, 4, '#efe6cf'); px(g, 0, 3, 4, 1, '#d8ccb0'); }),
      bone: () => tex('bone', 4, 4, (g) => { px(g, 0, 0, 4, 4, '#d8cdb5'); px(g, 0, 0, 4, 1, '#efe6d0'); px(g, 3, 1, 1, 3, '#b9ae98'); }),
      skull: () => tex('skull', 6, 6, (g) => { px(g, 0, 0, 6, 6, '#d8cdb5'); px(g, 0, 0, 6, 1, '#efe6d0'); px(g, 1, 2, 2, 2, '#1a1210'); px(g, 4, 2, 1, 2, '#1a1210'); px(g, 3, 4, 1, 1, '#4a3a2a'); px(g, 1, 5, 4, 1, '#9a8f78'); }),
      // Capa de pino: punta nevada arriba, agujas verdes con franjas oscuras y borde nevado abajo
      pine: (dark) => tex('pine' + dark, 32, 32, (g) => {
        for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
          const n = hash(x + (dark ? 50 : 0), y);
          let c = y % 7 === 6 ? (dark ? '#1b3529' : '#1f3d30') : n < 0.5 ? '#28503d' : '#2d5a44';
          if (y < 8 && n < 0.75 - y * 0.08) c = n < 0.3 ? '#f4f8fb' : '#e2ebf3';    // nieve en lo alto
          if (y > 25) c = y > 28 ? ((x + y) % 4 ? '#e4edf6' : '#c3d3e2') : '#1a3326'; // sombra y nieve en el borde
          if (n > 0.97) c = '#3f7a5a';
          px(g, x, y, 1, 1, c);
        }
      }),
    };
    const M = {
      snow: () => mat('snow', T.snow(), { emissiveIntensity: 0.3 }),
      wood: () => mat('wood', T.wood()),
      bark: () => mat('bark', T.bark()),
      logEnd: () => mat('logEnd', T.logEnd()),
      iron: () => mat('iron', T.iron()),
      stone: () => mat('stone', T.stone()),
      white: () => mat('white', T.white(), { emissiveIntensity: 0.32 }),
      dark: () => mat('dark', T.dark()),
      red: () => mat('red', T.red()),
      orange: () => mat('orange', T.orange(), { emissiveIntensity: 0.3 }),
      dstone: () => mat('dstone', T.dstone(), { emissiveIntensity: 0.22 }),
      dstoneTop: () => mat('dstoneTop', T.dstoneTop(), { emissiveIntensity: 0.22 }),
      dcol: () => mat('dcol', T.dcol(), { emissiveIntensity: 0.22 }),
      paper: () => mat('paper', T.paper(), { emissiveIntensity: 0.3 }),
      bone: () => mat('bone', T.bone(), { emissiveIntensity: 0.25 }),
      skull: () => mat('skull', T.skull(), { emissiveIntensity: 0.25 }),
      woodDark: () => mat('woodDark', T.woodDark()),
      woodTop: () => mat('woodTop', T.woodTop(), { emissiveIntensity: 0.2 }),
      hearth: () => mat('hearth', T.hearth()),
      dirt: () => mat('dirt', T.dirt()),
    };
    // caja con la cara de arriba nevada (o con otro material arriba)
    const topped = (side, top) => [side, side, top, side, side, side];
    function add(geo, m, x, y, z, ry = 0, rx = 0, rz = 0) {
      const me = new THREE.Mesh(geo, m);
      me.position.set(x, y, z);
      me.rotation.set(rx, ry, rz, 'YXZ');
      group.add(me);
      return me;
    }
    const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
    const C = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);

    // Llamas: dos planos cruzados con un lienzo animado (se ven igual desde cualquier lado)
    function flames(x, y, z, fw, fh, pal, seed, scale = 1) {
      const ct = canvasTex(fw, fh);
      const matF = new THREE.MeshBasicMaterial({ map: ct.tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: false });
      const geo = new THREE.PlaneGeometry(fw * scale, fh * scale);
      geo.translate(0, fh * scale / 2, 0);
      for (const ry of [0, Math.PI / 2]) add(geo, matF, x, y, z, ry);
      const fl = (g, cx, base, h, wd, cols) => {
        for (let row = 0; row < h; row++) {
          const k = row / h, half = Math.max(0, Math.round(wd * (1 - k * k)));
          g.fillStyle = k < 0.3 ? cols[0] : k < 0.65 ? cols[1] : cols[2];
          g.fillRect(cx - half, base - row, half * 2 + 1, 1);
        }
      };
      w.anims.push((t) => {
        const g = ct.g, f = Math.floor(t * 10 + seed), cx = Math.floor(fw / 2), base = fh - 1;
        g.clearRect(0, 0, fw, fh);
        fl(g, cx - 3, base, Math.round(fh * 0.45) + (f % 3), 2, pal);
        fl(g, cx + 3, base, Math.round(fh * 0.4) + ((f + 1) % 3), 2, pal);
        fl(g, cx, base, Math.round(fh * 0.65) + ((f + 2) % 3), 3, pal);
        g.fillStyle = pal[3]; g.fillRect(cx, base - 4, 1, Math.max(1, Math.floor(fh * 0.25)));
        for (let k = 0; k < 4; k++) {
          const p = (t * 0.7 + k * 0.23 + seed * 0.1) % 1;
          if (p < 0.85) { g.fillStyle = p < 0.4 ? pal[3] : pal[1]; g.fillRect(Math.round(cx + Math.sin(t * 3 + k * 2) * 4 * p + (k - 2) * 2), Math.round(base - fh * 0.35 - p * fh * 0.6), 1, 1); }
        }
        ct.tex.needsUpdate = true;
      });
    }
    const FIRE = ['#d9622e', '#e8923f', '#f0c46a', '#f7e4b4'];
    const RED_FIRE = ['#9a1a1a', '#e0402a', '#ff9a5a', '#ffe0b0'];

    const MODELS = {
      lamp(m) {
        const { x, z } = m;
        add(B(5, 3, 5), M.iron(), x, 1.5, z);
        add(B(2, 22, 2), M.iron(), x, 14, z);
        add(B(7, 2, 2), M.iron(), x, 25.5, z);
        const glassMat = new THREE.MeshPhongMaterial({ map: T.glass(), specular: 0, shininess: 0, flatShading: true, emissive: 0xffffff, emissiveMap: T.glass(), emissiveIntensity: 0.95 });
        (w.flick = w.flick || []).push({ mat: glassMat, base: 0.95, seed: x * 0.13 });
        add(B(5, 7, 5), glassMat, x, 30, z);
        add(B(7, 1.5, 7), topped(M.iron(), M.snow()), x, 34.2, z);
        add(B(2, 2, 2), M.iron(), x, 36, z);
      },
      campfire(m) {
        const { x, z } = m;
        const ash = new THREE.MeshPhongMaterial({ map: T.ash(), specular: 0, shininess: 0 });
        add(C(9, 10, 0.6, 12), ash, x, 0.3, z);
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * Math.PI * 2;
          add(B(4, 3, 3), topped(M.stone(), M.snow()), x + Math.cos(a) * 10, 1.5, z + Math.sin(a) * 10, -a);
        }
        add(B(13, 3, 3), M.bark(), x, 1.8, z, 0.6);
        add(B(13, 3, 3), M.bark(), x, 2.4, z, -0.6);
        for (let k = 0; k < 3; k++) add(B(1.6, 9, 1.6), M.bark(), x + Math.cos(k * 2.1) * 2.5, 4.2, z + Math.sin(k * 2.1) * 2.5, k * 2.1, 0.35);
        add(C(3.5, 4, 0.5, 8), new THREE.MeshBasicMaterial({ map: T.coals() }), x, 1.2, z);
        flames(x, 1.5, z, 24, 30, FIRE, 0);
      },
      log(m) {
        const { x, z, len } = m;
        const lg = add(C(2.6, 2.6, len, 8), [M.bark(), M.logEnd(), M.logEnd()], x, 2.6, z, 0, 0, Math.PI / 2);
        void lg;
        add(B(len - 2, 0.8, 3), M.snow(), x, 5.2, z);
      },
      bench(m) {
        const { x, z } = m;
        for (const s of [-1, 1]) {
          add(B(2, 4, 4), M.wood(), x + s * 8.5, 2, z);
          add(B(1.5, 7, 1.5), M.wood(), x + s * 8.5, 7.5, z - 2.6);
        }
        add(B(22, 2, 6), topped(M.wood(), M.snow()), x, 5, z);
        add(B(22, 4, 1.5), topped(M.wood(), M.snow()), x, 11, z - 2.6);
      },
      snowman(m) {
        const { x, z } = m;
        const ball = (r, y) => add(new THREE.IcosahedronGeometry(r, 1), M.white(), x, y, z);
        ball(6, 5.6); ball(4.4, 13.4); ball(3.4, 19.8);
        add(B(1, 1, 1), M.dark(), x - 1.3, 20.6, z + 3);
        add(B(1, 1, 1), M.dark(), x + 1.3, 20.6, z + 3);
        add(new THREE.ConeGeometry(0.8, 4, 6), M.orange(), x, 19.6, z + 4.6, 0, Math.PI / 2);
        for (const y of [14.5, 12]) add(B(1, 1, 1), M.dark(), x, y, z + 4.2);
        add(new THREE.TorusGeometry(3.4, 1, 4, 10), M.red(), x, 16.8, z, 0, Math.PI / 2);
        add(B(2, 4, 1), M.red(), x + 2, 14.5, z + 3.4);
        add(C(3.6, 3.6, 0.8, 10), M.dark(), x, 22.8, z);
        add(C(2.5, 2.5, 4.5, 10), M.dark(), x, 25.4, z);
        add(C(2.6, 2.6, 1, 10), M.red(), x, 23.7, z);
        for (const s of [-1, 1]) add(B(7, 0.8, 0.8), M.bark(), x + s * 7, 15, z, 0, 0, s * 0.45);
      },
      well(m) {
        const { x, z } = m;
        const ring = add(C(10, 10.5, 7, 12), [mat('wellStone', T.wellStone()), M.snow(), M.dark()], x, 3.5, z);
        void ring;
        add(C(7.5, 7.5, 0.4, 12), new THREE.MeshPhongMaterial({ color: 0x1e2a3a, specular: 0x334466, shininess: 30 }), x, 7.1, z);
        add(B(4, 0.3, 1.4), new THREE.MeshPhongMaterial({ color: 0x7fa6c4 }), x - 2, 7.3, z);
        for (const s of [-1, 1]) add(B(2, 20, 2), M.wood(), x + s * 9.5, 15, z);
        for (const s of [-1, 1]) add(B(14, 1.6, 18), topped(M.wood(), M.snow()), x + s * 6.2, 28.5, z, 0, 0, -s * 0.5);
        add(B(26, 1, 2), M.snow(), x, 32, z);
        add(C(1.4, 1.4, 17, 8), M.bark(), x, 21, z, 0, 0, Math.PI / 2);
        add(B(0.5, 6, 0.5), mat('rope', tex('rope', 2, 2, (g) => px(g, 0, 0, 2, 2, '#9a8a6a'))), x, 17.5, z);
        add(C(2, 1.7, 3, 8), M.wood(), x, 13, z);
      },
      woodpile(m) {
        const { x, z } = m;
        const front = mat('woodpile', T.woodpile());
        add(B(20, 12, 8), [M.bark(), M.bark(), M.snow(), M.bark(), front, front], x, 6, z);
        add(B(21, 2, 9), M.snow(), x, 13, z);
      },
      signpost(m) {
        const { x, z } = m;
        add(B(2, 21, 2), M.wood(), x, 10.5, z);
        const sm = mat('sign', T.sign());
        add(B(16, 6, 1.5), topped(sm, M.snow()), x - 3, 17, z);
        add(B(10, 5, 1.2), topped(sm, M.snow()), x + 2, 9, z);
        add(B(3, 3, 1.5), sm, x - 12, 17, z, 0, 0, Math.PI / 4);
      },
      brazier(m) {
        const { x, z } = m;
        add(B(9, 2, 9), M.iron(), x, 1, z);
        add(C(1.2, 1.4, 9, 6), M.iron(), x, 6.5, z);
        add(C(6.5, 4, 4, 10), [M.iron(), new THREE.MeshBasicMaterial({ map: T.coals() }), M.iron()], x, 12, z);
        add(new THREE.TorusGeometry(6.4, 0.6, 4, 12), m.snow === false ? M.iron() : M.snow(), x, 14, z, 0, Math.PI / 2);
        flames(x, 14, z, 20, 26, RED_FIRE, m.seed || 0);
      },

      // ---- Costa ----
      // Roca: poliedro achatado de piedra azulada, con nieve encima si está cerca del bosque
      rock(m) {
        const { x, z, r: rr = 6, seed = 0 } = m;
        const rockM = mat('rock', tex('rock', 8, 8, (g) => { noise(g, 8, 8, ['#5b6070', '#646a7a', '#50556a', '#6d7384'], 41); px(g, 1, 1, 2, 1, '#8a90a0'); }));
        const sy = 0.6 + hash(seed, 1) * 0.3;
        const me = add(new THREE.DodecahedronGeometry(rr, 0), rockM, x, rr * sy * 0.55, z, seed * 1.3, 0.2);
        me.scale.set(1, sy, 0.85);
        if (m.snow) {
          const cap = add(new THREE.DodecahedronGeometry(rr * 0.82, 0), M.white(), x - rr * 0.08, rr * sy * 1.05, z, seed * 1.3);
          cap.scale.set(1, 0.28, 0.8);
        }
        const s2 = add(new THREE.DodecahedronGeometry(rr * 0.45, 0), rockM, x + rr * 0.95, rr * 0.18, z + rr * 0.35, seed);
        s2.scale.set(1, 0.7, 1);
      },
      // Barca de remos varada, un poco ladeada sobre la arena, con nieve dentro
      boat(m) {
        const { x, z, ry = 0 } = m;
        const bg = new THREE.Group();
        bg.position.set(x, 0, z);
        bg.rotation.set(0.04, ry, 0.1, 'YXZ');
        group.add(bg);
        const put = (geo, mm, px_, py, pz, rx = 0, ryy = 0, rz = 0) => { const me = new THREE.Mesh(geo, mm); me.position.set(px_, py, pz); me.rotation.set(rx, ryy, rz, 'YXZ'); bg.add(me); return me; };
        const hull = mat('hull', tex('hull', 16, 8, (g) => { noise(g, 16, 8, ['#6b4426', '#5f3c22', '#734a2a'], 43); px(g, 0, 2, 16, 1, '#4e2f19'); px(g, 0, 5, 16, 1, '#4e2f19'); px(g, 0, 0, 16, 1, '#9a2a22'); }));
        put(B(30, 2, 8), hull, 0, 1.4, 0);
        put(B(34, 6, 1.4), hull, 0, 4.6, 4.6, 0.35);
        put(B(34, 6, 1.4), hull, 0, 4.6, -4.6, -0.35);
        put(B(7.4, 6, 1.4), hull, 19.6, 4.6, 2.5, 0.2, 0.74);
        put(B(7.4, 6, 1.4), hull, 19.6, 4.6, -2.5, -0.2, -0.74);
        put(B(1.4, 6, 10), hull, -17, 4.6, 0);
        put(B(36, 1, 1.6), M.woodDark(), 0, 7.8, 5.6);
        put(B(36, 1, 1.6), M.woodDark(), 0, 7.8, -5.6);
        put(B(2, 1, 10.5), M.woodTop(), -6, 6, 0);
        put(B(2, 1, 10.5), M.woodTop(), 6, 6, 0);
        put(B(22, 0.6, 6.5), M.snow(), 0, 2.7, 0);
        // remos apoyados dentro
        put(B(28, 0.8, 1.1), M.wood(), -1, 6.9, 2.2, 0, 0.1);
        put(B(6, 0.5, 2.6), M.wood(), 12.6, 6.9, 0.8, 0, 0.1);
      },
      // Muelle de tablas sobre pilotes; m.h = altura de la tarima sobre la arena
      pier(m) {
        const { x0, x1, z0, z1, h } = m;
        const len = x1 - x0, wd = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        const plank = mat('plank', tex('plank', 4, 16, (g) => { noise(g, 4, 16, ['#7a5530', '#83603a', '#704c2a'], 47); px(g, 3, 0, 1, 16, '#4a3018'); px(g, 1, 5, 1, 2, '#5a3a20'); }));
        let k = 0;
        for (let x = x0; x < x1; x += 4, k++) {
          const top = hash(k, 51) < 0.12 ? M.snow() : plank;
          add(B(3.6, 1.2, wd), [plank, plank, top, plank, plank, plank], x + 2, h - 0.6 + (hash(k, 52) - 0.5) * 0.3, cz, 0, 0, (hash(k, 53) - 0.5) * 0.04);
        }
        for (const s of [-1, 1]) add(B(len, 1.6, 1.6), M.woodDark(), cx, h - 2, cz + s * (wd / 2 - 2));
        for (let x = x0 + 4; x <= x1; x += 22) for (const s of [-1, 1]) {
          add(C(1.3, 1.5, h + 12, 6), M.bark(), x, (h + 2 - 10) / 2 + 0.5, cz + s * (wd / 2 - 0.5));
          add(C(1.5, 1.5, 0.8, 6), M.snow(), x, h + 2.6, cz + s * (wd / 2 - 0.5));
        }
        // escalerilla al final del muelle
        for (let y = -6; y < h; y += 2.5) add(B(1, 0.6, 7), M.iron(), x1 + 1, y, cz);
      },

      // ---- Mazmorra ----
      // Atril de escritura: pedestal de piedra, tablero inclinado, libro abierto con letras que brillan,
      // tintero con pluma y dos velas
      pult(m) {
        const { x, z } = m;
        const ds = M.dstone();
        add(B(18, 3, 10), topped(ds, M.dstoneTop()), x, 1.5, z);
        add(B(7, 15, 6), ds, x, 10.5, z);
        add(B(11, 2, 9), ds, x, 17.5, z);
        const tilt = new THREE.Group();
        tilt.position.set(x, 19.5, z);
        tilt.rotation.x = 0.32;                         // inclinado hacia quien escribe
        group.add(tilt);
        const put = (geo, mm, px_, py, pz, rz = 0) => { const me = new THREE.Mesh(geo, mm); me.position.set(px_, py, pz); me.rotation.z = rz; tilt.add(me); return me; };
        put(B(25, 2, 11), M.wood(), 0, 0, 0);
        const pageMat = new THREE.MeshPhongMaterial({ map: T.page(), specular: 0, shininess: 0, flatShading: true, emissive: 0xffffff, emissiveMap: T.pageGlow(), emissiveIntensity: 0.7 });
        (w.flick = w.flick || []).push({ mat: pageMat, base: 0.7, seed: 4, slow: true });
        const leftP = put(B(10.5, 1.2, 8), [M.paper(), M.paper(), pageMat, M.paper(), M.paper(), M.paper()], -5.4, 1.5, 0, 0.07);
        const rightP = put(B(10.5, 1.2, 8), [M.paper(), M.paper(), pageMat, M.paper(), M.paper(), M.paper()], 5.4, 1.5, 0, -0.07);
        void leftP; void rightP;
        put(B(1.6, 1.8, 8.4), M.red(), 0, 1.2, 0);
        put(B(3, 3, 3), M.dark(), 10.5, 2.4, -2);
        put(B(0.7, 10, 0.7), M.white(), 11.5, 6.5, -2, -0.45);
        // velas en platillos de hierro
        for (const s of [-1, 1]) {
          add(C(2.2, 2.2, 0.6, 8), M.iron(), x + s * 14, 21, z + 1);
          add(C(1, 1, 5, 8), M.paper(), x + s * 14, 23.8, z + 1);
          flames(x + s * 14, 26.2, z + 1, 6, 9, FIRE, s + 2, 0.8);
        }
      },
      // Tarima del círculo de runas: disco de piedra con runas rojas que laten (lienzo animado)
      // y runas sueltas que flotan dando vueltas alrededor del atril
      dais(m) {
        const { x, z, r } = m;
        const S = 128;
        const ct = canvasTex(S, S);
        const topMat = new THREE.MeshPhongMaterial({ map: ct.tex, specular: 0, shininess: 0, emissive: 0xffffff, emissiveMap: ct.tex, emissiveIntensity: 1 });
        add(C(r, r + 1, 1.6, 40), [M.dstone(), topMat, M.dark()], x, 0.8, z);   // baja: el jugador la pisa
        add(C(r + 4, r + 5, 0.7, 40), [M.dstone(), M.dstoneTop(), M.dark()], x, 0.35, z);
        const glyph = (g, gx, gy, seed, col, sc = 1) => {
          g.fillStyle = col;
          for (let i = 0; i < 15; i++) if (((seed * 2654435761) >>> i) & 1) g.fillRect(gx + (i % 3) * sc, gy + Math.floor(i / 3) * sc, sc, sc);
        };
        const c = S / 2;
        w.anims.push((t) => {
          const g = ct.g;
          const p = 0.55 + 0.45 * Math.sin(t * 1.8);
          g.fillStyle = '#211c22'; g.fillRect(0, 0, S, S);
          for (let i = 0; i < 260; i++) { g.fillStyle = hash(i, 3) < 0.5 ? '#2a252c' : '#19151a'; g.fillRect(Math.floor(hash(i, 5) * S), Math.floor(hash(i, 7) * S), 2, 1); }
          const ring = (rad, a) => { g.fillStyle = `rgba(220,40,32,${a})`; for (let k = 0; k < 360; k++) { const an = k * Math.PI / 180; g.fillRect(Math.round(c + Math.cos(an) * rad), Math.round(c + Math.sin(an) * rad), 1, 1); } };
          ring(c - 4, 0.55 + 0.35 * p); ring(c - 5, 0.3 + 0.3 * p); ring(c - 20, 0.35 + 0.3 * p);
          // estrella de cinco puntas
          g.fillStyle = `rgba(190,25,30,${0.35 + 0.3 * p})`;
          for (let k = 0; k < 5; k++) {
            const a0 = -Math.PI / 2 + (k * 4 * Math.PI) / 5, a1 = -Math.PI / 2 + ((k + 1) * 4 * Math.PI) / 5, R = c - 21;
            for (let s = 0; s <= 1; s += 0.01) g.fillRect(Math.round(c + Math.cos(a0) * R + (Math.cos(a1) - Math.cos(a0)) * R * s), Math.round(c + Math.sin(a0) * R + (Math.sin(a1) - Math.sin(a0)) * R * s), 1, 1);
          }
          // runas en la banda exterior, que giran despacio; una ola de luz las recorre
          for (let k = 0; k < 16; k++) {
            const an = (k / 16) * Math.PI * 2 + t * 0.12, rr = c - 12;
            const lit = (Math.floor(t * 4) + k) % 16 < 3;
            glyph(g, Math.round(c + Math.cos(an) * rr) - 3, Math.round(c + Math.sin(an) * rr) - 5, 0x1234 + k * 977, lit ? '#ffc890' : `rgba(230,60,40,${0.55 + 0.4 * p})`, 2);
          }
          ct.tex.needsUpdate = true;
        });
        // runas flotantes (sprites que brillan, con mezcla aditiva)
        const spr = [];
        for (let k = 0; k < 8; k++) {
          const gt = canvasTex(5, 7);
          glyph(gt.g, 1, 1, 0x9e37 + k * 1231, '#ff6a4a');
          gt.tex.needsUpdate = true;
          const sm = new THREE.SpriteMaterial({ map: gt.tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
          const s = new THREE.Sprite(sm);
          s.scale.set(5.5, 7.7, 1);
          group.add(s);
          spr.push(s);
        }
        w.anims.push((t) => spr.forEach((s, k) => {
          const an = t * 0.35 + (k / spr.length) * Math.PI * 2;
          s.position.set(x + Math.cos(an) * (r - 8), 12 + Math.sin(t * 1.7 + k) * 3, z + Math.sin(an) * (r - 8));
          s.material.opacity = 0.55 + 0.45 * Math.sin(t * 2.3 + k * 1.3);
        }));
      },
      // Columna de piedra con cadena y grillete
      pillar(m) {
        const { x, z } = m;
        add(B(18, 6, 18), topped(M.dstone(), M.dstoneTop()), x, 3, z);
        add(C(6.5, 7, 42, 8), M.dcol(), x, 27, z);
        add(B(18, 7, 18), topped(M.dstone(), M.dstoneTop()), x, 51.5, z);
        add(B(14, 3, 14), M.dstone(), x, 46.5, z);
        const cx = x + (m.seed % 2 ? 4 : -4), cz = z + 7.4;
        for (let k = 0; k < 8; k++) add(B(k % 2 ? 0.8 : 1.6, 2.4, k % 2 ? 1.6 : 0.8), M.iron(), cx, 46 - k * 2.4, cz);
        add(B(4, 2, 2.4), M.iron(), cx, 26, cz);
      },
      // Montón de calaveras y huesos
      bones(m) {
        const { x, z } = m;
        const skull = [M.bone(), M.bone(), M.bone(), M.bone(), M.skull(), M.bone()];
        for (const [dx, dz, dy, ry] of [[-5, 0, 0, 0.2], [3, 1, 0, -0.3], [-1, -2, 4, 0.1], [6, -3, 0, 0.5], [-8, -2, 0, -0.6]]) add(B(4.5, 4.2, 4.5), skull, x + dx, 2.1 + dy, z + dz, ry);
        for (const [dx, dz, ry] of [[-2, 4, 0.4], [5, 3, -0.9], [-9, 3, 1.2]]) add(B(8, 1.4, 1.4), M.bone(), x + dx, 0.7, z + dz, ry);
      },
      // Antorcha de pared: soporte de hierro, palo inclinado hacia la sala y llama
      torch(m) {
        const { x, z, y = 27 } = m;
        add(B(5, 1.5, 4), M.iron(), x, y, z + 1);
        add(B(1.6, 8, 1.6), M.bark(), x, y + 3, z + 2.2, 0, 0.3);
        add(B(3, 2, 3), M.iron(), x, y + 6.6, z + 3.2, 0, 0.3);
        flames(x, y + 7, z + 3.6, 12, 16, FIRE, x * 0.1, 0.9);
      },

      // ---- Taberna ----
      // Jarra de cerveza con espuma (pie en y)
      mug(m) { mugAt(m.x, m.y || 0, m.z); },
      // Barra: mostrador con paneles al frente, encimera más ancha y jarras encima
      bar(m) {
        const { x0, x1, z0, z1, h = 14 } = m;
        const w_ = x1 - x0, d_ = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        const panel = mat('barPanel', T.barPanel(), { emissiveIntensity: 0.2 });
        add(B(w_, h - 2, d_), [panel, panel, M.woodDark(), M.woodDark(), panel, panel], cx, (h - 2) / 2, cz);
        add(B(w_ + 2, 2, d_ + 2.5), topped(M.woodTop(), M.woodTop()), cx, h - 1, cz + 0.4);
        add(B(w_ + 2.4, 1, 1.2), M.woodDark(), cx, h - 2.4, z1 + 1.6);
        for (const mx of m.mugs || []) mugAt(mx, h, cz + 1.5);
      },
      // Armario bajo con licores (pegado a la pared del fondo) y botellas encima
      cabinet(m) {
        const { x0, x1, z0, z1, h = 9 } = m;
        const w_ = x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        const front = mat('cabFront', T.cabFront());
        add(B(w_, h, z1 - z0), [M.woodDark(), M.woodDark(), M.woodTop(), M.woodDark(), front, M.woodDark()], cx, h / 2, cz);
        for (const [bx, col, bh] of m.bottles || []) bottleAt(bx, h, cz + hash(bx, 3) * 2 - 1, col, bh);
      },
      barrel(m) {
        const { x, z } = m;
        const side = mat('barrelSide', T.barrelSide()), lid = mat('barrelLid', T.barrelLid());
        add(C(5.6, 5.6, 12, 12), [side, lid, lid], x, 6, z);
        add(C(6.1, 6.1, 1.2, 12), M.iron(), x, 2.6, z);
        add(C(6.1, 6.1, 1.2, 12), M.iron(), x, 9.4, z);
        add(C(1, 1, 1.6, 6), M.woodDark(), x, 5, z + 5.8, 0, Math.PI / 2);   // grifo
      },
      crate(m) {
        const { x, z } = m;
        add(B(12, 11, 12), mat('crate', T.crate()), x, 5.5, z, m.ry || 0);
      },
      // Chimenea de piedra con repisa, fuego y velas
      fireplace(m) {
        const { x0, x1, z, h = 46 } = m;
        const w_ = x1 - x0, cx = (x0 + x1) / 2;
        const st = mat('fstone', T.fstone(), { emissiveIntensity: 0.18 });
        add(B(w_ + 4, 3, 16), topped(M.hearth(), M.hearth()), cx, 1.5, z + 7);                 // hogar
        for (const s of [-1, 1]) add(B(12, 24, 12), st, cx + s * (w_ / 2 - 6), 12, z + 6);     // jambas
        add(B(w_, 8, 12), st, cx, 25, z + 6);                                                   // dintel
        add(B(w_ - 24, 22, 4), M.dark(), cx, 11, z + 1.5);                                      // fondo del hogar
        add(B(w_ + 6, 2.5, 14), topped(M.woodDark(), M.woodTop()), cx, 30, z + 7);              // repisa
        add(B(w_ - 14, h - 31, 9), st, cx, 31 + (h - 31) / 2, z + 4.5);                         // campana
        for (const s of [-1, 1]) add(B(13, 2.5, 2.5), M.bark(), cx + s * 4, 4.2, z + 8, s * 0.3);  // troncos
        flames(cx - 6, 3, z + 7, 16, 18, FIRE, 1);
        flames(cx + 6, 3, z + 7, 16, 18, FIRE, 3);
        flames(cx, 3, z + 7.5, 20, 24, FIRE, 5);
        for (const s of [-1, 1]) candleAt(cx + s * (w_ / 2 - 3), 31.2, z + 8, s);
      },
      // Silla: el respaldo queda al lado contrario de donde mira quien se sienta
      chair(m) {
        const { x, z, facing } = m;
        const ry = { down: 0, up: Math.PI, right: Math.PI / 2, left: -Math.PI / 2 }[facing] || 0;
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g);
        const put = (geo, mm, a, b, c) => { const me = new THREE.Mesh(geo, mm); me.position.set(a, b, c); g.add(me); };
        for (const [lx, lz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(B(1.2, 6, 1.2), M.woodDark(), lx, 3, lz);
        put(B(8, 1.4, 8), topped(M.wood(), M.woodTop()), 0, 6.5, 0);
        for (const lx of [-3, 3]) put(B(1.2, 9, 1.2), M.woodDark(), lx, 11.5, -3.4);
        put(B(8, 2, 1.2), M.wood(), 0, 15, -3.4);
        put(B(8, 1.2, 1), M.wood(), 0, 11, -3.4);
      },
      stool(m) {
        const { x, z } = m;
        for (let k = 0; k < 3; k++) { const a = k * 2.09; add(B(1, 8, 1), M.woodDark(), x + Math.cos(a) * 2.2, 4, z + Math.sin(a) * 2.2, -a, 0, 0.1); }
        add(C(3.6, 3.4, 1.6, 10), [M.wood(), M.woodTop(), M.woodDark()], x, 8.6, z);
      },
      // Mesa redonda con vela y jarras
      roundTable(m) {
        const { x, z } = m;
        add(C(5, 6, 1.2, 10), M.woodDark(), x, 0.6, z);
        add(C(1.6, 1.8, 12, 8), M.woodDark(), x, 6.6, z);
        add(C(12.5, 12.5, 2, 18), [M.woodDark(), mat('tableTop', T.tableTop()), M.woodDark()], x, 13.5, z);
        candleAt(x, 14.5, z, m.seed || 0);
        if (m.mugs && m.mugs[0]) mugAt(x - 6, 14.5, z - 3);
        if (m.mugs && m.mugs[1]) mugAt(x + 5, 14.5, z + 3);
      },
      longTable(m) {
        const { x0, x1, z } = m;
        const w_ = x1 - x0, cx = (x0 + x1) / 2;
        for (const s of [-1, 1]) { add(B(2, 12, 10), M.woodDark(), cx + s * (w_ / 2 - 5), 6, z); }
        add(B(w_ - 12, 1.6, 2), M.woodDark(), cx, 4, z);
        add(B(w_, 2, 14), [M.woodDark(), M.woodDark(), mat('longTop', T.longTop()), M.woodDark(), M.woodDark(), M.woodDark()], cx, 13, z);
        (m.items || []).forEach(([ix, kind], i) => (kind === 'candle' ? candleAt(ix, 14, z + (i % 2 ? 2 : -2), i) : mugAt(ix, 14, z + (i % 2 ? 3 : -3))));
      },
      bench(m) {
        const { x0, x1, z } = m;
        const w_ = x1 - x0, cx = (x0 + x1) / 2;
        for (const s of [-1, 1]) add(B(1.6, 6, 4), M.woodDark(), cx + s * (w_ / 2 - 3), 3, z);
        add(B(w_, 1.6, 5), topped(M.wood(), M.woodTop()), cx, 6.6, z);
      },
      // Planta en maceta: hojas en bolas facetadas
      plant(m) {
        const { x, z } = m;
        const pot = mat('pot', T.pot());
        add(C(4, 3, 7, 8), [pot, M.dirt(), pot], x, 3.5, z);
        add(C(4.4, 4.4, 1.2, 8), pot, x, 7, z);
        const leaf = (key, col) => mat(key, tex(key, 4, 4, (g) => { px(g, 0, 0, 4, 4, col[0]); px(g, 0, 0, 2, 2, col[1]); px(g, 3, 2, 1, 1, col[2]); }));
        const L1 = leaf('leafA', ['#2c5428', '#3f7a3a', '#5ea04c']), L2 = leaf('leafB', ['#3f7a3a', '#5ea04c', '#2c5428']);
        add(new THREE.IcosahedronGeometry(5, 0), L1, x, 12, z);
        add(new THREE.IcosahedronGeometry(3.6, 0), L2, x - 2.5, 15, z + 1.5);
        add(new THREE.IcosahedronGeometry(3.4, 0), L2, x + 3, 14, z - 1);
        add(new THREE.IcosahedronGeometry(2.6, 0), L1, x + 0.5, 17.5, z);
      },
      // Lámpara colgante (cadena desde arriba, pantalla de hierro y luz)
      hangLamp(m) {
        const { x, z, y = 34 } = m;
        add(B(0.5, 20, 0.5), M.dark(), x, y + 12, z);
        add(new THREE.ConeGeometry(5, 3.5, 8, 1, true), M.iron(), x, y + 1, z);
        const bulb = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
        add(new THREE.IcosahedronGeometry(1.8, 0), bulb, x, y - 0.6, z);
      },
      // Farol de pared (en una pared lateral): side -1 = izquierda, 1 = derecha
      wallLamp(m) {
        const { x, z, side, y = 27 } = m;
        const ox = -side;                                // hacia dentro de la sala
        add(B(5, 1, 1.2), M.iron(), x + ox * 2.5, y + 4, z);
        const glassMat = new THREE.MeshPhongMaterial({ map: T.glass(), specular: 0, shininess: 0, flatShading: true, emissive: 0xffffff, emissiveMap: T.glass(), emissiveIntensity: 0.95 });
        (w.flick = w.flick || []).push({ mat: glassMat, base: 0.95, seed: z * 0.1 });
        add(B(4, 6, 4), glassMat, x + ox * 5, y, z);
        add(B(5, 1.2, 5), M.iron(), x + ox * 5, y + 3.6, z);
        add(B(5, 1, 5), M.iron(), x + ox * 5, y - 3.4, z);
      },
      // Pizarra de pie con la clasificación y el trofeo dorado
      board(m) {
        const { x, z } = m;
        for (const s of [-1, 1]) add(B(1.6, 26, 1.6), M.woodDark(), x + s * 11, 12, z, 0, -0.12);
        add(B(1.6, 24, 1.6), M.woodDark(), x, 11, z - 4, 0, 0.3);
        const bm = mat('chalk', T.chalk(), { emissiveIntensity: 0.3 });
        add(B(28, 22, 1.4), [M.wood(), M.wood(), M.woodTop(), M.wood(), bm, M.wood()], x, 21, z + 0.8, 0, -0.12);
        const gold = mat('trophy', tex('trophy', 4, 4, (g) => { px(g, 0, 0, 4, 4, '#c9a227'); px(g, 0, 0, 4, 1, '#f0d060'); px(g, 1, 1, 1, 2, '#fff3b0'); }), { emissiveIntensity: 0.45, shininess: 40, specular: 0x886622 });
        add(B(5, 1.2, 3), gold, x, 33.2, z - 0.4);
        add(C(0.7, 0.9, 2, 6), gold, x, 34.8, z - 0.4);
        add(C(2.6, 1.4, 3.6, 8), gold, x, 37.4, z - 0.4);
        for (const s of [-1, 1]) add(B(1, 2, 1), gold, x + s * 3, 37.6, z - 0.4);
      },
    };
    function mugAt(x, y, z) {
      const body = mat('mugBody', tex('mugBody', 4, 4, (g) => { px(g, 0, 0, 4, 4, '#c9b48a'); px(g, 0, 0, 4, 1, '#e0cfa8'); px(g, 0, 3, 4, 1, '#8a7650'); }));
      const foam = mat('foam', tex('foam', 4, 4, (g) => px(g, 0, 0, 4, 4, '#f4ecd8')), { emissiveIntensity: 0.35 });
      add(C(1.4, 1.3, 2.8, 8), [body, foam, body], x, y + 1.4, z);
      add(B(0.6, 1.6, 1), body, x + 1.7, y + 1.5, z);
    }
    function bottleAt(x, y, z, col, bh = 6) {
      const key = 'bottle' + col[0];
      const gm = mat(key, tex(key, 4, 4, (g) => { px(g, 0, 0, 4, 4, col[0]); px(g, 0, 0, 1, 4, col[1]); }), { emissiveIntensity: 0.4, shininess: 60, specular: 0x666666 });
      add(C(1, 1, bh - 2, 6), gm, x, y + (bh - 2) / 2, z);
      add(C(0.4, 0.6, 2, 6), gm, x, y + bh - 1, z);
    }
    function candleAt(x, y, z, seed) {
      add(C(1.6, 1.6, 0.5, 8), M.iron(), x, y + 0.25, z);
      add(C(0.8, 0.8, 3.4, 6), mat('wax', tex('wax', 2, 2, (g) => px(g, 0, 0, 2, 2, '#efe6cf')), { emissiveIntensity: 0.35 }), x, y + 2.2, z);
      flames(x, y + 3.9, z, 6, 8, FIRE, seed, 0.7);
    }

    // Modelos de otros archivos (src/models-sea.js: Atlantis; src/models-ash.js: el bosque quemado; src/models-hell.js: el infierno)
    for (const f of G.Models3D || []) Object.assign(MODELS, f({ THREE, add, B, C, mat, tex, px, noise, M, w, flames, group, hash }));

    // --- Árboles con instancias ---
    const trees = objs.filter((o) => o.m3d.kind === 'tree').map((o) => o.m3d);
    if (trees.length) {
      const cone = new THREE.ConeGeometry(1, 1, 7, 1, false);
      cone.translate(0, 0.5, 0);
      const trunk = new THREE.BoxGeometry(1, 1, 1);
      trunk.translate(0, 0.5, 0);
      const layers = { false: [], true: [] }, trunks = [];
      for (const t of trees) {
        const h = t.h, nL = h > 34 ? 4 : 3, tw = Math.max(5, Math.round(h * 0.4)), lh = Math.round((h - 4) / nL) + 5;
        const gy = groundY(w.room.w3d, t);
        trunks.push([t.x, gy, t.z, 3, 6, 3, 0]);
        for (let L = 0; L < nL; L++) {
          const base = 4 + L * ((h - 5 - lh) / Math.max(1, nL - 1));
          const rad = tw * (0.45 + 0.6 * (nL - L) / nL) + 1;
          layers[!!t.dark].push([t.x, base + gy, t.z, rad, lh + 3, rad, hash(t.x, t.z + L) * Math.PI]);
        }
      }
      const inst = (geo, material, list) => {
        const im = new THREE.InstancedMesh(geo, material, list.length);
        const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
        list.forEach(([x, y, z, sx, sy, sz, ry], i) => {
          q.setFromEuler(e.set(0, ry, 0));
          mx.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
          im.setMatrixAt(i, mx);
        });
        im.instanceMatrix.needsUpdate = true;
        group.add(im);
      };
      inst(trunk, M.bark(), trunks);
      for (const dk of [false, true]) if (layers[dk].length) inst(cone, mat('pine' + dk, T.pine(dk), { emissiveIntensity: 0.14 }), layers[dk]);
    }

    for (const o of objs) {
      if (o.m3d.kind === 'tree' || !MODELS[o.m3d.kind]) continue;
      const n0 = group.children.length;
      MODELS[o.m3d.kind](o.m3d);
      const gy = groundY(w.room.w3d, o.m3d);     // salas con alturas: cada modelo se apoya en su suelo
      if (gy) for (let i = n0; i < group.children.length; i++) group.children[i].position.y += gy;
    }
    return group;
  }

  // ---------------------------------------------------------------------------
  // Bajo el mar: cáusticas (la luz ondulada del oleaje proyectada en la arena) y rayos de luz inclinados
  // que bajan de la superficie y se mecen despacio.
  // ---------------------------------------------------------------------------
  function buildSeaFx(scene, W, H) {
    // Cáusticas: lienzo de 64x64 que se repite (patrón periódico) y se recalcula unas 10 veces por segundo
    const S = 64, ct = canvasTex(S, S);
    ct.tex.wrapS = ct.tex.wrapT = THREE.RepeatWrapping;
    ct.tex.repeat.set(2400 / 96, 2400 / 96);
    const img = ct.g.createImageData(S, S);
    const k = (Math.PI * 2) / S;
    function paint(t) {
      const d = img.data;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const v = Math.sin(x * k * 2 + t * 0.9 + Math.sin(y * k * 3 + t * 0.6) * 1.4) + Math.sin(y * k * 2 - t * 0.7 + Math.sin(x * k * 3 - t * 0.5) * 1.4);
        const a = Math.max(0, 1 - Math.abs(v) * 1.6);               // líneas brillantes donde se cruzan las ondas
        const i = (y * S + x) * 4;
        const c = a > 0.55 ? 255 : a > 0.25 ? 150 : 0;
        d[i] = c * 0.7; d[i + 1] = c; d[i + 2] = c; d[i + 3] = 255;
      }
      ct.g.putImageData(img, 0, 0);
      ct.tex.needsUpdate = true;
    }
    paint(0);
    const caus = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshBasicMaterial({ map: ct.tex, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false }));
    caus.rotation.x = -Math.PI / 2;
    caus.position.set(W / 2, 0.15, H / 2);
    scene.add(caus);

    // Rayos de luz: planos cruzados altos con un degradado (brillan arriba, se apagan abajo)
    const rt = canvasTex(8, 64);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 8; x++) {
      const edge = 1 - Math.abs(x - 3.5) / 4;
      rt.g.fillStyle = `rgba(200,250,255,${(edge * (0.08 + (1 - y / 64) * 0.5)).toFixed(3)})`;
      rt.g.fillRect(x, y, 1, 1);
    }
    rt.tex.magFilter = THREE.LinearFilter; rt.tex.minFilter = THREE.LinearFilter; rt.tex.needsUpdate = true;
    const rays = [];
    let seed = 3;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: rt.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      const wd = 18 + rnd() * 26, hh = 230;
      const geo = new THREE.PlaneGeometry(wd, hh); geo.translate(0, hh / 2, 0);
      const g = new THREE.Group();
      g.add(new THREE.Mesh(geo, mat)); const m2 = new THREE.Mesh(geo, mat); m2.rotation.y = Math.PI / 2; g.add(m2);
      g.position.set(-80 + rnd() * (W + 160), 0, -60 + rnd() * (H + 120));
      g.rotation.z = 0.28; g.rotation.x = -0.12;
      scene.add(g);
      rays.push({ g, mat, ph: rnd() * 6, sp: 0.2 + rnd() * 0.3 });
    }
    let last = -1;
    function update(t) {
      if (t - last > 0.09) { paint(t); last = t; }
      for (const R of rays) R.mat.opacity = 0.35 + 0.35 * Math.sin(t * R.sp + R.ph);
    }
    return { update };
  }

  // ---------------------------------------------------------------------------
  // Terreno con alturas (la costa). d.terrain = { CX, CE, SZ0, SZ1, WALL, DROP, N, SD, stepTop, S0, shore, sea }
  // Bosque arriba (y = 0), escalera tallada en el acantilado entre dos muretes, pared de roca que sigue
  // hasta la niebla, playa abajo (y = -DROP) y el mar: olas de verdad, espuma que va y viene en la orilla,
  // la luna baja en el horizonte y su reflejo brillando sobre el agua.
  // ---------------------------------------------------------------------------
  function buildTerrain(room, d, gtex, w) {
    const group = new THREE.Group();
    const W = room.pw, H = room.ph, tr = d.terrain, DROP = tr.DROP, BIG = 1300, SEA = tr.sea;
    const phong = (o) => new THREE.MeshPhongMaterial(Object.assign({ specular: 0x000000, shininess: 0 }, o));
    const lit = (tex, ei, o) => phong(Object.assign({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: ei, flatShading: true }, o || {}));
    const fill = (g, x, y, w_, h_, c) => { g.fillStyle = c; g.fillRect(x, y, w_, h_); };
    const noise = (g, s, cols, seed, step = 1) => { for (let y = 0; y < s; y += step) for (let x = 0; x < s; x += step) fill(g, x, y, step, step, cols[Math.floor(hash(x + seed, y * 3 + seed) * cols.length)]); };
    function tile(size, paint) {
      const { g, tex } = canvasTex(size, size);
      paint(g, size);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.needsUpdate = true;
      return tex;
    }

    // Trozo de suelo plano: con la parte del mapa 2D que le toca, o con una textura repetida (rep = px por baldosa)
    const gmat = phong({ map: gtex });
    function piece(x0, z0, x1, z1, y, material = gmat, rep = 0) {
      const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i), v = uv.getY(i);
        if (rep) uv.setXY(i, (x0 + u * (x1 - x0)) / rep, (z0 + (1 - v) * (z1 - z0)) / -rep);
        else uv.setXY(i, (x0 + u * (x1 - x0)) / W, 1 - (z0 + (1 - v) * (z1 - z0)) / H);
      }
      const m = new THREE.Mesh(geo, material);
      m.rotation.x = -Math.PI / 2;
      m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
      group.add(m);
      return m;
    }
    // Caja con la textura repetida a escala (ts = px por baldosa); mats en el orden de three: +x −x +y −y +z −z
    function box(x0, x1, y0, y1, z0, z1, mats, ts = 16) {
      const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0;
      const geo = new THREE.BoxGeometry(sx, sy, sz);
      const uv = geo.attributes.uv, dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / ts, uv.getY(i) * dims[f][1] / ts); }
      const m = new THREE.Mesh(geo, mats);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      group.add(m);
      return m;
    }

    // --- Texturas ---
    const snowT = tile(64, (g) => {
      for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) {
        const n = hash(x, y);
        fill(g, x, y, 2, 2, n < 0.33 ? '#cdd9e6' : n < 0.66 ? '#d3dfeb' : '#c7d4e2');
        if (n > 0.97) fill(g, x, y, 1, 1, '#f2f7fc');
      }
    });
    const sandT = tile(64, (g) => {
      for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) {
        const n = hash(x + 11, y + 5);
        fill(g, x, y, 2, 2, n < 0.33 ? '#a8a092' : n < 0.66 ? '#aea697' : '#a29a8d');
        if (n > 0.96) fill(g, x, y, 1, 1, '#c4ccd8');
      }
    });
    // Roca natural: losas irregulares de tamaños distintos, vetas y nieve metida en las grietas
    const cliffT = tile(32, (g) => {
      fill(g, 0, 0, 32, 32, '#262a35');
      for (let k = 0; k < 26; k++) {
        const x = Math.floor(hash(k, 61) * 32) - 4, y = Math.floor(hash(k, 62) * 32) - 2;
        const w_ = 5 + Math.floor(hash(k, 63) * 9), h_ = 3 + Math.floor(hash(k, 64) * 5);
        const c = ['#4a4f5e', '#545a6a', '#434857', '#5c6273', '#3d4250'][Math.floor(hash(k, 65) * 5)];
        for (const ox of [-32, 0, 32]) for (const oy of [-32, 0, 32]) {   // repetido para que encaje en los bordes
          fill(g, x + ox, y + oy, w_, h_, c);
          fill(g, x + ox, y + oy, w_, 1, '#6d7384');
          fill(g, x + ox, y + oy + h_ - 1, w_, 1, '#2e323e');
          if (hash(k, 66) < 0.3) fill(g, x + ox + 1, y + oy - 1, w_ - 2, 1, '#dfe8f2');
        }
      }
      for (let k = 0; k < 6; k++) fill(g, Math.floor(hash(k, 7) * 30), Math.floor(hash(k, 8) * 30), 1, 2, '#22252f');
    });
    const wallT = tile(16, (g) => {
      fill(g, 0, 0, 16, 16, '#3a3e4a');
      for (let r = 0; r < 4; r++) for (let x = -(r % 2) * 4; x < 16; x += 8) {
        fill(g, x + 1, r * 4 + 1, 6, 3, ['#6d717e', '#636774', '#757986'][Math.floor(hash(x + 1, r + 2) * 3)]);
        fill(g, x + 1, r * 4 + 1, 6, 1, '#888c99');
      }
    });
    const stepT = tile(16, (g) => {
      noise(g, 16, ['#7a7f8c', '#727784', '#838895'], 21);
      fill(g, 0, 0, 16, 2, '#9aa0ad');
      for (let k = 0; k < 9; k++) fill(g, Math.floor(hash(k, 3) * 16), 4 + Math.floor(hash(k, 5) * 12), 2, 1, '#e8eff7');   // nieve pisada
    });
    const snowM = lit(snowT, 0.3), wallM = lit(wallT, 0.2), stepM = lit(stepT, 0.22), cliffM = lit(cliffT, 0.2);
    const capM = lit(tile(8, (g) => noise(g, 8, ['#e8eff7', '#f4f8fb', '#dfe8f2'], 2)), 0.32);

    // --- Suelo del mapa (la textura 2D, con las huellas) ---
    piece(0, 0, tr.CX, H, 0);
    piece(tr.CX, 0, tr.CE, tr.SZ0, 0);
    piece(tr.CX, tr.SZ1, tr.CE, H, 0);
    piece(tr.CE, 0, W, H, -DROP);
    // Fuera del mapa: nieve arriba, arena abajo (hasta el agua)
    const outSnow = phong({ map: snowT }), outSand = phong({ map: sandT });
    piece(-BIG, -BIG, 6, H + BIG, -0.4, outSnow, 64);
    piece(0, -BIG, tr.CE, 6, -0.4, outSnow, 64);
    piece(0, H - 6, tr.CE, H + BIG, -0.4, outSnow, 64);
    piece(tr.CE, -BIG, SEA, 6, -DROP - 0.4, outSand, 64);
    piece(tr.CE, H - 6, SEA, H + BIG, -DROP - 0.4, outSand, 64);

    // --- Escalera: escalones de piedra con nieve pisada ---
    for (let i = 0; i < tr.N; i++) {
      const x0 = tr.CX + i * tr.SD;
      box(x0, x0 + tr.SD, -DROP - 1, tr.stepTop(i), tr.SZ0, tr.SZ1, [wallM, wallM, stepM, wallM, wallM, wallM]);
      box(x0 + 0.5, x0 + 2, tr.stepTop(i), tr.stepTop(i) + 0.4, tr.SZ0 + tr.WALL, tr.SZ1 - tr.WALL, capM);    // nieve al fondo del escalón
    }
    // Muretes a los lados (la roca cortada) con su albardilla nevada
    for (const [za, zb] of [[tr.SZ0, tr.SZ0 + tr.WALL], [tr.SZ1 - tr.WALL, tr.SZ1]]) {
      box(tr.CX - 2, tr.CE + 3, -DROP - 1, 5, za, zb, [wallM, wallM, snowM, wallM, wallM, wallM]);
      box(tr.CX - 2.5, tr.CE + 3.5, 5, 6.4, za - 0.5, zb + 0.5, capM);
      for (let k = 0; k < 3; k++) {                                    // pilares en el murete
        const px_ = tr.CX + 4 + k * ((tr.CE - tr.CX) / 2 - 2);
        box(px_ - 2.5, px_ + 2.5, 5, 9, za - 1, zb + 1, [wallM, wallM, capM, wallM, wallM, wallM]);
      }
    }

    // --- Acantilado: pared de roca irregular a lo largo de toda la costa ---
    const cliff = (zA, zB) => {
      let z = zA, k = 0;
      while (z < zB) {
        const far = z < -H || z > 2 * H;
        const L = Math.min(zB - z, far ? 40 : 12 + hash(k, 1) * 12);
        const j = (hash(k, 2) - 0.5) * 7, top = hash(k, 3) * 3;
        const sides = [cliffM, cliffM, snowM, cliffM, cliffM, cliffM];
        box(tr.CE - 12 + j, tr.CE + 1 + j + hash(k, 4) * 2, -DROP - 1, top, z, z + L, sides, 32);
        // contrafuertes de roca al pie, de alturas distintas: el perfil queda escarpado
        if (!far && hash(k, 8) < 0.65) {
          const bz = z + L * hash(k, 9) * 0.5, bl = 5 + hash(k, 10) * 9, bh = -DROP * (0.35 + hash(k, 11) * 0.4);
          box(tr.CE - 4, tr.CE + 4 + hash(k, 12) * 1.5, -DROP - 1, bh, bz, Math.min(zB, bz + bl), sides, 32);
        }
        // repisas con nieve en la pared
        if (!far && hash(k, 5) < 0.7) {
          const y = -DROP * (0.25 + hash(k, 6) * 0.6), xr = tr.CE + 2 + j + hash(k, 4) * 2;
          box(xr - 1, xr + 1.6, y, y + 1.2, z + 1, z + L * (0.4 + hash(k, 7) * 0.5), capM);
        }
        z += L; k++;
      }
    };
    cliff(-BIG, tr.SZ0);
    cliff(tr.SZ1, H + BIG);

    // --- Mar: malla con olas (sombreado plano, como facetas de pixel art) ---
    const waterT = tile(32, (g) => {
      noise(g, 32, ['#14294a', '#152c4e', '#132746'], 31, 2);
      for (let k = 0; k < 7; k++) fill(g, Math.floor(hash(k, 11) * 26), Math.floor(hash(k, 12) * 32), 4 + Math.floor(hash(k, 13) * 5), 1, '#26466e');
      for (let k = 0; k < 3; k++) fill(g, Math.floor(hash(k, 14) * 30), Math.floor(hash(k, 15) * 32), 2, 1, '#5f86a8');
    });
    const WL = 1500, WD = H + 2 * BIG;
    const wGeo = new THREE.PlaneGeometry(WL, WD, 60, 100);
    wGeo.rotateX(-Math.PI / 2);
    wGeo.translate(SEA + WL / 2, -DROP + 0.5, H / 2);
    {
      const uv = wGeo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * WL / 32, uv.getY(i) * WD / 32);
    }
    const wPos = wGeo.attributes.position, wBase = Float32Array.from(wPos.array);
    const water = new THREE.Mesh(wGeo, lit(waterT, 0.55, { specular: 0x40507a, shininess: 18 }));
    water.frustumCulled = false;
    group.add(water);

    // --- Espuma en la orilla: una franja con un lienzo animado (la ola llega y se retira) ---
    const FX0 = tr.S0 - 26, FWD = SEA - FX0, FZ0 = -300, FZ1 = H + 300, FH = Math.round((FZ1 - FZ0) / 2);
    const foam = canvasTex(FWD, FH);
    const foamM = lit(foam.tex, 0.3, { transparent: true, depthWrite: false, flatShading: false });
    const foamMesh = new THREE.Mesh(new THREE.PlaneGeometry(FWD, FZ1 - FZ0), foamM);
    foamMesh.rotation.x = -Math.PI / 2;
    foamMesh.position.set(FX0 + FWD / 2, -DROP + 0.45, (FZ0 + FZ1) / 2);
    group.add(foamMesh);
    // dentro del mapa, la misma orilla que el mapa 2D; fuera, se endereza hasta el borde del agua
    const shoreB = (z) => {
      const out = z < 0 ? -z : z > H ? z - H : 0, k = Math.min(1, out / 260);
      return tr.shore(z) * (1 - k) + (SEA - 4) * k;
    };
    function paintFoam(t) {
      const g = foam.g;
      g.clearRect(0, 0, FWD, FH);
      for (let r = 0; r < FH; r++) {
        const z = FZ0 + r * 2;
        const s = Math.round(shoreB(z) - 3 + 3 * Math.sin(t * 0.8 + z * 0.004) - FX0);
        fill(g, s - 7, r, 7, 1, 'rgba(40,36,30,0.3)');             // arena mojada
        fill(g, s, r, 2, 1, '#dce8f2');
        fill(g, s + 2, r, 3, 1, '#6f93b4');
        fill(g, s + 5, r, 5, 1, '#2f5279');
        fill(g, s + 10, r, FWD - s - 10, 1, '#14294a');
        const k = (((t * 0.35 + z * 0.001) % 1) + 1) % 1;            // segunda ola que viene de fuera
        g.globalAlpha = 0.75 * k;
        fill(g, Math.round(s + 4 + 16 * (1 - k)), r, 2, 1, '#9cc0db');
        g.globalAlpha = 1;
      }
      foam.tex.needsUpdate = true;
    }

    // --- Luna baja sobre el horizonte, con halo, y su reflejo en el agua ---
    const mc = canvasTex(32, 32);
    {
      const g = mc.g;
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const dd = Math.hypot(x - 15.5, y - 15.5);
        if (dd < 12) fill(g, x, y, 1, 1, dd > 10.5 ? '#d8d2bc' : hash(x >> 1, y >> 1) < 0.18 ? '#d6cfb6' : '#f3ecd2');
      }
      fill(g, 10, 11, 3, 2, '#cfc8ae'); fill(g, 18, 17, 4, 3, '#cfc8ae'); fill(g, 16, 8, 2, 2, '#ddd6bc');
    }
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: mc.tex, fog: false, depthWrite: false, transparent: true }));
    moon.scale.set(64, 64, 1);
    const halo = glowSprite(0xaec4ff, 300);
    halo.material.fog = false; halo.material.opacity = 0.35;
    w.scene.add(moon, halo);
    const moonLight = new THREE.DirectionalLight(0x9fb4ff, 0.38);
    moonLight.position.set(600, 220, 60);
    w.scene.add(moonLight);

    const pc = canvasTex(96, 16);
    const pathM = new THREE.MeshBasicMaterial({ map: pc.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const PL = 900;
    const path = new THREE.Mesh(new THREE.PlaneGeometry(PL, 34), pathM);
    path.rotation.x = -Math.PI / 2;
    path.position.set(SEA + 14 + PL / 2, -DROP + 1.1, H / 2);
    group.add(path);
    function paintPath() {
      const g = pc.g;
      g.clearRect(0, 0, 96, 16);
      for (let k = 0; k < 120; k++) {
        const u = Math.random() * 96, v = 8 + (Math.random() + Math.random() + Math.random() - 1.5) * 4.5 * (0.5 + u / 96);
        g.globalAlpha = 0.25 + Math.random() * 0.6;
        fill(g, Math.floor(u), Math.floor(v), 1 + Math.floor(Math.random() * 3), 1, Math.random() < 0.3 ? '#ffffff' : '#9fb8e8');
      }
      g.globalAlpha = 1;
      pc.tex.needsUpdate = true;
    }

    let lastFoam = -1, lastPath = -1;
    function update(t, dt, cam, target) {
      // olas: más altas mar adentro, quietas junto a la orilla
      const a = wPos.array;
      for (let i = 0; i < wPos.count; i++) {
        const x = wBase[i * 3], z = wBase[i * 3 + 2];
        const amp = Math.min(1.9, (x - SEA) / 70);
        a[i * 3 + 1] = wBase[i * 3 + 1] + amp * (Math.sin(x * 0.045 - t * 1.3 + z * 0.012) * 0.7 + Math.sin(z * 0.06 + t * 0.9 + x * 0.01) * 0.45);
      }
      wPos.needsUpdate = true;
      waterT.offset.set(t * 0.012, t * 0.005);
      if (t - lastFoam > 0.07) { paintFoam(t); lastFoam = t; }
      if (t - lastPath > 0.12) { paintPath(); lastPath = t; }
      // la luna se queda en el horizonte, al este de la cámara; su reflejo va hacia ella desde el jugador
      moon.position.set(cam.position.x + 950, cam.position.y + 28, target.z);
      halo.position.copy(moon.position);
      path.position.z = target.z;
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
    const shell = w.indoor ? w.walls.group : w.facade ? w.facade.group : null;
    if (shell) { shell.scale.y = Math.max(0.02, rise); shell.visible = rise > 0.06; }
    if (w.terrain) w.terrain.group.scale.y = Math.max(0.02, rise);
    w.blobs.scale.y = Math.max(0.02, rise);
    if (w.facade && w.facade.smoke) w.facade.smoke(t, rise);
    if (w.crypt) { w.crypt.scale.y = Math.max(0.02, rise); w.crypt.visible = rise > 0.06; }
    if (w.models) { w.models.scale.y = Math.max(0.02, rise); w.models.visible = rise > 0.06; }
    for (const F of w.flick || []) F.mat.emissiveIntensity = F.base * (1 + 0.12 * Math.sin(t * 9 + F.seed) + 0.08 * Math.sin(t * 15.3 + F.seed * 2));
    w.blobs.visible = k > 0.6;

    // Cámara: sigue al jugador con suavizado
    const sm = 1 - Math.exp(-dt * 6);
    camT.x += (player.x - camT.x) * sm;
    camT.z += (player.y - camT.z) * sm;
    // Zonas de cámara: cerca de algo muy alto (la puerta del demonio) la cámara baja y mira más arriba
    let zt = 0, zPitch = 0, zLift = 0;
    for (const Z of d.camZones || []) {
      let f;
      if (Z.x0 !== undefined) {
        // zona rectangular con un margen suave de Z.m píxeles
        const dd = Math.hypot(Math.max(0, Z.x0 - player.x, player.x - Z.x1), Math.max(0, Z.z0 - player.y, player.y - Z.z1));
        f = Math.max(0, 1 - dd / Z.m);
      } else {
        const dd = Math.hypot(player.x - Z.x, player.y - Z.z);
        f = Math.max(0, Math.min(1, (Z.r - dd) / (Z.r * 0.5)));
      }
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
    // Altura del suelo bajo el jugador (escaleras, playa, muelle): el héroe y la cámara la siguen suave
    const hTarget = d.heightAt ? d.heightAt(player.x, player.y) * rise : 0;
    if (w.hy === undefined || Math.abs(hTarget - w.hy) > 30) { w.hy = hTarget; w.camY = hTarget; }
    w.hy += (hTarget - w.hy) * Math.min(1, dt * 16);
    w.camY += (w.hy - w.camY) * sm;
    const ty = 10 * e + (w.zLift || 0) * zk + w.camY;
    const hd = Math.cos(pitch) * dist;
    camera.position.set(camT.x + Math.sin(yaw) * hd, ty + Math.sin(pitch) * dist, camT.z + Math.cos(yaw) * hd);
    camera.lookAt(camT.x, ty, camT.z - 8 * (1 - e));

    // Jugador
    {
      // En 3D el personaje es siempre el paladín articulado (también durante el giro de cámara de la entrada);
      // el personaje 2D solo queda en el menú «Üben»
      const p = w.player;
      p.mesh.visible = false;
      p.blob.position.set(player.x, 0.35 + w.hy, player.y);
      if (!w.hero) { w.hero = buildHero(); scene.add(w.hero.root); }
      w.hero.root.visible = true;
      w.hero.update(player, dt, t, 1, w.hy);
    }

    w.pl = player;                 // (los NPC miran al jugador)
    // Sprites animados (faroles, hoguera, muñeco de nieve)
    for (const paint of w.anims) paint(t);

    if (w.indoor) {
      // Interior: paredes, puertas animadas y suelo
      w.walls.update(t, player, dt, camera.position, w.ground);
    } else if (w.facade) {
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

    // Mar: olas, espuma en la orilla, luna y su reflejo
    if (w.terrain) w.terrain.update(t, dt, camera, camT);
    if (w.seaFx) w.seaFx.update(t, camT);

    // Luces que titilan
    const f6 = t * 9;
    for (const L of w.lights) L.pl.intensity = L.base * (1 + L.flicker * (Math.sin(f6 + L.seed) * 0.6 + Math.sin(f6 * 1.7 + L.seed * 2) * 0.4)) * (0.3 + 0.7 * e);
    for (const G2 of w.glows) { const s = G2.size * (1 + G2.flicker * Math.sin(f6 * 1.3 + G2.seed)); G2.s.scale.set(s, s, 1); G2.s.material.opacity = 0.55 * e; }

    // Partículas (nieve, burbujas, ceniza, chispas)
    for (const s of w.parts || []) {
      const pos = s.pos;
      for (let i = 0; i < s.N; i++) {
        let y = pos[i * 3 + 1] - s.vel[i] * dt;
        let x = pos[i * 3] + (-4 + Math.sin(t * 1.2 + s.ph[i]) * 6) * dt;
        let z = pos[i * 3 + 2];
        if (y < (d.heightAt ? d.heightAt(x, z) : 0)) { y += 200; x = camT.x + (Math.random() - 0.5) * 600; z = camT.z + (Math.random() - 0.5) * 600; }
        else if (y > 200) { y -= 200; x = camT.x + (Math.random() - 0.5) * 600; z = camT.z + (Math.random() - 0.5) * 600; }   // burbujas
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
    // three.js todavía se está descargando (y no ha fallado): mejor esperar que enseñar la sala en 2D
    loading: () => !failed && !window.THREE,
    render, hide,
    progress: () => k,
    isActive: () => active,
    _buildHero: () => buildHero(),   // (pruebas)
  };
})();
