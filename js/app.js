// Site logic: page routing, rendering pages from projects.js, galleries, viewer wiring.
// You shouldn't need to edit this file. Content lives in js/projects.js.
import { site, projects, sketchbook } from './projects.js';

const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const path = (p, f) => (!f ? '' : /^(https?:)?\/|^\//.test(f) ? f : p.folder + f); // full web addresses are used as they are
const img = (x) => (typeof x === 'string' ? { file: x, caption: '' } : x);
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
// All 3D work in one place: main pieces first, then game work (section "game").
const work = [...projects.filter((p) => p.section !== 'game'), ...projects.filter((p) => p.section === 'game')];
const drawings = (sketchbook && sketchbook.drawings) || [];
// Splits a heading into words that slide up one after another when the page opens.
const split = (text) => String(text ?? '').split(/\s+/).filter(Boolean).map((w, i) => `<span class="w"><span style="--i:${i}">${esc(w)}</span></span>`).join(' ');
const VIEW_NAMES = { lit: 'Lit', clay: 'Clay', color: 'Base color', normal: 'Normal', rough: 'Roughness', metal: 'Metal', ao: 'AO', uv: 'UV checker' };
const row = (label, value) => (value ? `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>` : '');
const num = (p) => String(projects.indexOf(p) + 1).padStart(2, '0');
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

let viewers = [];
let loadViewerModule = null;
const getViewer = () => (loadViewerModule ||= import('./viewer.js'));

/* ---------- shared bits ---------- */
document.querySelectorAll('[data-site=name]').forEach((el) => (el.textContent = site.name));
document.querySelectorAll('[data-site=artstation]').forEach((el) => (el.href = site.artstation));
// the "open to work" line under your name in the header
document.querySelectorAll('[data-site=badge]').forEach((el) => {
  if (!site.badge) { el.remove(); return; }
  el.querySelector('.ms-long').textContent = site.badge;
  el.querySelector('.ms-short').textContent = site.badgeShort || site.badge;
});
if (!drawings.length) document.querySelectorAll('[href="#sketchbook"]').forEach((a) => a.remove());
document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
document.querySelector('[data-top]').addEventListener('click', () => window.scrollTo({ top: 0 }));

/* ---------- grain ----------
   A faint film-grain layer over the whole site. Pick the style with site.grain in js/projects.js. */
const GRAIN = ['off', 'fine', 'film', 'heavy', 'paper'];
const root = document.documentElement;
root.dataset.grain = GRAIN.includes(site.grain) ? site.grain : 'off';
if (site.grainPicker) {
  // Only for trying styles side by side. Leave grainPicker out on the live site.
  const pick = document.createElement('div');
  pick.className = 'grain-pick';
  pick.setAttribute('role', 'group');
  pick.setAttribute('aria-label', 'Grain style');
  pick.innerHTML = '<span>Grain</span>' + GRAIN.map((g) => `<button type="button" data-g="${g}">${g[0].toUpperCase() + g.slice(1)}</button>`).join('');
  const mark = () => pick.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === root.dataset.grain)));
  pick.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { root.dataset.grain = b.dataset.g; mark(); } });
  mark();
  document.body.appendChild(pick);
}

const header = document.querySelector('.top');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const ICON = {
  spin: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5"/></svg>',
  wire: '<svg viewBox="0 0 24 24"><path d="M12 3 3 8v8l9 5 9-5V8z M3 8l9 5 9-5 M12 13v8 M7.5 5.5l9 5 M16.5 5.5l-9 5"/></svg>',
  clay: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M8 9.5a5 5 0 0 1 4-2"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4.5h4.5"/></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
};

function card(p, size = '') {
  return `<a class="card reveal${size ? ' ' + size : ''}" href="#${esc(p.id)}">
    <div class="frame"><img src="${esc(path(p, p.cover))}" alt="${esc(p.title)}" loading="lazy" decoding="async" width="1200" height="1500" data-px-img>
      <span class="big-num" aria-hidden="true">${num(p)}</span>
      <span class="chip">${esc(p.category)}</span>
      <div class="meta"><h3>${esc(p.title)}</h3><div class="cat">${esc(p.year)}</div><span class="go">View in 3D ${ARROW}</span></div>
      <i class="wipe" aria-hidden="true"></i>
    </div>
  </a>`;
}
/* Lays cards out as a bento: the first one big, the rest in rows that always fill the width. */
function bento(list) {
  const out = [];
  list.forEach((p, i) => {
    let size = 'sm';
    if (list.length === 1) size = 'full';
    else if (i === 0) size = 'xl';
    else if (list.length === 2) size = 'tall';
    else if (i > 2) {
      const left = list.length - 3, k = i - 3, tail = left % 3;
      if (k >= left - tail) size = tail === 1 ? 'full' : 'half';
    }
    out.push(card(p, size));
  });
  return `<div class="bento">${out.join('')}</div>`;
}

