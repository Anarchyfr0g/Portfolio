// 3D viewer built on three.js. Loaded only when a model is about to be shown.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const draco = new DRACOLoader().setDecoderPath('vendor/three/examples/jsm/libs/draco/gltf/');
const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);

const BRASS = 0xd6dcff; // wireframe line colour
const CLAY = new THREE.MeshStandardMaterial({ color: 0x8e8f95, roughness: 0.78, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });

function groundTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)');
  grd.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * createViewer(container, url, options)
 * options: { interactive, zoom, spin, onProgress(fraction|null, bytes), onStats({tris, verts}) }
 */
export function createViewer(container, url, opts = {}) {
  const o = { interactive: true, zoom: true, spin: true, ...opts };
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;

  const renderer = new THREE.WebGLRenderer({ antialias: !small || devicePixelRatio < 2, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'viewer-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8; // soft studio reflections for a glossy look

  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(-3, 4, 3);
  const rim = new THREE.DirectionalLight(0xb9c6ff, 2.6); // cool edge light
  rim.position.set(3.5, 1.5, -4);
  const kick = new THREE.DirectionalLight(0xffb27a, 1.1); // faint warm kicker from the other side
  kick.position.set(-4, 0.5, -3);
  const fill = new THREE.HemisphereLight(0x9ea2b0, 0x050505, 0.3);
  scene.add(key, rim, kick, fill);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 1000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = o.zoom;
  controls.enabled = o.interactive;
  if (!o.interactive) renderer.domElement.style.touchAction = 'pan-y';
  controls.autoRotate = o.spin;
  controls.autoRotateSpeed = 1.1;

  const pivot = new THREE.Group();
  scene.add(pivot);

  let model = null, wire = null, home = null, disposed = false;
  let visible = true, running = false, idleUntil = 0;
  const originals = new Map();

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wake();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
  io.observe(container);
  const onVis = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVis);

  function wake(ms = 1500) {
    idleUntil = performance.now() + ms;
    if (!running && !disposed) { running = true; requestAnimationFrame(tick); }
  }
  function tick(now) {
    if (disposed) return;
    const keepGoing = visible && !document.hidden && (controls.autoRotate || now < idleUntil);
    if (!keepGoing) { running = false; return; }
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  controls.addEventListener('start', () => wake(60000));
  controls.addEventListener('end', () => wake(1500));
  controls.addEventListener('change', () => wake(600));

  function frame() {
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    const radius = size.length() / 2 || 1;
    const fov = THREE.MathUtils.degToRad(camera.fov);
    const dist = (radius / Math.sin(fov / 2)) * (o.interactive ? 1.05 : 0.92);
    camera.near = radius / 100;
    camera.far = radius * 100;
    camera.position.set(dist * 0.55, dist * 0.28, dist * 0.8);
    camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0);
    controls.minDistance = radius * 0.6;
    controls.maxDistance = dist * 3;
    controls.update();
    home = camera.position.clone();

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 3, radius * 3),
      new THREE.MeshBasicMaterial({ map: groundTexture(), transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -size.y / 2 - radius * 0.01;
    pivot.add(shadow);
  }

  function countStats() {
    let tris = 0, verts = 0;
    model.traverse((n) => {
      if (!n.isMesh || !n.geometry) return;
      const g = n.geometry, pos = g.attributes.position;
      if (!pos) return;
      verts += pos.count;
      tris += g.index ? g.index.count / 3 : pos.count / 3;
    });
    return { tris: Math.round(tris), verts };
  }

  const ready = new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        if (disposed) return;
        model = gltf.scene;
        model.traverse((n) => {
          if (n.isMesh) {
            const m = n.material;
            (Array.isArray(m) ? m : [m]).forEach((mm) => { mm.polygonOffset = true; mm.polygonOffsetFactor = 1; mm.polygonOffsetUnits = 1; });
          }
        });
        pivot.add(model);
        frame();
        resize();
        const stats = countStats();
        o.onStats && o.onStats(stats);
        wake();
        resolve(stats);
      },
      (ev) => o.onProgress && o.onProgress(ev.total ? ev.loaded / ev.total : null, ev.loaded),
      (err) => reject(err),
    );
  });

  function buildWire() {
    wire = [];
    const mat = new THREE.LineBasicMaterial({ color: BRASS, transparent: true, opacity: 0.55, depthWrite: false });
    model.traverse((n) => {
      if (!n.isMesh) return;
      const seg = new THREE.LineSegments(new THREE.WireframeGeometry(n.geometry), mat);
      seg.raycast = () => {};
      n.add(seg);
      wire.push(seg);
    });
  }

  return {
    ready,
    setSpin(on) { controls.autoRotate = on; wake(); },
    setWire(on) {
      if (!model) return;
      if (on && !wire) buildWire();
      if (wire) wire.forEach((l) => (l.visible = on));
      wake();
    },
    setClay(on) {
      if (!model) return;
      model.traverse((n) => {
        if (!n.isMesh) return;
        if (on) { if (!originals.has(n)) originals.set(n, n.material); n.material = CLAY; }
        else if (originals.has(n)) n.material = originals.get(n);
      });
      wake();
    },
    reset() { if (home) { camera.position.copy(home); controls.target.set(0, 0, 0); controls.update(); wake(); } },
    dispose() {
      disposed = true;
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      controls.dispose();
      originals.forEach((m, n) => (n.material = m));
      scene.traverse((n) => {
        if (n.geometry) n.geometry.dispose();
        const m = n.material;
        if (m) (Array.isArray(m) ? m : [m]).forEach((mm) => { if (mm === CLAY) return; Object.values(mm).forEach((v) => v && v.isTexture && v.dispose()); mm.dispose(); });
      });
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
