// Work page entrance: a quick Blender-style viewport blocks the page out before it appears.
// Grey planes are added for the heading and text lines, the project cards are duplicated in,
// then Material Preview turns them into the real pictures and the real page fades in on top.
// Everything is measured from the real page, so the blocks match it on any screen.
// Loaded only when someone opens the Work page. A shorter cousin of the opening intro (js/intro.js).

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const backOut = (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const SOLID = [158, 158, 160];      // Blender's grey solid shading
const SIDE = [92, 92, 96];          // the plane's thickness, seen from a little above
const SELECT = '#ff9a2e';           // the active object's orange outline
const LOOK = { h1: [232, 232, 236], text: [140, 140, 149], label: [110, 110, 118], card: [20, 20, 22] };

function measure(top) {
  const out = [];
  const W = innerWidth, H = innerHeight;
  const app = document.getElementById('app');
  const rows = (el, kind) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const found = [];
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.height < 2) continue;
      const row = found.find((x) => Math.abs(x.cy - (r.top + r.bottom) / 2) < r.height * 0.4);
      if (row) { row.l = Math.min(row.l, r.left); row.r = Math.max(row.r, r.right); }
      else found.push({ l: r.left, r: r.right, h: r.height, cy: (r.top + r.bottom) / 2 });
    }
    // a text line becomes a slab a bit shorter than the line, where the letters sit
    found.filter((x) => x.cy > top && x.cy < H).forEach((x) => {
      const h = x.h * (kind === 'h1' ? 0.62 : 0.5);
      out.push({ kind, l: x.l, t: x.cy - top - h / 2, w: x.r - x.l, h, r: Math.min(4, h / 3) });
    });
  };
  document.documentElement.classList.add('measuring');
  try {
    const label = app.querySelector('.proj-head .label');
    if (label) rows(label, 'label');
    const h1 = app.querySelector('.proj-head h1');
    if (h1) rows(h1, 'h1');
    const lede = app.querySelector('.proj-head .lede');
    if (lede) rows(lede, 'text');
    app.querySelectorAll('.bento .card').forEach((c) => {
      const frame = c.querySelector('.frame') || c;
      const r = frame.getBoundingClientRect();
      if (r.bottom <= top || r.top >= H || r.width < 4 || r.height < 4) return;
      out.push({ kind: 'card', l: r.left, t: r.top - top, w: r.width, h: r.height, r: parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0, img: c.querySelector('img') });
    });
  } catch (e) { /* build what was found */ }
  document.documentElement.classList.remove('measuring');
  return out.filter((b) => b.l < W && b.l + b.w > 0);
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  else ctx.rect(x, y, w, h);
}

// draws a picture into a box the way CSS object-fit: cover does
function cover(ctx, img, b) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  if (!iw || !ih) return;
  const s = Math.max(b.w / iw, b.h / ih) * 1.05, w = iw * s, h = ih * s;
  ctx.drawImage(img, b.l + (b.w - w) / 2, b.t + (b.h - h) / 2, w, h);
}