function linkBtn(p) {
  return p.link && p.link.url ? `<a class="btn solid" href="${esc(p.link.url)}" target="_blank" rel="noopener">${esc(p.link.label || 'Open')} <span aria-hidden="true">↗</span></a>` : '';
}

/* ---------- pages ---------- */
function home() {
  const hero = byId[site.heroProject] || work[0];
  const featured = work.filter((p) => p.featured);
  const rest = work.filter((p) => !p.featured);
  return `
  <section class="hero">
    <div class="hero-panel">
      <div class="hero-glow g1" data-px="0.32" data-mouse="-30" aria-hidden="true"></div>
      <div class="hero-glow g2" data-px="0.22" data-mouse="18" aria-hidden="true"></div>
      <div class="hero-grid">
        <div class="hero-text" data-px="0.14">
          <h1 class="split" aria-label="${esc(site.headline || site.title)}"><span aria-hidden="true">${split(site.headline || site.title)}</span></h1>
          <p class="lede reveal">${esc(site.intro)}</p>
          <div class="hero-actions reveal">
            <a class="btn solid" href="#work">View work ${ARROW}</a>
            <a class="tlink" href="${esc(site.artstation)}" target="_blank" rel="noopener">ArtStation ${CHEV}</a>
          </div>
        </div>
        <div class="hero-stage">
          <div class="viewer" data-model="${esc(site.heroModel)}" data-hero>
            ${hero ? `<img class="poster" src="${esc(path(hero, hero.cover))}" alt="" fetchpriority="high">` : ''}
          </div>
          ${hero ? `<a class="hero-cap" href="#${esc(hero.id)}"><img src="${esc(path(hero, hero.cover))}" alt="" width="34" height="34"><span><strong>${esc(hero.title)}</strong> · view in 3D</span></a>` : ''}
        </div>
      </div>
    </div>
  </section>

  <section class="band" id="selected">
    <div class="wrap">
      <div class="band-head" data-word="Work">
        <div><span class="label reveal">Portfolio</span><h2 class="reveal">Selected work</h2></div>
        <p class="muted reveal">Every piece opens in a 3D viewer you can turn, zoom and switch to wireframe to check the topology. <a class="tlink" href="#work" style="min-height:0;padding:0">All 3D work ${CHEV}</a></p>
      </div>
      ${bento(featured)}
      ${rest.length ? `<div class="list">${rest.map((p) => `<a href="#${esc(p.id)}"><span class="num">${num(p)}</span><span class="t">${esc(p.title)}</span><span class="c">${esc(p.category)} · ${esc(p.year)}</span></a>`).join('')}</div>` : ''}
    </div>
  </section>

`;
}

function workPage() {
  return `
  <section class="proj-head wrap">
    <span class="label reveal">Portfolio</span>
    <h1 class="reveal" style="font-size:clamp(44px,7vw,96px);line-height:1;margin-top:16px">3D work</h1>
    <p class="lede reveal" style="margin-top:22px">Hard-surface pieces, environments and game art for Roblox. Every piece opens in a 3D viewer you can turn, zoom and switch to wireframe.</p>
  </section>
  <section class="wrap" style="padding-top:clamp(32px,5vw,64px)">
    ${bento(work)}
  </section>`;
}

function sketchPage() {
  return `
  <section class="proj-head wrap">
    <span class="label reveal">Drawing</span>
    <h1 class="split" aria-label="Sketchbook" style="font-size:clamp(44px,7vw,96px);line-height:1;margin-top:16px"><span aria-hidden="true">${split('Sketchbook')}</span></h1>
    ${sketchbook.intro ? `<p class="lede reveal" style="margin-top:22px">${esc(sketchbook.intro)}</p>` : ''}
  </section>
  <section class="wrap" style="padding-top:clamp(40px,6vw,80px)">
    <div class="sketches">
      ${drawings.map((d, i) => {
        const src = path({ folder: 'sketchbook/' }, d.file);
        const cap = [d.title, d.note].filter(Boolean).join(' · ');
        return `<figure class="sketch reveal" style="--d:${(i % 3) * 90}ms"><button class="shot" type="button" data-full="${esc(src)}" data-cap="${esc(cap)}"><img src="${esc(src)}" alt="${esc(d.title || `Drawing ${i + 1}`)}" loading="lazy" decoding="async"></button>
        <figcaption><span>${esc(d.title)}</span>${d.note || d.year ? `<small>${esc([d.note, d.year].filter(Boolean).join(' · '))}</small>` : ''}</figcaption></figure>`;
      }).join('')}
    </div>
  </section>`;
}

