// Sketchbook entrance: the page is drawn in pencil before it appears.
// Rough outlines are sketched around the title and each drawing, the title is lettered,
// the pictures are quickly shaded, then the real page fades in where the lines were.
// The lines are measured from the real page, so they match it on any screen.
// Loaded only when someone opens the Sketchbook.

const INK = 'rgba(232, 229, 220, 0.9)';
const SOFT = 'rgba(232, 229, 220, 0.38)';
const PURPLE = 'rgba(155, 92, 255, 0.9)';

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const rnd = (a, b) => a + Math.random() * (b - a);

// a hand-drawn line: it wobbles a little and runs past its ends, like a quick pencil stroke
function line(x1, y1, x2, y2, wob = 1.4, overMax = 12) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const over = Math.min(overMax, len * 0.06);
  const a = over ? rnd(0, over) : 0, b = over ? rnd(0, over) : 0;
  const sx = x1 - ux * a, sy = y1 - uy * a, L = len + a + b;
  const n = Math.max(2, Math.round(L / 10)), ph1 = rnd(0, 6.28), ph2 = rnd(0, 6.28), f1 = rnd(1, 2.2), f2 = rnd(3, 5);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, d = (Math.sin(k * f1 * Math.PI + ph1) * 0.7 + Math.sin(k * f2 * Math.PI + ph2) * 0.3) * wob;
    pts.push([sx + ux * L * k - uy * d, sy + uy * L * k + ux * d]);
  }
  return pts;
}
// a card's outline: one closed stroke around a rounded rectangle, with only a slight wobble,
// so the corners meet cleanly and nothing runs into the next card
function card(b, r) {
  const { l, t, w, h } = b, R = Math.max(0, Math.min(r, w / 2, h / 2)), pts = [];
  const ph = rnd(0, 6.28), f = rnd(2, 3.5);
  const corners = [[l + w - R, t + R, -Math.PI / 2], [l + w - R, t + h - R, 0], [l + R, t + h - R, Math.PI / 2], [l + R, t + R, Math.PI]];
  const edges = [[l + R, t, l + w - R, t], [l + w, t + R, l + w, t + h - R], [l + w - R, t + h, l + R, t + h], [l, t + h - R, l, t + R]];
  for (let e = 0; e < 4; e++) {
    const [x1, y1, x2, y2] = edges[e], len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(len / 12));
    for (let i = 0; i < n; i++) pts.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]);
    const [cx, cy, a0] = corners[e], m = Math.max(2, Math.round(R / 2));
    for (let i = 0; i < m; i++) { const a = a0 + (Math.PI / 2) * i / m; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
  }
  pts.push([...pts[0]]);
  // a gentle wobble across the edge, the same at the start and the end so the loop closes
  return pts.map(([x, y], i) => {
    const k = i / (pts.length - 1), d = Math.sin(k * f * 2 * Math.PI + ph) * 0.6 * Math.sin(k * Math.PI);
    const cxm = l + w / 2, cym = t + h / 2, ox = x - cxm, oy = y - cym, L = Math.hypot(ox, oy) || 1;
    return [x + ox / L * d, y + oy / L * d];
  });
}
// a scribbled line of "handwriting" standing in for a line of text
function scribble(x, y, w, h) {
  const pts = [], n = Math.max(4, Math.round(w / 7)), amp = Math.max(1.5, h * 0.32);
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    pts.push([x + w * k, y + h / 2 + Math.sin(k * n * 1.9) * amp * rnd(0.55, 1) + rnd(-0.6, 0.6)]);
  }
  return pts;
}

