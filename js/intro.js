// Opening intro: a 3D modelling viewport where the home page itself gets blocked out.
// A plane is added, the panel is inset and extruded, the menu, title lines and buttons
// are duplicated in, a sphere stands in for the main model, then the view snaps to
// top orthographic, switches to material preview and "renders": the blocks burst
// and the real page appears in exactly the same places.
// The blocks are measured from the real home page, so they line up 1:1 on any screen.
// Loaded only when the intro plays.
import * as THREE from 'three';

const PURPLE = 0x9b5cff;
const POOF = 3700; // ms: when the real site appears under the blocks
const END = 4200;

// [time in ms, key, what it does]
const KEYS = [
  [200, ['Shift', 'A'], 'Add Plane'],
  [600, ['Tab'], 'Edit Mode'],
  [800, ['I'], 'Inset Faces'],
  [1050, ['E'], 'Extrude'],
  [1450, ['Shift', 'D'], 'Duplicate'],
  [1950, ['Shift', 'A'], 'Add UV Sphere'],
  [2300, ['Tab'], 'Object Mode'],
  [2450, ['Numpad 7'], 'Top View'],
  [2900, ['Numpad 5'], 'Orthographic'],
  [3150, ['Z'], 'Material Preview'],
  [POOF - 150, ['F12'], 'Render'],
];

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out3 = (t) => 1 - Math.pow(1 - t, 3);
const back = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---- measuring the real home page ----

// Takes away the page's entrance animations for a moment so everything is measured
// where it will end up, then puts them back before anything is drawn.
function measure() {
  const W = innerWidth, H = innerHeight, root = document.documentElement;
  const items = [];
  const clip = (r) => {
    const l = Math.max(0, r.left), t = Math.max(0, r.top), ri = Math.min(W, r.right), b = Math.min(H, r.bottom);
    return ri - l > 3 && b - t > 3 ? { l, t, w: ri - l, h: b - t } : null;
  };
  const radius = (el, r) => Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, r.w / 2, r.h / 2);
  const add = (kind, el) => {
    const r = clip(el.getBoundingClientRect());
    if (r) items.push({ kind, ...r, rad: radius(el, r) });
  };
  // each line of text becomes one slab
  const lines = (kind, el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rows = [];
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.height < 2) continue;
      const row = rows.find((x) => Math.abs(x.cy - (r.top + r.bottom) / 2) < r.height * 0.4);
      if (row) { row.l = Math.min(row.l, r.left); row.r = Math.max(row.r, r.right); }
      else rows.push({ l: r.left, r: r.right, h: r.bottom - r.top, cy: (r.top + r.bottom) / 2 });
    }
    for (const x of rows) {
      const cap = x.h * (kind === 'h1' ? 0.62 : 0.5);
      const c = clip({ left: x.l, right: x.r, top: x.cy - cap / 2, bottom: x.cy + cap / 2 });
      if (c) items.push({ kind, ...c, rad: Math.min(3, c.h / 2) });
    }
  };
  root.classList.add('intro-measure');
  try {
    const q = (s) => document.querySelector(s), qa = (s) => document.querySelectorAll(s);
    const panel = q('#app .hero-panel');
    if (panel) add('panel', panel);
    const mark = q('.top .mark-full'), markS = q('.top .mark-short');
    if (mark && mark.offsetWidth) lines('mark', mark); else if (markS) lines('mark', markS);
    qa('.top nav a').forEach((a) => lines('nav', a));
    const ext = q('.top .ext');
    if (ext && ext.offsetWidth) lines('nav', ext);
    const cbtn = q('.top .btn');
    if (cbtn && cbtn.offsetWidth) add('btn', cbtn);
    const badge = q('#app .hero .badge');
    if (badge) add('badge', badge);
    const h1 = q('#app .hero h1');
    if (h1) lines('h1', h1);
    const lede = q('#app .hero .lede');
    if (lede) lines('lede', lede);
    qa('#app .hero-actions .btn').forEach((b) => add('btn', b));
    qa('#app .hero-actions .tlink').forEach((a) => lines('tlink', a));
    const stage = q('#app .hero-stage');
    if (stage) { const r = clip(stage.getBoundingClientRect()); if (r) items.push({ kind: 'sphere', ...r, rad: 0 }); }
    const cap = q('#app .hero-cap');
    if (cap) add('cap', cap);
    qa('#app .hero .strip p').forEach((p) => lines('strip', p));
  } catch (e) { /* draw what was found */ }
  root.classList.remove('intro-measure');
  // nothing to copy (another page, or not drawn yet): a simple stand-in layout
  if (!items.some((i) => i.kind === 'panel')) {
    const g = Math.max(10, W * 0.02);
    items.push({ kind: 'panel', l: g, t: 80, w: W - g * 2, h: H - 80, rad: 28 });
    items.push({ kind: 'h1', l: g * 4, t: H * 0.3, w: W * 0.4, h: 40, rad: 3 }, { kind: 'h1', l: g * 4, t: H * 0.3 + 70, w: W * 0.32, h: 40, rad: 3 });
  }
  return { W, H, items };
}

