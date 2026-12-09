/* Customer intelligence — the owner's section engine from customer-intelligence.html,
 * kept verbatim apart from: wrapped as a module function (gsap and the five sample
 * photos are passed in instead of read from globals / data: URIs), the lab page's
 * Replay button, spacers, URL review switches and window.__ci/__T debug globals
 * removed, and the start trigger's threshold 1 → 0.99 (see watchStart).
 * Owner changes (2026-12-08): the copy ("Proovd comes with customer intelligence" /
 * "because a lot happens during your campaign"), bigger type, the charts set on an
 * oval ring around the words (smaller on phones), no "Sample data" pill, the stage
 * kept inside the screen under the navbar, and a scroll-driven mode: with
 * { scrub: true } the timeline never plays by itself — the returned seek(progress)
 * moves it (components/customer-intelligence drives it from the page's scroll).
 * Builds the whole scene inside #ci-frame (DOM + one canvas). Reduced motion jumps
 * to the end state. Excluded from Biome: vendored, not house style.
 */
export function mountCustomerIntelligence({ gsap, photos, scrub = false, onPlay, onPause, onDone }) {
/* The site's hooks (owner: "the user can't scroll past while the animation is playing"): told when the story starts
   or resumes, pauses, and finishes, so the page can hold its scroll for exactly that long. */
const hooks = { play: onPlay || (() => {}), pause: onPause || (() => {}), done: onDone || (() => {}) };
/* (the lab script's 'use strict' is implied: this is a module) */
/* ── Content: the app's own words and sample people (labelled "Sample data") ───────────────── */
const PHOTOS = photos; /* public/ci/photo-1..5.webp (were data: URIs in the lab page) */
const NP = PHOTOS.length;
const C = { page: '#fcfcfc', /* owner: page #FCFCFC (was #fafafa) */ ink: '#012d10', deep: '#001407', mint: '#41ed98', mint2: '#42ed98', blue: '#0088ff', q: '#111111', grey: '#8c8c8c' };
const GROUPS = [
  { id: 'backed', count: '1,284', word: 'backed', colour: C.mint, weight: 1284 },
  { id: 'suggestions', count: '1,284', word: 'suggestions', colour: C.blue, weight: 1284 },
  { id: 'questions', count: '318', word: 'questions', colour: C.q, weight: 318 },
];
/* The five lines asked for, in order; then the ramp: the same five kinds, from the app's other sample backers. */
const FIVE = ['You just got a new subscriber', '<b>Jessica</b> has a suggestion', '<b>Tyler</b> backed Clipzy', '<b>Madison</b> wants to beta test in the community', '<b>Daniel</b> has a question'];
const FLOOD = ['<b>Ashley</b> backed Clipzy', '<b>Michael</b> has a question', 'You just got a new subscriber', '<b>Sofia</b> has a suggestion', '<b>Ethan</b> backed Clipzy', '<b>Sam</b> wants to beta test in the community', '<b>Jessica</b> has a question', 'You just got a new subscriber', '<b>Tyler</b> has a suggestion', '<b>Madison</b> backed Clipzy', '<b>Daniel</b> backed Clipzy', '<b>Ashley</b> has a suggestion', 'You just got a new subscriber', '<b>Michael</b> backed Clipzy'];

/* ── When everything happens (seconds) ───────────────────────────────────────────────────── */
const T = {
  /* Act one, one line: the first card has the stage to itself; four more follow, each a little faster. */
  five: [0.1, 0.9, 1.25, 1.55, 1.8],
  emit: [0.35, 0.18, 0.15, 0.12, 0.1],
  /* The ramp, capped at a speed the eye still reads as cards. */
  ramp: { start: 2.0, rate: 14, count: 8 },
  throwUntil: 2.2,
  /* The strand bends into the wave and fills out; the strand below grows out of the card; the rest bud outward. */
  waveStart: 1.5, waveFull: 2.0, extend: 0.45,
  budBottom: 1.7, budUp: 1.82, budStep: 0.1, budSpread: 0.25, budDur: 0.4,
  vRamp: [1.5, 2.0], boostRamp: [1.95, 2.3], decel: [2.55, 2.9], drift: 0.15,
  /* The turn: the stack leaves, the strands brake hard and dim, the headline rises into the calm. */
  stackOut: 2.55, dim: [2.55, 2.8, 3.25, 3.45], dimTo: 0.42,
  copy1: 2.77, copy2: 3.05,
  /* Faces pop into dots where they are; then each chart's dots fly in as one group, chart after chart. */
  dots: 3.2, dotsSpread: 0.25, dotsDur: 0.2,
  fly: 3.4, chartStep: 0.07, cohort: 0.15, hold: 0.06, morph: 0.22, tail: 0.32,
};

/* ── Three layouts, each a stage in its own design units: desktop 1920 × 1080, tablet 600 × 980, phone 390 × 727.
      The middle holds one thing at a time: the notification, then the headline. The strands sit above and below it and
      never cross it; the charts end up around it. ── */
const row = (y, D, pitch, amp, freq, speed, alpha, phase) => ({ y, D, pitch, amp, freq, speed, alpha, phase });
const DESK = {
  name: 'desk', W: 1920, H: 1080, maxW: 1920,
  head: { cy: 552, w: 1320, size1: 78, size2: 38, gap: 16 },
  card: { y: 560, w: 600, h: 84, av: 52, size: 26, small: 17, pad: 18, gap: 16, radius: 26, peek: 12 },
  rows: [row(400, 80, 74, 34, 1.55, 1, 1, 0), row(300, 56, 52, 22, 1.9, 0.74, 0.86, 1.3), row(218, 40, 37, 15, 2.3, 0.56, 0.7, 0.7), row(152, 28, 26, 10, 2.8, 0.4, 0.52, 2.1),
    row(706, 56, 52, 22, 1.9, 0.74, 0.86, 2.6), row(792, 44, 40, 17, 2.1, 0.62, 0.74, 3.4), row(866, 34, 31, 12, 2.5, 0.48, 0.6, 4.4), row(930, 26, 24, 9, 2.9, 0.36, 0.48, 5.1)],
  V: 300, boost: 1.6, omega: 1.5, mask: 6.8, pilePitch: 61, nPile: 25,
  /* An oval ring around the words: chart centres on an ellipse (rx 700, ry 380) about the middle, every 45°. */
  charts: { sentiment: [776, 98, 0.5], reasons: [1385, 216, 0.62], tools: [1549, 460, 0.62], questions: [1385, 704, 0.62], breakdown: [849, 840, 0.62], notes: [313, 704, 0.62], backers: [149, 460, 0.62], buying: [313, 216, 0.62] },
  iw: 360, ih: 296, sentimentMode: 'cols', sentimentIw: 736,
  ring: ['sentiment', 'reasons', 'tools', 'questions', 'breakdown', 'notes', 'backers', 'buying'],
  orbit: { rx: 700, ry: 380 },
};
const TABLET = {
  name: 'tablet', W: 600, H: 980, maxW: 720,
  head: { cy: 490, w: 520, size1: 46, size2: 24, gap: 12 },
  card: { y: 490, w: 440, h: 70, av: 44, size: 21, small: 14, pad: 14, gap: 12, radius: 22, peek: 10 },
  rows: [row(370, 56, 52, 16, 1.3, 1, 1, 0), row(300, 40, 37, 11, 1.6, 0.74, 0.86, 1.3), row(244, 30, 28, 8, 1.9, 0.56, 0.7, 0.7), row(198, 22, 20, 6, 2.2, 0.42, 0.56, 2.1), row(160, 16, 15, 4, 2.5, 0.32, 0.44, 3),
    row(612, 40, 37, 11, 1.6, 0.74, 0.86, 2.6), row(676, 32, 30, 9, 1.8, 0.62, 0.74, 3.4), row(730, 24, 22, 7, 2.1, 0.48, 0.6, 4.4), row(776, 18, 17, 5, 2.4, 0.38, 0.5, 5.1), row(814, 13, 12, 4, 2.7, 0.3, 0.42, 5.8)],
  V: 150, boost: 1.6, omega: 1.5, mask: 5, pilePitch: 43, nPile: 11,
  /* Oval ring: four charts on the upper arc, four on the lower (ellipse rx 230, ry 380, at ±30°, ±70°, ±110°, ±150°). */
  charts: { buying: [29, 241, 0.4], sentiment: [149, 74, 0.4], reasons: [307, 74, 0.4], tools: [427, 241, 0.4], questions: [427, 621, 0.4], breakdown: [307, 788, 0.4], notes: [149, 788, 0.4], backers: [29, 621, 0.4] },
  iw: 360, ih: 296, sentimentMode: 'rows', sentimentIw: 360,
  ring: ['buying', 'sentiment', 'reasons', 'tools', 'questions', 'breakdown', 'notes', 'backers'],
  orbit: { rx: 230, ry: 380 },
};
const PHONE = {
  name: 'phone', W: 390, H: 727, maxW: 460,
  head: { cy: 370, w: 362, size1: 34, size2: 19, gap: 10 },
  card: { y: 370, w: 376, h: 88, av: 50, size: 19, small: 15, pad: 14, gap: 12, radius: 26, peek: 10 }, /* owner: bigger on phones — readable (was 330 wide, 15px); then iOS notifications: "Proovd" over a message of up to two lines */
  rows: [row(262, 40, 37, 11, 1.1, 1, 1, 0), row(206, 28, 26, 7, 1.4, 0.74, 0.86, 1.3), row(160, 21, 19, 5, 1.7, 0.56, 0.7, 0.7), row(122, 15, 14, 4, 2, 0.4, 0.52, 2.1), row(92, 11, 10, 3, 2.3, 0.3, 0.4, 3),
    row(466, 28, 26, 7, 1.4, 0.74, 0.86, 2.6), row(514, 22, 20, 6, 1.6, 0.62, 0.74, 3.4), row(556, 16, 15, 4, 1.9, 0.48, 0.6, 4.4), row(592, 12, 11, 3, 2.2, 0.36, 0.48, 5.1), row(622, 9, 8, 2, 2.5, 0.28, 0.38, 5.8)],
  V: 100, boost: 1.6, omega: 1.5, mask: 4.5, pilePitch: 30, nPile: 11,
  /* On an oval ring around the words (ellipse rx 150, ry 300). Owner: smaller (0.34 → 0.25), then "a bit bigger on
     mobile" (→ 0.30, 108 × 89 units): the same centres, the top and bottom pairs eased apart so they never touch. */
  charts: { buying: [3, 151, 0.36], sentiment: [60, 31, 0.36], reasons: [200, 31, 0.36], tools: [257, 151, 0.36], questions: [257, 486, 0.36], breakdown: [200, 617, 0.36], notes: [60, 617, 0.36], backers: [3, 486, 0.36] },
  /* Owner, again: "add some space around this and make the charts bigger" (0.30 → 0.36, ~130 × 107 units) — the
     side pairs sit ~45 units clear of the sentence; then "make them spin around it": see startOrbit(). */
  orbit: { rx: 130, ry: 286 }, /* rx: the charts' sides stay on screen at the oval's widest */
  iw: 360, ih: 296, sentimentMode: 'rows', sentimentIw: 360,
  ring: ['buying', 'sentiment', 'reasons', 'tools', 'questions', 'breakdown', 'notes', 'backers'],
  /* Owner (2026-12-09): on phones the strands arc — the rows above bow up in the middle and those below bow down, an
     open oval that gives the sentence room. [base, per row outward], design units at the middle of the row. */
  arc: [30, 7],
};

/* ── Helpers ─────────────────────────────────────────────────────────────────────────────── */
const el = (tag, cls, css, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (css) for (const k in css) e.style[k] = typeof css[k] === 'number' && !/^(opacity|zIndex|fontWeight)$/.test(k) ? `${css[k]}px` : css[k];
  if (html != null) e.innerHTML = html;
  return e;
};
const mix = (a, b, k) => a + (b - a) * k;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = v => { const x = clamp01(v); return x * x * (3 - 2 * x); };
/* A seeded random, so every play and every check sees the same scene. */
const rng = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
/* Whole numbers in proportion to weights, adding up to n. */
const split = (n, weights) => {
  const sum = weights.reduce((s, w) => s + w, 0);
  if (!(sum > 0)) return weights.map(() => 0);
  const raw = weights.map(w => (n * w) / sum);
  const out = raw.map(Math.floor);
  let left = n - out.reduce((s, v) => s + v, 0);
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out;
};
const E = {
  pop: gsap.parseEase('back.out(2.2)'), bud: gsap.parseEase('power3.out'), throw: gsap.parseEase('power3.out'),
  fly: gsap.parseEase('power2.inOut'), shrink: gsap.parseEase('power2.inOut'), dotIn: gsap.parseEase('power2.in'),
};
/* Text set by its baseline: Satoshi's baseline sits 0.885em under the top of a line-height-1 box. */
function tx(parent, o) {
  const css = { fontSize: o.size, fontWeight: o.weight ?? 500, color: o.colour ?? C.deep };
  if (o.track) css.letterSpacing = o.track;
  if (o.lh) css.lineHeight = `${o.lh}px`;
  css.top = o.top ?? (o.base - 0.885 * o.size);
  if (o.align === 'right') { css.left = o.x - o.w; css.width = o.w; css.textAlign = 'right'; }
  else if (o.align === 'center') { css.left = o.x - o.w / 2; css.width = o.w; css.textAlign = 'center'; }
  else { css.left = o.x; if (o.w) css.width = o.w; }
  const e = el('div', `tx${o.wrap ? ' is-wrap' : ''}`, css);
  if (o.html != null) e.innerHTML = o.html; else e.textContent = o.text;
  parent.appendChild(e);
  return e;
}
/* One number formatter, made (and used once) while the page loads: the first format call is slow, and it used to land
   mid-scene. Counts write only when the number changes. */
const NF = new Intl.NumberFormat('en-US');
NF.format(1284);
function countUp(tl, node, to, at, dur, suffix = '') {
  const o = { v: 0 };
  let shown = 0;
  node.textContent = `0${suffix}`;
  tl.to(o, { v: to, duration: dur, ease: 'power2.out', onUpdate: () => { const v = Math.round(o.v); if (v !== shown) { shown = v; node.textContent = `${NF.format(v)}${suffix}`; } } }, at);
}
/* Counts that all land on the same final beat, however late they start. */
const countTo = (tl, node, to, at, end, suffix = '') => countUp(tl, node, to, at, Math.max(0.25, end - at), suffix);
const minOf = a => a.reduce((m, v) => (v < m ? v : m), Infinity);
const maxOf = a => a.reduce((m, v) => (v > m ? v : m), -Infinity);

/* ── Charts: Backers Feedback screens drawn small. Every chart starts empty. Its dots arrive in the shape of its
      graphics (grid cells, bars, the pill, discs, card outlines), then the graphics appear exactly where the dots are
      and the words follow. Each returns its dot slots in order of importance and what plays when they are all in. ── */
const HEART = 'M29 50.2C26.6 48.4 1.2 33.4 1.2 16.4 1.2 7.6 7.7 1.2 15.9 1.2c5.6 0 10.4 2.3 13.1 6.2 2.7-3.9 7.5-6.2 13.1-6.2 8.2 0 14.7 6.4 14.7 15.2 0 17-25.4 32-27.8 33.8Z';
function title(root, text, weight = 700) { return tx(root, { x: 22, base: 39, size: 19, weight, colour: C.deep, track: '-0.01em', text }); }
const hide = els => gsap.set(els, { opacity: 0, y: 0 }); /* y: 0 makes GSAP read each transform now, not in the middle of the scene */
const shapesIn = (tl, els, t) => tl.fromTo(els, { opacity: 0 }, { opacity: 1, duration: T.morph, ease: 'power1.out', immediateRender: false }, t);
const wordsIn = (tl, els, t, step = 0.035) => tl.fromTo(els, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.36, ease: 'expo.out', stagger: step, immediateRender: false }, t);
/* Dots along a line, close enough to read as the line. */
const line = (x0, y0, x1, y1, size, gap, colour) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap) + 1); return Array.from({ length: n }, (_, i) => ({ x: mix(x0, x1, i / (n - 1)), y: mix(y0, y1, i / (n - 1)), size, colour })); };
/* Dots around a (rounded) rectangle. */
function outline(x, y, w, h, r, size, gap, colour) {
  const L1 = w - 2 * r, L2 = h - 2 * r, A = (Math.PI * r) / 2, P = 2 * L1 + 2 * L2 + 4 * A;
  const n = Math.max(8, Math.round(P / gap));
  const at = s => {
    if (s < L1) return [x + r + s, y]; s -= L1;
    if (s < A) { const a = -Math.PI / 2 + s / r; return [x + w - r + r * Math.cos(a), y + r + r * Math.sin(a)]; } s -= A;
    if (s < L2) return [x + w, y + r + s]; s -= L2;
    if (s < A) { const a = s / r; return [x + w - r + r * Math.cos(a), y + h - r + r * Math.sin(a)]; } s -= A;
    if (s < L1) return [x + w - r - s, y + h]; s -= L1;
    if (s < A) { const a = Math.PI / 2 + s / r; return [x + r + r * Math.cos(a), y + h - r + r * Math.sin(a)]; } s -= A;
    if (s < L2) return [x, y + h - r - s]; s -= L2;
    const a = Math.PI + s / r; return [x + r + r * Math.cos(a), y + r + r * Math.sin(a)];
  };
  return Array.from({ length: n }, (_, i) => { const [px, py] = at((i / n) * P); return { x: px, y: py, size, colour }; });
}
/* Every k-th first, so that a partial set still draws the whole outline. */
const strided = (list, k) => { const out = []; for (let s = 0; s < k; s++) for (let i = s; i < list.length; i += k) out.push(list[i]); return out; };
/* n slots from a list ordered by importance: the first n, or all of them with the extra dots settling onto earlier ones. */
const chart = (order, core, resolve, extra = {}) => ({ capacity: order.length, core: Math.min(core, order.length), slots: n => Array.from({ length: n }, (_, i) => order[i % order.length]), resolve, ...extra });