function measure(top) {
  const out = { boxes: [], lines: [], title: null, label: null };
  const W = innerWidth, H = innerHeight;
  const vis = (r) => r.bottom > top && r.top < H && r.right > 0 && r.left < W && r.width > 2 && r.height > 2;
  const rel = (r) => ({ l: r.left, t: r.top - top, w: r.width, h: r.height });
  const app = document.getElementById('app');
  const textRows = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rows = [];
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.height < 2) continue;
      const row = rows.find((x) => Math.abs(x.cy - (r.top + r.bottom) / 2) < r.height * 0.4);
      if (row) { row.l = Math.min(row.l, r.left); row.r = Math.max(row.r, r.right); }
      else rows.push({ l: r.left, r: r.right, h: r.height, cy: (r.top + r.bottom) / 2 });
    }
    return rows.filter((x) => x.cy > top && x.cy < H).map((x) => ({ l: x.l, t: x.cy - top - x.h * 0.25, w: x.r - x.l, h: x.h * 0.5 }));
  };
  document.documentElement.classList.add('measuring');
  try {
    const label = app.querySelector('.proj-head .label');
    if (label) out.label = textRows(label)[0] || null;
    const h1 = app.querySelector('.proj-head h1');
    if (h1) {
      const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
      let first = null, last = null, node;
      while ((node = walker.nextNode())) { if (node.textContent.trim()) { if (!first) first = node; last = node; } }
      if (first) {
        const range = document.createRange();
        range.setStart(first, 0);
        range.setEnd(last, last.textContent.length);
        const r = range.getBoundingClientRect(), cs = getComputedStyle(h1);
        if (vis(r)) out.title = { ...rel(r), text: h1.getAttribute('aria-label') || h1.textContent.trim(), font: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, spacing: cs.letterSpacing };
      }
    }
    const lede = app.querySelector('.proj-head .lede');
    if (lede) out.lines.push(...textRows(lede));
    app.querySelectorAll('.sketch').forEach((fig) => {
      const shot = fig.querySelector('.shot');
      const r = shot && shot.getBoundingClientRect();
      if (r && vis(r)) out.boxes.push({ ...rel(r), r: parseFloat(getComputedStyle(shot).borderTopLeftRadius) || 0 });
      fig.querySelectorAll('figcaption span, figcaption small').forEach((c) => out.lines.push(...textRows(c)));
    });
  } catch (e) { /* draw what was found */ }
  document.documentElement.classList.remove('measuring');
  return out;
}