function aboutPage() {
  const a = site.about;
  return `
  <section class="wrap about">
    <div>
      <span class="label reveal">About</span>
      <h1 class="reveal">${esc(site.name)}</h1>
      <p class="avail reveal"><span class="badge"><i></i>${esc(a.available)}</span></p>
      ${a.resume ? `<p class="reveal" style="margin-top:28px"><a class="btn solid" href="${esc(a.resume)}" download>Download resume ${ARROW}</a></p>` : ''}
    </div>
    <div>
      <div class="bio reveal">${a.bio.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
      ${(site.focus || []).length ? `<h2 class="reveal">What I make</h2>
      <ul class="make reveal">${site.focus.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
      <h2 class="reveal">Skills</h2>
      <ul class="skills reveal">${a.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      <h2 class="reveal" id="contact">Contact</h2>
      <dl class="contact reveal">
        ${a.contact.map((c) => `<div><dt>${esc(c.label)}</dt><dd>${c.url ? `<a href="${esc(c.url)}" ${c.url.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${esc(c.value)}</a>` : esc(c.value)}</dd></div>`).join('')}
      </dl>
    </div>
  </section>`;
}

function projectPage(p) {
  const next = work[(work.indexOf(p) + 1) % work.length];
  const renders = (p.renders || []).map(img);
  const proc = (p.process || []).map(img);
  return `
  <article>
    <header class="proj-head wrap">
      <a class="back" href="#work"><span aria-hidden="true">←</span> All 3D work</a>
      <div class="label">${num(p)} · ${esc(p.category)} · ${esc(p.year)}</div>
      <h1 class="split" aria-label="${esc(p.title)}"><span aria-hidden="true">${split(p.title)}</span></h1>
    </header>

    <div class="wrap">
      <div class="stage" id="stage">
        <div class="viewer" data-model="${esc(path(p, p.model))}">
          <img class="poster" src="${esc(path(p, p.cover))}" alt="">
          <div class="load indet"><i><b></b></i><span>Loading model</span></div>
        </div>
        <div class="readout" aria-live="polite"></div>
        <div class="hint">Drag to turn · scroll to zoom</div>
        <div class="tools" role="toolbar" aria-label="Viewer controls">
          <button type="button" data-act="spin" aria-pressed="true" disabled>${ICON.spin}<span>Spin</span></button>
          <button type="button" data-act="wire" aria-pressed="false" disabled>${ICON.wire}<span>Wire<span class="lbl-long">frame</span></span></button>
          <button type="button" data-act="reset" disabled>${ICON.reset}<span>Reset</span></button>
          <button type="button" data-act="full">${ICON.full}<span class="lbl-long">Fullscreen</span></button>
        </div>
      </div>

      <div class="views" role="toolbar" aria-label="Show the model as" hidden></div>

      <section class="info">
        <p class="desc reveal">${esc(p.description)}</p>
        <div class="reveal">
          <dl class="specs">
            <div><dt>Triangles</dt><dd data-tris>${p.polycount ? esc(p.polycount) : '<span class="muted">counting…</span>'}</dd></div>
            <div><dt>Vertices</dt><dd data-verts><span class="muted">counting…</span></dd></div>
            ${row('Textures', p.textures)}
            ${row('Texel density', p.texel)}
            ${row('Role', p.role)}
            ${row('Engine', p.engine)}
            ${row('Time', p.time)}
            ${row('Reach', p.visits)}
            <div><dt>Tools</dt><dd><ul class="chips">${(p.tools || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></dd></div>
          </dl>
          ${linkBtn(p) ? `<div class="actions">${linkBtn(p)}</div>` : ''}
        </div>
      </section>

      ${renders.length ? `
      <div class="gal-head"><h2 class="reveal">Renders</h2></div>
      <div class="renders">${renders.map((r, i) => `<button class="shot reveal" type="button" data-full="${esc(path(p, r.file))}" data-cap="${esc(r.caption)}"><img src="${esc(path(p, r.file))}" alt="${esc(r.caption || `${p.title} render ${i + 1}`)}" loading="lazy" decoding="async" width="1920" height="1080"></button>`).join('')}</div>` : ''}

      <section class="breakdown" id="breakdown" hidden>
        <div class="gal-head"><h2>Breakdown</h2><p class="muted">Drawn live from the model file</p></div>
        <div class="bd-grid"></div>
      </section>

      ${proc.length ? `
      <div class="gal-head"><h2 class="reveal">Process</h2></div>
      <div class="process">${proc.map((r, i) => `<figure class="reveal"><button class="shot" type="button" data-full="${esc(path(p, r.file))}" data-cap="${esc(r.caption)}"><img src="${esc(path(p, r.file))}" alt="${esc(r.caption || `${p.title} process ${i + 1}`)}" loading="lazy" decoding="async" width="1600" height="1200"></button>${r.caption ? `<figcaption>${esc(r.caption)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}

      ${next && next !== p ? `<nav class="next" aria-label="Next project"><a href="#${esc(next.id)}"><span><small>Next project</small><strong>${esc(next.title)}</strong></span><span class="arrow">${ARROW}</span></a></nav>` : ''}
    </div>
  </article>`;
}

/* ---------- viewers ---------- */
function mountViewer(el, { hero = false, stage = null, project = null } = {}) {
  const url = el.dataset.model;
  if (!url) return;
  const fine = matchMedia('(pointer: fine)').matches;
  const load = el.querySelector('.load');
  const bar = load && load.querySelector('b');
  const label = load && load.querySelector('span');
  let v = null, gone = false;

  const start = async () => {
    try {
      const { createViewer } = await getViewer();
      if (gone) return;
      v = createViewer(el, url, {
        interactive: hero ? fine : true,
        zoom: !hero,
        spin: true,
        entrance: hero ? 'slam' : undefined,
        onProgress(f, bytes) {
          if (!load) return;
          if (f == null) { label.textContent = `Loading model · ${(bytes / 1048576).toFixed(1)} MB`; return; }
          load.classList.remove('indet');
          bar.style.width = `${Math.round(f * 100)}%`;
          label.textContent = `Loading model · ${Math.round(f * 100)}%`;
        },
      });
      viewers.push(v);
      if (hero) { heroViewer = v; heroTick(); }
      if (hero && !fine) el.classList.add('static');
      const stats = await v.ready;
      el.classList.add('ready');
      if (hero && !root.classList.contains('intro-on')) heroHit();
      if (stage) { wireStage(stage, v, stats, project); showBreakdown(stage.closest('article'), v, project); }
    } catch (err) {
      console.error(err);
      el.classList.add('ready');
      const e = document.createElement('div');
      e.className = 'err';
      e.textContent = `The 3D model couldn't load. Check that "${url}" exists and that its path in js/projects.js is right.`;
      if (!hero) el.appendChild(e);
    }
  };

  // Lazy-load: only fetch three.js and the model when the viewer is near the screen.
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (hero && 'requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1200 });
    else start();
  }, { rootMargin: '200px' });
  io.observe(el);
  viewers.push({ dispose() { gone = true; io.disconnect(); } });
}

const MAP_NOTES = {
  color: 'Base color, unlit', normal: 'Normal map', rough: 'Roughness (white = rough)', metal: 'Metal (white = metal)',
  ao: 'Ambient occlusion', uv: 'UV checker: even squares mean even texel density', clay: 'Clay, no textures',
};
// Counts a number up from zero, for a bit of life when the model's stats arrive.
function countUp(el, to, suffix = '') {
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  if (!el) return;
  if (calm) { el.innerHTML = fmt(to) + suffix; return; }
  const t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - t, 3);
    el.innerHTML = fmt(to * e) + suffix;
    if (t < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function wireStage(stage, v, stats, p) {
  const fmt = (n) => n.toLocaleString('en-US');
  const article = stage.closest('article');
  const readout = stage.querySelector('.readout');
  const base = `${fmt(stats.tris)} tris · ${fmt(stats.verts)} verts`;
  readout.textContent = base;
  if (!p.polycount) countUp(article.querySelector('[data-tris]'), stats.tris, '<small>counted from the model</small>');
  countUp(article.querySelector('[data-verts]'), stats.verts);

  // the row of looks under the viewer: lit, clay and each map the model has
  const row = article.querySelector('.views');
  const looks = v.views ? v.views() : [];
  if (row && looks.length > 2) {
    row.innerHTML = `<span class="views-label">View</span>${looks.map((k) => `<button type="button" data-view="${k}" aria-pressed="${k === 'lit'}">${esc(VIEW_NAMES[k] || k)}</button>`).join('')}`;
    row.hidden = false;
    row.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-view]');
      if (!b) return;
      v.setView(b.dataset.view);
      row.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      readout.textContent = MAP_NOTES[b.dataset.view] ? `${MAP_NOTES[b.dataset.view]} · ${base}` : base;
    });
  }
  const state = { spin: true, wire: false };
  stage.querySelectorAll('.tools button').forEach((b) => (b.disabled = false));
  stage.querySelector('.tools').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act in state) {
      state[act] = !state[act];
      b.setAttribute('aria-pressed', String(state[act]));
      ({ spin: v.setSpin, wire: v.setWire })[act](state[act]);
    } else if (act === 'reset') v.reset();
  });
}

// UV layout and texture maps, made in the browser from the loaded model, so every project gets them for free.
function showBreakdown(article, v, p) {
  const box = article && article.querySelector('#breakdown');
  if (!box || !v.breakdown) return;
  const run = async () => {
    let parts = [];
    try { parts = await v.breakdown(); } catch (err) { console.warn('breakdown', err); }
    if (!parts.length || !box.isConnected) return;
    box.querySelector('.bd-grid').innerHTML = parts.map((x) => `
      <figure><button class="shot" type="button" data-full="${x.url}" data-cap="${esc(x.name)}"><img src="${x.url}" alt="${esc(`${p.title}: ${x.name}`)}" width="1024" height="1024" decoding="async"></button>
      <figcaption>${esc(x.name)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</figcaption></figure>`).join('');
    box.hidden = false;
  };
  'requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 1500 }) : setTimeout(run, 300);
}

function wireFullscreen(stage) {
  const b = stage.querySelector('[data-act=full]');
  if (!b) return;
  if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) { b.hidden = true; return; }
  b.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await (stage.requestFullscreen ? stage.requestFullscreen() : stage.webkitRequestFullscreen());
    } catch { /* fullscreen refused: keep the inline view */ }
  });
}