// ---- building the blocks ----

// a flat rounded rectangle, centred on its origin, standing from y=0 to y=h
function slabGeo(w, d, h, r) {
  const s = new THREE.Shape(), x = -w / 2, z = -d / 2;
  r = Math.max(0, Math.min(r, w / 2 - 1e-4, d / 2 - 1e-4));
  s.moveTo(x + r, z);
  s.lineTo(x + w - r, z); if (r) s.quadraticCurveTo(x + w, z, x + w, z + r);
  s.lineTo(x + w, z + d - r); if (r) s.quadraticCurveTo(x + w, z + d, x + w - r, z + d);
  s.lineTo(x + r, z + d); if (r) s.quadraticCurveTo(x, z + d, x, z + d - r);
  s.lineTo(x, z + r); if (r) s.quadraticCurveTo(x, z, x + r, z);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: r ? 5 : 1 });
  g.rotateX(Math.PI / 2); // the shape lies on the floor, the depth points down
  g.translate(0, h, 0); // so it stands on y=0
  return g;
}
const countOf = (g) => {
  const p = g.attributes.position, seen = new Set();
  for (let i = 0; i < p.count; i++) seen.add(`${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`);
  const tris = (g.index ? g.index.count : p.count) / 3;
  return { v: seen.size, f: Math.round(tris / 2), tris };
};

// how each kind of block looks in material preview, close to the real page
const LOOK = {
  page: 0x070708, panel: 0x141416, mark: 0xededf0, nav: 0x9e9ea7, btn: 0xf4f4f5, badge: 0x1b1426,
  h1: 0xe6e6ea, lede: 0x8c8c95, tlink: 0xe6e6ea, sphere: 0xb9b9c2, cap: 0x151517, strip: 0x5f5f68,
};
// when each kind appears, and how tall its block is (in page pixels)
const PLAN = {
  page: { at: 200, h: 6 }, panel: { at: 800, h: 10 }, mark: { at: 1050, h: 14, gap: 40 }, nav: { at: 1050, h: 10, gap: 40 },
  badge: { at: 1450, h: 12 }, h1: { at: 1450, h: 22 }, lede: { at: 1450, h: 10 }, btn: { at: 1450, h: 16 },
  tlink: { at: 1450, h: 10 }, strip: { at: 1450, h: 8 }, sphere: { at: 1950 }, cap: { at: 1950, h: 12 },
};
const STEP_OF = (at) => (at >= 1950 ? 4 : at >= 1450 ? 3 : at >= 1050 ? 2 : at >= 800 ? 1 : 0);