// Draws the page onto the veil. Resolves when the drawing is finished or skipped.
// Gets everything ready and paints the first frame, so the veil can open straight onto motion.
export async function prepare(veil, opt = {}) {
  const header = document.querySelector('.top');
  const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
  veil.style.top = `${top}px`;
  const canvas = veil.querySelector('.sk-canvas');
  const W = innerWidth, H = innerHeight - top, dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (document.fonts) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 200))]);
  // The drawing cards only have their size once their pictures load, so wait a moment for the ones on screen.
  const shown = [...document.querySelectorAll('.sketch img')].filter((im) => im.getBoundingClientRect().top < innerHeight);
  await Promise.race([
    Promise.all(shown.map((im) => (im.complete && im.naturalWidth) ? null : new Promise((r) => { im.loading = 'eager'; im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); }))),
    new Promise((r) => setTimeout(r, opt.wait ?? 700)),
  ]);
  const M = measure(top);

  // the strokes, in the order a hand would draw them
  const strokes = [];
  let clock = 60;
  const add = (pts, dur, opt = {}) => { strokes.push({ pts, at: clock, dur, w: opt.w ?? 1.6, c: opt.c ?? INK, clip: opt.clip }); clock += opt.gap ?? dur * 0.85; };

  if (M.label) add(scribble(M.label.l, M.label.t, M.label.w, M.label.h), 140, { w: 1.2, c: SOFT });
  let titleAt = 0, titleDur = 0;
  if (M.title) {
    titleAt = clock; titleDur = 420;
    clock += 300;
    // a quick purple underline under the lettering
    add(line(M.title.l + 2, M.title.t + M.title.h + 6, M.title.l + M.title.w - 2, M.title.t + M.title.h + 5, 0.9, 0), 220, { w: 2.2, c: PURPLE, gap: 120 });
  }
  for (const r of M.lines.slice(0, 6)) add(scribble(r.l, r.t, r.w, r.h), Math.min(220, 60 + r.w * 0.35), { w: 1.1, c: SOFT, gap: 50 });
  clock = Math.max(clock, 520);
  M.boxes.forEach((b, i) => {
    const start = clock;
    const o = { l: b.l + 1.5, t: b.t + 1.5, w: b.w - 3, h: b.h - 3 };
    strokes.push({ pts: card(o, b.r), at: start, dur: 320, w: 1.5, c: INK });
    // shading: even diagonal hatching that stays inside the outline, never touching it
    const pad = 7, inner = { l: o.l + pad, t: o.t + pad, w: o.w - pad * 2, h: o.h - pad * 2, r: Math.max(0, b.r - pad) };
    const step = 12, n = Math.ceil((inner.w + inner.h) / step);
    let k = 0;
    for (let d = step / 2; d < inner.w + inner.h; d += step, k++) {
      const x1 = inner.l + Math.min(d, inner.w), y1 = inner.t + Math.max(0, d - inner.w);
      const x2 = inner.l + Math.max(0, d - inner.h), y2 = inner.t + Math.min(d, inner.h);
      if (Math.hypot(x2 - x1, y2 - y1) < 14) continue; // corner stubs read as dots, so leave them out
      strokes.push({ pts: line(x1, y1, x2, y2, 0.5, 0), at: start + 260 + (k / n) * 260, dur: 70, w: 0.9, c: k % 3 ? SOFT : 'rgba(232,229,220,.55)', clip: inner });
    }
    clock = start + 150;
    if (i === M.boxes.length - 1) clock = start + 580;
  });
  const END = Math.max(clock, 900) + 120;

  // The title's outline is made once, off screen: the letters are filled, spread out by about a pixel,
  // then the filled letters are cut out of the middle. Only the outer edge of each letter is left,
  // so the shapes a font builds its letters from (like the bar and stem of a t) never show as extra lines.
  let titleArt = null;
  if (M.title) {
    const T = M.title;
    titleArt = document.createElement('canvas');
    titleArt.width = canvas.width; titleArt.height = canvas.height;
    const o = titleArt.getContext('2d');
    o.setTransform(dpr, 0, 0, dpr, 0, 0);
    o.font = T.font;
    if ('letterSpacing' in o) o.letterSpacing = T.spacing === 'normal' ? '0px' : T.spacing;
    o.textBaseline = 'alphabetic';
    const asc = o.measureText(T.text).fontBoundingBoxAscent || T.h * 0.8, y = T.t + asc, r = 1.1;
    o.fillStyle = INK;
    for (let a = 0; a < 16; a++) o.fillText(T.text, T.l + Math.cos(a * Math.PI / 8) * r, y + Math.sin(a * Math.PI / 8) * r);
    o.globalCompositeOperation = 'destination-out';
    o.fillStyle = '#000'; // fully opaque, so the cut leaves nothing inside the letters
    o.fillText(T.text, T.l, y);
  }

  const draw = (t) => {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let tip = null;
    for (const s of strokes) {
      const p = seg(t, s.at, s.at + s.dur);
      if (p <= 0) continue;
      const n = (s.pts.length - 1) * p, whole = Math.floor(n);
      if (s.clip) { ctx.save(); ctx.beginPath(); if (ctx.roundRect && s.clip.r) ctx.roundRect(s.clip.l, s.clip.t, s.clip.w, s.clip.h, s.clip.r); else ctx.rect(s.clip.l, s.clip.t, s.clip.w, s.clip.h); ctx.clip(); }
      ctx.strokeStyle = s.c;
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(...s.pts[0]);
      for (let i = 1; i <= whole; i++) ctx.lineTo(...s.pts[i]);
      let end = s.pts[whole];
      if (whole < s.pts.length - 1) {
        const a = s.pts[whole], b = s.pts[whole + 1], f = n - whole;
        end = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        ctx.lineTo(...end);
      }
      ctx.stroke();
      if (s.clip) ctx.restore();
      if (p < 1 && !s.clip) tip = end;
    }
    // the title gets lettered left to right, as a clean outline of the letters
    if (titleArt && t > titleAt) {
      const p = seg(t, titleAt, titleAt + titleDur), T = M.title;
      ctx.save();
      ctx.beginPath();
      ctx.rect(T.l - 10, T.t - 20, (T.w + 20) * p, T.h + 40);
      ctx.clip();
      ctx.drawImage(titleArt, 0, 0, W, H);
      ctx.restore();
      if (p < 1) tip = [T.l + T.w * p, T.t + T.h * 0.55];
    }
    // the pencil itself, at the end of whatever is being drawn
    if (tip) {
      ctx.save();
      ctx.translate(tip[0], tip[1]);
      ctx.rotate(-0.75);
      ctx.fillStyle = '#e8e5dc'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, -4); ctx.lineTo(9, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2a2a2e'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(3.5, -1.6); ctx.lineTo(3.5, 1.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9b5cff'; ctx.fillRect(9, -4, 34, 8);
      ctx.fillStyle = '#c9c9cf'; ctx.fillRect(43, -4, 5, 8);
      ctx.fillStyle = '#e7a1b4'; ctx.fillRect(48, -4, 6, 8);
      ctx.restore();
    }
  };

  draw(0);
  const play = (skipped) => new Promise((resolve) => {
    let t0 = 0;
    const frame = (now) => {
      if (!t0) t0 = now;
      const t = now - t0;
      if (skipped() || t >= END) { draw(1e9); return resolve(); }
      draw(t);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  return { play };
}

// One-shot version: prepare, then play.
export async function drawIn(veil, skipped) {
  const job = await prepare(veil);
  return job.play(skipped);
}
