/* SAZ museum: open-air marble courtyards, pools and palms, with a cinema. three.js r128 (global THREE). */
const initMuseum = (gallery) => {
  const wrap = document.getElementById('museum');
  if (!wrap) return;
  const data = JSON.parse(document.getElementById('museum-data').textContent);
  // the gallery's photos (assets/data/gallery.json) hang in the gallery room, replacing the copies baked into the page
  if (gallery && Array.isArray(gallery.photos) && gallery.photos.length) {
    const room = data.rooms.find(r => r.gallery) || data.rooms.find(r => (r.items || []).some(it => /\/archive\//.test(it.full || it.src || '')));
    if (room) {
      const isArch = it => it.type === 'img' && /\/archive\//.test(it.full || it.src || '');
      const at = Math.max(0, room.items.findIndex(isArch));
      const rest = room.items.filter(it => !isArch(it));
      const hung = gallery.photos.map(p => ({ type: 'img', src: p.thumb || p.file, full: p.file, w: p.w, h: p.h, title: 'From the gallery', sub: 'SAZ, from the gallery', href: 'gallery.html', cta: 'See the full gallery' }));
      room.items = [...rest.slice(0, at), ...hung, ...rest.slice(at)];
    }
  }
  const $ = s => wrap.querySelector(s);
  const canvas = $('canvas'), startEl = $('.m-start'), label = $('.m-label'), panel = $('.m-panel'), chips = $('.m-rooms');
  const sitBtn = $('.m-sit'), cin = $('.m-cinema');

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) {}
  if (!renderer) { startEl.querySelector('.m-start-inner').innerHTML = '<h1 class="h-xl">museum</h1><p class="lede">Your browser could not start 3D graphics. You can see the same work in the <a href="gallery.html">gallery</a> and on the <a href="releases.html">releases</a> page.</p>'; return; }
  THREE.ColorManagement.enabled = false;                       // colours as written, like the original build
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const W = 14, H = 5, DOOR = 3.2, DOOR_H = 3.7, EYE = 1.65, SEAT_EYE = 1.2, FOV = 68;
  const PATH = 1.4, POOL = 3.9;                                 // centre walkway |x| < PATH, pools PATH..POOL, side walkways POOL..W/2
  const mobile = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const HAZE = 0xf6e3ee;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(HAZE, 45, 170);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 500);
  camera.rotation.order = 'YXZ';

  // ---------- texture helpers
  const DISPLAY = '"Big Shoulders Display", "Arial Narrow", sans-serif', TEXT = 'Newsreader, Georgia, serif';
  const MAXA = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  function pix(t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXA; return t; }
  function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  const tex = (w, h, draw) => pix(new THREE.CanvasTexture(cv(w, h, draw)));
  const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function lines(ctx, text, maxW) {
    const out = []; let line = '';
    for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  }
  function veins(c, w, h, n, alpha) {                           // soft grey marble veining
    for (let i = 0; i < n; i++) {
      c.strokeStyle = `rgba(120,118,140,${alpha * (0.4 + rnd())})`; c.lineWidth = 0.6 + rnd() * 1.6;
      c.beginPath(); let x = rnd() * w, y = rnd() * h; c.moveTo(x, y);
      for (let k = 0; k < 6; k++) { const nx = x + (rnd() - 0.3) * w * 0.25, ny = y + (rnd() - 0.5) * h * 0.18; c.quadraticCurveTo((x + nx) / 2 + (rnd() - 0.5) * 40, (y + ny) / 2 + (rnd() - 0.5) * 40, nx, ny); x = nx; y = ny; }
      c.stroke();
    }
  }
  const signTex = (name, sub, colr) => tex(1024, 256, (c, w, h) => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#1b2440'; c.font = `900 ${h * 0.5}px ${DISPLAY}`; c.fillText(name.toLowerCase(), w / 2, h * 0.38, w * 0.94);
    c.fillStyle = colr; c.font = `italic 400 ${h * 0.2}px ${TEXT}`; c.fillText(sub, w / 2, h * 0.82);
  });
  const plaqueTex = (title, colr, body) => tex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#fbf7f0'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1b2440'; c.textBaseline = 'top';
    c.font = `900 88px ${DISPLAY}`; c.fillText(title.toLowerCase(), 60, 52, w - 120);
    c.fillStyle = colr; c.fillRect(60, 158, 120, 8);
    c.fillStyle = '#1b2440'; c.font = `400 41px ${TEXT}`;
    const ls = lines(c, body || '', w - 120), max = 13;
    ls.slice(0, max).forEach((l, i) => c.fillText(i === max - 1 && ls.length > max ? l.replace(/\s+\S*$/, '') + '…' : l, 60, 196 + i * 58));
    c.fillStyle = '#6b7286'; c.font = `italic 400 34px ${TEXT}`; c.fillText('Click to read', 60, h - 78);
  });
  const logoTex = () => tex(1024, 400, (c, w, h) => {
    const svg = document.querySelector('.mark svg'), p = svg && svg.querySelector('path');
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f6d27a'); g.addColorStop(0.55, '#c8902f'); g.addColorStop(1, '#a8741f');
    c.fillStyle = g;
    if (p) { const vb = svg.viewBox.baseVal, s = Math.min(w * 0.94 / vb.width, h * 0.94 / vb.height); c.translate((w - vb.width * s) / 2, (h - vb.height * s) / 2); c.scale(s, s); c.fill(new Path2D(p.getAttribute('d')), 'evenodd'); }
  });
  // floor: white marble with pale hexagon joints (one tile = 2.4m wide)
  const HEX = 2.4, HEXH = HEX * Math.sqrt(3) / 3;
  const hexTex = rep(tex(768, Math.round(768 * Math.sqrt(3) / 3), (c, w, h) => {
    c.fillStyle = '#f7f4f1'; c.fillRect(0, 0, w, h); veins(c, w, h, 14, 0.12);
    const s = w / 3; c.strokeStyle = 'rgba(150,205,200,.75)'; c.lineWidth = 3;
    const hexAt = (cx, cy) => { c.beginPath(); for (let k = 0; k <= 6; k++) { const a = Math.PI / 3 * k; const x = cx + s * Math.cos(a), y = cy + s * Math.sin(a); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); };
    for (let ix = -1; ix <= 3; ix++) for (let iy = -1; iy <= 2; iy++) hexAt(ix * 1.5 * s, iy * h + (ix & 1 ? h / 2 : 0));
  }));
  const tileTex = rep(tex(256, 256, (c, w, h) => {                // pool tiles
    c.fillStyle = '#22b8b4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7fe8e0'; c.lineWidth = 4;
    for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(k * 64, 0); c.lineTo(k * 64, h); c.moveTo(0, k * 64); c.lineTo(w, k * 64); c.stroke(); }
  }));
  const waterNormal = rep(new THREE.CanvasTexture(cv(256, 256, (c, w, h) => {
    const hgt = (x, y) => Math.sin(x * 0.11) * Math.cos(y * 0.13) + 0.6 * Math.sin((x + y) * 0.21) + 0.4 * Math.cos((x * 0.7 - y) * 0.17);
    const d = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1), i = (y * w + x) * 4;
      d.data[i] = 128 + dx * 60; d.data[i + 1] = 128 + dy * 60; d.data[i + 2] = 255; d.data[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
  })));
  const leafTex = tex(128, 128, (c, w, h) => {                  // one ivy leaf
    const g = c.createLinearGradient(0, h, w, 0); g.addColorStop(0, '#c9d6bd'); g.addColorStop(1, '#ffffff');
    c.fillStyle = g; c.beginPath(); c.moveTo(w / 2, h * 0.04);
    c.bezierCurveTo(w * 1.02, h * 0.28, w * 0.86, h * 0.86, w / 2, h * 0.98); c.bezierCurveTo(w * 0.14, h * 0.86, -w * 0.02, h * 0.28, w / 2, h * 0.04); c.fill();
    c.strokeStyle = 'rgba(230,255,190,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, h * 0.1); c.lineTo(w / 2, h * 0.92); c.stroke();
  });
  const frondTex = tex(128, 512, (c, w, h) => {                 // one palm frond: a stem with long leaflets either side
    for (let i = 0; i < 40; i++) {
      const t = i / 40, y = h * (0.03 + t * 0.95), len = w * 0.5 * Math.sin(Math.PI * (0.12 + t * 0.88)) * 0.98, wd = 9 - 4 * t;
      c.fillStyle = `rgb(${40 + 50 * t},${105 + 55 * t},${30 + 12 * t})`;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w / 2, y - wd * 0.5); c.quadraticCurveTo(w / 2 + s * len * 0.55, y - 6 - wd, w / 2 + s * len, y - 22 - 18 * t); c.quadraticCurveTo(w / 2 + s * len * 0.55, y - 6 + wd * 0.6, w / 2, y + wd * 0.5); c.fill(); }
    }
    c.strokeStyle = '#7d8a32'; c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
  });
  const barkTex = rep(tex(64, 256, (c, w, h) => {
    for (let y = 0; y < h; y += 16) { c.fillStyle = y % 32 ? '#8c7560' : '#97806a'; c.fillRect(0, y, w, 16); c.fillStyle = '#6a5646'; c.fillRect(0, y + 12, w, 4); }
  }));

  // ---------- materials
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    floor: std({ map: hexTex, roughness: 0.4, envMapIntensity: 0.3 }),
    marble: std({ color: 0xeeebf0, roughness: 0.55, envMapIntensity: 0.3 }),
    path: std({ color: 0xe48c12, roughness: 0.55, envMapIntensity: 0.25 }),
    gold: std({ color: 0xd08a1c, metalness: 1, roughness: 0.32, envMapIntensity: 0.85, emissive: 0x3a2200, emissiveIntensity: 0.4 }),
    black: std({ color: 0x0b0c11, roughness: 0.3, envMapIntensity: 0.18 }),
    tile: std({ map: tileTex, roughness: 0.3, envMapIntensity: 0.2 }),
    water: std({ color: 0x17cfc5, emissive: 0x08756f, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0, transparent: true, opacity: 0.9, envMapIntensity: 0.12, normalMap: waterNormal, normalScale: new THREE.Vector2(0.3, 0.3) }),
    bark: std({ map: barkTex, roughness: 0.9, envMapIntensity: 0.2 }),
    frond: std({ map: frondTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7, envMapIntensity: 0.2 }),
    leaf: std({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.65, envMapIntensity: 0.2 }),
    pot: std({ color: 0xe6e2e8, roughness: 0.45, envMapIntensity: 0.3 }),
  };
  // floors: each gallery room has its own stone, laid in metres (the cinema keeps the white hexagons)
  const FLOORS = [
    { src: 'assets/img/museum/floor-zellige.jpg', w: 1.8, h: 1.8, rough: 0.3 },     // The SAZ Project: pink zellige
    { src: 'assets/img/museum/floor-honed.jpg', w: 1.2, h: 2.4, rough: 0.5 },       // SAZ the band: honed Calacatta Verde
    { src: 'assets/img/museum/floor-fluted.jpg', w: 1.5, h: 3.08, rough: 0.45 },    // Discography: fluted Calacatta Verde
  ];
  const floorMats = FLOORS.map(f => {
    const m = std({ color: 0xefe9e4, roughness: f.rough, envMapIntensity: 0.3 });
    new THREE.TextureLoader().load(f.src, t => { pix(t); rep(t); m.map = t; m.color.set(0xffffff); m.needsUpdate = true; });
    return { m, w: f.w, h: f.h };
  });
  const depthOf = map => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.45 });
  const NEON = ['#ff4fd8', '#ffb547', '#7cf2ff', '#ff4fd8'];
  const neonMat = hex => { const m = new THREE.MeshBasicMaterial({ color: hex, toneMapped: false }); m.userData.neon = true; return m; };

  // ---------- sky and light
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x7fb6f0) }, mid: { value: new THREE.Color(0xcfe3fb) }, low: { value: new THREE.Color(0xffd6ea) }, sun: { value: new THREE.Vector3(-0.45, 0.55, 0.7).normalize() }, sunVis: { value: 1 }, night: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, mid, low, sun; uniform float sunVis, night; varying vec3 vDir;
      void main(){
        float h = vDir.y; vec3 c = mix(low, mid, smoothstep(-0.02, 0.22, h)); c = mix(c, top, smoothstep(0.22, 0.85, h));
        float s = max(dot(vDir, sun), 0.0); c += vec3(1.0,0.88,0.7) * (pow(s, 64.0) * 0.9 + pow(s, 6.0) * 0.18) * sunVis;
        float m = max(dot(vDir, -sun), 0.0); c += vec3(0.85,0.9,1.0) * (smoothstep(0.9993, 0.9996, m) * 0.9 + pow(m, 40.0) * 0.12) * night;
        vec3 q = floor(vDir * 260.0); float hs = fract(sin(dot(q, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
        c += vec3(step(0.9972, hs) * smoothstep(0.03, 0.35, h) * night * (0.6 + 0.4 * fract(hs * 97.0)));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMat);
  scene.add(sky);
  // reflections for gold and water: painted copies of the sky at three times of day
  const ENV = (() => {
    const pm = new THREE.PMREMGenerator(renderer);
    const make = stops => {
      const c = cv(512, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
      const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
      const out = pm.fromEquirectangular(t).texture; t.dispose(); return out;
    };
    const e = {
      day: make([[0, '#7fb6f0'], [0.3, '#bcd9fa'], [0.47, '#ffd6ea'], [0.5, '#f6e6ee'], [1, '#efe6e0']]),
      gold: make([[0, '#6a78d0'], [0.3, '#f2a2c4'], [0.47, '#ffae72'], [0.5, '#f0c4ac'], [1, '#bf9d8f']]),
      night: make([[0, '#05081c'], [0.35, '#1a1a48'], [0.48, '#55286c'], [0.5, '#2a1d3a'], [1, '#120e1c']]),
    };
    pm.dispose(); return e;
  })();
  scene.environment = ENV.day;
  const HDR_SKY = { day: ['assets/img/museum/sky-day.hdr', 0.32], gold: ['assets/img/museum/sky-sunset.hdr', 0.4] };
  const envLevel = { day: 1, gold: 1, night: 1 };
  if (THREE.HDRLoader) for (const [k, [url, level]] of Object.entries(HDR_SKY)) {
    new THREE.HDRLoader().load(url, t => {
      t.mapping = THREE.EquirectangularReflectionMapping;
      const pm = new THREE.PMREMGenerator(renderer); ENV[k] = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
      envLevel[k] = level;
      if (typeof envNow !== 'undefined' && envNow === k) { scene.environment = ENV[k]; scene.environmentIntensity = level; }
    });
  }
  const LU = Math.PI;                                           // old light strengths x pi = the same brightness in today's units
  const hemi = new THREE.HemisphereLight(0xdcecff, 0xf2d6c4, 0.6 * LU); scene.add(hemi);
  const lantern = new THREE.PointLight(0xffd9a8, 0, 11, 2); scene.add(lantern);   // a soft glow around you at night
  const sun = new THREE.DirectionalLight(0xfff0db, 1.5 * LU);
  sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const SUN = new THREE.Vector3(-0.45, 0.8, 0.4).normalize().multiplyScalar(40);

  // ---------- time of day
  // One full day every six minutes: the sun crosses the sky for most of it, then the moon and stars come out.
  const CYCLE = 360, DAYLEN = 0.62;
  const SKY = {
    day:   { top: 0x7fb6f0, mid: 0xcfe3fb, low: 0xffd6ea, fog: 0xf6e3ee, sun: 0xfff0db, sunI: 1.5,  hs: 0xdcecff, hg: 0xf2d6c4, hI: 0.6 },
    gold:  { top: 0x6a78d0, mid: 0xf2a2c4, low: 0xffae72, fog: 0xf1b7bf, sun: 0xffa766, sunI: 1.15, hs: 0xf6c6d8, hg: 0xc98a6a, hI: 0.5 },
    night: { top: 0x060a22, mid: 0x1a1a48, low: 0x55286c, fog: 0x231c40, sun: 0x9fb6ff, sunI: 0.4,  hs: 0x3a4678, hg: 0x1c1428, hI: 0.34 },
  };
  for (const k in SKY) for (const p of ['top', 'mid', 'low', 'fog', 'sun', 'hs', 'hg']) SKY[k][p] = new THREE.Color(SKY[k][p]);
  const PHASES = [[0, 'Sunrise'], [0.06, 'Morning'], [0.22, 'Midday'], [0.4, 'Afternoon'], [0.54, 'Sunset'], [0.62, 'Night'], [0.95, 'Dawn']];
  let tod = 0.14, todTarget = null;                             // start mid-morning
  const sunDir = new THREE.Vector3(), mixC = new THREE.Color(), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let envNow = 'day';
  function blend(key, w) { mixC.setRGB(0, 0, 0); for (const k of ['day', 'gold', 'night']) mixC.r += SKY[k][key].r * w[k], mixC.g += SKY[k][key].g * w[k], mixC.b += SKY[k][key].b * w[k]; return mixC; }
  function applyTime() {
    const th = tod < DAYLEN ? (tod / DAYLEN) * Math.PI : Math.PI + ((tod - DAYLEN) / (1 - DAYLEN)) * Math.PI;
    sunDir.set(-Math.cos(th) * 0.7, Math.sin(th), 0.45).normalize();
    const e = sunDir.y, wd = smooth(0.1, 0.42, e), wn = 1 - smooth(-0.26, 0.0, e), w = { day: wd, night: wn, gold: Math.max(0, 1 - wd - wn) };
    skyMat.uniforms.top.value.copy(blend('top', w)); skyMat.uniforms.mid.value.copy(blend('mid', w)); skyMat.uniforms.low.value.copy(blend('low', w));
    skyMat.uniforms.sun.value.copy(sunDir); skyMat.uniforms.sunVis.value = smooth(-0.08, 0.04, e); skyMat.uniforms.night.value = wn;
    scene.fog.color.copy(blend('fog', w));
    hemi.color.copy(blend('hs', w)); hemi.groundColor.copy(blend('hg', w)); hemi.intensity = LU * (SKY.day.hI * w.day + SKY.gold.hI * w.gold + SKY.night.hI * w.night);
    const sunUp = smooth(-0.06, 0.06, e), moonUp = 1 - smooth(-0.24, -0.06, e);
    if (e > -0.06) { SUN.copy(sunDir).multiplyScalar(40); sun.color.copy(blend('sun', { day: w.day, gold: w.gold + w.night, night: 0 })); sun.intensity = LU * (SKY.day.sunI * w.day + SKY.gold.sunI * (w.gold + w.night)) * sunUp; }
    else { SUN.copy(sunDir).multiplyScalar(-40); sun.color.copy(SKY.night.sun); sun.intensity = LU * SKY.night.sunI * moonUp; }
    if (SUN.y < 6) SUN.y = 6;                                   // keep shadows from stretching for ever at the horizon
    lantern.intensity = wn * 0.9 * LU * 4;
    const env = wn > 0.5 ? 'night' : w.gold > 0.5 ? 'gold' : 'day';
    if (env !== envNow) { envNow = env; scene.environment = ENV[env]; scene.environmentIntensity = envLevel[env]; }
    const name = [...PHASES].reverse().find(([t]) => tod >= t)[1];
    if (timeBtn.dataset.phase !== name) { timeBtn.dataset.phase = name; timeBtn.querySelector('span').textContent = name; }
  }
  const timeBtn = document.createElement('button');
  timeBtn.type = 'button'; timeBtn.className = 'm-time'; timeBtn.title = 'Skip ahead to the next time of day';
  timeBtn.innerHTML = '<i aria-hidden="true"></i><span></span>';
  wrap.appendChild(timeBtn);
  timeBtn.addEventListener('click', () => {                    // fast-forward to the next part of the day
    const next = PHASES.find(([t]) => t > tod + 0.001); todTarget = next ? next[0] : 1;
  });

  // ---------- building helpers
  const boxGeo = new THREE.BoxGeometry(1, 1, 1), planeGeo = new THREE.PlaneGeometry(1, 1);
  const basic = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const pickables = [], rooms = [], dividers = [], blocks = [];
  function box(mat, w, h, d, x, y, z, shadow = true) { const m = new THREE.Mesh(boxGeo, mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; }
  function plane(mat, w, h, x, y, z, ry) { const m = new THREE.Mesh(planeGeo, mat); m.scale.set(w, h, 1); m.position.set(x, y, z); if (ry) m.rotation.y = ry; scene.add(m); return m; }
  // a flat rectangle whose texture is laid out in metres, so tiles line up everywhere
  function rect(mat, x0, x1, z0, z1, y, tw = HEX, th = HEXH, up = true) {
    const g = new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0));
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((x0 + x1) / 2 + pos.getX(i)) / tw, ((z0 + z1) / 2 - pos.getY(i)) / th);
    const m = new THREE.Mesh(g, mat); m.rotation.x = up ? -Math.PI / 2 : Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m;
  }
  // walls: stone panels the shape of the photos (2:3), mixed from five slabs so no two neighbours match
  const STONES = 5, PANEL = H / 1.5;
  const stoneMats = Array.from({ length: STONES }, () => std({ color: 0xf0eeeb, roughness: 0.62, envMapIntensity: 0.3 }));
  stoneMats.forEach((m, k) => {
    const im = new Image();
    im.onload = () => {
      const c = cv(im.width, im.height, (x, w, h) => {
        x.drawImage(im, 0, 0, w, h);
        x.fillStyle = 'rgba(43,47,58,.8)'; x.fillRect(0, 0, 3, h);                     // the joint between slabs
        x.fillStyle = 'rgba(110,100,92,.16)'; x.fillRect(0, h - Math.round(h * 0.035), w, Math.round(h * 0.035));   // a worn skirting
      });
      m.map = pix(new THREE.CanvasTexture(c)); m.color.set(0xffffff); m.needsUpdate = true;
    };
    im.src = `assets/img/museum/stone-${k + 1}.jpg`;
  });
  let lastStone = -1;
  function face(len, hgt, x, y, z, ry) {
    const n = Math.max(1, Math.round(len / PANEL)), pw = len / n, g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    for (let i = 0; i < n; i++) {
      let k = Math.floor(rnd() * STONES); if (k === lastStone) k = (k + 1 + Math.floor(rnd() * (STONES - 1))) % STONES; lastStone = k;
      const m = new THREE.Mesh(planeGeo, stoneMats[k]); m.scale.set(pw, hgt, 1); m.position.x = -len / 2 + pw * (i + 0.5); m.receiveShadow = true; g.add(m);
    }
    return g;
  }
  const leaves = [];                                            // every leaf in the museum, drawn as one batch
  const tmpO = new THREE.Object3D(), green = new THREE.Color();
  function leaf(x, y, z, s, ry, rx, rz, tint) { tmpO.position.set(x, y, z); tmpO.rotation.set(rx, ry, rz); tmpO.scale.setScalar(s); tmpO.updateMatrix(); leaves.push([tmpO.matrix.clone(), tint]); }
  function drape(x, z, nx, nz, len, width = 0.5) {               // ivy hanging from a wall top; (nx,nz) points away from the wall
    const strands = Math.max(2, Math.round(width / 0.14));
    for (let s = 0; s < strands; s++) {
      const off = (s / (strands - 1) - 0.5) * width, L = len * (0.55 + rnd() * 0.45);
      for (let d = 0; d < L; d += 0.055) {
        const sway = Math.sin(d * 3 + s) * 0.05, px = x + (-nz) * (off + sway) + nx * (0.06 + rnd() * 0.08), pz = z + nx * (off + sway) + nz * (0.06 + rnd() * 0.08);
        leaf(px, H - 0.05 - d, pz, 0.2 + rnd() * 0.12, Math.atan2(nx, nz) + (rnd() - 0.5) * 1.4, (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 2.5, rnd());
      }
    }
  }
  function fringe(x0, z0, x1, z1, nx, nz, y = H + 0.32) {                      // a trail of leaves along a wall top
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.12);
    for (let i = 0; i < n; i++) { const t = i / n; if (rnd() < 0.25) continue; leaf(x0 + (x1 - x0) * t + nx * 0.1, y + rnd() * 0.12, z0 + (z1 - z0) * t + nz * 0.1, 0.18 + rnd() * 0.12, rnd() * 6.3, -0.4 - rnd() * 0.8, rnd() * 6.3, rnd()); }
  }
  function bush(x, z, r = 0.38) {                               // potted plant
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.55, r * 0.9, 16), M.pot); pot.position.set(x, r * 0.45, z); pot.castShadow = pot.receiveShadow = true; scene.add(pot);
    for (let i = 0; i < 34; i++) { const a = rnd() * 6.3, e = rnd() * 1.2; leaf(x + Math.cos(a) * r * 0.8 * Math.cos(e), r * 0.9 + Math.sin(e) * r * 0.9, z + Math.sin(a) * r * 0.8 * Math.cos(e), 0.22 + rnd() * 0.1, a, -0.6 - rnd() * 0.6, rnd() * 6.3, 0.3 + rnd() * 0.7); }
  }
  const frondGeo = (() => {                                     // one frond: a strip that arcs down from the crown
    const g = new THREE.PlaneGeometry(1, 1, 1, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, x = p.getX(i); p.setXYZ(i, x * 1.05, Math.sin(t * 1.4) * 0.9 - t * t * 1.5, t * 3.1 + Math.abs(x) * 0.25); }
    g.computeVertexNormals(); return g;
  })();
  function palm(x, z, height, lean, dir, shadow = true) {
    const base = new THREE.Vector3(x, 0, z), topP = new THREE.Vector3(x + Math.cos(dir) * lean, height, z + Math.sin(dir) * lean);
    const curve = new THREE.CatmullRomCurve3([base, base.clone().lerp(topP, 0.45).add(new THREE.Vector3(Math.cos(dir) * lean * -0.2, 0, Math.sin(dir) * lean * -0.2)), topP]);
    const tube = new THREE.TubeGeometry(curve, 24, 0.2, 8, false), p = tube.attributes.position, uv = tube.attributes.uv;
    for (let i = 0; i < p.count; i++) {                         // taper towards the top
      const t = uv.getX(i), c = curve.getPointAt(t), k = 1.3 - t * 0.55;
      p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k); uv.setXY(i, uv.getY(i), t * height / 2.5);
    }
    tube.computeVertexNormals();
    const trunk = new THREE.Mesh(tube, M.bark); trunk.castShadow = shadow; trunk.receiveShadow = true; scene.add(trunk);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const f = new THREE.Mesh(frondGeo, M.frond); f.position.copy(topP);
      f.rotation.set(0, (i / n) * Math.PI * 2 + rnd() * 0.4, 0, 'YXZ'); f.rotateX(-0.15 + rnd() * 0.4); f.scale.setScalar(0.85 + rnd() * 0.3);
      f.castShadow = shadow; f.customDepthMaterial = depthOf(frondTex); scene.add(f);
    }
  }

  // ---------- hanging plan
  // Every picture hangs at its real shape. Small ones stack two or three high, the walls are packed
  // edge to edge, and each room is only as long as its pictures need.
  const GAP = 0.62, END = 1.9, MIN_D = 8;
  const aspectOf = it => it.type === 'logo' ? 2.56 : it.type === 'text' ? 1 : (it.w && it.h ? Math.min(2.2, Math.max(0.45, it.w / it.h)) : 1);
  function plan(items) {
    const imgs = items.filter(it => it.type === 'img');
    const bigs = imgs.filter(it => it.big), smalls = imgs.filter(it => !it.big);
    const grid = bigs.length > 4;
    const nSmall = smalls.length + (grid ? bigs.length : 0);
    const rows = grid ? 2 : nSmall > 26 ? 3 : 2;
    const rowH = grid ? 1.45 : rows === 3 ? 0.92 : 1.2, rowGap = 0.3;
    const cols = []; let stack = null;
    for (const it of items) {
      const single = it.type !== 'img' || (it.big && !grid);
      if (single) {
        stack = null;
        const h = it.type === 'logo' ? 1.15 : it.type === 'text' ? 1.3 : 2.2;
        cols.push({ items: [{ it, h, w: h * aspectOf(it) }], y: it.type === 'logo' ? 2.7 : it.type === 'text' ? 1.75 : 2.05 });
      } else {
        if (!stack || stack.items.length >= rows) { stack = { items: [] }; cols.push(stack); }
        stack.items.push({ it, h: rowH, w: rowH * aspectOf(it) });
      }
    }
    for (const c of cols) {
      c.w = Math.max(...c.items.map(p => p.w));
      if (c.y === undefined) {
        const n = c.items.length, top = 2.15 + (rows * rowH + (rows - 1) * rowGap) / 2;
        c.items.forEach((p, k) => { p.y = top - rowH / 2 - k * (rowH + rowGap); });
        if (n < rows) { const shift = (rows - n) * (rowH + rowGap) / 2; c.items.forEach(p => { p.y -= shift; }); }
      } else c.items.forEach(p => { p.y = c.y; });
    }
    const side = [END, END];
    cols.forEach(c => { c.s = side[0] <= side[1] ? 0 : 1; c.off = side[c.s] + c.w / 2; side[c.s] += c.w + GAP; });
    return { cols, len: Math.max(MIN_D, Math.max(side[0], side[1]) - GAP + END) };
  }

  // a picture in a gold frame (used by side rooms)
  function hang(room, it, x, y, z, ry, hgt, maxW, ri) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: it.type === 'img' ? 0xd9d4de : 0xffffff, toneMapped: false });
    const pic = new THREE.Mesh(planeGeo, mat), fr = new THREE.Mesh(boxGeo, M.gold), inset = new THREE.Mesh(planeGeo, M.black);
    pic.position.z = 0.1; g.add(fr, inset, pic); fr.castShadow = true;
    const border = hgt < 1.1 ? 0.09 : 0.14;
    const setSize = aspect => { let h = hgt, w = h * aspect; if (w > maxW) { w = maxW; h = w / aspect; } pic.scale.set(w, h, 1); fr.scale.set(w + border * 2, h + border * 2, 0.12); fr.position.z = 0.03; inset.scale.set(w + 0.05, h + 0.05, 1); inset.position.z = 0.095; };
    setSize(it.type === 'text' ? 1 : it.w && it.h ? it.w / it.h : 1);
    g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    pic.userData.item = it; pickables.push(pic);
    if (it.type === 'text') { mat.map = plaqueTex(it.title, NEON[ri % NEON.length], it.sub); mat.needsUpdate = true; }
    else room.arts.push({ it, mat, setSize, g, pic, known: !!(it.w && it.h) });
  }
  // a listening booth: marble podium, tilted cover, headphones on a hook, neon ring (sx = which way it leans)
  function booth(room, it, sources, px, pz, sx, ri) {
    const item = { type: 'listen', title: it.title, sub: it.sub, sources, cover: it.src, href: it.href };
    const base = box(M.marble, 0.55, 0.98, 0.55, px, 0.49, pz); box(M.gold, 0.6, 0.06, 0.6, px, 0.03, pz, false); box(M.gold, 0.6, 0.04, 0.6, px, 0.98, pz, false);
    const top = new THREE.Group(); top.position.set(px, 1.08, pz); top.rotation.z = sx * 0.5; scene.add(top);
    const plate = new THREE.Mesh(boxGeo, M.gold); plate.scale.set(0.62, 0.05, 0.56); plate.castShadow = true; top.add(plate);
    const coverMat = new THREE.MeshBasicMaterial({ color: 0xd9d4de, toneMapped: false });
    const cover = new THREE.Mesh(planeGeo, coverMat); cover.scale.set(0.46, 0.46, 1); cover.position.y = 0.027; cover.rotation.set(-Math.PI / 2, 0, -sx * Math.PI / 2); top.add(cover);
    room.covers.push({ src: it.src, mat: coverMat });
    const phones = new THREE.Group(); phones.position.set(px - sx * 0.3, 0.78, pz); scene.add(phones);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 24, Math.PI), M.black); band.rotation.y = Math.PI / 2; phones.add(band);
    for (const cz of [-0.12, 0.12]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 18), M.black); cup.rotation.z = Math.PI / 2; cup.position.z = cz; phones.add(cup); }
    box(M.gold, 0.08, 0.03, 0.03, px - sx * 0.31, 0.9, pz, false);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 6, 40), neonMat(NEON[ri % NEON.length])); ring.rotation.x = -Math.PI / 2; ring.position.set(px, 0.02, pz); scene.add(ring);
    item.ring = ring; item.phones = phones;
    for (const m of [base, plate, cover, band]) { m.userData.item = item; pickables.push(m); }
    blocks.push({ x0: px - 0.42, x1: px + 0.42, z0: pz - 0.42, z1: pz + 0.42 });
  }
  // a side room: an open-air courtyard through a doorway in the right-hand wall
  function buildAnnex(r, doorZ, AL, ri) {
    const x0 = W / 2 + 0.61, x1 = x0 + AW, za = doorZ + AL / 2, zb = doorZ - AL / 2, xc = (x0 + x1) / 2;
    const room = { ...r, annex: true, x0, x1, z0: za, z1: zb, door: doorZ, arts: [], covers: [], loaded: false };
    const neon = neonMat(NEON[(ri + 2) % NEON.length]), fl = floorMats[(ri + 1) % floorMats.length];
    rect(fl.m, x0, x1, za, zb, 0, fl.w, fl.h);
    rect(M.path, x0, x1 - 2.2, doorZ + 1.1, doorZ - 1.1, 0.015, 2, 2);
    // far wall and the two end walls, with the same crown, trim and neon as the main rooms
    face(AL, H, x1, H / 2, doorZ, -Math.PI / 2); box(M.marble, 0.6, H, AL + 1.2, x1 + 0.31, H / 2, doorZ);
    box(M.marble, 0.95, 0.32, AL, x1 - 0.05, H + 0.16, doorZ); box(M.marble, 0.6, 0.3, AL, x1 + 0.12, H + 0.47, doorZ);
    box(M.gold, 0.06, 0.08, AL, x1 - 0.53, H - 0.02, doorZ, false); box(neon, 0.03, 0.03, AL, x1 - 0.02, 0.22, doorZ, false);
    fringe(x1 - 0.42, za, x1 - 0.42, zb, -1, 0);
    for (const [zw, f] of [[za, -1], [zb, 1]]) {
      face(AW, H, xc, H / 2, zw, f > 0 ? 0 : Math.PI); box(M.marble, AW + 0.6, H, 0.6, xc, H / 2, zw - f * 0.31);
      box(M.marble, AW, 0.32, 0.95, xc, H + 0.16, zw + f * 0.05); box(M.marble, AW, 0.3, 0.6, xc, H + 0.47, zw - f * 0.12);
      box(M.gold, AW, 0.08, 0.06, xc, H - 0.02, zw + f * 0.53, false); box(neon, AW, 0.03, 0.03, xc, 0.22, zw + f * 0.02, false);
      fringe(x0, zw + f * 0.42, x1, zw + f * 0.42, 0, f);
    }
    // the courtyard side of the wall it shares with the big room
    face(za - (doorZ + DOOR / 2), H, x0, H / 2, (za + doorZ + DOOR / 2) / 2, Math.PI / 2);
    face((doorZ - DOOR / 2) - zb, H, x0, H / 2, (doorZ - DOOR / 2 + zb) / 2, Math.PI / 2);
    face(DOOR, H - DOOR_H, x0, DOOR_H + (H - DOOR_H) / 2, doorZ, Math.PI / 2);
    // a palm in the far corner
    const pxp = x1 - 0.9, pzp = za - 0.95;
    box(M.marble, 1.2, 0.55, 1.2, pxp, 0.275, pzp); box(M.gold, 1.24, 0.06, 1.24, pxp, 0.56, pzp, false);
    palm(pxp, pzp, 7 + rnd() * 1.5, 1.4, Math.atan2(doorZ - pzp, xc - pxp));
    blocks.push({ x0: pxp - 0.85, x1: pxp + 0.85, z0: pzp - 0.85, z1: pzp + 0.85 });
    bush(x0 + 0.6, za - 0.6, 0.34); bush(x0 + 0.6, zb + 0.6, 0.34);
    // the plaque by the door, the covers on the far wall, a booth under each cover
    const items = r.items || [], imgs = items.filter(it => it.type === 'img');
    items.filter(it => it.type === 'text').slice(0, 1).forEach(it => hang(room, it, xc - 1.2, 2.2, za - 0.03, Math.PI, 1.3, 1.6, ri + 2));
    const n = imgs.length, step = n ? Math.min(3.2, (AL - 2.4) / n) : 0;
    imgs.forEach((it, k) => {
      const pz = doorZ + ((n - 1) / 2 - k) * step;
      hang(room, it, x1 - 0.02, 2.45, pz, -Math.PI / 2, Math.min(1.9, step - 0.5), step - 0.5, ri + 2);
      const src = it.sources && it.sources.length ? it.sources : [];
      if (src.length) booth(room, it, src, x1 - 2.4, pz, 1, ri + 2);
    });
    return room;
  }

  let cinema = null, z = 0;
  const sideRooms = data.rooms.filter(r => r.side), mainRooms = data.rooms.filter(r => !r.side);
  const annexes = [], AW = 9, DOORGAP = DOOR + 1.6;
  const outside = [];
  mainRooms.forEach((r, ri) => {
    const isCin = r.type === 'cinema';
    const { cols, len } = plan(r.items || []);
    // a side room opens off this room: leave a gap in the right-hand wall's pictures for its doorway
    const side = isCin ? null : sideRooms.find(s => s.side === r.name);
    let doorOff = 0, AL = 0;
    if (side) {
      AL = Math.min(12, Math.max(9, 3 + (side.items || []).filter(it => it.type === 'img').length * 2.4));
      const list = cols.filter(c => c.s === 1).sort((a, b) => a.off - b.off), k = Math.ceil(list.length / 2);
      doorOff = Math.max(AL / 2 + 1.6, k ? list[k - 1].off + list[k - 1].w / 2 + GAP + DOORGAP / 2 : 0);
      const after = list.slice(k);
      if (after.length) { const shift = doorOff + DOORGAP / 2 + GAP - (after[0].off - after[0].w / 2); if (shift > 0) after.forEach(c => { c.off += shift; }); }
    }
    const sideEnd = Math.max(0, ...cols.map(c => c.off + c.w / 2));
    const D = isCin ? 15 : side ? Math.max(len, sideEnd + END, doorOff + AL / 2 + 1.6) : len;
    const z0 = z, z1 = z - D, zc = (z0 + z1) / 2, neon = neonMat(NEON[ri % NEON.length]);
    const room = { ...r, z0, z1, i: rooms.length, arts: [], covers: [], loaded: false };
    const fl = isCin ? { m: M.floor, w: HEX, h: HEXH } : floorMats[ri % floorMats.length];
    // an album's streaming sources (older data had a single 'listen' player)
    const sourcesOf = it => it.sources && it.sources.length ? it.sources : it.listen ? [{ k: it.listen.type, src: it.listen.src, h: it.listen.h }] : [];
    const listens = (r.items || []).filter(it => sourcesOf(it).length);
    const P = listens.length ? 2.5 : PATH;                       // the listening room's walkway is wider, with booths down each side

    // floor, walkway and pools
    if (isCin) rect(fl.m, -W / 2, W / 2, z0, z1, 0, fl.w, fl.h);
    else {
      rect(fl.m, -W / 2, -POOL, z0, z1, 0, fl.w, fl.h); rect(fl.m, POOL, W / 2, z0, z1, 0, fl.w, fl.h);
      rect(M.path, -P, P, z0, z1, 0.015, 2, 2);
      box(M.marble, 0.14, 0.08, D, -P - 0.07, 0.04, zc, false); box(M.marble, 0.14, 0.08, D, P + 0.07, 0.04, zc, false);
      const inner = D - 4.4, n = Math.max(1, Math.round(inner / 7)), cross = 1.8, seg = (inner - (n - 1) * cross) / n;
      let zz = z0 - 2.2;
      rect(fl.m, -POOL, -P, z0, zz, 0, fl.w, fl.h); rect(fl.m, P, POOL, z0, zz, 0, fl.w, fl.h);
      for (let k = 0; k < n; k++) {
        const za = zz, zb = zz - seg;
        for (const sx of [-1, 1]) {
          const xa = sx * P, xb = sx * POOL, x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), pw = x1 - x0, pc = (x0 + x1) / 2;
          rect(M.tile, x0, x1, za, zb, -0.65, 0.9, 0.9);
          for (const [w, d, px, pz, ry] of [[pw, 0.65, pc, za, Math.PI], [pw, 0.65, pc, zb, 0], [seg, 0.65, x0, (za + zb) / 2, Math.PI / 2], [seg, 0.65, x1, (za + zb) / 2, -Math.PI / 2]]) {
            const m = new THREE.Mesh(planeGeo, M.tile); m.scale.set(w, d, 1); m.position.set(px, -0.325, pz); m.rotation.y = ry; m.receiveShadow = true; scene.add(m);
          }
          const water = new THREE.Mesh(planeGeo, M.water); water.scale.set(pw, seg, 1); water.rotation.x = -Math.PI / 2; water.position.set(pc, -0.1, (za + zb) / 2); water.receiveShadow = true; scene.add(water);
          box(M.marble, pw + 0.2, 0.06, 0.2, pc, 0.03, za, false); box(M.marble, pw + 0.2, 0.06, 0.2, pc, 0.03, zb, false);
          blocks.push({ x0: x0 - 0.25, x1: x1 + 0.25, z0: zb - 0.25, z1: za + 0.25 });
          if (!listens.length) for (let bz = za - 1.2; bz > zb + 0.8; bz -= 2.6) bush(sx * (P - 0.38), bz, 0.3);
        }
        zz = zb;
        const ze = k === n - 1 ? z1 : zz - cross;
        rect(fl.m, -POOL, -P, zz, ze, 0, fl.w, fl.h); rect(fl.m, P, POOL, zz, ze, 0, fl.w, fl.h);
        zz = ze;
      }
    }

    // side walls with a stepped crown, gold trim and a neon line
    const wallRun = (sx, za, zb, top = true) => {
      const L = za - zb, c = (za + zb) / 2; if (L <= 0.01) return;
      face(L, H, sx * W / 2, H / 2, c, -sx * Math.PI / 2);
      box(M.marble, 0.6, H, L, sx * (W / 2 + 0.31), H / 2, c);
      if (top) { box(M.marble, 0.95, 0.32, L, sx * (W / 2 - 0.05), H + 0.16, c); box(M.marble, 0.6, 0.3, L, sx * (W / 2 + 0.12), H + 0.47, c); box(M.marble, 0.3, 0.28, L, sx * (W / 2 + 0.3), H + 0.76, c); }
      box(M.gold, 0.06, 0.08, L, sx * (W / 2 - 0.53), H - 0.02, c, false);
      box(neon, 0.03, 0.03, L, sx * (W / 2 - 0.02), 0.22, c, false);
      fringe(sx * (W / 2 - 0.42), za, sx * (W / 2 - 0.42), zb, -sx, 0);
    };
    const doorZ = side ? z0 - doorOff : null;
    for (const sx of [-1, 1]) {
      if (sx === 1 && side) {
        wallRun(1, z0, doorZ + DOOR / 2); wallRun(1, doorZ - DOOR / 2, z1);
        // the doorway: marble lintel and crown across the gap, gold lining, neon edges and a sign
        const xw = W / 2 + 0.31;
        box(M.marble, 0.6, H + 0.6 - DOOR_H, DOOR + 0.2, xw, DOOR_H + (H + 0.6 - DOOR_H) / 2, doorZ);
        face(DOOR, H - DOOR_H, W / 2, DOOR_H + (H - DOOR_H) / 2, doorZ, -Math.PI / 2);
        box(M.marble, 0.95, 0.32, DOOR, W / 2 - 0.05, H + 0.16, doorZ); box(M.marble, 1.0, 0.4, DOOR + 2.4, xw, H + 0.8, doorZ); box(M.marble, 0.8, 0.4, DOOR + 1.2, xw, H + 1.2, doorZ);
        for (const s2 of [-1, 1]) {
          box(M.gold, 0.74, DOOR_H - 0.02, 0.12, xw, (DOOR_H - 0.02) / 2, doorZ + s2 * (DOOR / 2 + 0.04), false);
          for (const fx of [-0.38, 0.38]) box(neon, 0.04, DOOR_H - 0.04, 0.05, xw + fx, (DOOR_H - 0.04) / 2, doorZ + s2 * (DOOR / 2 - 0.035), false);
        }
        box(M.gold, 0.74, 0.12, DOOR + 0.2, xw, DOOR_H + 0.04, doorZ, false);
        plane(new THREE.MeshBasicMaterial({ map: signTex(side.name, side.years, NEON[(ri + 2) % NEON.length]), transparent: true, toneMapped: false }), 4.2, 1.05, W / 2 - 0.03, DOOR_H + (H - DOOR_H) / 2 + 0.05, doorZ, -Math.PI / 2);
        drape(W / 2 - 0.03, doorZ + DOOR / 2 + 0.5, -1, 0, 1.4, 0.5);
      } else wallRun(sx, z0, z1);
    }
    const annexRoom = side ? buildAnnex(side, doorZ, AL, ri) : null;
    const endWall = (zw, facing) => {
      face(W, H, 0, H / 2, zw, facing > 0 ? 0 : Math.PI); box(M.marble, W + 1.2, H + 0.9, 0.6, 0, (H + 0.9) / 2, zw - facing * 0.31);
      box(M.gold, W, 0.08, 0.06, 0, H - 0.02, zw + facing * 0.03, false);
    };
    if (ri === 0) endWall(z0, -1);
    if (ri === mainRooms.length - 1) endWall(z1, 1);
    else {                                                        // doorway with a stepped lintel, gold frame and neon edge
      const sw = (W - DOOR) / 2;
      for (const sx of [-1, 1]) {
        face(sw, H, sx * (DOOR / 2 + sw / 2), H / 2, z1 + 0.31, 0); face(sw, H, sx * (DOOR / 2 + sw / 2), H / 2, z1 - 0.31, Math.PI);
        box(M.marble, sw, H + 0.6, 0.6, sx * (DOOR / 2 + sw / 2), (H + 0.6) / 2, z1);
        // the gold lining sits 2cm inside the opening so it never shares a surface with the marble
        box(M.gold, 0.12, DOOR_H - 0.02, 0.74, sx * (DOOR / 2 + 0.04), (DOOR_H - 0.02) / 2, z1, false);
        for (const fz of [-0.38, 0.38]) box(neon, 0.05, DOOR_H - 0.04, 0.04, sx * (DOOR / 2 - 0.035), (DOOR_H - 0.04) / 2, z1 + fz, false);
      }
      box(M.marble, DOOR + 0.2, H + 0.6 - DOOR_H, 0.6, 0, DOOR_H + (H + 0.6 - DOOR_H) / 2, z1);
      box(M.marble, DOOR + 2.4, 0.4, 1.0, 0, H + 0.8, z1); box(M.marble, DOOR + 1.2, 0.4, 0.8, 0, H + 1.2, z1);
      box(M.gold, DOOR + 0.2, 0.12, 0.74, 0, DOOR_H + 0.04, z1, false);
      const nx = mainRooms[ri + 1];
      const sign = plane(new THREE.MeshBasicMaterial({ map: signTex(nx.name, nx.years, NEON[(ri + 1) % NEON.length]), transparent: true, toneMapped: false }), 4.2, 1.05, 0, DOOR_H + (H - DOOR_H) / 2 + 0.05, z1 + 0.32);
      void sign;
      drape(-DOOR / 2 - 0.5, z1 + 0.32, 0, 1, 1.6, 0.6); drape(DOOR / 2 + 0.5, z1 + 0.32, 0, 1, 1.2, 0.5);
      fringe(-W / 2, z1, W / 2, z1, 0, 1, H + 0.62);
      dividers.push(z1);
    }

    // palms in the corners, and taller ones beyond the walls
    if (!isCin) {
      for (const [px, pz, dir] of [[-W / 2 + 0.9, z0 - 0.95, -0.6], [W / 2 - 0.9, z1 + 0.95, 2.4]]) {
        box(M.marble, 1.2, 0.55, 1.2, px, 0.275, pz); box(M.gold, 1.24, 0.06, 1.24, px, 0.56, pz, false);
        // lean out over the courtyard, away from both walls of the corner, so the trunk never meets the stone
        const lean = Math.atan2((z0 + z1) / 2 - pz, -px) + (rnd() - 0.5) * 0.5;
        palm(px, pz, 7 + rnd() * 2, 1.2 + rnd() * 0.8, lean);
        blocks.push({ x0: px - 0.85, x1: px + 0.85, z0: pz - 0.85, z1: pz + 0.85 });
      }
    }
    for (let oz = z0 - 3; oz > z1; oz -= 8 + rnd() * 4) for (const sx of [-1, 1]) { const px = sx * (W / 2 + 2.5 + rnd() * 4), pz = oz - rnd() * 3; outside.push(sx > 0 && side && Math.abs(pz - doorZ) < AL / 2 + 3 ? [px + AW + 1.4, pz] : [px, pz]); }

    // pictures: gold frames on the marble
    cols.forEach(c => c.items.forEach(p => {
      const it = p.it, g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: it.type === 'img' ? 0xd9d4de : 0xffffff, toneMapped: false });
      const pic = new THREE.Mesh(planeGeo, mat), fr = new THREE.Mesh(boxGeo, M.gold), inset = new THREE.Mesh(boxGeo, M.black);
      pic.position.z = 0.1; g.add(fr, inset, pic); fr.castShadow = true; inset.geometry = planeGeo;
      const border = p.h < 1.1 ? 0.09 : 0.14;
      const setSize = aspect => { let h = p.h, w = h * aspect; if (w > c.w) { w = c.w; h = w / aspect; } pic.scale.set(w, h, 1); fr.scale.set(w + border * 2, h + border * 2, 0.12); fr.position.z = 0.03; inset.scale.set(w + 0.05, h + 0.05, 1); inset.position.z = 0.095; };
      setSize(p.w / p.h);
      g.position.set(c.s ? W / 2 - 0.02 : -W / 2 + 0.02, p.y, z0 - c.off); g.rotation.y = c.s ? -Math.PI / 2 : Math.PI / 2;
      scene.add(g);
      if (it.type === 'logo') { fr.visible = inset.visible = false; mat.map = logoTex(); mat.transparent = true; mat.needsUpdate = true; return; }
      pic.userData.item = it; pickables.push(pic);
      if (it.type === 'text') { mat.map = plaqueTex(it.title, NEON[ri % NEON.length], it.sub); mat.needsUpdate = true; }
      else room.arts.push({ it, mat, setSize, g, pic, known: !!(it.w && it.h) });
    }));
    // ivy in the gaps between pictures
    for (const sx of [0, 1]) {
      const list = cols.filter(c => c.s === sx).sort((a, b) => a.off - b.off);
      list.forEach((c, k) => { if (k % 2 === 0) { const gz = z0 - (c.off + c.w / 2 + GAP / 2); if (gz > z1 + 1 && !(sx && side && Math.abs(gz - doorZ) < DOORGAP / 2 + 0.4)) drape(sx ? W / 2 - 0.01 : -W / 2 + 0.01, gz, sx ? -1 : 1, 0, 0.6 + rnd() * 0.9, 0.28); } });
    }

    if (isCin) {
      const sw = 7.6, sh = sw * 9 / 16, sy = 2.3;
      box(M.gold, sw + 0.4, sh + 0.4, 0.14, 0, sy, z1 + 0.08);
      box(neon, sw + 0.7, 0.05, 0.05, 0, sy + sh / 2 + 0.32, z1 + 0.12, false); box(neon, sw + 0.7, 0.05, 0.05, 0, sy - sh / 2 - 0.32, z1 + 0.12, false);
      const st = tex(1280, 720, (c, w, h) => {
        c.fillStyle = '#fbf7f0'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#1b2440'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = `900 210px ${DISPLAY}`; c.fillText('saz cinema', w / 2, 300, w - 80);
        c.font = `italic 400 52px ${TEXT}`; c.fillText('Take a seat to watch', w / 2, 480);
      });
      const screen = plane(new THREE.MeshBasicMaterial({ map: st, toneMapped: false }), sw, sh, 0, sy, z1 + 0.16);
      const sit = { type: 'seat', title: 'Cinema' }; screen.userData.item = sit; pickables.push(screen);
      const seatMat = std({ color: 0xb8124f, roughness: 0.85, envMapIntensity: 0.2 }), seatBack = std({ color: 0x930c3e, roughness: 0.85, envMapIntensity: 0.2 });
      const rowsZ = [z1 + 6.6, z1 + 8.3, z1 + 10];
      rowsZ.forEach(rz => { for (let i = -2; i <= 2; i++) {
        const x = i * 1.15;
        const a = box(seatMat, 0.9, 0.5, 0.8, x, 0.25, rz), b = box(seatBack, 0.9, 1.05, 0.2, x, 0.72, rz + 0.5);
        box(M.gold, 0.12, 0.7, 0.8, x - 0.52, 0.35, rz); if (i === 2) box(M.gold, 0.12, 0.7, 0.8, x + 0.52, 0.35, rz);
        a.userData.item = b.userData.item = sit; pickables.push(a, b);
      } });
      blocks.push({ x0: -3.4, x1: 3.4, z0: rowsZ[0] - 0.9, z1: rowsZ[2] + 1.1 });
      // a marble canopy on black columns shades the seats, with ivy over the edges
      box(M.marble, W - 1, 0.45, 8.6, 0, H + 0.1, z1 + 8.4);
      for (const [gw, gd, gx, gz] of [[W - 0.9, 0.08, 0, z1 + 4.08], [W - 0.9, 0.08, 0, z1 + 12.72], [0.08, 8.7, -(W - 1) / 2 - 0.04, z1 + 8.4], [0.08, 8.7, (W - 1) / 2 + 0.04, z1 + 8.4]]) box(M.gold, gw, 0.14, gd, gx, H + 0.1, gz, false);
      for (const cx of [-5.4, 5.4]) for (const cz of [z1 + 4.6, z1 + 12.2]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, H, 20), M.black); col.position.set(cx, H / 2, cz); col.castShadow = true; scene.add(col); blocks.push({ x0: cx - 0.45, x1: cx + 0.45, z0: cz - 0.45, z1: cz + 0.45 }); }
      for (let dx = -5.5; dx <= 5.5; dx += 1.4) drape(dx, z1 + 12.75, 0, 1, 0.5 + rnd() * 1.2, 0.45);
      for (const [bx, bz] of [[-5.6, z0 - 1.2], [5.6, z0 - 1.2], [-5.6, z1 + 2], [5.6, z1 + 2]]) bush(bx, bz, 0.42);
      cinema = { i: room.i, seat: { x: 0, z: rowsZ[0] - 0.1 }, screenZ: z1 + 0.16, sw, sh, sy };
    }
    // listening booths: a podium for each album down the golden walkway, with headphones on a hook
    if (listens.length) {
      const pairs = Math.ceil(listens.length / 2), span = D - 4, step = span / pairs;
      listens.forEach((it, k) => {
        const sx = k % 2 ? 1 : -1, px = sx * (P - 0.75), pz = z0 - 2 - (Math.floor(k / 2) + 0.5) * step;
        const item = { type: 'listen', title: it.title, sub: it.sub, sources: sourcesOf(it), cover: it.src, href: it.href };
        const base = box(M.marble, 0.55, 0.98, 0.55, px, 0.49, pz); box(M.gold, 0.6, 0.06, 0.6, px, 0.03, pz, false); box(M.gold, 0.6, 0.04, 0.6, px, 0.98, pz, false);
        const top = new THREE.Group(); top.position.set(px, 1.08, pz); top.rotation.z = sx * 0.5; scene.add(top);
        const plate = new THREE.Mesh(boxGeo, M.gold); plate.scale.set(0.62, 0.05, 0.56); plate.castShadow = true; top.add(plate);
        const coverMat = new THREE.MeshBasicMaterial({ color: 0xd9d4de, toneMapped: false });
        const cover = new THREE.Mesh(planeGeo, coverMat); cover.scale.set(0.46, 0.46, 1); cover.position.y = 0.027; cover.rotation.set(-Math.PI / 2, 0, -sx * Math.PI / 2); top.add(cover);
        room.covers.push({ src: it.src, mat: coverMat });
        const hx = px - sx * 0.3, phones = new THREE.Group(); phones.position.set(hx, 0.78, pz); scene.add(phones);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 24, Math.PI), M.black); band.rotation.y = Math.PI / 2; phones.add(band);
        for (const cz of [-0.12, 0.12]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 18), M.black); cup.rotation.z = Math.PI / 2; cup.position.z = cz; phones.add(cup); const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.052, 18), M.gold); pad.rotation.z = Math.PI / 2; pad.position.set(-sx * 0.004, 0, cz); pad.scale.set(1, 0.4, 1); phones.add(pad); }
        box(M.gold, 0.08, 0.03, 0.03, px - sx * 0.31, 0.9, pz, false);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 6, 40), neonMat(NEON[ri % NEON.length])); ring.rotation.x = -Math.PI / 2; ring.position.set(px, 0.02, pz); scene.add(ring);
        item.ring = ring; item.phones = phones;
        for (const m of [base, plate, cover, band]) { m.userData.item = item; pickables.push(m); }
      });
      const zFirst = z0 - 2 - 0.5 * step, zLast = z0 - 2 - (pairs - 0.5) * step;
      for (const sx of [-1, 1]) { const inner = sx * (P - 0.75 - 0.45), outer = sx * (POOL + 0.3); blocks.push({ x0: Math.min(inner, outer), x1: Math.max(inner, outer), z0: zLast - 0.45, z1: zFirst + 0.45 }); }
    }
    rooms.push(room); z = z1;
    if (annexRoom) { annexRoom.i = rooms.length; rooms.push(annexRoom); annexes.push(annexRoom); }
  });
  const zEnd = z;
  outside.forEach(([x, oz]) => palm(x, oz, 9 + rnd() * 4, 1 + rnd() * 1.5, (x > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 2.2, false)); // lean away from the walls
  { // the sea of marble beyond the walls
    const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), std({ color: 0xf4ece8, roughness: 0.9 })); g.rotation.x = -Math.PI / 2; g.position.set(0, -0.9, zEnd / 2); scene.add(g);
  }
  { // all the leaves in one draw call
    const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), M.leaf, leaves.length);
    leaves.forEach(([m, t], i) => { inst.setMatrixAt(i, m); green.setHSL(0.25 + t * 0.06, 0.6 + t * 0.2, 0.2 + t * 0.16); inst.setColorAt(i, green); });
    inst.castShadow = true; inst.receiveShadow = true; inst.customDepthMaterial = depthOf(leafTex); scene.add(inst);
  }

  { // neon glow
    const glowMats = new Map(), halo = (color, o) => {
      const key = color.getHexString() + o; if (!glowMats.has(key)) glowMats.set(key, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      return glowMats.get(key);
    };
    const neons = []; scene.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.neon) neons.push(o); });
    for (const n of neons) {
      const g = n.geometry, c = n.material.color;
      if (g.parameters && g.parameters.tube !== undefined) {           // a ring on the floor
        for (const [t, o] of [[0.05, 0.22], [0.11, 0.08]]) { const h = new THREE.Mesh(new THREE.TorusGeometry(g.parameters.radius, t, 6, 48), halo(c, o)); h.position.copy(n.position); h.rotation.copy(n.rotation); h.renderOrder = 2; n.parent.add(h); }
      } else {                                                       // a neon tube (a thin box)
        for (const [pad, o] of [[0.05, 0.22], [0.13, 0.08]]) { const h = new THREE.Mesh(n.geometry, halo(c, o)); h.position.copy(n.position); h.rotation.copy(n.rotation); h.scale.set(n.scale.x + pad, n.scale.y + pad, n.scale.z + pad); h.renderOrder = 2; n.parent.add(h); }
      }
    }
  }

  // ---------- lazy pictures
  const loader = new THREE.TextureLoader();
  function loadRoom(room) {
    if (!room || room.loaded) return; room.loaded = true;
    room.covers.forEach(c => loader.load(c.src, t => { pix(t); c.mat.map = t; c.mat.color.set(0xffffff); c.mat.needsUpdate = true; }));
    room.arts.forEach(a => loader.load(a.it.src, t => {
      pix(t); a.mat.map = t; a.mat.color.set(0xffffff); a.mat.needsUpdate = true;
      if (!a.known) a.setSize(t.image.width / t.image.height);
    }, undefined, () => {                                       // a picture that has gone missing comes off the wall
      a.g.visible = false; const k = pickables.indexOf(a.pic); if (k > -1) pickables.splice(k, 1);
    }));
  }


  // ---------- baked ambient occlusion (Blender: tools/bake-museum-ao.py)
  const BAKE = { atlas: 2048, pad: 3, version: 3 };
  function bakeTargets() {
    const list = [];
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.visible) return;
      const m = o.material, g = o.geometry, pr = g.parameters;
      if (!m || !m.isMeshStandardMaterial || m.transparent || m.alphaTest > 0) return;
      if (!pr || !(g.type === 'BoxGeometry' || g.type === 'PlaneGeometry') || (pr.widthSegments || 1) > 1 || (pr.heightSegments || 1) > 1 || (pr.depthSegments || 1) > 1 || (pr.width || 0) >= 200) return;
      const par = o.parent;                                      // pictures and podium tops move or resize, so they stay out
      if (par && par !== scene && par.children.some(c => c.material && c.material.isMeshBasicMaterial && !c.material.userData.neon)) return;
      list.push(o);
    });
    return list;
  }
  function bakeLayout(list) {
    const A = BAKE.atlas, pad = BAKE.pad, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), quads = [];
    list.forEach((o, mi) => {
      o.updateWorldMatrix(true, false);
      const pos = o.geometry.attributes.position;
      for (let q = 0; q < pos.count / 4; q++) {
        a.fromBufferAttribute(pos, q * 4).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(pos, q * 4 + 1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(pos, q * 4 + 2).applyMatrix4(o.matrixWorld);
        const w = a.distanceTo(b), h = a.distanceTo(c);
        n.subVectors(b, a).cross(c.clone().sub(a)).normalize();
        quads.push({ mi, q, w, h, skip: n.y > 0.9 || w < 0.02 || h < 0.02 });   // (b-a)x(c-a) points against the face, so +y here is a face looking down
      }
    });
    let area = 0; quads.forEach(t => { if (!t.skip) area += t.w * t.h; });
    let D = Math.min(40, Math.sqrt(0.6 * A * A / area));
    const live = quads.filter(t => !t.skip);
    for (let tries = 0; tries < 40; tries++) {                    // shelf packing; shrink until everything fits
      live.forEach(t => { t.pw = Math.max(2, Math.min(A / 4, Math.ceil(t.w * D))); t.ph = Math.max(2, Math.min(A / 4, Math.ceil(t.h * D))); });
      const order = live.slice().sort((p, q) => q.ph - p.ph);
      let x = 0, y = 8, rowH = 0, ok = true;                      // the top 8 rows stay white, for faces nobody sees
      for (const t of order) {
        if (x + t.pw + pad * 2 > A) { x = 0; y += rowH; rowH = 0; }
        if (y + t.ph + pad * 2 > A) { ok = false; break; }
        t.x = x + pad; t.y = y + pad; x += t.pw + pad * 2; rowH = Math.max(rowH, t.ph + pad * 2);
      }
      if (ok) break; D *= 0.92;
    }
    const uvs = list.map(o => new Float32Array(o.geometry.attributes.position.count * 2));
    for (const t of quads) for (let i = 0; i < 4; i++) {
      const k = (t.q * 4 + i) * 2, col = i % 2, row = i >> 1;
      if (t.skip) { uvs[t.mi][k] = 3 / A; uvs[t.mi][k + 1] = 1 - 3 / A; continue; }
      uvs[t.mi][k] = (t.x + col * t.pw) / A; uvs[t.mi][k + 1] = 1 - (t.y + row * t.ph) / A;
    }
    let hh = 2166136261; const feed = str => { for (let i = 0; i < str.length; i++) { hh ^= str.charCodeAt(i); hh = Math.imul(hh, 16777619) >>> 0; } };
    feed(JSON.stringify(data.rooms.map(r => [r.name, r.type, r.side, r.gallery, r.singles, (r.items || []).map(it => [it.type, it.w, it.h, it.big ? 1 : 0, (it.sources || it.play || []).length || it.listen ? 1 : 0])])));   // only what changes the shape of the rooms
    feed(`v${BAKE.version}a${A}n${quads.length}m${list.length}`);
    return { uvs, sig: hh.toString(16) };
  }
  function applyBake(info) {
    const list = bakeTargets(), L = bakeLayout(list);
    if (info.sig !== L.sig) { console.info('The SAZ Museum: the baked shadows were made for a different layout. Run the bake again (tools/bake-museum-ao.py).'); return; }
    new THREE.TextureLoader().load(info.atlas, tex => {
      tex.channel = 1; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = MAXA; tex.flipY = false;   // Blender's image rows run the glTF way
      const mats = new Set();
      list.forEach((o, i) => { const g = o.geometry.clone(); g.setAttribute('uv1', new THREE.BufferAttribute(L.uvs[i], 2)); o.geometry = g; mats.add(o.material); });
      mats.forEach(m => {
        m.aoMap = tex; m.aoMapIntensity = 1;
        // three.js shades only sky light with it; let it soften part of the sunlight too, so corners and contact read
        m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n#ifdef USE_AOMAP\n reflectedLight.directDiffuse *= mix( 1.0, ambientOcclusion, 0.6 );\n#endif'); };
        m.customProgramCacheKey = () => 'saz-ao'; m.needsUpdate = true;
      });
      // anything else that shares those materials reads the white strip, so it stays as it was
      const white = new Map(), A = BAKE.atlas;
      scene.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || !mats.has(o.material) || o.geometry.attributes.uv1) return;
        const g = o.geometry.clone(), n = g.attributes.position.count, uv = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) { uv[i * 2] = 3 / A; uv[i * 2 + 1] = 1 - 3 / A; }
        g.setAttribute('uv1', new THREE.BufferAttribute(uv, 2)); o.geometry = g;
      });
    });
  }
  function bakeExport() {
    const list = bakeTargets(), L = bakeLayout(list), out = new THREE.Scene(), inBake = new Set(list), mat = new THREE.MeshStandardMaterial();
    list.forEach((o, i) => { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.setAttribute('uv1', new THREE.BufferAttribute(L.uvs[i], 2)); const m = new THREE.Mesh(g, mat); m.name = 'B' + i; out.add(m); });
    scene.traverse(o => {                                        // everything else solid still casts shadow into the bake
      if (!o.isMesh || inBake.has(o) || o.isInstancedMesh || !o.visible || o === sky) return;
      const m = o.material; if (!m || m.transparent || m.alphaTest > 0 || (m.userData && m.userData.neon) || m.isShaderMaterial) return;
      if (o.geometry.parameters && (o.geometry.parameters.width || 0) >= 200) return;
      o.updateWorldMatrix(true, false); const x = new THREE.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld), mat); x.name = 'O' + out.children.length; out.add(x);
    });
    const tag = new THREE.Object3D(); tag.name = 'SAZ_BAKE'; tag.userData = { sig: L.sig, atlas: BAKE.atlas }; out.add(tag);
    return new Promise((res, rej) => new THREE.GLTFExporter().parse(out, res, rej, { binary: true }));
  }
  fetch('assets/img/museum/ao.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(i => { if (i) applyBake(i); }).catch(() => {});
  if (/[?&]bake\b/.test(location.search)) {                      // museum.html?bake downloads museum-bake.glb for Blender
    const sc = document.createElement('script'); sc.src = 'assets/vendor/three-tools.min.js';
    sc.onload = () => bakeExport().then(buf => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' })); a.download = 'museum-bake.glb'; document.body.appendChild(a); a.click(); a.remove(); });
    document.head.appendChild(sc);
  }

  // ---------- player
  const me = { x: 0, z: -1.4, y: EYE, yaw: 0, pitch: 0, fov: FOV }, keys = new Set();
  let glide = null, cur = -1, running = false, seated = false, joy = { x: 0, y: 0 }, baseFov = FOV;
  const roomAt = (zz, x = 0) => { const a = rooms.findIndex(r => r.annex && x > W / 2 && zz <= r.z0 + 0.5 && zz > r.z1 - 0.5); return a > -1 ? a : rooms.findIndex(r => !r.annex && zz <= r.z0 && zz > r.z1); };
  const entryOf = r => r.annex ? { x: r.x0 + 1.4, z: r.door, yaw: -Math.PI / 2 } : { x: 0, z: r.z0 - 1.4, yaw: 0 };
  const inBlock = (x, zz) => blocks.some(b => x > b.x0 && x < b.x1 && zz > b.z0 && zz < b.z1);
  function move(dx, dz) {
    const lim = W / 2 - 0.7, dh = DOOR / 2 - 0.45;
    const regions = [{ x0: -lim, x1: lim, z0: -0.7, z1: zEnd + 0.7 }];
    annexes.forEach(a => regions.push({ x0: a.x0 + 0.7, x1: a.x1 - 0.7, z0: a.z0 - 0.7, z1: a.z1 + 0.7 }, { x0: lim - 0.05, x1: a.x0 + 0.75, z0: a.door + dh, z1: a.door - dh }));
    const inR = (x, zz) => regions.find(g => x >= g.x0 && x <= g.x1 && zz <= g.z0 && zz >= g.z1);
    let nx = me.x + dx, nz = me.z + dz;
    if (!inR(nx, nz)) { const g = inR(me.x, me.z) || regions[0]; const cx = Math.max(g.x0, Math.min(g.x1, nx)), cz = Math.min(g.z0, Math.max(g.z1, nz)); if (inR(cx, cz)) { nx = cx; nz = cz; } else { nx = me.x; nz = me.z; } }
    for (const d of (Math.abs(me.x) <= lim + 0.01 ? dividers : [])) {
      const near = Math.abs(nz - d) < 0.6, crossed = (me.z - d) * (nz - d) < 0;
      if (near || crossed) { if (Math.abs(me.x) > dh && Math.abs(me.z - d) >= 0.6) nz = me.z; else if (Math.abs(nz - d) < 0.6) nx = Math.max(-dh, Math.min(dh, nx)); }
    }
    if (!inBlock(me.x, me.z)) { if (inBlock(nx, me.z)) nx = me.x; if (inBlock(nx, nz)) nz = me.z; }
    else { const b = blocks.find(b => me.x > b.x0 && me.x < b.x1 && me.z > b.z0 && me.z < b.z1), out = [[b.x0 - 0.02, me.z], [b.x1 + 0.02, me.z], [me.x, b.z0 - 0.02], [me.x, b.z1 + 0.02]].sort((p, q) => Math.hypot(p[0] - me.x, p[1] - me.z) - Math.hypot(q[0] - me.x, q[1] - me.z)).find(([x, zz]) => !inBlock(x, zz) && Math.abs(x) < lim); if (out) { nx = out[0]; nz = out[1]; } }
    me.x = nx; me.z = nz;
  }
  function setRoom(i) {
    if (i === cur || i < 0) return; cur = i;
    [...chips.children].forEach((c, k) => c.setAttribute('aria-pressed', k === i));
    loadRoom(rooms[i]); loadRoom(rooms[i + 1]); loadRoom(rooms[i - 1]);
    sitBtn.hidden = !(cinema && i === cinema.i) || seated;
  }

  // ---------- cinema
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const films = data.films || [], cinScreen = cin.querySelector('.m-cin-screen'), cinTitle = cin.querySelector('.m-cin-title'), cinList = cin.querySelector('.m-cin-list');
  let film = 0, sitTimer = null;
  const filmSrc = f => f.k === 'list' ? `https://www.youtube-nocookie.com/embed/videoseries?list=${f.id}&autoplay=1&rel=0`
    : f.k === 'vimeo' ? `https://player.vimeo.com/video/${f.id}?autoplay=1&title=0&byline=0&portrait=0&color=f2b880`
    : `https://www.youtube-nocookie.com/embed/${f.id}?autoplay=1&rel=0`;
  const filmThumb = f => f.k === 'vimeo' ? `https://vumbnail.com/${f.id}.jpg` : f.k === 'list' ? '' : `https://i.ytimg.com/vi/${f.id}/mqdefault.jpg`;
  cinList.innerHTML = films.map((f, i) => `<button type="button" class="m-film" data-i="${i}" aria-pressed="false">${filmThumb(f) ? `<img src="${filmThumb(f)}" alt="" loading="lazy">` : '<span class="m-film-all">ALL</span>'}<span>${esc(f.title)}</span></button>`).join('');
  function play(i) {
    film = (i + films.length) % films.length; const f = films[film];
    cinScreen.innerHTML = `<iframe src="${filmSrc(f)}" title="${esc(f.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    cinTitle.textContent = f.title;
    [...cinList.children].forEach((b, k) => { b.setAttribute('aria-pressed', k === film); if (k === film) cinList.scrollLeft = b.offsetLeft - cinList.offsetLeft - (cinList.clientWidth - b.offsetWidth) / 2; });
  }
  cinList.addEventListener('click', e => { const b = e.target.closest('.m-film'); if (b) play(+b.dataset.i); });
  cin.querySelector('.m-cin-prev').addEventListener('click', () => play(film - 1));
  cin.querySelector('.m-cin-next').addEventListener('click', () => play(film + 1));
  function screenFov() {
    const d = cinema.seat.z - cinema.screenZ, v = 2 * Math.atan((cinema.sh / 2) / d), hz = 2 * Math.atan(((cinema.sw / 2) / d) / camera.aspect);
    return Math.max(v, hz) * 180 / Math.PI * 1.04;
  }
  // ---------- listening booth player: keeps playing while you walk round
  const bar = document.createElement('div');
  bar.className = 'm-player'; bar.hidden = true; bar.setAttribute('aria-label', 'Listening booth');
  bar.innerHTML = '<div class="m-player-src" role="tablist" aria-label="Listen on"></div><img alt=""><div class="m-player-t"><span>Listening booth</span><strong></strong></div><button type="button" class="m-player-close">Stop</button><div class="m-player-embed"></div>';
  wrap.appendChild(bar);
  let playing = null;
  const glowOff = 0xffffff;
  function listen(it) {
    if (playing === it) return;
    stopListening();
    playing = it;
    bar.querySelector('img').src = it.cover; bar.querySelector('strong').textContent = it.title;
    const tabs = bar.querySelector('.m-player-src');
    tabs.innerHTML = it.sources.map(s => `<button type="button" role="tab" data-k="${s.k}" aria-selected="false">${SOURCE_NAMES[s.k] || s.k}</button>`).join('');
    tabs.hidden = it.sources.length < 2;
    let pref = null; try { pref = localStorage.getItem('saz-source'); } catch (e) {}
    showSource(it, (it.sources.find(s => s.k === pref) || it.sources[0]).k);
    bar.hidden = false; if (it.ring) { it.ring.material = neonMat('#f2c14e'); it.ring.scale.setScalar(1.15); }
  }
  const SOURCE_NAMES = { sp: 'Spotify', ap: 'Apple Music', sc: 'SoundCloud', scx: 'SoundCloud: extended', bc: 'Bandcamp' };
  function showSource(it, k) {
    const s = it.sources.find(x => x.k === k) || it.sources[0];
    bar.querySelectorAll('.m-player-src button').forEach(b => b.setAttribute('aria-selected', b.dataset.k === s.k));
    bar.querySelector('.m-player-embed').innerHTML = `<iframe src="${esc(s.src)}" height="${s.h}" title="${esc(it.title)} on ${SOURCE_NAMES[s.k] || s.k}" allow="autoplay *; encrypted-media *; clipboard-write; fullscreen *" loading="lazy"></iframe>`;
  }
  bar.querySelector('.m-player-src').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b || !playing) return;
    try { localStorage.setItem('saz-source', b.dataset.k); } catch (err) {}      // remember the choice for the next album
    showSource(playing, b.dataset.k);
  });
  function stopListening() {
    if (!playing) return;
    if (playing.ring) { playing.ring.material = neonMat(NEON[rooms.findIndex(r => r.covers.length) % NEON.length]); playing.ring.scale.setScalar(1); playing.phones.position.y = 0.78; }
    playing = null; bar.hidden = true; bar.querySelector('.m-player-embed').innerHTML = '';
  }
  void glowOff;
  bar.querySelector('.m-player-close').addEventListener('click', () => { stopListening(); canvas.focus(); });
  function sit() {
    if (!cinema || seated) return;
    stopListening();
    seated = true; closePanel(); keys.clear(); sitBtn.hidden = true; label.hidden = true; wrap.classList.add('is-seated');
    glide = { x: cinema.seat.x, z: cinema.seat.z, yaw: 0, y: SEAT_EYE, pitch: Math.atan((cinema.sy - SEAT_EYE) / (cinema.seat.z - cinema.screenZ)), fov: screenFov(), hold: true };
    clearTimeout(sitTimer);
    sitTimer = setTimeout(() => { if (!seated) return; cin.hidden = false; play(film); cin.querySelector('.m-stand').focus(); }, 1900);
  }
  function stand() {
    if (!seated) return;
    seated = false; clearTimeout(sitTimer); cin.hidden = true; cinScreen.innerHTML = ''; wrap.classList.remove('is-seated');
    glide = { x: 4.1, z: cinema.seat.z, yaw: 0, y: EYE, pitch: 0, fov: baseFov };
    sitBtn.hidden = false; canvas.focus();
  }
  sitBtn.addEventListener('click', sit);
  cin.querySelector('.m-stand').addEventListener('click', stand);

  // ---------- input
  const typing = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '');
  addEventListener('keydown', e => {
    if (!running || typing()) return;
    if (e.key === 'Escape') { if (seated) stand(); else closePanel(); return; }
    if (seated) return;
    if ((e.key === 'Enter' || e.key === ' ') && cinema && cur === cinema.i && document.activeElement === canvas) { sit(); e.preventDefault(); return; }
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'q', 'e', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); if (k !== 'shift') glide = null; e.preventDefault(); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  let drag = null;
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera); ray.far = 13;
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.item : null;
  }
  const hint = it => it.type === 'seat' ? 'Click to sit down and watch' : it.type === 'listen' || it.play ? `${it.title}: click to listen` : it.type === 'text' ? `${it.title}: click to read` : `${it.title || 'Untitled'}: click to open`;
  canvas.addEventListener('pointerdown', e => { if (joyStart(e)) return; drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === jid) { jmove(e); return; }
    if (seated) return;
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved > 6) { me.yaw -= dx * 0.004; me.pitch = Math.max(-0.9, Math.min(0.9, me.pitch - dy * 0.003)); glide = null; }
    } else if (e.pointerType === 'mouse') {
      const it = pick(e); canvas.style.cursor = it ? 'pointer' : 'grab';
      label.textContent = it ? hint(it) : ''; label.hidden = !it;
    }
  });
  canvas.addEventListener('pointerup', e => { if (e.pointerId === jid) { jend(); return; } if (!seated && drag && drag.moved <= 6) { const it = pick(e); if (it) it.type === 'seat' ? sit() : it.type === 'listen' ? listen(it) : it.play ? listen(it._li || (it._li = { type: 'listen', title: it.title, sub: it.sub, sources: it.play, cover: it.src, href: it.href })) : openPanel(it); } drag = null; });
  canvas.addEventListener('pointercancel', e => { if (e.pointerId === jid) jend(); drag = null; });

  // joystick (touch)
  const stick = $('.m-joy'), knob = $('.m-joy i');
  let jid = null;
  let jo = null;                                                // where the thumb went down
  const JR = 48;
  const jmove = e => {
    if (!jo) { const r = stick.getBoundingClientRect(); jo = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    let x = (e.clientX - jo.x) / JR, y = (e.clientY - jo.y) / JR; const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    knob.style.transform = `translate(${Math.round(x * JR * 0.6)}px, ${Math.round(y * JR * 0.6)}px)`;
    const m1 = Math.min(m, 1), g = m1 < 0.15 ? 0 : (m1 - 0.15) / 0.85;   // dead zone in the middle, then smooth
    joy = m1 ? { x: x / m1 * g, y: y / m1 * g } : { x: 0, y: 0 }; glide = null;
  };
  function joyStart(e) {
    if (e.pointerType !== 'touch' || jid !== null || seated) return false;
    const r = canvas.getBoundingClientRect();
    if (e.clientX - r.left > r.width * 0.5 || e.clientY - r.top < r.height * 0.3) return false;
    jid = e.pointerId; canvas.setPointerCapture(jid);
    const s0 = stick.getBoundingClientRect(), cx = s0.left + s0.width / 2 - (parseFloat(stick.dataset.dx) || 0), cy = s0.top + s0.height / 2 - (parseFloat(stick.dataset.dy) || 0);
    stick.dataset.dx = e.clientX - cx; stick.dataset.dy = e.clientY - cy;
    stick.style.transform = `translate(${e.clientX - cx}px, ${e.clientY - cy}px)`; stick.classList.add('is-on');
    jo = { x: e.clientX, y: e.clientY }; jmove(e); return true;
  }
  stick.addEventListener('pointerdown', e => { jid = e.pointerId; stick.setPointerCapture(jid); jo = null; stick.classList.add('is-on'); jmove(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === jid) jmove(e); });
  const jend = () => { jid = null; jo = null; joy = { x: 0, y: 0 }; knob.style.transform = ''; stick.style.transform = ''; stick.dataset.dx = stick.dataset.dy = 0; stick.classList.remove('is-on'); };
  stick.addEventListener('pointerup', jend); stick.addEventListener('pointercancel', jend);

  // room chips
  rooms.forEach(r => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = r.name; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { if (seated) return; glide = { ...entryOf(r), y: EYE, pitch: 0, fov: baseFov }; closePanel(); }); chips.appendChild(b); });

  // ---------- panel
  function openPanel(it) {
    panel.querySelector('.m-panel-body').innerHTML = (it.type === 'text' ? '' : `<img src="${esc(it.full || it.src)}" alt="${esc(it.title || 'Artwork')}">`)
      + (it.title ? `<h2 class="h-l">${esc(it.title)}</h2>` : '') + (it.sub ? `<div class="credits">${it.type === 'text' ? esc(it.sub) : it.sub}</div>` : '')
      + (it.href ? `<p><a class="btn" href="${esc(it.href)}">${esc(it.cta || 'Open the release')}</a></p>` : '');
    panel.hidden = false; panel.querySelector('.m-panel-close').focus(); keys.clear();
  }
  function closePanel() { if (!panel.hidden) { panel.hidden = true; canvas.focus(); } }
  panel.querySelector('.m-panel-close').addEventListener('click', closePanel);

  // ---------- loop
  function size() {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; baseFov = w < h ? 82 : FOV;
    if (seated && glide) glide.fov = screenFov(); else if (seated) me.fov = screenFov(); else me.fov = baseFov;
  }
  addEventListener('resize', size); size();
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (running) {
      if (glide) {
        const k = 1 - Math.pow(0.004, dt), g = glide;
        me.x += (g.x - me.x) * k; me.z += (g.z - me.z) * k; me.yaw += (g.yaw - me.yaw) * k; me.pitch += (g.pitch - me.pitch) * k; me.y += (g.y - me.y) * k;
        // zoom starts once we are nearly in place
        if (Math.hypot(g.x - me.x, g.z - me.z) < 0.6) me.fov += (g.fov - me.fov) * (1 - Math.pow(0.03, dt));
        if (Math.hypot(g.x - me.x, g.z - me.z) < 0.03 && Math.abs(g.fov - me.fov) < 0.2) { me.x = g.x; me.z = g.z; me.y = g.y; me.fov = g.fov; me.pitch = g.pitch; glide = null; }
      } else if (panel.hidden && !seated) {
        me.y = EYE; me.fov = baseFov;
        let f = 0, s = 0;
        if (keys.has('w') || keys.has('arrowup')) f += 1; if (keys.has('s') || keys.has('arrowdown')) f -= 1;
        if (keys.has('d') || keys.has('e')) s += 1; if (keys.has('a') || keys.has('q')) s -= 1;
        if (keys.has('arrowleft')) me.yaw += 2.1 * dt; if (keys.has('arrowright')) me.yaw -= 2.1 * dt;
        f -= joy.y; s += joy.x;
        if (f || s) { const sp = (keys.has('shift') ? 9 : 5.6) * dt * (joy.x || joy.y ? 0.85 : 1), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw); move((-sn * f + cs * s) * sp, (-cs * f - sn * s) * sp); }
      }
      setRoom(roomAt(me.z, me.x));
    } else { me.yaw = Math.sin(now / 4000) * 0.25; }
    camera.position.set(me.x, me.y, me.z); camera.rotation.y = me.yaw; camera.rotation.x = me.pitch;
    if (camera.fov !== me.fov) { camera.fov = me.fov; }
    camera.updateProjectionMatrix();
    if (todTarget !== null) { tod += dt * 0.09; if (tod >= todTarget) { tod = todTarget % 1; todTarget = null; } }
    else tod = (tod + dt / CYCLE) % 1;
    applyTime();
    sun.position.set(me.x + SUN.x, SUN.y, me.z + SUN.z); sun.target.position.set(me.x, 0, me.z - 6);
    sky.position.copy(camera.position); lantern.position.set(me.x, me.y + 0.8, me.z);
    if (playing && playing.phones) playing.phones.position.y = 0.78 + Math.sin(now / 260) * 0.012;
    waterNormal.offset.set(now * 0.00002, now * 0.000035);
    renderer.render(scene, camera);
  }
  loadRoom(rooms[0]); loadRoom(rooms[1]);
  requestAnimationFrame(frame);
  // links into a room: museum.html#singles, #discography, #cinema ...
  const roomSlug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const hashRoom = () => { const h = decodeURIComponent(location.hash.slice(1)).toLowerCase(); return h ? rooms.findIndex(r => roomSlug(r.name) === h) : -1; };
  function goHash() { const i = hashRoom(); if (i < 0) return false; const e = entryOf(rooms[i]); me.x = e.x; me.z = e.z; me.yaw = e.yaw; me.pitch = 0; setRoom(i); return true; }
  { const i = hashRoom(), b = $('.m-enter'); if (i > 0) b.textContent = `Enter The SAZ Museum: ${rooms[i].name}`; }
  addEventListener('hashchange', () => { const i = hashRoom(); if (i < 0 || seated) return; if (running) { const r = rooms[i]; glide = { ...entryOf(r), y: EYE, pitch: 0, fov: baseFov }; } });
  $('.m-enter').addEventListener('click', () => { startEl.hidden = true; running = true; me.yaw = 0; wrap.classList.add('is-running'); canvas.focus(); if (!goHash()) setRoom(0); });
  window.__museum = { bakeExport, me, rooms, openPanel, pickables, sit, stand, cinema, listen, setTime: t => { tod = t; } };
};
(() => {
  const go = gallery => { try { initMuseum(gallery); } catch (e) { console.error(e); } };
  const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('900 40px "Big Shoulders Display"'), document.fonts.load('400 40px Newsreader'), document.fonts.load('italic 400 40px Newsreader')]) : Promise.resolve();
  const gallery = fetch('assets/data/gallery.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  Promise.all([Promise.race([fonts, new Promise(r => setTimeout(r, 2200))]).catch(() => {}), Promise.race([gallery, new Promise(r => setTimeout(() => r(null), 4000))])]).then(([, g]) => go(g));
})();