/* ---------- lightbox ---------- */
const lb = document.getElementById('lightbox');
const lbImg = lb.querySelector('img');
const lbCap = lb.querySelector('figcaption');
let shots = [], cur = 0, lastFocus = null;
function show(i) {
  cur = (i + shots.length) % shots.length;
  const s = shots[cur];
  lbImg.src = s.dataset.full;
  lbImg.alt = s.querySelector('img').alt;
  lbCap.textContent = `${s.dataset.cap ? s.dataset.cap + ' · ' : ''}${cur + 1} / ${shots.length}`;
}
function openLb(btn) {
  shots = [...app.querySelectorAll('.shot')];
  lastFocus = btn;
  show(shots.indexOf(btn));
  lb.hidden = false;
  document.body.style.overflow = 'hidden';
  lb.querySelector('.lb-close').focus();
}
function closeLb() { lb.hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus(); }
lb.querySelector('.lb-close').addEventListener('click', closeLb);
lb.querySelector('.lb-prev').addEventListener('click', () => show(cur - 1));
lb.querySelector('.lb-next').addEventListener('click', () => show(cur + 1));
lb.addEventListener('click', (e) => { if (e.target === lb || e.target.tagName === 'FIGURE') closeLb(); });
document.addEventListener('keydown', (e) => {
  if (lb.hidden) return;
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowLeft') show(cur - 1);
  if (e.key === 'ArrowRight') show(cur + 1);
});
let tx = null;
lb.addEventListener('touchstart', (e) => (tx = e.touches[0].clientX), { passive: true });
lb.addEventListener('touchend', (e) => {
  if (tx == null) return;
  const dx = e.changedTouches[0].clientX - tx;
  if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
  tx = null;
});
app.addEventListener('click', (e) => { const s = e.target.closest('.shot'); if (s) openLb(s); });

