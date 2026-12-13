// Opening intro: a 3D modelling viewport where a cube gets modelled into a portal,
// then the camera flies through it into the site. Loaded only when the intro plays.
// The shortcut keys pop up as each step happens, like a speed-modelling video.
import * as THREE from 'three';

const PURPLE = 0x9b5cff;
const END = 3500; // ms

// [time in ms, key, what it does]
const KEYS = [
  [250, ['Shift', 'A'], 'Add Cube'],
  [800, ['Tab'], 'Edit Mode'],
  [1050, ['E'], 'Extrude'],
  [1500, ['S'], 'Scale'],
  [1900, ['I'], 'Inset Faces'],
  [2250, ['E'], 'Extrude'],
  [2700, ['Numpad .'], 'Frame Selected'],
];
// mesh counts after each key, like the viewport's statistics
const STATS = [[0, 0], [8, 6], [8, 6], [12, 10], [12, 10], [16, 14], [20, 18], [20, 18]];

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const back = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const lerp = (a, b, t) => a + (b - a) * t;

// The model as a list of quads, from the current step's settings.
// h: how far the top is extruded, s: how small the top is scaled,
// m: how far the front face is inset, d: how deep the inset is pushed in.
function quads({ h, s, m, d }) {
  const Q = [];
  const x0 = -1 + m, x1 = 1 - m, y0 = m, y1 = 2 - m, zb = 1 - d;
  Q.push([[-1, 0, 1], [-1, 0, -1], [1, 0, -1], [1, 0, 1]]); // bottom
  Q.push([[-1, 0, -1], [1, 0, -1], [1, 2, -1], [-1, 2, -1]]); // back
  Q.push([[-1, 0, -1], [-1, 0, 1], [-1, 2, 1], [-1, 2, -1]]); // left
  Q.push([[1, 0, 1], [1, 0, -1], [1, 2, -1], [1, 2, 1]]); // right
  // front, around the inset
  Q.push([[-1, 0, 1], [1, 0, 1], [x1, y0, 1], [x0, y0, 1]]);
  Q.push([[1, 0, 1], [1, 2, 1], [x1, y1, 1], [x1, y0, 1]]);
  Q.push([[1, 2, 1], [-1, 2, 1], [x0, y1, 1], [x1, y1, 1]]);
  Q.push([[-1, 2, 1], [-1, 0, 1], [x0, y0, 1], [x0, y1, 1]]);
  // the tunnel the inset is pushed into
  Q.push([[x0, y0, 1], [x1, y0, 1], [x1, y0, zb], [x0, y0, zb]]);
  Q.push([[x1, y0, 1], [x1, y1, 1], [x1, y1, zb], [x1, y0, zb]]);
  Q.push([[x1, y1, 1], [x0, y1, 1], [x0, y1, zb], [x1, y1, zb]]);
  Q.push([[x0, y1, 1], [x0, y0, 1], [x0, y0, zb], [x0, y1, zb]]);
  const portal = [[x0, y0, zb], [x1, y0, zb], [x1, y1, zb], [x0, y1, zb]];
  Q.push(portal);
  // the extruded, scaled top
  const t = 2 + h;
  const ring = [[-1, 2, 1], [1, 2, 1], [1, 2, -1], [-1, 2, -1]], top = ring.map(([x, , z]) => [x * s, t, z * s]);
  for (let i = 0; i < 4; i++) Q.push([ring[i], ring[(i + 1) % 4], top[(i + 1) % 4], top[i]]);
  Q.push(top);
  return { Q, portal, top };
}
const tri = (q) => [q[0], q[1], q[2], q[0], q[2], q[3]].flat();
const big = (q) => { const a = new THREE.Vector3(...q[0]), b = new THREE.Vector3(...q[1]), c = new THREE.Vector3(...q[2]); return b.sub(a).cross(c.sub(a)).lengthSq() > 1e-8; };
function edgesOf(list) {
  const out = [];
  for (const q of list) for (let i = 0; i < 4; i++) {
    const a = q[i], b = q[(i + 1) % 4];
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1e-4) out.push(...a, ...b);
  }
  return out;
}
function vertsOf(list) {
  const seen = new Map();
  for (const q of list) for (const v of q) seen.set(v.map((n) => n.toFixed(3)).join(), v);
  return [...seen.values()].flat();
}
function setGeo(obj, arr, normals) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
  if (normals) g.computeVertexNormals();
  obj.geometry.dispose();
  obj.geometry = g;
}