function miniSentiment(root, iw, mode) {
  const kinds = [
    { shape: 'circle', pct: 44, count: 52, label: 'Nice to have', off: '#ebf0f1', on: '#0088ff', filled: 11, rank: 0 },
    { shape: 'heart', pct: 38, count: 45, label: 'Needs it', off: '#e0f9ec', on: '#41ed98', filled: 10, rank: 1 },
    { shape: 'square', pct: 18, count: 21, label: 'Show support', off: '#f3e4f8', on: '#c855f5', filled: 5, rank: 2 },
  ];
  const G = { circle: { gx: -0.5, gy: 0, px: 75.8, py: 71, w: 58, h: 58 }, heart: { gx: -1, gy: 1.5, px: 66.1, py: 62, w: 58, h: 51 }, square: { gx: -1, gy: 1, px: 56, py: 52.5, w: 43.5, h: 43.5 } };
  const head = title(root, 'Sentiment Overview', 500);
  const shapes = [], filled = [], empty = [], figures = [];
  kinds.forEach((k, c) => {
    let ox, oy, g, figX, figBase, labBase, sizes;
    if (mode === 'cols') {
      const colW = (iw - 44) / 3;
      g = (colW * 0.86) / 520; ox = 22 + c * colW; oy = 66;
      figX = ox; figBase = oy + 271 * g + 58; labBase = figBase + 30; sizes = [46, 40, 34];
    } else {
      g = 62 / 271; ox = 22; oy = 58 + c * 79;
      figX = 22 + 512.8 * g + 26; figBase = oy + 34; labBase = oy + 56; sizes = [33, 29, 26];
    }
    const m = G[k.shape];
    for (let i = 0; i < 25; i++) {
      const col = i % 7, r = Math.floor(i / 7);
      const x = ox + (m.gx + col * m.px) * g, y = oy + (m.gy + r * m.py) * g, w = m.w * g, h = m.h * g;
      const colour = i < k.filled ? k.on : k.off;
      let s;
      if (k.shape === 'heart') {
        s = el('div', '', { left: x, top: y, width: w, height: h });
        s.innerHTML = `<svg viewBox="0 0 58 51" width="${w}" height="${h}" style="position:absolute;left:0;top:0;overflow:visible"><path d="${HEART}" fill="${colour}"/></svg>`;
      } else {
        s = el('div', '', { left: x, top: y, width: w, height: h, borderRadius: k.shape === 'circle' ? '50%' : `${Math.max(1, 4 * g)}px`, background: colour });
      }
      root.appendChild(s);
      shapes.push(s);
      (i < k.filled ? filled : empty).push({ x: x + w / 2, y: y + h / 2, size: Math.max(w, h) * 0.9, colour });
    }
    const size = sizes[k.rank];
    const fig = tx(root, { x: figX, base: figBase, size, weight: 500, colour: C.deep, track: '-0.015em', html: `<span class="flow">0%</span><span class="flow" style="font-size:${(size * 0.3).toFixed(1)}px;font-weight:400;margin-left:${(size * 0.19).toFixed(1)}px">(${k.count})</span>` });
    const lab = tx(root, { x: figX, base: labBase, size: mode === 'cols' ? 16 : 13, weight: 500, colour: C.ink, text: k.label });
    figures.push({ fig, lab, k });
  });
  hide([head, ...shapes, ...figures.flatMap(f => [f.fig, f.lab])]);
  return chart([...filled, ...strided(empty, 4)], filled.length, (tl, t, end) => {
    shapesIn(tl, shapes, t);
    wordsIn(tl, head, t + 0.08);
    figures.forEach(({ fig, lab, k }, c) => { const a = t + 0.12 + c * 0.05; wordsIn(tl, [fig, lab], a, 0.05); countTo(tl, fig.firstChild, k.pct, a, end, '%'); });
  });
}