/* ---------- reveal on scroll ---------- */
const revealer = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); } });
}, { rootMargin: '0px 0px -8% 0px' });

/* ---------- parallax ----------
   data-px="0.1"    moves the element at a different speed while you scroll
   data-mouse="20"  nudges it toward the mouse (computers only)
   data-px-img      slides an image inside its rounded frame as it scrolls past
   Everything is off for people who ask their device for reduced motion. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
let pxItems = [], pxFrame = 0;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
const pxSeen = new Set();
const pxWatch = new IntersectionObserver((entries) => {
  entries.forEach((e) => (e.isIntersecting ? pxSeen.add(e.target) : pxSeen.delete(e.target)));
  pxQueue();
}, { rootMargin: '120px 0px' });
function pxQueue() { if (!pxFrame && !calm) pxFrame = requestAnimationFrame(pxTick); }
function pxTick() {
  pxFrame = 0;
  const vh = window.innerHeight;
  mouse.x += (mouse.tx - mouse.x) * 0.08;
  mouse.y += (mouse.ty - mouse.y) * 0.08;
  for (const it of pxItems) {
    if (!pxSeen.has(it.el)) continue;
    const r = it.box.getBoundingClientRect();
    // -1 when the element's centre is a screen below the middle, +1 a screen above
    const t = Math.max(-1.5, Math.min(1.5, (vh / 2 - (r.top + r.height / 2)) / vh));
    const ti = Math.max(-1, Math.min(1, t));
    if (it.img) {
      it.el.style.setProperty('--px-y', `${(ti * r.height * 0.065).toFixed(1)}px`);
    } else {
      const y = t * vh * it.speed + mouse.y * it.mouse; // bigger speed = lags behind more, so it feels further away
      const x = mouse.x * it.mouse;
      it.el.style.setProperty('--px-y', `${y.toFixed(1)}px`);
      it.el.style.setProperty('--px-x', `${x.toFixed(1)}px`);
    }
  }
  if (Math.abs(mouse.tx - mouse.x) > 0.001 || Math.abs(mouse.ty - mouse.y) > 0.001) pxQueue();
}
function setupParallax() {
  pxWatch.disconnect();
  pxSeen.clear();
  if (calm) { pxItems = []; return; }
  pxItems = [...app.querySelectorAll('[data-px], [data-mouse], [data-px-img]')].map((el) => ({
    el,
    img: el.hasAttribute('data-px-img'),
    box: el.hasAttribute('data-px-img') ? el.parentElement : (el.closest('.hero-panel') || el),
    speed: parseFloat(el.dataset.px) || 0,
    mouse: finePointer ? (parseFloat(el.dataset.mouse) || 0) : 0,
  }));
  pxItems.forEach((it) => pxWatch.observe(it.el));
  pxQueue();
}
window.addEventListener('scroll', pxQueue, { passive: true });
window.addEventListener('resize', pxQueue, { passive: true });
if (finePointer && !calm) {
  window.addEventListener('pointermove', (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    pxQueue();
  }, { passive: true });
}

/* ---------- a bit of life ----------
   Cards tilt toward the mouse, and a thin line at the top shows how far down the page you are. */