export async function playModelIntro(box, skipped) {
  box.innerHTML = `<div class="vp">
    <canvas class="vp-canvas"></canvas>
    <div class="vp-top"><span class="vp-mode">Object Mode</span><span class="vp-menu">View</span><span class="vp-menu">Select</span><span class="vp-menu">Add</span><span class="vp-menu vp-obj">Object</span><span class="vp-shade"><i></i><i class="on"></i><i></i><i></i></span></div>
    <div class="vp-info">User Perspective<br><span class="vp-sel">(1) Scene</span></div>
    <svg class="vp-gizmo" viewBox="0 0 80 80" aria-hidden="true"></svg>
    <div class="vp-tools">${'<i></i>'.repeat(7)}</div>
    <div class="vp-stats">Verts 0 · Faces 0 · Tris 0</div>
    <div class="vp-keys"></div>
    <div class="in-skip">Click to skip</div>
    <div class="in-bar"></div>
    <div class="vp-flash"></div>
  </div>`;
  const $ = (s) => box.querySelector(s);
  const canvas = $('.vp-canvas'), keysBox = $('.vp-keys'), stats = $('.vp-stats'), mode = $('.vp-mode'), sel = $('.vp-sel'), gizmo = $('.vp-gizmo'), bar = $('.in-bar'), flash = $('.vp-flash');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const BG = 0x131316;
  renderer.setClearColor(BG);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 9, 26);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 100);
  const size = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size();
  addEventListener('resize', size);

  // floor grid with the two axis lines, like an empty scene
  const grid = new THREE.GridHelper(60, 60, 0x2c2c33, 0x222228);
  scene.add(grid);
  const axis = (a, b, c) => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.75 })); l.position.y = 0.002; scene.add(l); };
  axis([-30, 0, 0], [30, 0, 0], 0xb8404f);
  axis([0, 0, -30], [0, 0, 30], 0x6f9a35);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x26262c, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 6, 4);
  scene.add(sun);

  const model = new THREE.Group();
  scene.add(model);
  const solid = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x9a9aa3, roughness: 0.6, metalness: 0, flatShading: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x0b0b0d }));
  const selWire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xc29cff }));
  const selFace = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: PURPLE, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0x0b0b0d, size: 5, sizeAttenuation: false }));
  const selDots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xc29cff, size: 6, sizeAttenuation: false }));
  const glow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: PURPLE, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  const lamp = new THREE.PointLight(PURPLE, 0, 6, 1.4); // lights the tunnel walls purple
  model.add(solid, wire, selFace, selWire, dots, selDots, glow, lamp);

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
  const portalC = new THREE.Vector3();
  let t0 = 0, done = false;
  await new Promise((resolve) => {
    const frame = (now) => {
      if (!t0) t0 = now;
      const t = now - t0;
      if (skipped() || t > END + 60) { done = true; return resolve(); }

      while (keyIdx < KEYS.length && t >= KEYS[keyIdx][0]) {
        showKey(KEYS[keyIdx][1], KEYS[keyIdx][2]);
        keyIdx++;
        const [v, f] = STATS[keyIdx];
        stats.textContent = `Verts ${v} · Faces ${f} · Tris ${f * 2}`;
        if (keyIdx === 1) sel.textContent = '(1) Scene | Cube';
      }
      const edit = t >= 800 && t < 2700;
      mode.textContent = edit ? 'Edit Mode' : 'Object Mode';
      mode.classList.toggle('edit', edit);

      // the modelling steps
      const p = {
        h: ease(seg(t, 1050, 1400)) * 1.1,
        s: 1 - ease(seg(t, 1500, 1800)) * 0.5,
        m: ease(seg(t, 1900, 2150)) * 0.42,
        d: ease(seg(t, 2250, 2600)) * 1.5,
      };
      const pop = t < 250 ? 0 : back(seg(t, 250, 520));
      model.visible = t >= 250;
      model.scale.setScalar(Math.max(0.001, pop));
      const { Q, portal, top } = quads(p);
      const faces = Q.filter(big);
      const arr = faces.flatMap(tri);
      setGeo(solid, arr, true);
      // selected in object mode: purple edges; in edit mode: dark wire with vertex dots
      const objSel = !edit && t < 2700;
      wire.visible = edit || objSel;
      wire.material.color.setHex(edit ? 0x0b0b0d : 0xb183ff);
      dots.visible = edit;
      if (objSel) setGeo(wire, edgesOf(faces));
      let picked = null;
      if (edit) {
        setGeo(wire, edgesOf(faces));
        setGeo(dots, vertsOf(faces));
        picked = t < 1000 ? faces : t < 1880 ? [top] : [portal];
      }
      selFace.visible = selWire.visible = selDots.visible = !!picked;
      if (picked) {
        setGeo(selFace, picked.flatMap(tri));
        setGeo(selWire, edgesOf(picked));
        setGeo(selDots, vertsOf(picked));
      }
      // the far wall of the inset starts to glow, the way into the site
      const gl = seg(t, 2350, 2700) * 0.55 + seg(t, 2900, 3400) * 0.45;
      glow.visible = gl > 0;
      if (glow.visible) {
        const g = portal.map(([x, y, z]) => [x, y, z + 0.004]);
        setGeo(glow, tri(g));
        glow.material.opacity = Math.min(1, gl * 1.4);
      }
      lamp.position.set(0, 1, 1 - p.d + 0.35);
      lamp.intensity = gl * 9;

      // camera: a slow turn while modelling, then it frames the portal and flies through
      const narrow = camera.aspect < 1 ? Math.min(2.1, 0.95 / camera.aspect) : 1;
      let az = 0.62 - t * 0.0001, el = 0.34, dist = 9.4 * narrow - t * 0.0006 * narrow;
      target.set(0, 1.35, 0);
      const f1 = ease(seg(t, 2700, 3100)), f2 = ease(seg(t, 3100, END));
      if (f1 > 0) {
        portalC.set(0, 1, 1 - p.d);
        az = lerp(az, 0, f1); el = lerp(el, 0.02, f1); dist = lerp(dist, 4.2 * Math.max(1, narrow * 0.8), f1);
        target.lerp(portalC, f1);
        dist = lerp(dist, 0.2, f2);
        camera.fov = lerp(38, 64, f2);
        camera.updateProjectionMatrix();
      }
      camera.position.set(target.x + dist * Math.sin(az) * Math.cos(el), target.y + dist * Math.sin(el), target.z + dist * Math.cos(az) * Math.cos(el));
      camera.lookAt(target);
      renderer.render(scene, camera);
      drawGizmo();
      bar.style.setProperty('--p', (t / END).toFixed(3));
      flash.style.opacity = seg(t, 3250, END).toFixed(3);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  removeEventListener('resize', size);
  flash.style.opacity = '1';
  renderer.dispose();
  renderer.forceContextLoss?.();
  return done;
}