function miniBuying(root) {
  const head = title(root, 'Who’s Buying');
  const rows = [{ label: 'Software & tech', share: 27 }, { label: 'Students', share: 18 }, { label: 'Freelancers & creatives', share: 16 }, { label: 'Healthcare', share: 12 }];
  const win = el('div', '', { left: 22, top: 58, width: 316, height: 26, borderRadius: '10px 10px 0 0', background: '#0088ff' });
  ['<path d="M3 7h8"/>', '<rect x="3" y="3" width="8" height="8" rx="1"/>', '<path d="M3.5 3.5l7 7M10.5 3.5l-7 7"/>'].forEach((p, i) => {
    const b = el('div', '', { left: 252 + i * 20, top: 6, width: 14, height: 14, border: '1.2px solid #000', borderRadius: '4px', background: '#fff' });
    b.innerHTML = `<svg viewBox="0 0 14 14" width="9" height="9" style="position:absolute;left:1.3px;top:1.3px;fill:none;stroke:#000;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round">${p}</svg>`;
    win.appendChild(b);
  });
  root.appendChild(win);
  const hl = el('div', '', { left: 24, top: 97, width: 312, height: 38, borderRadius: '10px', background: '#e7f0fb' });
  root.appendChild(hl);
  const tracks = [], words = [], shares = [], fills = [];
  rows.forEach((r, i) => {
    const cy = 116 + i * 44, active = i === 0;
    const num = tx(root, { x: 34, base: cy + 3.5, size: 10, weight: 500, colour: active ? '#000' : C.grey, text: `0${i + 1}` });
    const lab = tx(root, { x: 54, base: cy + 4.5, size: active ? 13.5 : 12, weight: active ? 700 : 400, colour: '#000', text: r.label });
    const th = active ? 8 : 6, tw = 92, tX = 200, fw = Math.min(1, r.share / 30) * tw;
    const track = el('div', '', { left: tX, top: cy - th / 2, width: tw, height: th, borderRadius: '99px', background: '#f1f1f1' });
    track.appendChild(el('div', '', { left: 0, top: 0, width: fw, height: th, borderRadius: '99px', background: '#0088ff' }));
    root.appendChild(track);
    const share$ = tx(root, { x: 338, w: 40, align: 'right', base: cy + (active ? 6 : 5), size: active ? 18 : 14, weight: active ? 700 : 600, colour: '#000', text: '0%' });
    tracks.push(track); words.push(num, lab, share$); shares.push({ node: share$, to: r.share });
    const size = th + 3, n = Math.max(2, Math.round((fw - size) / (size * 0.75)) + 1);
    for (let k = 0; k < n; k++) fills.push({ x: tX + size / 2 + (fw - size) * (k / (n - 1)), y: cy, size, colour: '#0088ff' });
  });
  hide([head, win, hl, ...tracks, ...words]);
  return chart([...fills, ...strided(line(35, 71, 325, 71, 24, 18, '#0088ff'), 2)], fills.length, (tl, t, end) => {
    shapesIn(tl, [win, ...tracks], t);
    tl.fromTo(hl, { opacity: 0 }, { opacity: 1, duration: 0.26, immediateRender: false }, t + 0.12);
    wordsIn(tl, [head, ...words], t + 0.08, 0.015);
    shares.forEach(s => countTo(tl, s.node, s.to, t + 0.1, end, '%'));
  });
}

function miniTools(root) {
  const head = title(root, 'Most Backers Currently Use');
  const sub = tx(root, { x: 22, base: 58, size: 10.5, weight: 600, colour: C.deep, text: '1,284 Backers' });
  const rows = [{ label: 'A workaround I made myself', share: 38 }, { label: 'A competitor’s app', share: 22 }, { label: 'A free tool that half works', share: 15 }];
  const grid = [], gridDots = [];
  for (let n = 0; n <= 4; n++) {
    grid.push(el('div', '', { left: 22 + n * 79, top: 74, width: 1, height: 204, background: '#e4e4e4' }));
    gridDots.push(...line(22.5 + n * 79, 80, 22.5 + n * 79, 272, 3.5, 21, '#dcdedd'));
  }
  grid.forEach(g => root.appendChild(g));
  const bars = [], words = [], shares = [], barDots = [];
  rows.forEach((r, i) => {
    const top = 82 + i * 66, active = i === 0;
    const lab = tx(root, { x: 22, base: top + 14, size: 12.5, weight: active ? 600 : 400, colour: '#000', text: r.label });
    const share$ = tx(root, { x: 338, w: 40, align: 'right', base: top + 14, size: 13, weight: 700, colour: '#000', text: '0%' });
    const bw = (r.share / 40) * 316;
    const bar = el('div', '', { left: 22, top: top + 24, width: bw, height: 20, borderRadius: '99px', background: active ? '#42ed98' : '#c6fae0', boxShadow: active ? 'none' : 'inset 0 0 0 1.5px #58e29f' });
    root.appendChild(bar);
    bars.push(bar); words.push(lab, share$); shares.push({ node: share$, to: r.share });
    barDots.push(...line(22 + 10, top + 34, 22 + bw - 10, top + 34, 18, 13, active ? '#42ed98' : '#93efc3'));
  });
  hide([head, sub, ...grid, ...bars, ...words]);
  return chart([...barDots, ...strided(gridDots, 3)], barDots.length, (tl, t, end) => {
    shapesIn(tl, [...grid, ...bars], t);
    wordsIn(tl, [head, sub, ...words], t + 0.08, 0.02);
    shares.forEach(s => countTo(tl, s.node, s.to, t + 0.1, end, '%'));
  });
}

function miniReasons(root) {
  const head = title(root, 'Reasons To Back');
  const pill = el('div', '', { left: 22, top: 66, width: 172, height: 82, borderRadius: '999px', background: '#e2f8ee' });
  const pct = tx(pill, { x: 86, w: 172, align: 'center', base: 59, size: 52, weight: 700, colour: C.mint2, track: '-0.01em', text: '0%' });
  root.appendChild(pill);
  const quote = tx(root, { x: 22, top: 172, w: 300, size: 25, lh: 29, weight: 700, colour: '#000', wrap: true, html: '<span style="position:absolute;left:-9px">“</span>It does a job I do by hand today”' });
  /* The pill, filled with dots packed in rows. */
  const cells = [];
  for (let r = 0, y = 77; y <= 137; r++, y += 10.5) for (let x = 32 + (r % 2) * 6; x <= 184; x += 12) {
    const dx = Math.max(0, Math.abs(x - 108) - 45), dy = y - 107;
    if (Math.hypot(dx, dy) <= 35) cells.push({ x, y, size: 11, colour: '#9cefc4' });
  }
  cells.sort((a, b) => Math.hypot(a.x - 108, (a.y - 107) * 2) - Math.hypot(b.x - 108, (b.y - 107) * 2));
  hide([head, pill, quote]);
  return chart(cells, Math.min(16, cells.length), (tl, t, end) => {
    tl.fromTo(pill, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.42, ease: 'back.out(2)', immediateRender: false }, t);
    wordsIn(tl, head, t + 0.08);
    countTo(tl, pct, 31, t + 0.08, end, '%');
    wordsIn(tl, quote, t + 0.16);
  });
}

function miniBackers(root) {
  const head = title(root, 'All Backers');
  const probe = document.createElement('canvas').getContext('2d');
  const tabs = [['All', '1,284', true], ['Needs it', '702'], ['Asked a question', '318']];
  const tabWords = [], lines = [];
  let x = 22;
  tabs.forEach(([a, b, on]) => {
    tabWords.push(tx(root, { x, base: 75, size: 12.5, weight: on ? 700 : 400, colour: '#000', html: `${a}<span class="flow" style="color:#8b928e;font-weight:400;margin-left:5px">${b}</span>` }));
    probe.font = `${on ? 700 : 400} 12.5px Satoshi`;
    const wa = probe.measureText(a).width; probe.font = '400 12.5px Satoshi';
    const w = wa + 5 + probe.measureText(b).width;
    if (on) lines.push(el('div', '', { left: x, top: 85, width: w, height: 1.5, background: '#000' }));
    x += w + 16;
  });
  lines.push(el('div', '', { left: 22, top: 87, width: 316, height: 1, background: '#e8e8e8' }));
  lines.forEach(l => root.appendChild(l));
  const people = [
    { name: 'Jessica Miller', email: 'jessica.miller@example.com', ini: 'JM', tone: ['#ebe8fd', '#8673e9'], need: ['Needs it', '#42ee9b', '#fff'] },
    { name: 'Tyler Johnson', email: 'tyler.j@example.com', ini: 'TJ', tone: ['#ffe7d8', '#e2742c'], need: ['Needs it', '#42ee9b', '#fff'] },
    { name: 'Madison Brooks', email: 'maddie.brooks@example.com', ini: 'MB', tone: ['#def6e9', '#29704f'], need: ['Nice to have', '#bcfadc', '#14935a'] },
  ];
  const discs = [], rules = [], rest = [], discDots = [], ruleDots = [];
  people.forEach((p, i) => {
    const cy = 128 + i * 56;
    const disc = el('div', '', { left: 22, top: cy - 15, width: 30, height: 30, borderRadius: '50%', background: p.tone[0] });
    tx(disc, { x: 15, w: 30, align: 'center', base: 19.2, size: 11, weight: 600, colour: p.tone[1], text: p.ini });
    root.appendChild(disc);
    const name = tx(root, { x: 62, base: cy - 1, size: 13.5, weight: 700, colour: '#012d10', text: p.name });
    const mail = tx(root, { x: 62, base: cy + 13.5, size: 10.5, weight: 400, colour: C.grey, text: p.email });
    const pill = el('div', '', { left: 338 - (p.need[0].length > 8 ? 76 : 58), top: cy - 10, height: 20, padding: '0 9px', borderRadius: '99px', background: p.need[1], color: p.need[2], fontSize: '10.5px', fontWeight: 700, lineHeight: '20px', whiteSpace: 'nowrap' }, p.need[0]);
    root.appendChild(pill);
    const rule = el('div', '', { left: 22, top: cy + 27, width: 316, height: 1, background: '#ececec' });
    root.appendChild(rule);
    discs.push(disc); rules.push(rule); rest.push([name, mail, pill]);
    discDots.push({ x: 37, y: cy, size: 10, colour: p.tone[1] });
    for (let k = 0; k < 6; k++) discDots.push({ x: 37 + 8.5 * Math.cos((k * Math.PI) / 3), y: cy + 8.5 * Math.sin((k * Math.PI) / 3), size: 9, colour: p.tone[1] });
    ruleDots.push(...line(24, cy + 27.5, 336, cy + 27.5, 3.5, 18, '#d9dcdb'));
  });
  hide([head, ...tabWords, ...lines, ...discs, ...rules, ...rest.flat()]);
  return chart([...discDots, ...strided(ruleDots, 3)], discDots.length, (tl, t) => {
    shapesIn(tl, [...discs, ...rules, ...lines], t);
    wordsIn(tl, [head, ...tabWords], t + 0.08, 0.02);
    rest.forEach((r, i) => wordsIn(tl, r, t + 0.12 + i * 0.04, 0.02));
  });
}