export async function playModelIntro(box, skipped, onPoof) {
  box.innerHTML = `<div class="vp">
    <canvas class="vp-canvas"></canvas>
    <div class="vp-top"><span class="vp-mode">Object Mode</span><span class="vp-menu">View</span><span class="vp-menu">Select</span><span class="vp-menu">Add</span><span class="vp-menu vp-obj">Object</span><span class="vp-shade"><i></i><i class="on"></i><i></i><i></i></span></div>
    <div class="vp-info"><span class="vp-view">User Perspective</span><br><span class="vp-sel">(1) Scene</span></div>
    <svg class="vp-gizmo" viewBox="0 0 80 80" aria-hidden="true"></svg>
    <div class="vp-tools">${'<i></i>'.repeat(7)}</div>
    <div class="vp-stats">Verts 0 · Faces 0 · Tris 0</div>
    <div class="vp-keys"></div>
    <div class="in-skip">Click to skip</div>
    <div class="in-bar"></div>
    <div class="vp-flash"></div>
  </div>`;
  const $ = (s) => box.querySelector(s);
  const canvas = $('.vp-canvas'), keysBox = $('.vp-keys'), stats = $('.vp-stats'), mode = $('.vp-mode'), view = $('.vp-view'), sel = $('.vp-sel'),
    gizmo = $('.vp-gizmo'), bar = $('.in-bar'), flash = $('.vp-flash'), shade = box.querySelectorAll('.vp-shade i');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const BG = 0x131316;
  renderer.setClearColor(BG, 1);
  const scene = new THREE.Scene();
  const fog = new THREE.Fog(BG, 10, 30);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 2000);

  // fonts first, so the text lines are measured at their real width
  await Promise.race([document.fonts ? document.fonts.ready : null, new Promise((r) => setTimeout(r, 350))]);
  const L = measure();
  const S = 6 / L.H; // page pixels to scene units: the page is 6 units tall
  const PH = L.H * S, PW = L.W * S;
  const size = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  size();
  addEventListener('resize', size);

  // floor grid with the two axis lines, like an empty scene
  const grid = new THREE.GridHelper(60, 60, 0x2c2c33, 0x222228);
  scene.add(grid);
  const axis = (a, b, c) => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.75 })); l.position.y = 0.002; scene.add(l); return l; };
  const axes = [axis([-30, 0, 0], [30, 0, 0], 0xb8404f), axis([0, 0, -30], [0, 0, 30], 0x6f9a35)];

  scene.add(new THREE.HemisphereLight(0xffffff, 0x26262c, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 6, 4);
  scene.add(sun);

  // ---- the blocks, from the measured page ----
  const CLAY = new THREE.Color(0x9a9aa3), PAGE_CLAY = new THREE.Color(0x6d6d75);
  const blocks = [];
  const make = (it) => {
    const plan = PLAN[it.kind] || PLAN.lede;
    const cx = (it.l + it.w / 2 - L.W / 2) * S, cz = (it.t + it.h / 2 - L.H / 2) * S;
    const onPlane = it.kind === 'panel' || it.kind === 'mark' || it.kind === 'nav' || (it.kind === 'btn' && it.t < 70);
    const base = it.kind === 'page' ? 0 : onPlane ? PLAN.page.h * S : (PLAN.page.h + PLAN.panel.h) * S;
    let geo;
    if (it.kind === 'sphere') {
      const r = Math.min(it.w, it.h) * S * 0.34;
      geo = new THREE.SphereGeometry(r, 18, 12);
      geo.translate(0, r, 0);
    } else geo = slabGeo(it.w * S, it.h * S, plan.h * S, it.rad * S);
    const mat = new THREE.MeshStandardMaterial({ color: it.kind === 'page' ? PAGE_CLAY : CLAY, roughness: 0.65, metalness: 0, flatShading: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, base, cz);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, it.kind === 'sphere' ? 1 : 30), new THREE.LineBasicMaterial({ color: 0x0b0b0d, transparent: true }));
    mesh.add(edges);
    scene.add(mesh);
    // the menu items arrive one after another, a little apart
    const at = plan.at + (plan.gap ? blocks.filter((b) => b.kind === it.kind).length * plan.gap : 0);
    blocks.push({ ...it, mesh, edges, mat, at, step: STEP_OF(plan.at), look: new THREE.Color(LOOK[it.kind] ?? 0x888888), n: countOf(geo), cx, cz });
  };
  make({ kind: 'page', l: 0, t: 0, w: L.W, h: L.H, rad: 0 });
  // the duplicated pieces land from top to bottom
  const dup = L.items.filter((i) => PLAN[i.kind]?.at === 1450).sort((a, b) => a.t - b.t || a.l - b.l);
  dup.forEach((it, k) => { it._d = k; });
  for (const it of L.items) make(it);
  const gapD = Math.min(60, 380 / Math.max(1, dup.length));
  for (const b of blocks) if (b._d !== undefined) b.at = 1450 + b._d * gapD;

  // the burst when it renders: bits fly off every block
  const P = [], C = [], V = [];
  const pc = new THREE.Color(PURPLE), wc = new THREE.Color(0xffffff);
  for (const b of blocks) {
    if (b.kind === 'page') continue;
    const n = Math.round(Math.min(40, Math.max(6, (b.w * b.h) / 900)));
    for (let i = 0; i < n; i++) {
      const x = b.cx + (Math.random() - 0.5) * b.w * S, z = b.cz + (Math.random() - 0.5) * b.h * S;
      P.push(x, 0.4, z);
      const m = 0.35 + Math.random() * 0.9;
      V.push((x - b.cx + (Math.random() - 0.5) * 0.3) * m, 0, (z - b.cz + (Math.random() - 0.5) * 0.3) * m);
      const c = Math.random() < 0.55 ? pc : wc;
      C.push(c.r, c.g, c.b);
    }
  }
  const P0 = Float32Array.from(P);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  sparkGeo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.visible = false;
  scene.add(sparks);

  // the gizmo in the corner shows which way the axes point
  const AX = [[new THREE.Vector3(1, 0, 0), 'X', '#e5484d'], [new THREE.Vector3(0, 0, -1), 'Y', '#7fbf3f'], [new THREE.Vector3(0, 1, 0), 'Z', '#4d8ef0']];
  const qInv = new THREE.Quaternion();
  const drawGizmo = () => {
    qInv.copy(camera.quaternion).invert();
    const items = [];
    for (const [v, n, c] of AX) for (const sgn of [1, -1]) {
      const p = v.clone().multiplyScalar(sgn).applyQuaternion(qInv);
      items.push({ x: 40 + p.x * 26, y: 40 - p.y * 26, z: p.z, n: sgn > 0 ? n : '', c, pos: sgn > 0 });
    }
    items.sort((a, b) => a.z - b.z);
    gizmo.innerHTML = '<circle cx="40" cy="40" r="38" class="g-bg"/>' + items.map((i) => (i.pos ? `<line x1="40" y1="40" x2="${i.x.toFixed(1)}" y2="${i.y.toFixed(1)}" stroke="${i.c}" stroke-width="2"/>` : '')
      + `<circle cx="${i.x.toFixed(1)}" cy="${i.y.toFixed(1)}" r="${i.pos ? 8 : 6}" fill="${i.c}" fill-opacity="${i.pos ? 1 : 0.35}"/>`
      + (i.n ? `<text x="${i.x.toFixed(1)}" y="${(i.y + 3.5).toFixed(1)}">${i.n}</text>` : '')).join('');
  };

  let keyIdx = 0;
  const showKey = (k, label) => {
    const el = document.createElement('div');
    el.className = 'vp-key';
    el.innerHTML = `${k.map((p) => `<kbd>${p}</kbd>`).join('<b>+</b>')}<span>${label}</span>`;
    keysBox.appendChild(el);
    while (keysBox.children.length > 3) keysBox.firstChild.remove();
  };

  const target = new THREE.Vector3();
  let t0 = 0, poofed = false, lastStats = '';
  await new Promise((resolve) => {
    const frame = (now) => {
      if (!t0) t0 = now;
      const t = now - t0;
      if (skipped() || t > END + 60) return resolve();

      while (keyIdx < KEYS.length && t >= KEYS[keyIdx][0]) { showKey(KEYS[keyIdx][1], KEYS[keyIdx][2]); keyIdx++; }
      const edit = t >= 600 && t < 2300;
      mode.textContent = edit ? 'Edit Mode' : 'Object Mode';
      mode.classList.toggle('edit', edit);
      const step = t < 800 ? 0 : t < 1050 ? 1 : t < 1450 ? 2 : t < 1950 ? 3 : 4;
      const matView = t >= 3150; // material preview
      shade.forEach((s, i) => s.classList.toggle('on', i === (matView ? 2 : 1)));
      view.textContent = t >= 2900 ? 'Top Orthographic' : t >= 2450 ? 'Top Perspective' : 'User Perspective';
      sel.textContent = t < 200 ? '(1) Scene' : '(1) Scene | Home Page';

      // ---- the blocks ----
      const m = ease(seg(t, 3150, 3420)); // clay to the page's own colours
      const fade = 1 - ease(seg(t, POOF, POOF + 260));
      let v = 0, f = 0, tr = 0;
      for (const b of blocks) {
        b.mesh.visible = t >= b.at;
        if (!b.mesh.visible) continue;
        v += b.n.v; f += b.n.f; tr += b.n.tris;
        const s = seg(t, b.at, b.at + 300);
        if (b.kind === 'panel') {
          // inset: its outline shows on the plane, then the extrude lifts it
          b.mesh.scale.set(1, Math.max(0.02, back(seg(t, 1050, 1350))), 1);
        } else if (b.step === 2) b.mesh.scale.set(1, Math.max(0.001, back(s)), 1); // extruded up
        else b.mesh.scale.setScalar(Math.max(0.001, back(s))); // pops in
        if (t >= POOF) b.mesh.scale.multiplyScalar(1 + out3(seg(t, POOF, POOF + 400)) * 0.035);
        // edges: dark wire in edit mode, purple on what this step just made
        const picked = edit && b.step === step && (b.kind !== 'page' || step === 0);
        b.edges.visible = !matView;
        b.edges.material.color.setHex(picked ? 0xc29cff : edit ? 0x0b0b0d : 0xb183ff);
        b.mat.color.copy(b.kind === 'page' ? PAGE_CLAY : CLAY).multiplyScalar(1 - m);
        b.mat.emissive.copy(b.look).multiplyScalar(m);
        if (picked) b.mat.emissive.lerp(pc, 0.18);
        const see = t >= POOF;
        if (b.mat.transparent !== see) { b.mat.transparent = see; b.mat.needsUpdate = true; }
        b.mat.opacity = fade;
      }
      const st = `Verts ${v} · Faces ${f} · Tris ${tr}`;
      if (st !== lastStats) { stats.textContent = st; lastStats = st; }

      // ---- the render: the real page takes the blocks' place ----
      if (t >= POOF && !poofed) {
        poofed = true;
        box.classList.add('poofing');
        try { if (onPoof) onPoof(); } catch (e) { /* the page still shows */ }
      }
      renderer.setClearColor(BG, 1 - ease(seg(t, POOF - 40, POOF + 260)));
      grid.visible = axes[0].visible = axes[1].visible = t < POOF;
      sparks.visible = t >= POOF;
      if (sparks.visible) {
        const e = out3(seg(t, POOF, END)), pos = sparkGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) pos.setXYZ(i, P0[i * 3] + V[i * 3] * e, P0[i * 3 + 1], P0[i * 3 + 2] + V[i * 3 + 2] * e);
        pos.needsUpdate = true;
        sparks.material.opacity = seg(t, POOF, POOF + 60) * (1 - seg(t, POOF + 150, END));
      }

      // ---- camera: a slow turn while modelling, then top view, then flat ----
      // while modelling, the whole page stays in frame on any screen shape
      const room = (Math.max(PH, PW / camera.aspect) / 2) / Math.tan(THREE.MathUtils.degToRad(19)) * (camera.aspect < 1 ? 1.7 : 1.3);
      const top = ease(seg(t, 2450, 2900)), ortho = ease(seg(t, 2900, 3150));
      // seen from straight above, the page fills the screen edge to edge
      const fov = lerp(38, 1.2, ortho);
      const fit = (PH / 2) / Math.tan(THREE.MathUtils.degToRad(fov) / 2);
      const az = lerp((camera.aspect < 1 ? 0.3 : 0.55) - t * 0.00012, 0, top);
      const el = lerp(0.62, Math.PI / 2 - 1e-4, top);
      const dist = lerp(room * (1 - t * 0.00006), fit, top);
      target.set(0, 0, 0.35 * (1 - top));
      camera.fov = fov;
      camera.near = Math.max(0.05, dist * 0.3);
      camera.far = dist * 4 + 60;
      camera.updateProjectionMatrix();
      fog.near = dist * 1.1 + top * 4000; fog.far = dist * 2.8 + top * 8000;
      camera.position.set(target.x + dist * Math.sin(az) * Math.cos(el), target.y + dist * Math.sin(el), target.z + dist * Math.cos(az) * Math.cos(el));
      camera.lookAt(target);
      renderer.render(scene, camera);
      drawGizmo();
      bar.style.setProperty('--p', (t / END).toFixed(3));
      flash.style.opacity = (seg(t, POOF - 90, POOF) * (1 - seg(t, POOF, POOF + 200)) * 0.16).toFixed(3);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  removeEventListener('resize', size);
  renderer.dispose();
  renderer.forceContextLoss?.();
  return poofed;
}