// Builds the page in the viewport on the veil. Resolves when it's done or skipped.
// Gets everything ready and paints the first frame, so the veil can open straight onto motion.
export async function prepare(veil, opt = {}) {
  const header = document.querySelector('.top');
  const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
  const canvas = veil.querySelector('.sk-canvas');
  const W = innerWidth, H = innerHeight - top, dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // the cards' pictures are used for Material Preview, so give the ones on screen a moment to load
  const pics = [...document.querySelectorAll('#app .bento .card img')].filter((im) => im.getBoundingClientRect().top < innerHeight);
  await Promise.race([
    // decode() unpacks the pictures off the main thread, so drawing them later costs nothing
    Promise.all(pics.map((im) => { im.loading = 'eager'; return im.decode ? im.decode().catch(() => {}) : null; })),
    new Promise((r) => setTimeout(r, opt.wait ?? 500)),
  ]);
  const B = measure(top);
  const phone = W < 600;

  // timing: text planes are added quickly, cards a little slower, then Material Preview
  let at = 70; // starts almost at once, so the shutter opens onto planes already appearing
  B.forEach((b) => { b.at = at; at += b.kind === 'card' ? 85 : 45; });
  const lastAdd = at;
  const MAT = lastAdd + 140, MAT_END = MAT + 300, END = MAT_END + 140;
  const keys = [
    [0, 'Shift A', 'Add Plane'],
    [B.find((b) => b.kind === 'card')?.at ?? 9e9, 'Shift D', 'Duplicate'],
    [MAT - 60, 'Z', 'Material Preview'],
  ];

  // Everything that doesn't change from frame to frame is drawn once here, behind the closed shutter:
  // the grid, and each card's cover already cropped, tinted and rounded at its final size.
  // Drawing big pictures through a filter on every frame is what made this entrance stutter.
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr)); const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return [c, g]; };
  const [gridC, gctx] = layer(W, H);
  const gridArt = (ctx) => {
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(0, 0, W, H);
    const cx = Math.round(W * 0.5) + 0.5, cy = Math.round(H * 0.55) + 0.5;
    ctx.lineWidth = 1;
    for (const [step, a] of [[24, 0.045], [120, 0.09]]) {
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath();
      for (let x = cx % step; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = cy % step; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220,70,80,.55)'; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
    ctx.strokeStyle = 'rgba(130,190,60,.55)'; ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
  };
  gridArt(gctx);
  const grid = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(gridC, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  for (const b of B) {
    if (b.kind !== 'card' || !b.img || !b.img.naturalWidth) continue;
    const [c, g] = layer(b.w, b.h);
    rounded(g, 0, 0, b.w, b.h, b.r);
    g.clip();
    if ('filter' in g) g.filter = 'brightness(.8) saturate(.9)';
    cover(g, b.img, { l: 0, t: 0, w: b.w, h: b.h });
    b.art = c;
  }

  const hud = (t) => {
    ctx.textBaseline = 'top';
    ctx.font = `500 ${phone ? 11 : 12.5}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    // a dark plate behind the viewport text, so it reads as a layer above the blocks
    const tw = Math.max(ctx.measureText('Top Orthographic').width, ctx.measureText('(1) Scene | Work').width);
    ctx.fillStyle = 'rgba(30,30,32,.82)'; rounded(ctx, 8, 7, tw + 13, 41, 5); ctx.fill();
    ctx.fillStyle = 'rgba(235,235,235,.85)';
    ctx.fillText('Top Orthographic', 14, 12);
    ctx.fillStyle = 'rgba(235,235,235,.55)';
    ctx.fillText('(1) Scene | Work', 14, 30);
    // the little axis gizmo in the corner
    const gx = W - 34, gy = 36;
    ctx.fillStyle = 'rgba(30,30,32,.6)'; ctx.beginPath(); ctx.arc(gx + 6, gy - 6, 24, 0, Math.PI * 2); ctx.fill();
    [['X', '#e4515c', 18, 0], ['Y', '#82be3c', 0, -18], ['Z', '#4f8be8', 0, 0]].forEach(([n, c, dx, dy]) => {
      if (n !== 'Z') { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + dx, gy + dy); ctx.stroke(); }
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(gx + dx, gy + dy, n === 'Z' ? 5 : 7, 0, Math.PI * 2); ctx.fill();
      if (n !== 'Z') { ctx.fillStyle = '#111'; ctx.font = '700 9px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, gx + dx, gy + dy + 0.5); ctx.textAlign = 'left'; ctx.textBaseline = 'top'; }
    });
    // the shortcut being pressed, bottom left
    const k = keys.filter((x) => t >= x[0]).pop();
    if (k) {
      ctx.font = `600 ${phone ? 11 : 12}px system-ui, sans-serif`;
      const kw = ctx.measureText(k[1]).width + 14, y = H - 38;
      ctx.fillStyle = 'rgba(70,70,74,.95)'; rounded(ctx, 14, y, kw, 22, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#eee'; ctx.textBaseline = 'middle'; ctx.fillText(k[1], 21, y + 11.5);
      ctx.fillStyle = 'rgba(235,235,235,.7)'; ctx.font = `500 ${phone ? 11 : 12.5}px system-ui, sans-serif`; ctx.fillText(k[2], 14 + kw + 10, y + 11.5);
      ctx.textBaseline = 'top';
    }
  };

  const draw = (t) => {
    grid();
    const mat = seg(t, MAT, MAT_END);
    const active = B.filter((b) => t >= b.at).pop();
    for (const b of B) {
      if (t < b.at) continue;
      const p = seg(t, b.at, b.at + (b.kind === 'card' ? 170 : 120));
      const s = Math.max(0.001, backOut(p));
      const cx = b.l + b.w / 2, cy = b.t + b.h / 2, w = b.w * s, h = b.h * s, x = cx - w / 2, y = cy - h / 2;
      const thick = (b.kind === 'card' ? 5 : 2) * (1 - mat);
      // the plane's thickness, a darker copy just below it
      if (thick > 0.2) { ctx.fillStyle = rgb(SIDE); rounded(ctx, x, y + thick, w, h, b.r); ctx.fill(); }
      const look = LOOK[b.kind] || LOOK.text;
      ctx.fillStyle = rgb(mix(SOLID, look, mat));
      rounded(ctx, x, y, w, h, b.r);
      ctx.fill();
      if (b.art && mat > 0) {
        ctx.globalAlpha = mat;
        ctx.drawImage(b.art, x, y, w, h);
        ctx.globalAlpha = 1;
      }
      // outlines: orange on the one just added, a thin dark edge on the rest, gone in Material Preview
      if (mat < 1) {
        rounded(ctx, x + 0.5, y + 0.5, w - 1, h - 1, b.r);
        ctx.lineWidth = b === active ? 2 : 1;
        ctx.strokeStyle = b === active ? SELECT : 'rgba(20,20,20,.55)';
        ctx.globalAlpha = 1 - mat;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    hud(t);
    // the viewport lifts from the shutter's dark to Blender grey as the shutter opens, instead of a hard jump
    const lift = 1 - seg(t, 0, 340);
    if (lift > 0) { ctx.fillStyle = `rgba(13,13,16,${(0.6 * lift * lift).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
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
export async function buildIn(veil, skipped) {
  const job = await prepare(veil);
  return job.play(skipped);
}