function miniNotes(root) {
  const head = title(root, 'User Recommendations');
  const note = el('div', '', { left: 68, top: 56, width: 224, height: 222, border: '1.6px solid #000', background: '#fff', overflow: 'hidden' });
  const strip = el('div', '', { left: 0, top: 0, width: 224, height: 24, background: '#fff7b8' });
  strip.appendChild(el('div', '', { left: 0, top: 23, width: 224, height: 1, background: 'linear-gradient(90deg,#000 52%,transparent 0) 0 0/6px 100% repeat-x' }));
  strip.appendChild(el('div', '', { left: 186, top: 5.5, minWidth: 24, height: 13, padding: '0 6px', borderRadius: '99px', background: '#000', color: '#fafafa', fontSize: '7.5px', fontWeight: 700, lineHeight: '13px', textAlign: 'center' }, '04'));
  strip.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 22 22" width="10" height="10" style="position:absolute;left:11px;top:7px;fill:none;stroke:#000;stroke-width:2;stroke-linejoin:round;stroke-linecap:round"><path d="M4 18l1-4L15 4l3 3L8 17l-4 1z"/></svg>');
  note.appendChild(strip);
  const quote = tx(note, { x: 13, top: 38, w: 196, size: 21.5, lh: 23, weight: 600, colour: '#000', wrap: true, text: '“Do the daily job in two clicks, not ten.”' });
  const who = tx(note, { x: 13, base: 190, size: 10.5, weight: 600, colour: '#000', text: 'Ashley Carter' });
  const role = tx(note, { x: 13, base: 205, size: 6.5, weight: 400, colour: '#000', track: '0.04em', text: 'FREELANCE DESIGNER' });
  const age = el('div', '', { left: 168, top: 188, height: 14, padding: '0 6px', border: '1px solid #000', borderRadius: '99px', fontSize: '7px', fontWeight: 600, lineHeight: '12px', color: '#000', whiteSpace: 'nowrap' }, 'AGE 24');
  note.appendChild(age);
  root.appendChild(note);
  const inner = [quote, who, role, age];
  const edge = outline(69, 57, 222, 220, 0, 7, 12, '#1d1d1d');
  const band = line(78, 68, 282, 68, 13, 11, '#ffe58a');
  hide([head, note, ...inner]);
  return chart([...strided(edge, 4), ...band], 24, (tl, t) => {
    tl.fromTo(note, { opacity: 0, rotation: 0 }, { opacity: 1, rotation: -1.2, duration: 0.45, ease: 'back.out(1.6)', immediateRender: false }, t);
    wordsIn(tl, head, t + 0.08);
    wordsIn(tl, inner, t + 0.14, 0.04);
  });
}

function miniQuestions(root) {
  const head = title(root, 'Questions');
  const card = el('div', '', { left: 60, top: 56, width: 240, height: 222, borderRadius: '18px', background: '#fff', overflow: 'hidden' });
  const q = tx(card, { x: 18, top: 16, w: 206, size: 21.5, lh: 27, weight: 600, colour: '#111', wrap: true, html: '“Can I bring in the data I already have?”'.split(' ').map(w => `<span class="flow" style="display:inline-block">${w}</span>`).join(' ') });
  const btn = el('div', '', { left: 15, top: 148, width: 210, height: 34, borderRadius: '99px', background: '#111', color: '#fafafa', fontSize: '11px', fontWeight: 700, lineHeight: '34px', textAlign: 'center' }, 'Answer');
  card.appendChild(btn);
  const link = tx(card, { x: 120, w: 240, align: 'center', base: 204, size: 10, weight: 700, colour: '#6c58d7', text: 'or discuss in your community →' });
  root.appendChild(card);
  const edge = outline(61, 57, 238, 220, 17, 6, 12, '#cfd6d2');
  const pill = line(92, 221, 268, 221, 30, 20, '#111111');
  hide([head, card, btn, link, ...q.children]);
  return chart([...pill, ...strided(edge, 4)], pill.length, (tl, t) => {
    shapesIn(tl, [card, btn], t);
    wordsIn(tl, head, t + 0.08);
    wordsIn(tl, [...q.children], t + 0.12, 0.02);
    wordsIn(tl, link, t + 0.28);
  });
}

/* The activity breakdown, from the three kinds the product tracks: a dot of each colour, and counts that climb as
   every dot of that colour lands. */
function miniBreakdown(root) {
  const probe = document.createElement('canvas').getContext('2d');
  const widthOf = (font, text) => { probe.font = font; return probe.measureText(text).width; };
  const lineW = g => 18 + 16 + widthOf('700 44px Satoshi', g.count) * 0.98 + 12 + widthOf('500 24px Satoshi', g.word);
  const left = Math.max(10, (360 - maxOf(GROUPS.map(lineW))) / 2);
  const legend = [], words = [], counts = [], slots = [];
  GROUPS.forEach((g, i) => {
    const base = 104 + i * 70;
    const dot = el('div', '', { left, top: base - 22, width: 18, height: 18, borderRadius: '50%', background: g.colour });
    root.appendChild(dot);
    const count = tx(root, { x: left + 34, base, size: 44, weight: 700, colour: C.deep, track: '-0.02em', text: '0' });
    const word = tx(root, { x: left + 34 + widthOf('700 44px Satoshi', g.count) * 0.98 + 12, base, size: 24, weight: 500, colour: C.ink, text: g.word });
    legend.push(dot); words.push(count, word); counts.push({ node: count, to: g.weight });
    slots.push({ x: left + 9, y: base - 13, size: 18, colour: g.colour, group: i });
  });
  hide([...legend, ...words]);
  return chart(slots, 3, (tl, t) => { shapesIn(tl, legend, t); wordsIn(tl, words, t + 0.08, 0.03); }, {
    count(tl, g, start, end) { countTo(tl, counts[g].node, counts[g].to, start, end); },
  });
}

/* ── Photos: every size the scene draws, packed into one atlas, so the GPU holds a single texture ── */
const photoImgs = PHOTOS.map(src => { const i = new Image(); i.src = src; return i; });
const stepOf = px => Math.ceil(Math.log2(Math.max(px, 1)) * 4);
const sizeOf = k => Math.max(6, Math.round(Math.pow(2, k / 4)));
function buildAtlas(lo, hi) {
  const sizes = [];
  for (let k = stepOf(lo); k <= stepOf(hi); k++) { const b = sizeOf(k); if (sizes[sizes.length - 1] !== b) sizes.push(b); }
  const pad = 2, maxB = sizes[sizes.length - 1];
  const cv = document.createElement('canvas');
  cv.width = PHOTOS.length * (maxB + pad);
  cv.height = sizes.reduce((sum, b) => sum + b + pad, 0);
  const g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high';
  const rowY = new Map();
  let y = 0;
  sizes.forEach(b => {
    rowY.set(b, y);
    for (let ph = 0; ph < PHOTOS.length; ph++) {
      const x = ph * (b + pad), r = (b / 2) * (1 - 0.068);
      g.fillStyle = C.page;
      g.beginPath(); g.arc(x + b / 2, y + b / 2, b / 2, 0, Math.PI * 2); g.fill();
      g.save(); g.beginPath(); g.arc(x + b / 2, y + b / 2, r, 0, Math.PI * 2); g.clip();
      g.drawImage(photoImgs[ph], x + b / 2 - r, y + b / 2 - r, r * 2, r * 2);
      g.restore();
    }
    y += b + pad;
  });
  const atlas = { img: cv, rowY, sizes, pad };
  if (window.createImageBitmap) createImageBitmap(cv).then(bm => { atlas.img = bm; }).catch(() => {});
  return atlas;
}
function drawPhoto(ctx, atlas, photo, px, dx, dy, w, h) {
  let b = sizeOf(stepOf(px));
  if (!atlas.rowY.has(b)) b = b > atlas.sizes[atlas.sizes.length - 1] ? atlas.sizes[atlas.sizes.length - 1] : atlas.sizes[0];
  ctx.drawImage(atlas.img, photo * (b + atlas.pad), atlas.rowY.get(b), b, b, dx, dy, w, h);
}

/* ── The section ─────────────────────────────────────────────────────────────────────────── */
const frame = document.getElementById('ci-frame');
const section = document.getElementById('ci');
const Q = new URLSearchParams(); /* the lab page's ?t= / ?reduce / ?spacer review switches stay off on the site */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.has('reduce');
let built = null, started = false;