function setupTilt() {
  if (calm || !finePointer) return;
  app.querySelectorAll('.card .frame, .game-img').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.classList.add('tilting');
      el.style.setProperty('--ry', `${((x - 0.5) * 8).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${((0.5 - y) * 8).toFixed(2)}deg`);
    });
    el.addEventListener('pointerleave', () => { el.classList.remove('tilting'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}
const bar = document.querySelector('.progress');
let barFrame = 0;
function barTick() {
  barFrame = 0;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0})`;
}
window.addEventListener('scroll', () => { if (!barFrame) barFrame = requestAnimationFrame(barTick); }, { passive: true });

/* ---------- hero model follows the scroll ----------
   As you scroll past the home hero, the model turns and moves closer. */
let heroViewer = null, heroFrame = 0;
function heroTick() {
  heroFrame = 0;
  if (!heroViewer || !heroViewer.setScroll) return;
  const panel = app.querySelector('.hero-panel');
  if (!panel) return;
  const r = panel.getBoundingClientRect();
  heroViewer.setScroll(Math.max(0, Math.min(1, -r.top / (r.height * 0.85))));
}
window.addEventListener('scroll', () => { if (heroViewer && !heroFrame) heroFrame = requestAnimationFrame(heroTick); }, { passive: true });

/* ---------- router ---------- */
function route() {
  heroViewer = null;
  viewers.forEach((v) => v.dispose());
  viewers = [];
  if (!lb.hidden) closeLb();
  const id = decodeURIComponent(location.hash.slice(1));
  let page = 'home', html;
  if (id === 'work' || id === 'games') { page = 'work'; html = workPage(); } // #games is the old Game work page
  else if (id === 'about' || id === 'contact') { page = 'about'; html = aboutPage(); }
  else if (id === 'sketchbook' && drawings.length) { page = 'sketchbook'; html = sketchPage(); }
  else if (byId[id]) { page = 'project'; html = projectPage(byId[id]); }
  else html = home();
  app.innerHTML = html;

  const p = byId[id];
  document.title = p ? `${p.title} · ${site.name}` : page === 'work' ? `3D work · ${site.name}` : page === 'about' ? `About · ${site.name}` : page === 'sketchbook' ? `Sketchbook · ${site.name}` : `${site.name} · 3D Artist`;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const on = a.dataset.nav === (page === 'project' ? 'work' : page);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });

  app.querySelectorAll('.reveal').forEach((el) => revealer.observe(el));
  setupParallax();
  setupTilt();
  barTick();
  app.querySelectorAll('.viewer[data-hero]').forEach((el) => mountViewer(el, { hero: true }));
  const stage = app.querySelector('#stage');
  if (stage) { mountViewer(stage.querySelector('.viewer'), { stage, project: p }); wireFullscreen(stage); }

  if (id === 'contact') requestAnimationFrame(() => document.getElementById('contact')?.scrollIntoView());
  else window.scrollTo({ top: 0, behavior: 'instant' });
}
/* ---------- page transitions ----------
   Pick the style with site.transition in js/projects.js:
   "fade", "pixel", "glitch", "warp", "level" or "shutter". */
const FX = ['fade', 'pixel', 'glitch', 'warp', 'level', 'shutter'];
const FX_NAMES = { fade: 'Fade', pixel: 'Pixel', glitch: 'Glitch', warp: 'Warp', level: 'Level load', shutter: 'Shutter' };
root.dataset.fx = FX.includes(site.transition) ? site.transition : 'fade';
const veil = document.createElement('div');
veil.className = 'veil';
veil.setAttribute('aria-hidden', 'true');
veil.innerHTML = `<div class="px-grid">${Array.from({ length: 160 }, () => `<i style="--d:${(Math.random() * 0.32).toFixed(3)}s"></i>`).join('')}</div>`
  + '<div class="bars"><i></i><i></i><i></i><i></i><i></i></div>'
  + '<div class="streaks"></div>'
  + '<canvas class="sk-canvas"></canvas>'
  + '<div class="loader"><span class="lv-tag"></span><strong class="lv-name"></strong><span class="lv-bar"><b></b></span><span class="lv-tip"></span></div>';
document.body.appendChild(veil);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TIMING = { pixel: [520, 560], glitch: [360, 420], warp: [430, 560], level: [950, 520], shutter: [520, 560] };
const TIPS = ['Drag the model to turn it.', 'Try the View row to see each texture map.', 'Wireframe shows the topology.', 'Every piece here opens in 3D.'];
function pageName(id) {
  if (byId[id]) return byId[id].title;
  return { work: '3D work', games: '3D work', about: 'About', contact: 'About', sketchbook: 'Sketchbook' }[id] || 'Home';
}
let moving = false, routedHash = location.hash;
async function go() {
  const fx = root.dataset.fx;
  // Two pages have their own entrance after the transition: the Sketchbook is drawn in pencil,
  // and the Work page is built in a quick Blender-style viewport.
  const to = decodeURIComponent(location.hash.slice(1));
  const special = calm ? '' : to === 'sketchbook' && drawings.length ? 'pencil' : (to === 'work' || to === 'games') && work.length ? 'build' : '';
  if (!special && (calm || !TIMING[fx])) {
    routedHash = location.hash;
    if (!calm && document.startViewTransition) return document.startViewTransition(route);
    route();
    if (!calm) { app.classList.remove('fade-in'); void app.offsetWidth; app.classList.add('fade-in'); }
    return;
  }
  if (moving) return; // the hash is read again when this move ends
  moving = true;
  app.classList.remove('fade-in');
  if (special) {
    await specialIn(special, fx);
    moving = false;
    if (location.hash !== routedHash) go();
    return;
  }
  const [tin, tout] = TIMING[fx];
  const id = decodeURIComponent(location.hash.slice(1));
  if (fx === 'level') {
    const n = (Object.keys(byId).indexOf(id) + 2);
    veil.querySelector('.lv-tag').textContent = `Loading level ${String(n > 1 ? n : 1).padStart(2, '0')}`;
    veil.querySelector('.lv-name').textContent = pageName(id);
    veil.querySelector('.lv-tip').textContent = `Tip: ${TIPS[Math.floor(Math.random() * TIPS.length)]}`;
  }
  veil.className = `veil ${fx} in`;
  app.classList.add(`leave-${fx}`);
  await wait(tin);
  app.classList.remove(`leave-${fx}`);
  routedHash = location.hash;
  route();
  app.classList.add(`enter-${fx}`);
  veil.className = `veil ${fx} out`;
  await wait(tout);
  app.classList.remove(`enter-${fx}`);
  veil.className = 'veil';
  moving = false;
  if (location.hash !== routedHash) go();
}
// Sketchbook and Work entrances. A sheet below the menu shows the new page being made
// (pencil: js/draw.js, build: js/build.js), then fades away to show the real page in the same place.
// With the Shutter transition, the shutter closes over the old page, the first frame is made ready
// behind it, and the shutter opens straight onto the moving drawing. The menu stays put throughout.
const entrance = (kind) => import(kind === 'pencil' ? './draw.js' : './build.js');
async function specialIn(kind, fx) {
  const head = document.querySelector('.top');
  veil.style.top = `${head ? Math.max(0, head.getBoundingClientRect().bottom) : 0}px`;
  const shutter = fx === 'shutter';
  const modP = entrance(kind); // loads while the shutter closes
  if (shutter) {
    veil.className = 'veil shutter in';
    app.classList.add('leave-shutter');
    await wait(TIMING.shutter[0]);
    app.classList.remove('leave-shutter');
    veil.className = `veil ${kind} shutter shut`; // bars stay closed; the sheet is ready to draw on beneath them
  } else {
    veil.className = `veil ${kind} in`;
    await wait(280);
  }
  routedHash = location.hash;
  route();
  // show the new page in its finished state at once, so the drawing matches it exactly
  root.classList.add('instant');
  app.querySelectorAll('.reveal').forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); });
  let skip = false;
  const onSkip = () => { skip = true; };
  veil.addEventListener('click', onSkip);
  try {
    const job = await (await modP).prepare(veil, { wait: shutter ? 350 : undefined });
    // let the browser paint the new page once behind the closed shutter, so that work doesn't land on the first frames
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (shutter) veil.className = `veil ${kind} shutter open`; // opens onto the first frame, already moving
    await job.play(() => skip);
  } catch (e) { console.warn(kind, e); }
  veil.removeEventListener('click', onSkip);
  veil.className = `veil ${kind} out`;
  await wait(kind === 'pencil' ? 520 : 420);
  veil.className = 'veil';
  veil.style.top = '';
  root.classList.remove('instant');
}
window.addEventListener('hashchange', go);

if (site.transitionPicker) {
  // Only for trying styles side by side. Leave transitionPicker out on the live site.
  const pick = document.createElement('div');
  pick.className = 'grain-pick fx-pick';
  pick.setAttribute('role', 'group');
  pick.setAttribute('aria-label', 'Page transition style');
  pick.innerHTML = '<span>Transition</span>' + FX.map((f) => `<button type="button" data-f="${f}">${FX_NAMES[f]}</button>`).join('');
  const mark = () => pick.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === root.dataset.fx)));
  pick.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { root.dataset.fx = b.dataset.f; mark(); } });
  mark();
  document.body.appendChild(pick);
}

/* ---------- opening intro ----------
   Plays once per visit on the home page (index.html decides when). It looks like a 3D
   modelling viewport: a cube is added, extruded, scaled and has a portal cut into it, with
   the shortcut keys showing, then the camera flies through the portal, the shutter opens
   onto the site and the main model drops in. */
function heroHit(delay = 380) {
  if (calm) return;
  setTimeout(() => {
    const stage = app.querySelector('.hero-stage'), panel = app.querySelector('.hero-panel');
    if (!stage || !panel) return;
    ['shock', 'shock s2'].forEach((c) => {
      const d = document.createElement('div');
      d.className = c;
      d.setAttribute('aria-hidden', 'true');
      stage.appendChild(d);
      setTimeout(() => d.remove(), 1400);
    });
    panel.classList.remove('hit'); void panel.offsetWidth; panel.classList.add('hit');
    setTimeout(() => panel.classList.remove('hit'), 500);
  }, delay);
}
let introRunning = false;
async function playIntro() {
  const box = document.getElementById('intro');
  if (!box || introRunning) return;
  introRunning = true;
  root.classList.add('intro-on');
  root.classList.remove('intro-done');
  box.className = 'intro go';
  box.innerHTML = '';
  let skipped = false;
  const skip = () => { skipped = true; };
  box.addEventListener('click', skip);
  window.addEventListener('keydown', skip);
  // The intro is a little 3D modelling scene (js/intro.js) that blocks out this page.
  // If it can't load or the device has no WebGL, the site just opens.
  // The site is shown under the blocks the moment the scene "renders" (poofed),
  // or after the shutter if the intro was skipped or couldn't run.
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    root.classList.remove('intro-on');
    root.classList.add('intro-done');
    if (heroViewer && heroViewer.slam) { const hv = heroViewer; hv.ready.then(() => { if (hv === heroViewer) { hv.slam(); heroHit(); } }); }
  };
  try {
    const mod = await Promise.race([import('./intro.js'), wait(4000).then(() => null)]);
    if (mod && !skipped) await mod.playModelIntro(box, () => skipped, show);
  } catch (e) { /* no WebGL: carry on to the site */ }
  box.removeEventListener('click', skip);
  window.removeEventListener('keydown', skip);
  if (shown) {
    box.innerHTML = '';
    box.className = 'intro';
  } else {
    box.classList.add('out');
    await wait(260);
    veil.className = 'veil shutter in';
    await wait(520);
    box.innerHTML = '';
    box.className = 'intro';
    veil.className = 'veil shutter out';
    show();
    await wait(560);
    veil.className = 'veil';
  }
  try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
  introRunning = false;
}
if (site.introReplay) {
  // Only on the preview: replays the opening intro. Leave introReplay out on the live site.
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'intro-replay';
  b.textContent = 'Replay intro';
  b.addEventListener('click', () => { if (calm) return; window.scrollTo({ top: 0, behavior: 'instant' }); playIntro(); });
  document.body.appendChild(b);
}
route();
if (root.classList.contains('intro-on')) playIntro();
// Once the site is idle, quietly fetch what the two entrances need (their code, the sketchbook pictures
// and the work covers), so the shutter barely has to wait before opening onto them.
if (!calm && typeof Image === 'function') {
  const preload = () => {
    const pic = (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; };
    if (drawings.length) { entrance('pencil').catch(() => {}); drawings.forEach((d) => pic(path({ folder: 'sketchbook/' }, d.file))); }
    if (work.length) { entrance('build').catch(() => {}); work.slice(0, 8).forEach((p) => pic(path(p, p.cover))); }
  };
  setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(preload, { timeout: 4000 }) : preload()), 2500);
}