function build(L) {
  frame.innerHTML = '';
  const back = el('div', 'ci__layer', { width: L.W, height: L.H });
  const mid = el('div', 'ci__layer ci__front', { width: L.W, height: L.H });
  const canvas = el('canvas', 'ci__canvas');
  canvas.setAttribute('aria-hidden', 'true');
  frame.append(back, mid, canvas);
  const ctx = canvas.getContext('2d');
  const tl = gsap.timeline({ paused: true, onComplete: () => finished() });
  const R = rng(5);
  const cx = L.W / 2;
  const CD = L.card;
  const cardX = cx - CD.w / 2;
  const avX = cardX + CD.pad + CD.av / 2, avY = CD.y;

  /* ── The middle: the headline and the line under it, each word rising a beat after the last ── */
  const words = s => s.split(' ').map(w => `<span class="w">${w}</span>`).join(' ');
  const h2 = el('h2', 'ci__head', { left: cx - L.head.w / 2, top: 0, width: L.head.w });
  h2.id = 'ci-title';
  /* Owner (2026-12-09): "customer sentiment analysis built in, because a lot happens during your campaign". */
  h2.innerHTML = `<span class="line l1" style="font-size:${L.head.size1}px;line-height:${Math.round(L.head.size1 * 1.12)}px"><span class="w"><b>Customer</b></span> <span class="w"><b>sentiment</b></span> <span class="w"><b>analysis</b></span> ${words('built in,')}</span>`
    + `<span class="line l2" style="font-size:${L.head.size2}px;line-height:${Math.round(L.head.size2 * 1.34)}px;margin-top:${L.head.gap}px">${words('because a lot happens during your campaign')}</span>`;
  mid.appendChild(h2);
  h2.style.top = `${L.head.cy - h2.offsetHeight / 2}px`;
  const textBottom = L.head.cy + h2.offsetHeight / 2;
  const sentinel = el('div', '', { left: cx - 1, top: CD.y - 1, width: 2, height: 2 });
  mid.appendChild(sentinel);

  /* ── The charts that end up around the middle. They start empty. ── */
  const defs = {
    sentiment: [0, (r, iw) => miniSentiment(r, iw, L.sentimentMode)], buying: [0, r => miniBuying(r)], reasons: [0, r => miniReasons(r)],
    backers: [0, r => miniBackers(r)], tools: [0, r => miniTools(r)], notes: [1, r => miniNotes(r)], breakdown: [-1, r => miniBreakdown(r)], questions: [2, r => miniQuestions(r)],
  };
  const host = el('div', '', { left: 0, top: 0, width: L.W, height: L.H });
  host.setAttribute('aria-hidden', 'true');
  back.appendChild(host);
  const minis = {};
  Object.entries(defs).forEach(([key, [group, make]]) => {
    const [x, y, s] = L.charts[key];
    const iw = key === 'sentiment' ? L.sentimentIw : L.iw;
    const box = el('div', 'mini', { left: x, top: y, width: iw * s, height: L.ih * s });
    const inner = el('div', 'mini__in', { width: iw, height: L.ih, transform: `scale(${s})` });
    box.appendChild(inner);
    host.appendChild(box);
    minis[key] = { key, group, box, api: make(inner, iw), s, origin: { x, y }, h: L.ih * s };
  });
  gsap.set(Object.values(minis).map(m => m.box), { scale: 1 });

  /* ── The strands: rows above and below the middle. The one just above is Follower Rush's pile and wave; the one just
        below grows out of the card; every other one buds off its neighbour on the inside. ── */
  /* Owner: the strands must never run over the words or the notifications. Measured, not assumed: the words' box
     and the card stack's (with its older cards' peeking edges and the newest card's rise) set a clear band; the
     strands above move up and those below move down, as a set, just enough to clear it — squeezed toward the band if
     the outermost one would otherwise leave the stage. */
  const GAP = 18;
  const hh = h2.offsetHeight;
  const bandTop = Math.min(L.head.cy - hh / 2, CD.y - CD.h / 2 - 3 * CD.peek) - GAP;
  const bandBottom = Math.max(L.head.cy + hh / 2, CD.y + CD.h / 2 + CD.h * 0.25) + GAP;
  const reach = r => r.amp + r.D * 0.62; /* a face's half-size with its pulse, plus the wave */
  const placed = new Map();
  const clear = (list, dir) => {
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    const need = dir < 0 ? Math.max(0, first.y + reach(first) - bandTop) : Math.max(0, bandBottom - (first.y - reach(first)));
    let ys = list.map(r => r.y + dir * need);
    const anchor = ys[0], end = ys[ys.length - 1];
    const limit = dir < 0 ? reach(last) + 4 : L.H - reach(last) - 4;
    const over = dir < 0 ? limit - end : end - limit;
    if (over > 0 && end !== anchor) { const k = Math.max(0.35, 1 - over / Math.abs(end - anchor)); ys = ys.map(y => anchor + (y - anchor) * k); }
    list.forEach((r, i) => placed.set(r, ys[i]));
  };
  clear(L.rows.filter(r => r.y < CD.y).sort((a, b) => b.y - a.y), -1);
  clear(L.rows.filter(r => r.y >= CD.y).sort((a, b) => a.y - b.y), 1);
  const rows = L.rows.map(r0 => {
    const r = { ...r0, y: placed.get(r0) ?? r0.y };
    const N = Math.ceil((L.W + 3 * r.pitch) / r.pitch);
    return { ...r, N, span: N * r.pitch, wrapL: -1.5 * r.pitch, x0: (L.W - (N - 1) * r.pitch) / 2, k: (2 * Math.PI * r.freq) / L.W, above: r.y < CD.y };
  });
  const ups = rows.map((_, ri) => ri).filter(ri => rows[ri].above).sort((a, b) => rows[b].y - rows[a].y);
  const downs = rows.map((_, ri) => ri).filter(ri => !rows[ri].above).sort((a, b) => rows[a].y - rows[b].y);
  ups.forEach((ri, g) => { rows[ri].gen = g; rows[ri].parent = g ? ups[g - 1] : -1; });
  downs.forEach((ri, g) => { rows[ri].gen = g; rows[ri].parent = g ? downs[g - 1] : -2; });
  if (L.arc) rows.forEach(r => { r.arc = L.arc[0] + L.arc[1] * r.gen; });
  const top = ups[0], bottom = downs[0];
  const front = rows[top], mid0 = (front.N - 1) / 2;
  const inPile = new Set([...Array(front.N).keys()].sort((a, b) => Math.abs(a - mid0) - Math.abs(b - mid0)).slice(0, L.nPile));
  /* Scroll distance and the wave's ripple both come from one velocity curve (still, cruise, the rush, a hard stop to a
     slow drift), integrated once. The ripple slows with the strands, so everything settles together. */
  const vAt = t => {
    const V = L.V, [a0, a1] = T.vRamp, [b0, b1] = T.boostRamp, [d0, d1] = T.decel;
    if (t < a0) return 0;
    if (t < a1) return V * smooth((t - a0) / (a1 - a0));
    if (t < b0) return V;
    if (t < b1) return V * mix(1, L.boost, smooth((t - b0) / (b1 - b0)));
    if (t < d0) return V * L.boost;
    if (t < d1) { const u = (t - d0) / (d1 - d0); return V * mix(L.boost, T.drift, 1 - (1 - u) * (1 - u) * (1 - u)); }
    return V * T.drift;
  };
  const HZ = 240, LN = 10 * HZ + 2, LUT = new Float32Array(LN), PH = new Float32Array(LN), vTop = L.V * L.boost;
  for (let i = 1; i < LN; i++) { const v = vAt((i - 0.5) / HZ); LUT[i] = LUT[i - 1] + v / HZ; PH[i] = PH[i - 1] + (L.omega * mix(0.25, 1, clamp01(v / vTop))) / HZ; }
  const lookup = (A, t) => { const x = Math.max(0, t) * HZ, i = Math.min(LN - 2, Math.floor(x)), f = x - i; return A[i] * (1 - f) + A[i + 1] * f; };
  const sAt = t => lookup(LUT, t), phAt = t => lookup(PH, t);
  const spAt = t => smooth((t - T.waveStart) / (T.waveFull - T.waveStart));
  const calm = t => mix(1, 0.45, smooth((t - T.decel[0]) / (T.decel[1] - T.decel[0])));
  const dimAt = t => { const [a, b, c, d] = T.dim; if (t <= a || t >= d) return 1; if (t < b) return mix(1, T.dimTo, smooth((t - a) / (b - a))); if (t < c) return T.dimTo; return mix(T.dimTo, 1, smooth((t - c) / (d - c))); };
  /* The phone's arc: full at the middle of the row, nothing at its ends (which keep the clearance above). */
  const arcAt = (r, x) => { if (!r.arc) return 0; const u = Math.max(-1, Math.min(1, (x - L.W / 2) / (L.W / 2))); return (r.above ? -1 : 1) * r.arc * (1 - u * u); };
  const lineY = (r, x, t) => r.y + arcAt(r, x) + r.amp * calm(t) * (r === front ? spAt(t) : 1) * Math.sin(r.k * x + phAt(t) + r.phase);
  const baseAt = (f, t, out) => {
    const r = rows[f.ri];
    let x = r.x0 + f.i * r.pitch - sAt(t) * r.speed;
    if (f.ri === top && inPile.has(f.i)) x = mix(cx + (f.i - mid0) * L.pilePitch, x, spAt(t));
    x = ((x - r.wrapL) % r.span + r.span) % r.span + r.wrapL;
    out[0] = x; out[1] = lineY(r, x, t);
    return out;
  };
  const fadeW = (L.W * L.mask) / 100;
  const edge = x => smooth(x / fadeW) * smooth((L.W - x) / fadeW);
  const faces = [];
  rows.forEach((r, ri) => { for (let i = 0; i < r.N; i++) faces.push({ id: faces.length, ri, i, photo: (i + ri * 2) % NP, D: r.D, alpha: r.alpha, hideAt: Infinity }); });
  const tmp = [0, 0], tmp2 = [0, 0];

  /* ── Notifications: one card in the middle, then four more a little faster, then a ramp capped at a speed the eye
        can still see as cards (no card ever arrives between two frames). ── */
  const arrivals = [...T.five];
  for (let k = 0; k < T.ramp.count; k++) arrivals.push(T.ramp.start + k / T.ramp.rate);
  const K = arrivals.length;
  const emitOf = n => arrivals[n] + (n < 5 ? T.emit[n] : 0.06);
  const FIVE_PHOTOS = [2, 0, 1, 3, 4];
  const cardPhoto = n => (n < 5 ? FIVE_PHOTOS[n] : (n * 3 + 1) % NP);
  const cards = arrivals.map((_, n) => {
    const html = n < 5 ? FIVE[n] : FLOOD[(n - 5) % FLOOD.length];
    /* iOS's own layout for a message from someone: their name as the title, the message under it ("Proovd" when it
       isn't from anyone). */
    const named = /^<b>([^<]+)<\/b>\s*(.*)$/.exec(html);
    const title = named ? named[1] : 'Proovd';
    const body = named ? named[2].charAt(0).toUpperCase() + named[2].slice(1) : html;
    /* Owner (2026-12-09): iOS notifications — the sender's photo with the Proovd app badge on its corner, "Proovd"
       and "now" on the top line, the message under it (customer-intelligence.css draws the rest). */
    const badge = Math.round(CD.av * 0.42);
    const c = el('div', `nc${L.name === 'phone' ? ' is-wrap' : ''}`, { width: CD.w, height: CD.h, left: cardX, top: CD.y - CD.h / 2, padding: `0 ${CD.pad + 4}px 0 ${CD.pad}px`, gap: `${CD.gap}px`, borderRadius: `${CD.radius}px`, fontSize: CD.size },
      `<span class="nc__icon" style="width:${CD.av}px;height:${CD.av}px"><img class="nc__av" src="${PHOTOS[cardPhoto(n)]}" alt="" style="width:${CD.av}px;height:${CD.av}px"><img class="nc__app" src="/assets/Proovd-favicon.svg" alt="" style="width:${badge}px;height:${badge}px"></span><span class="nc__body"><span class="nc__top"><span class="nc__name">${title}</span><span class="nc__time" style="font-size:${CD.small}px">now</span></span><span class="nc__tx">${body}</span></span>`);
    mid.appendChild(c);
    return c;
  });
  /* One stack in the middle: the newest card in front, older ones tucked behind it with only their top edges showing.
     A single counter moves it, so however fast cards come, each one simply slides in after the last. */
  const enterEase = gsap.parseEase('back.out(1.3)'), conveyor = gsap.parseEase('power2.inOut'), exitEase = gsap.parseEase('power2.in');
  const cardState = cards.map(() => '');
  const drawCards = t => {
    let A = 0;
    for (let n = 0; n < K; n++) { const a = arrivals[n]; if (t > a) A += n < 5 ? enterEase(Math.min(1, (t - a) / 0.45)) : conveyor(Math.min(1, (t - a) / 0.28)); }
    const ex = exitEase(clamp01((t - T.stackOut) / 0.22));
    for (let n = K - 1; n >= 0; n--) {
      const e = t > arrivals[n] ? A - n : 0, c = cards[n], d = Math.max(0, e - 1);
      const op = (e <= 0 ? 0 : e < 1 ? clamp01(e * 1.8) : clamp01(3.4 - d)) * (1 - ex);
      if (op <= 0.002) { if (cardState[n] !== 'h') { c.style.opacity = '0.001'; cardState[n] = 'h'; } continue; }
      cardState[n] = 'v';
      const y = (e < 1 ? (1 - e) * CD.h * 0.25 : -CD.peek * Math.min(d, 3)) + ex * CD.h * 0.25;
      const sc = (e < 1 ? 0.96 + 0.04 * e : 1 - 0.05 * Math.min(d, 3)) * (1 - 0.05 * ex);
      c.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
      c.style.opacity = op.toFixed(3);
    }
  };

  /* ── How the strands fill. Before the wave, each card's picture leaves its card straight up and joins the pile.
        After it, each card's picture lands on the strand just above or below the card, until the stack leaves. ── */
  const pileOrder = [...inPile].sort((a, b) => Math.abs(a - mid0) - Math.abs(b - mid0));
  const frontFaces = new Map(faces.filter(f => f.ri === top).map(f => [f.i, f]));
  let joined = 0;
  arrivals.forEach((a, n) => {
    const te = emitOf(n);
    if (te < T.waveStart && joined < pileOrder.length) {
      const f = frontFaces.get(pileOrder[joined++]);
      f.photo = cardPhoto(n); f.five = n < 5; f.joined = true;
      baseAt(f, te + 0.4, tmp);
      const dur = 0.38 + 0.22 * clamp01(Math.hypot(tmp[0] - avX, tmp[1] - avY) / (0.6 * L.W));
      f.popAt = te + dur;
      baseAt(f, f.popAt, tmp);
      const lift = Math.max(Math.abs(tmp[1] - avY) * 0.9, CD.h * 1.1);
      f.fly = { t0: te, dur, cxp: avX + (tmp[0] - avX) * 0.12, cyp: avY - lift };
    }
  });
  /* The rest of the strand above pops in from the middle out as it bends into the wave. */
  frontFaces.forEach(f => { if (!f.joined) f.popAt = T.waveStart + T.extend * clamp01(Math.abs(f.i - mid0) / (front.N / 2)); });
  /* Every other strand buds: from the card's lower edge, or from its neighbour on the inside, the middle first. */
  faces.forEach(f => {
    if (f.ri === top) return;
    const r = rows[f.ri];
    baseAt(f, T.waveFull + 0.4, tmp);
    const start = r.parent === -2 ? T.budBottom : r.above ? T.budUp + (r.gen - 1) * T.budStep : T.budBottom + r.gen * T.budStep;
    f.budAt = start + T.budSpread * clamp01(Math.abs(tmp[0] - cx) / (L.W / 2));
    f.popAt = f.budAt;
  });
  const throws = [];
  arrivals.forEach((a, n) => {
    const te = emitOf(n);
    if (te < T.waveStart || te > T.throwUntil) return;
    let up = n % 2 === 1, ri = up ? top : bottom;
    const dur = 0.35, land = te + dur;
    const pickFace = rr => { let best = null, bd = Infinity; faces.forEach(f => { if (f.ri !== rr || f.popAt > land - 0.05) return; baseAt(f, land, tmp); const d = Math.abs(tmp[0] - avX); if (d < bd) { bd = d; best = f; } }); return best; };
    let f = pickFace(ri);
    if (!f) { up = !up; ri = up ? top : bottom; f = pickFace(ri); }
    if (!f) return;
    (f.pulses ||= []).push({ t: land, ring: n < 5 });
    throws.push({ t0: te, dur, photo: cardPhoto(n), f, up, spray: 0.08 + R() * 0.3 });
  });
  /* The first five pulse their picture as it leaves. */
  for (let n = 0; n < 5; n++) {
    const img = cards[n].querySelector('img');
    tl.fromTo(img, { scale: 1 }, { scale: 1.18, duration: 0.1, yoyo: true, repeat: 1, ease: 'power2.out', immediateRender: false }, emitOf(n) - 0.08);
  }

  /* ── The turn: the stack leaves, the strands brake hard and dim, and the headline rises into the calm ── */
  const w1 = h2.querySelectorAll('.l1 .w'), w2 = h2.querySelectorAll('.l2 .w');
  tl.fromTo(w1, { opacity: 0, y: L.head.size1 * 0.5 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.04 }, T.copy1);
  tl.fromTo(w2, { opacity: 0, y: L.head.size2 * 0.7 }, { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out', stagger: 0.02 }, T.copy2);

  /* ── Into the charts. First every face pops into a dot where it stands, a ripple out from the middle, in the colour
        of the chart it will fill. Then each chart's dots fly in as one group, chart after chart around the words, and
        draw that chart's shapes; the chart appears where its dots are. Each chart is fed from the strands on its own side
        of the words, so nothing crosses them. ── */
  const GROUP_OF = { sentiment: 0, buying: 0, tools: 0, reasons: 0, backers: 0, notes: 1, questions: 2, breakdown: -1 };
  const fed = Object.keys(GROUP_OF).map(key => ({ key, mn: minis[key], pool: minis[key].origin.y + minis[key].h / 2 > textBottom ? 1 : 0 }));
  faces.forEach(f => { baseAt(f, T.dots, tmp); f.dx0 = tmp[0]; f.dy0 = tmp[1]; });
  const far = maxOf(faces.map(f => Math.hypot(f.dx0 - cx, f.dy0 - CD.y)));
  faces.forEach(f => { f.sStart = T.dots + T.dotsSpread * (Math.hypot(f.dx0 - cx, f.dy0 - CD.y) / far); });
  faces.forEach(f => { baseAt(f, T.fly, tmp); f.fx = tmp[0]; f.fy = tmp[1]; });
  const plans = {};
  [0, 1].forEach(pool => {
    const list = faces.filter(f => (rows[f.ri].above ? 0 : 1) === pool);
    const charts = fed.filter(c => c.pool === pool);
    if (!charts.length) return;
    const caps = charts.map(c => c.mn.api.capacity), cores = charts.map(c => c.mn.api.core);
    let alloc = cores.reduce((s, v) => s + v, 0) > list.length ? split(list.length, cores) : cores.slice();
    let left = list.length - alloc.reduce((s, v) => s + v, 0);
    if (left > 0) { const room = caps.map((c, i) => c - alloc[i]); const add = split(Math.min(left, room.reduce((s, v) => s + v, 0)), room); alloc = alloc.map((v, i) => v + add[i]); left = list.length - alloc.reduce((s, v) => s + v, 0); }
    /* Dots beyond every shape's places pour into the breakdown's three dots, so its numbers count real arrivals. */
    if (left > 0) { const bi = charts.findIndex(c => c.key === 'breakdown'); if (bi >= 0) alloc[bi] += left; else { const add = split(left, caps); alloc = alloc.map((v, i) => v + add[i]); } }
    const targets = [];
    charts.forEach((c, i) => {
      plans[c.key] = { faces: [] };
      c.mn.api.slots(alloc[i]).forEach((sl, k) => targets.push({ c, k, x: c.mn.origin.x + sl.x * c.mn.s, y: c.mn.origin.y + sl.y * c.mn.s, size: sl.size * c.mn.s, col: rgb(sl.colour), group: sl.group ?? GROUP_OF[c.key] }));
    });
    list.sort((a, b) => a.fx - b.fx);
    targets.sort((a, b) => a.x - b.x);
    list.forEach((f, n) => {
      const tg = targets[n];
      f.tg = tg; f.g = tg.group; f.d = Math.hypot(tg.x - f.fx, tg.y - f.fy);
      f.dotS = Math.min(f.D * 0.32, Math.max(tg.size, f.D * 0.16));
      plans[tg.c.key].faces.push(f);
    });
  });
  let lastResolve = 0;
  L.ring.filter(key => plans[key] && plans[key].faces.length).forEach((key, i) => {
    const p = plans[key];
    const start = T.fly + i * T.chartStep;
    const D = 0.38 + 0.2 * clamp01(maxOf(p.faces.map(f => f.d)) / (0.6 * L.W));
    p.faces.sort((a, b) => a.d - b.d).forEach((f, r) => {
      f.start = Math.max(start + T.cohort * (r / p.faces.length), f.sStart + T.dotsDur);
      baseAt(f, f.start, tmp);
      /* A dot that has drifted off one edge (and wrapped round, unseen) flies in from just past that edge, with its group. */
      const rw = rows[f.ri], unwrap = (o, near, t) => { if (Math.abs(o[0] - near) > L.W / 2) { o[0] += o[0] > near ? -rw.span : rw.span; o[1] = lineY(rw, o[0], t); } };
      unwrap(tmp, f.fx, f.start);
      f.dur = D;
      f.p0x = tmp[0]; f.p0y = tmp[1];
      /* It leaves at the speed it was already drifting, so nothing stops before it flies. */
      baseAt(f, f.start + 0.02, tmp2);
      unwrap(tmp2, tmp[0], f.start + 0.02);
      const vx = (tmp2[0] - tmp[0]) / 0.02, vy = (tmp2[1] - tmp[1]) / 0.02;
      f.p1x = f.p0x + (Math.abs(vx) < L.W ? vx : 0) * (D / 3); f.p1y = f.p0y + vy * (D / 3);
      const tg = f.tg, dx = tg.x - f.p0x, dy = tg.y - f.p0y, len = Math.hypot(dx, dy) || 1, side = dx > 0 ? 1 : -1;
      f.p2x = tg.x - dx * 0.3 - (dy / len) * len * 0.14 * side;
      f.p2y = tg.y - dy * 0.3 + (dx / len) * len * 0.14 * side;
      f.a0 = edge(tmp[0]) * Math.max(f.alpha, 0.75);
      f.land = f.start + D;
    });
    /* Charts come in on a steady beat around the words, never out of turn. */
    const at = Math.max(maxOf(p.faces.map(f => f.land)) + T.hold, lastResolve + 0.05);
    lastResolve = at;
    p.at = at;
    p.faces.forEach(f => { f.fadeAt = at; f.hideAt = at + T.morph; });
  });
  /* Every number lands on the same final beat. */
  const FINISH = lastResolve + T.tail;
  Object.entries(plans).forEach(([key, p]) => { if (p.at != null) minis[key].api.resolve(tl, p.at, FINISH); });
  const bAt = plans.breakdown && plans.breakdown.at != null ? plans.breakdown.at : lastResolve;
  GROUPS.forEach((_, g) => minis.breakdown.api.count(tl, g, bAt + 0.08, FINISH));
  tl.fromTo(Object.values(minis).map(m => m.box), { scale: 1 }, { scale: 1.012, duration: 0.13, yoyo: true, repeat: 1, ease: 'power1.inOut', immediateRender: false }, FINISH - 0.13);
  tl.to({}, { duration: 0.01 }, tl.duration() + 0.1); /* hold */

  /* ── Draw the canvas from the timeline's time ── */
  const drawOrder = faces.slice().sort((a, b) => (a.D - b.D) || (b.i - a.i));
  let ps = 1, cw = 0, ch = 0, atlas = null, rec = null;
  const p0 = [0, 0], p1 = [0, 0];
  const pathAt = (f, t, out) => {
    const u = clamp01((t - f.start) / f.dur), iu = 1 - u;
    const a = iu * iu * iu, b = 3 * iu * iu * u, c = 3 * iu * u * u, d = u * u * u;
    out[0] = a * f.p0x + b * f.p1x + c * f.p2x + d * f.tg.x;
    out[1] = a * f.p0y + b * f.p1y + c * f.p2y + d * f.tg.y;
    return u;
  };
  const paint = (x, y, size, sx, sy, alpha, photo, dotMix, colour, stretch, angle, ring) => {
    const rr = (size / 2) * Math.max(sx, sy, stretch);
    if (alpha < 0.01 || x + rr < 0 || x - rr > L.W || y + rr < 0 || y - rr > L.H) return false;
    if (dotMix < 1) {
      const w = size * sx, h = size * sy;
      ctx.globalAlpha = alpha * (1 - dotMix);
      drawPhoto(ctx, atlas, photo, Math.max(w, h) * ps, x - w / 2, y - h / 2, w, h);
      if (ring > 0.01) {
        ctx.globalAlpha = alpha * ring * (1 - dotMix);
        ctx.lineWidth = size * 0.075;
        ctx.strokeStyle = C.mint;
        ctx.beginPath(); ctx.arc(x, y, size / 2 - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
      }
    }
    if (dotMix > 0) {
      ctx.globalAlpha = alpha * dotMix;
      ctx.fillStyle = `rgb(${colour[0] | 0},${colour[1] | 0},${colour[2] | 0})`;
      ctx.beginPath();
      if (stretch > 1.01) ctx.ellipse(x, y, (size / 2) * stretch, size / 2 / Math.sqrt(stretch), angle, 0, Math.PI * 2);
      else ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  };
  const drawFace = (f, t) => {
    if (t >= f.hideAt) return;
    let x, y, size = f.D, alpha, sx = 1, sy = 1, ring = 0, dotMix = 0, colour = null, stretch = 1, angle = 0, flying = 0;
    if (f.start != null && t >= f.start) {
      /* Flying to its chart as a dot, along a path that starts at the speed it was drifting. */
      if (t < f.land) {
        const u = pathAt(f, t, p1); x = p1[0]; y = p1[1];
        size = mix(f.dotS, f.tg.size, smooth(u));
        alpha = mix(f.a0, 1, u);
        pathAt(f, t - 1 / 120, p0);
        const vx = (x - p0[0]) * 120, vy = (y - p0[1]) * 120;
        stretch = 1 + Math.min(0.9, Math.hypot(vx, vy) / (L.W * 1.3)); angle = Math.atan2(vy, vx);
      } else {
        /* It lands with a small bump, waits for the rest of its chart, then hands over to the chart itself. */
        x = f.tg.x; y = f.tg.y; alpha = 1;
        const p = (t - f.land) / 0.2;
        size = f.tg.size * (p < 1 ? 1 + 0.35 * (1 - p) * Math.sin(Math.PI * p) : 1);
        if (t > f.fadeAt) alpha *= 1 - clamp01((t - f.fadeAt) / T.morph);
      }
      dotMix = 1; colour = f.tg.col; flying = 1;
    } else {
      if (f.budAt != null) {
        /* Budding: out of the strand on the inside (or the card's lower edge) into its own place. */
        if (t < f.budAt) return;
        baseAt(f, t, p0); x = p0[0]; y = p0[1];
        alpha = f.alpha * edge(x);
        const u = (t - f.budAt) / T.budDur;
        if (u < 1) {
          const e = E.bud(u), r = rows[f.ri];
          const from = r.parent === -2 ? CD.y + CD.h * 0.8 + f.D * 0.2 : lineY(rows[r.parent], x, t);
          y = mix(from, y, e); size = f.D * mix(0.35, 1, e); alpha *= clamp01(u * 4);
        }
      } else if (t < f.popAt) {
        /* Thrown from its notification: out of the card's picture, straight up, into its place in the pile. */
        const F = f.fly;
        if (!F || t < F.t0) return;
        const u = E.throw(clamp01((t - F.t0) / F.dur)), iu = 1 - u;
        baseAt(f, t, p1);
        x = iu * iu * avX + 2 * iu * u * F.cxp + u * u * p1[0];
        y = iu * iu * avY + 2 * iu * u * F.cyp + u * u * p1[1];
        size = mix(CD.av, f.D, u) * (1 + 0.1 * Math.sin(Math.PI * u));
        alpha = mix(1, f.alpha * edge(p1[0]), u * u);
        if (f.five) ring = 1 - u;
        flying = 1;
      } else {
        baseAt(f, t, p0); x = p0[0]; y = p0[1];
        alpha = f.alpha * edge(x);
        const p = (t - f.popAt) / (f.joined ? 0.3 : 0.38);
        if (p < 1) {
          if (f.joined) { const w = 0.2 * (1 - p) * Math.sin(p * Math.PI * 2); sx = 1 + w; sy = 1 - w; }
          else { const s = E.pop(p), w = 0.2 * (1 - p) * Math.sin(p * Math.PI * 2); sx = s * (1 + w); sy = s * (1 - w); alpha *= clamp01(p * 6); }
        }
      }
      if (!flying) {
        if (f.pulses) for (const pz of f.pulses) { const u = (t - pz.t) / 0.3; if (u > 0 && u < 1) { const b = Math.sin(Math.PI * u); size *= 1 + 0.22 * b; if (pz.ring) ring = Math.max(ring, b); } }
        alpha *= dimAt(t);
        /* Becoming data: a small breath in, then it shrinks to its dot and takes its chart's colour. */
        if (f.sStart != null && t >= f.sStart) {
          const k = clamp01((t - f.sStart) / T.dotsDur);
          size = k < 0.3 ? f.D * (1 + 0.08 * (k / 0.3)) : mix(f.D * 1.08, f.dotS, E.dotIn((k - 0.3) / 0.7));
          sx = sy = 1; ring = 0;
          dotMix = smooth((k - 0.5) / 0.35);
          colour = f.tg.col;
          alpha = mix(alpha, edge(x) * Math.max(f.alpha, 0.75), dotMix);
        }
      }
    }
    if (paint(x, y, size, sx, sy, alpha, f.photo, dotMix, colour, stretch, angle, ring) && rec) rec.push([x, y, (size / 2) * Math.max(sx, sy, stretch), flying, f.id]);
  };
  /* A picture thrown after the wave: up or down out of the card, onto the strand, where it melts into the face it hits. */
  const drawThrow = (th, t) => {
    if (t < th.t0 || t >= th.t0 + th.dur) return;
    const u = E.throw((t - th.t0) / th.dur), iu = 1 - u;
    baseAt(th.f, t, p1);
    const lift = Math.max(Math.abs(p1[1] - avY) * 0.85, CD.h * 1.05);
    const cxp = avX + (p1[0] - avX) * th.spray, cyp = avY + (th.up ? -lift : lift);
    const x = iu * iu * avX + 2 * iu * u * cxp + u * u * p1[0];
    const y = iu * iu * avY + 2 * iu * u * cyp + u * u * p1[1];
    const size = mix(CD.av * 0.8, th.f.D, u);
    const alpha = 1 - smooth((u - 0.75) / 0.25);
    if (paint(x, y, size, 1, 1, alpha, th.photo, 0, null, 1, 0, 0) && rec) rec.push([x, y, size / 2, 1, -1]);
  };
  const late = [];
  const render = () => {
    const t = tl.time();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.setTransform(ps, 0, 0, ps, 0, 0);
    late.length = 0;
    for (const f of drawOrder) { if ((f.start != null && t >= f.start) || (f.fly && t < f.popAt && t >= f.fly.t0)) late.push(f); else drawFace(f, t); }
    for (const th of throws) drawThrow(th, t);
    for (const f of late) drawFace(f, t);
    ctx.globalAlpha = 1;
    drawCards(t);
  };
  tl.eventCallback('onUpdate', render);
  /* Canvas resolution: phones and tablets draw at 1.5x at most (their screens are 2-3x; the faces don't need it). If
     the first frames run slow the canvas drops one more step for the rest of the run. */
  const quality = { low: false };
  const size = (w, h, scale) => {
    const cap = L.name === 'desk' ? 2 : 1.5;
    const dpr = Math.min(cap, window.devicePixelRatio || 1) * (quality.low ? 0.67 : 1);
    cw = Math.round(w * dpr); ch = Math.round(h * dpr);
    canvas.width = cw; canvas.height = ch;
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    const next = scale * dpr;
    if (!atlas || Math.abs(next - ps) > 0.01) {
      ps = next;
      atlas = buildAtlas(Math.min(...rows.map(r => r.D)) * 0.3 * ps, Math.max(front.D * 1.4, CD.av * 1.2) * ps);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(atlas.img, 0, 0, 2, 2);
    }
    render();
  };

  const sr = el('ul', 'sr-only', null, '<li>1,284 backed, 1,284 suggestions, 318 questions.</li><li>Sentiment Overview: 44% nice to have, 38% need it, 18% show support.</li><li>Who’s Buying: software and tech 27%, students 18%.</li><li>Top reason to back: “It does a job I do by hand today”, 31%.</li><li>Most backers currently use a workaround they made themselves, 38%.</li><li>A user recommendation: “Do the daily job in two clicks, not ten.”</li><li>A question: “Can I bring in the data I already have?”</li>');
  mid.appendChild(sr);

  const probe = t => { rec = []; tl.seek(t, false); render(); const out = rec; rec = null; return out; };
  const resolveAt = Object.fromEntries(Object.entries(plans).map(([k, p]) => [k, p.at]));
  /* the sentence's own extent (its words, not the headline's box), padded — where an orbiting chart fades */
  let textL = Infinity, textR = -Infinity;
  for (const w of h2.querySelectorAll('.w')) { textL = Math.min(textL, w.offsetLeft); textR = Math.max(textR, w.offsetLeft + w.offsetWidth); }
  const h2L = cx - L.head.w / 2;
  const orbitKit = {
    minis: L.ring.map(key => minis[key]).filter(Boolean),
    cx, cy: L.head.cy, rx: L.orbit.rx, ry: L.orbit.ry,
    band: {
      /* owner: the charts "get too close to the words while spinning" — they start fading this far off */
      left: (Number.isFinite(textL) ? h2L + textL : h2L) - 30, right: (Number.isFinite(textR) ? h2L + textR : h2L + L.head.w) + 30,
      top: L.head.cy - h2.offsetHeight / 2 - 46, bottom: L.head.cy + h2.offsetHeight / 2 + 46,
    },
  };
  return { L, layers: [back, mid], tl, draw: render, size, faces, probe, quality, sentinel, resolveAt, orbitKit };
}

/* ── Fit, play once, hold ─────────────────────────────────────────────────────────────────── */
/* Phones (owner: "fill the screen and be bigger"): the stage is the section's full width, and the phone layout is
   squeezed vertically to the height left under the navbar — measured on the small viewport (100svh), which doesn't
   change as Safari's address bar slides, so scrolling never rebuilds the scene. Cached by that height. */
let svhProbe = null;
const smallVH = () => {
  if (!svhProbe) {
    svhProbe = document.createElement('div');
    svhProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
    document.body.appendChild(svhProbe);
  }
  return svhProbe.offsetHeight || window.innerHeight;
};
const phoneLayouts = new Map();
function phoneLayout() {
  const w = Math.min(section.clientWidth, PHONE.maxW) || PHONE.W;
  const avail = Math.max(420, smallVH() - navH());
  const H = Math.round(Math.min(780, Math.max(560, (avail * PHONE.W) / w)) / 8) * 8;
  let L = phoneLayouts.get(H);
  if (!L) {
    const f = H / PHONE.H;
    L = {
      ...PHONE, H,
      head: { ...PHONE.head, cy: PHONE.head.cy * f },
      card: { ...PHONE.card, y: PHONE.card.y * f },
      rows: PHONE.rows.map(r => ({ ...r, y: r.y * f })),
      charts: Object.fromEntries(Object.entries(PHONE.charts).map(([k, [x, y, sc]]) => [k, [x, y * f, sc]])),
      orbit: { ...PHONE.orbit, ry: PHONE.orbit.ry * f },
    };
    phoneLayouts.set(H, L);
  }
  return L;
}
function layoutNow() {
  const w = section.clientWidth;
  if (w <= 600) return phoneLayout();
  if (w <= 1100 && window.innerHeight > window.innerWidth) return TABLET;
  return DESK;
}
/* The stage's width: the section's (capped), or less, so the whole stage fits on screen under the navbar. */
const navH = () => document.querySelector('[data-nav]')?.offsetHeight || 0;
const stageW = L => (L.name === 'phone' ? Math.min(section.clientWidth, L.maxW) : Math.min(section.clientWidth, L.maxW, Math.max(260, ((window.innerHeight - navH()) * L.W) / L.H)));
function fit() {
  const L = built.L;
  const w = stageW(L), s = w / L.W, h = L.H * s;
  frame.style.width = `${w}px`;
  frame.style.height = `${h}px`;
  built.layers.forEach(l => { l.style.transform = `scale(${s})`; });
  built.size(w, h, s);
}
let io = null;
function watchStart() {
  if (io) io.disconnect();
  if (reduce || Q.has('t') || scrub || (built && built.tl.progress() === 1)) return;
  /* Start — and, after a pause, resume — only when the middle of the scene, where the story is told, is well on
     screen; never with the section barely in view. */
  io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      if (!started) start();
      else if (built && built.tl.paused() && built.tl.progress() < 1) { built.tl.resume(); hooks.play(); }
    }
  }, { rootMargin: '-12% 0px -12% 0px', threshold: 0.99 }); /* was 1: a 2px marker inside a scaled stage reads 0.9999998 visible at fractional offsets and never fired */
  io.observe(built.sentinel);
}
function finished() {
  if (io) io.disconnect();
  hooks.done();
  startOrbit();
}
/* Owner (2026-12-09): the charts "spin around" the sentence once the story has told it. Each eases from where the
   story left it onto an oval around the words, into an evenly spaced slot measured along the oval (so however the
   oval bends, neighbours never touch), and they all travel it at one speed — a full turn in 44s. Where a chart would
   cross the sentence's band it fades and shrinks a little, so the words always stay clear. Transforms and opacity
   only; it rests while the section is off screen. */
let orbitTick = null, orbitIO = null, orbitOn = false;
function stopOrbit() {
  if (orbitTick) gsap.ticker.remove(orbitTick);
  orbitTick = null;
  if (orbitIO) orbitIO.disconnect();
  orbitIO = null;
}
function startOrbit() {
  if (reduce || !built || orbitTick || !built.orbitKit) return;
  const { minis: list, cx, cy, rx, ry, band } = built.orbitKit;
  if (!list.length) return;
  const N = 720, S = new Float32Array(N + 1);
  for (let i = 1; i <= N; i++) {
    const a0 = ((i - 1) / N) * 2 * Math.PI, a1 = (i / N) * 2 * Math.PI;
    S[i] = S[i - 1] + Math.hypot(rx * (Math.cos(a1) - Math.cos(a0)), ry * (Math.sin(a1) - Math.sin(a0)));
  }
  const P = S[N];
  const thetaAt = d => {
    const v = ((d % P) + P) % P;
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= v) lo = m; else hi = m; }
    return ((lo + (v - S[lo]) / (S[hi] - S[lo] || 1)) / N) * 2 * Math.PI;
  };
  const arcOf = th => {
    const u = ((((th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI)) * N, i = Math.min(N - 1, Math.floor(u));
    return S[i] + (S[i + 1] - S[i]) * (u - i);
  };
  const items = list.map(m => {
    const w = m.box.offsetWidth, h = m.box.offsetHeight, x0 = m.origin.x + w / 2, y0 = m.origin.y + h / 2;
    return { m, w, h, x0, y0, th0: Math.atan2((y0 - cy) / ry, (x0 - cx) / rx),
      set: { x: gsap.quickSetter(m.box, 'x', 'px'), y: gsap.quickSetter(m.box, 'y', 'px'), o: gsap.quickSetter(m.box, 'opacity'), s: gsap.quickSetter(m.box, 'scale') } };
  });
  const s0 = arcOf(items[0].th0);
  items.forEach((it, i) => { it.slot = s0 + (i * P) / items.length; });
  const VEL = P / 44, EASE_IN = 1.6;
  let t = 0;
  orbitTick = (time, dt) => {
    if (!orbitOn) return;
    t += Math.min(dt, 100) / 1000;
    const blend = smooth(Math.min(1, t / EASE_IN));
    for (const it of items) {
      const th = thetaAt(it.slot + VEL * t);
      const x = it.x0 + (cx + rx * Math.cos(th) - it.x0) * blend;
      const y = it.y0 + (cy + ry * Math.sin(th) - it.y0) * blend;
      const crossX = Math.min(x + it.w / 2, band.right) - Math.max(x - it.w / 2, band.left) > 0;
      const ov = crossX ? Math.max(0, Math.min(y + it.h / 2, band.bottom) - Math.max(y - it.h / 2, band.top)) : 0;
      const vis = 1 - smooth(Math.min(1, ov / (it.h * 0.35)));
      it.set.x(x - it.x0 + (it.x0 - it.w / 2 - it.m.origin.x));
      it.set.y(y - it.y0 + (it.y0 - it.h / 2 - it.m.origin.y));
      it.set.o(vis);
      it.set.s(0.88 + 0.12 * vis);
    }
  };
  orbitIO = new IntersectionObserver(([e]) => { orbitOn = e.isIntersecting; }, { threshold: 0 });
  orbitIO.observe(section);
  gsap.ticker.add(orbitTick);
}
/* The story's pace. The site speeds it up when the visitor tries to scroll on while it plays (hurry), so holding
   the page never feels stuck: their push fast-forwards the story instead. */
let pace = 1;
function hurry() {
  if (!built || !started || built.tl.progress() === 1) return;
  pace = Math.min(5, pace < 1.5 ? 2.6 : pace * 1.7);
  built.tl.timeScale(pace);
}
/* Scroll-driven mode: where the page's scroll wants the story to be. */
let wantP = 0;
function seek(p) {
  wantP = Math.min(1, Math.max(0, p));
  if (!built || reduce) return;
  built.tl.progress(wantP, false);
  built.draw();
}
function rebuild() {
  const at = built ? built.tl.time() : 0;
  const done = built ? built.tl.progress() === 1 : false;
  const was = built && built.tl.isActive();
  if (built) built.tl.kill();
  stopOrbit();
  built = build(layoutNow());
  built.tl.timeScale(pace);
  fit();
  if (scrub && !reduce) { built.tl.progress(wantP, false); built.draw(); return; }
  if (reduce || done) { built.tl.progress(1, false); built.draw(); if (done) startOrbit(); }
  else if (at > 0) { built.tl.seek(at, false); built.draw(); if (was) built.tl.play(); }
  watchStart();
}
/* If the section leaves the screen mid-story (scrolled back up), the story waits; it goes on when its middle is
   back on screen (watchStart). */
let seen = null;
function watchVisible() {
  if (seen) return;
  seen = new IntersectionObserver(entries => {
    const e = entries[entries.length - 1];
    if (!started || !built || built.tl.progress() === 1) return;
    if (!e.isIntersecting && !built.tl.paused()) { built.tl.pause(); hooks.pause(); }
  }, { threshold: 0 });
  seen.observe(section);
}
/* Play only once the browser has painted the section for the first time, so the opening frames don't stutter. */
let warm = false, wanted = false;
function start() {
  if (started || reduce) return;
  if (!warm) { wanted = true; return; }
  started = true;
  built.tl.play(0);
  hooks.play();
  watchVisible();
  watchPace();
}
function watchPace() {
  const gaps = [];
  const tick = (time, dt) => {
    gaps.push(dt);
    if (gaps.length < 30) return;
    gsap.ticker.remove(tick);
    const g = gaps.slice(4).sort((a, b) => a - b);
    if (g[g.length >> 1] > 22 && !built.quality.low) { built.quality.low = true; fit(); }
  };
  gsap.ticker.add(tick);
}

const ready = Promise.all([
  document.fonts.load('500 56px Satoshi'), document.fonts.load('700 56px Satoshi'), document.fonts.load('400 20px Satoshi'), document.fonts.load('600 20px Satoshi'),
  ...photoImgs.map(i => i.decode().catch(() => {})),
]);
/* Hold the section's room before anything loads: its height comes from the stage's shape. */
(() => { const L = layoutNow(); const w = stageW(L); frame.style.width = `${w}px`; frame.style.height = `${(L.H * w) / L.W}px`; })();

ready.then(() => {
  built = build(layoutNow());
  fit();
  const refit = () => {
    if (!built) return;
    if (layoutNow() !== built.L) rebuild(); else fit();
  };
  new ResizeObserver(refit).observe(section);
  window.addEventListener('resize', refit);
  const settle = () => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { warm = true; if (wanted) start(); }, 250)));
  if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle, { once: true });
  if (Q.has('t')) { built.tl.seek(parseFloat(Q.get('t')) || 0, false); built.draw(); return; }
  if (reduce) { built.tl.progress(1, false); built.draw(); return; }
  if (scrub) { seek(wantP); return; }
  watchStart();
});


return { seek, hurry };
}
