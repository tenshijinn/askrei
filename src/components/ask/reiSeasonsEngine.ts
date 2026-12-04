// @ts-nocheck
/* Rei "four seasons" scene, ASCII rendering — ported from the standalone
   rei-four-seasons artwork. Only the landscape scene is kept; the HUD, QR,
   camera tracking and the second (room) scene are left out. */
import * as THREE from "three";

export function createReiSeasons(canvas, reiSrc, { animate = true, onReady } = {}) {
let disposed = false, raf = 0;
const isTouch = window.matchMedia('(pointer: coarse)').matches;
const P = { cell: isTouch ? 6 : 7, mode: 1, full: false, haze: .38, glow: .4 };   // mode 1 = ASCII glyphs
let dprCap = isTouch ? 1.5 : 2;
const DW = 1600, DH = 900;                            // design space (matches the artwork's framing)
const REI = { x: 527, y: 292, w: 559, h: 609, orbX: .387, orbY: .55 };
const SUN = { x: 1250, y: 300 };                      // sunset light, behind the right hills

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const sstep = (a, b, x) => smooth((x - a) / (b - a));
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

/* --- value noise + fractal noise (used to paint every surface) --- */
const NR = rng(4242), PERM = new Uint8Array(512), VAL = new Float32Array(256);
for (let i = 0; i < 256; i++) { PERM[i] = i; VAL[i] = NR(); }
for (let i = 255; i > 0; i--) { const j = (NR() * (i + 1)) | 0; [PERM[i], PERM[j]] = [PERM[j], PERM[i]]; }
for (let i = 0; i < 256; i++) PERM[i + 256] = PERM[i];
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), X = xi & 255, Y = yi & 255;
  const a = VAL[PERM[PERM[X] + Y]], b = VAL[PERM[PERM[X + 1] + Y]], c = VAL[PERM[PERM[X] + Y + 1]], d = VAL[PERM[PERM[X + 1] + Y + 1]];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct = 4) { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); n += a; a *= .5; f *= 2.03; } return s / n; }
const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

/* =====================================================================
   1. SEASONS — painting palettes, timing and conditions
   ===================================================================== */
const T_SEASON = 7, T_CHANGE = 1.6;
const SEASON_NAMES = ['spring', 'summer', 'autumn', 'winter'], SEASON_KANJI = ['春', '夏', '秋', '冬'];
const PAL = [
  { // spring — the artwork itself: lilac-grey sky, peach sunset, deep greens, blossom
    skyTop:[82,88,110], skyMid:[132,126,148], horizon:[226,164,146], sunCore:[255,212,182], cloudLit:[246,184,160], cloudDark:[100,98,122], cover:.5,
    ridge3:[150,146,160], ridge2:[112,116,132], ridge1:[70,84,88], fog:[150,148,162],
    gDark:[20,38,22], gMid:[44,74,36], gLit:[96,126,58], gRim:[200,196,130], flowerA:[234,202,92], flowerB:[242,236,232], flowers:1, snow:0,
    tint:[255,200,200,.05], dark:[18,14,20] },
  { // summer — warmer, bluer sky, lush
    skyTop:[62,96,140], skyMid:[148,172,196], horizon:[255,218,170], sunCore:[255,240,204], cloudLit:[255,240,216], cloudDark:[146,156,178], cover:.58,
    ridge3:[160,176,196], ridge2:[116,136,156], ridge1:[64,96,88], fog:[176,190,202],
    gDark:[18,48,18], gMid:[48,96,32], gLit:[126,168,58], gRim:[236,222,142], flowerA:[250,212,68], flowerB:[255,255,240], flowers:.8, snow:0,
    tint:[255,222,170,.07], dark:[14,20,14] },
  { // autumn — amber light, ochre fields, fiery trees
    skyTop:[62,50,76], skyMid:[146,102,108], horizon:[255,146,86], sunCore:[255,196,128], cloudLit:[255,164,108], cloudDark:[90,68,88], cover:.47,
    ridge3:[150,118,124], ridge2:[118,96,106], ridge1:[78,64,68], fog:[170,128,124],
    gDark:[42,36,18], gMid:[100,88,38], gLit:[172,140,62], gRim:[255,190,110], flowerA:[200,96,36], flowerB:[150,58,26], flowers:.8, snow:0,
    tint:[255,150,90,.09], dark:[24,14,8] },
  { // winter — overcast, blue shadows on snow
    skyTop:[52,60,78], skyMid:[126,138,156], horizon:[214,216,226], sunCore:[244,236,232], cloudLit:[234,232,236], cloudDark:[118,126,144], cover:.38,
    ridge3:[188,194,206], ridge2:[158,168,184], ridge1:[118,130,148], fog:[190,198,210],
    gDark:[118,134,160], gMid:[196,206,222], gLit:[236,240,248], gRim:[255,240,226], flowerA:[255,255,255], flowerB:[150,160,150], flowers:0, snow:1,
    tint:[170,192,232,.16], dark:[12,16,26] },
];
const COND = [
  [ { name:'blossom breeze', petals:1, rain:0, mist:.2, beams:.35, fireflies:0, leaves:0, snow:0, stars:0, dark:0, wind:.7 },
    { name:'spring shower',  petals:.35, rain:1, mist:.55, beams:0, fireflies:0, leaves:0, snow:0, stars:0, dark:.3, wind:.35 } ],
  [ { name:'golden hour',    petals:0, rain:0, mist:.1, beams:1, fireflies:.25, leaves:0, snow:0, stars:0, dark:0, wind:.3 },
    { name:'warm dusk',      petals:0, rain:0, mist:.2, beams:0, fireflies:1, leaves:0, snow:0, stars:.45, dark:.38, wind:.2 } ],
  [ { name:'gusty leaves',   petals:0, rain:0, mist:.1, beams:.3, fireflies:0, leaves:1, snow:0, stars:0, dark:.05, wind:1.5 },
    { name:'misty morning',  petals:0, rain:0, mist:1, beams:.15, fireflies:0, leaves:.5, snow:0, stars:0, dark:.12, wind:.4 } ],
  [ { name:'snowfall',       petals:0, rain:0, mist:.35, beams:0, fireflies:0, leaves:0, snow:1, stars:0, dark:.12, wind:.5 },
    { name:'frost night',    petals:0, rain:0, mist:.15, beams:0, fireflies:0, leaves:0, snow:.3, stars:1, dark:.48, wind:.2 } ],
];
const WX_KEYS = ['petals','rain','mist','beams','fireflies','leaves','snow','stars','dark','wind'];
const S = { w: [1,0,0,0], k: 0, next: 1, m: 0, p: 0, wx: {}, cond: COND[0][0], forced: null };
let seasonOffset = 0;
const variantFor = (season, t) => (Math.floor(t / (4 * T_SEASON)) + season) % 2;
function updateSeasons(t) {
  t += seasonOffset;
  if (S.forced) { S.k = S.forced.k; S.next = (S.k + 1) % 4; S.m = 0; S.p = .5; }
  else { const k = Math.floor(t / T_SEASON) % 4, local = t % T_SEASON;
    S.k = k; S.next = (k + 1) % 4; S.m = smooth((local - (T_SEASON - T_CHANGE)) / T_CHANGE); S.p = local / T_SEASON; }
  S.w = [0, 0, 0, 0]; S.w[S.k] = 1 - S.m; S.w[S.next] += S.m;
  const a = S.forced ? COND[S.k][S.forced.v] : COND[S.k][variantFor(S.k, t)], b = COND[S.next][variantFor(S.next, t + T_SEASON)];
  S.cond = a; for (const key of WX_KEYS) S.wx[key] = a[key] * (1 - S.m) + b[key] * S.m;
}
const wcol = (key) => { const o = [0, 0, 0]; for (let i = 0; i < 4; i++) { const w = S.w[i]; if (w) { const c = PAL[i][key]; o[0] += c[0] * w; o[1] += c[1] * w; o[2] += c[2] * w; } } return o; };

/* =====================================================================
   2. TERRAIN SHAPES (from the artwork's composition)
   ===================================================================== */
const ridge = (base, amp, f, seed) => (x) => base + amp * (fbm(x * f + seed, seed * .37, 5) - .5) * 2;
const H = {
  r3: ridge(282, 34, .0026, 3.1), r2: ridge(312, 42, .0031, 7.7), r1: ridge(352, 48, .0036, 12.3),
  far:    (x) => 418 + 22 * Math.sin(x * .0052 + .3) + 12 * Math.sin(x * .014 + 2) + 10 * (fbm(x * .01, 4.4, 3) - .5),
  meadow: (x) => 522 + 58 * smooth((x - 380) / 520) - 40 * Math.exp(-(((x - 180) / 260) ** 2)) + 10 * (fbm(x * .008, 9.1, 3) - .5),
  right:  (x) => 652 - 212 * smooth((x - 720) / 760) + 12 * (fbm(x * .006, 2.2, 3) - .5) * 2,
  fore:   (x) => 692 + 70 * smooth((x - 200) / 900) - 30 * Math.exp(-(((x - 1400) / 300) ** 2)) + 8 * (fbm(x * .012, 6.6, 3) - .5),
};

/* =====================================================================
   3. TREES — skeleton + leaf clusters, painted into sprites per state
   states: 0 spring · 1 summer · 2 autumn · 3 late autumn · 4 winter
   ===================================================================== */
const TREE_DEFS = [
  // x, layer, height, kind, seed, spread, lean, flatten, gnarl
  [470, 'far', 58, 'pink', 11, .7, 0, .8, .2], [655, 'far', 44, 'green', 12, .7, 0, .8, .2], [92, 'far', 42, 'green', 13, .7, .05, .8, .2],
  [178, 'meadow', 228, 'white', 21, .78, -.14, .72, .9], [302, 'meadow', 118, 'green', 22, .7, .04, .78, .5],
  [522, 'meadow', 152, 'white', 23, .72, .12, .74, .6], [626, 'meadow', 86, 'green', 24, .7, 0, .8, .4],
  [1110, 'right', 252, 'fruit', 31, .8, .02, .66, .5], [1488, 'right', 172, 'green', 32, .76, -.03, .7, .5], [1650, 'right', 124, 'green', 33, .72, 0, .74, .4],
];
const TS = .62;   // sprite pixels per design unit (supersampled; downscaled when drawn)

function buildTree([x, layer, h, kind, seed, spread, lean, flat, gnarl]) {
  const r = rng(seed), y = H[layer](x) + 3, segs = [], clusters = [];
  function grow(x1, y1, ang, len, w, d) {
    // slightly curved limb: split into two halves with a kink
    const kink = (r() - .5) * .5 * gnarl;
    const xm = x1 + Math.cos(ang + kink) * len * .5, ym = y1 + Math.sin(ang + kink) * len * .5 * (d ? flat + .2 : 1);
    const x2 = xm + Math.cos(ang - kink * .6) * len * .5, y2 = ym + Math.sin(ang - kink * .6) * len * .5 * (d ? flat + .2 : 1);
    segs.push({ x1, y1, x2: xm, y2: ym, w1: w, w2: w * .86, d }, { x1: xm, y1: ym, x2, y2, w1: w * .86, w2: w * .72, d });
    if (d >= 2) {
      clusters.push({ x: x2, y: y2 - len * .15, r: h * (.06 + r() * .07) * (d >= 4 ? .9 : 1.2), d });
      if (d >= 3) for (let q = 0, nq = 1 + (r() * 3 | 0); q < nq; q++) {   // clumps of clumps
        const a2 = ang + (r() - .5) * 2.2, dd = h * (.05 + r() * .07);
        clusters.push({ x: x2 + Math.cos(a2) * dd, y: y2 + Math.sin(a2) * dd * .7 - h * .02, r: h * (.04 + r() * .05), d: d + 1 });
      }
    }
    if (d >= 6 || len < h * .045) return;
    const kids = d === 0 ? 3 : 2 + (r() < .4 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const a = ang + (k - (kids - 1) / 2) * spread * (.6 + r() * .7) + (r() - .5) * .4 * (1 + gnarl);
      grow(x2, y2, a * .85 + (-Math.PI / 2) * .15, len * (.62 + r() * .18), w * .62, d + 1);
    }
  }
  grow(x, y, -Math.PI / 2 + lean, h * .36, h * .1, 0);
  // bounding box (design units)
  let x0 = 1e9, y0 = 1e9, x1 = -1e9;
  for (const s of segs) { x0 = Math.min(x0, s.x1, s.x2); x1 = Math.max(x1, s.x1, s.x2); y0 = Math.min(y0, s.y1, s.y2); }
  for (const c of clusters) { x0 = Math.min(x0, c.x - c.r * 1.3); x1 = Math.max(x1, c.x + c.r * 1.3); y0 = Math.min(y0, c.y - c.r * 1.3); }
  x0 -= 6; x1 += 6; y0 -= 6;
  const bx = { x: x0, y: y0, w: x1 - x0, h: y + 8 - y0 };
  const cx = clusters.reduce((s, c) => s + c.x, 0) / Math.max(1, clusters.length), cy = clusters.reduce((s, c) => s + c.y, 0) / Math.max(1, clusters.length);
  const spanR = Math.max(...clusters.map(c => Math.hypot(c.x - cx, (c.y - cy) * 1.4) + c.r), 1);
  return { x, y, h, kind, layer, segs, clusters, bx, cx, cy, spanR, seed, phase: r() * 6.28, sprites: [], tmp: null };
}

// colour sets per state/kind: [dark, mid, light, rim]
const LEAF = {
  0: { pink: [[132,66,88],[214,132,160],[246,192,212],[255,228,232]], white: [[150,138,140],[222,210,210],[250,244,240],[255,244,232]],
       green: [[34,58,28],[78,112,48],[138,166,78],[224,214,146]], fruit: [[34,58,28],[78,112,48],[138,166,78],[224,214,146]] },
  1: { all: [[20,44,20],[46,88,34],[98,142,56],[236,220,152]] },
  2: { sets: [ [[138,52,18],[208,104,34],[246,166,68],[255,212,140]], [[110,28,22],[178,54,34],[230,106,58],[255,186,130]],
               [[140,102,26],[210,164,48],[246,212,104],[255,232,160]] ] },
};
const BARK = { dark: [30, 24, 20], mid: [58, 46, 38], lit: [128, 100, 80] };

function paintTreeSprite(tr, state) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(tr.bx.w * TS); c.height = Math.ceil(tr.bx.h * TS);
  const g = c.getContext('2d'); g.setTransform(TS, 0, 0, TS, -tr.bx.x * TS, -tr.bx.y * TS);
  const r = rng(tr.seed * 7 + state);
  const winter = state === 4, late = state === 3;
  // --- limbs: tapered, dark body + warm rim light on the sun side ---
  const limb = (s, w1, w2, ox, oy) => {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    g.beginPath(); g.moveTo(s.x1 + nx * w1 / 2 + ox, s.y1 + ny * w1 / 2 + oy); g.lineTo(s.x2 + nx * w2 / 2 + ox, s.y2 + ny * w2 / 2 + oy);
    g.lineTo(s.x2 - nx * w2 / 2 + ox, s.y2 - ny * w2 / 2 + oy); g.lineTo(s.x1 - nx * w1 / 2 + ox, s.y1 - ny * w1 / 2 + oy); g.closePath(); g.fill();
  };
  const showTwigs = winter || late;
  for (const s of tr.segs) { if (s.d >= 5 && !showTwigs) continue;
    g.fillStyle = rgba(winter ? [36, 30, 28] : BARK.dark); limb(s, Math.max(.6, s.w1), Math.max(.5, s.w2), 0, 0); }
  // trunk flare
  g.fillStyle = rgba(BARK.dark); g.beginPath(); g.ellipse(tr.x, tr.y - 2, tr.h * .075, tr.h * .03, 0, 0, 6.283); g.fill();
  for (const s of tr.segs) { if (s.d > 3) continue;   // rim light (sun is to the right, behind)
    g.fillStyle = rgba(winter ? [150, 140, 138] : BARK.lit, .55); limb(s, s.w1 * .28, s.w2 * .28, s.w1 * .3, 0); }
  for (const s of tr.segs) { if (s.d > 2) continue;   // bark texture streaks
    g.strokeStyle = rgba(BARK.mid, .6); g.lineWidth = Math.max(.6, s.w1 * .12);
    for (let i = 0; i < 3; i++) { const o = (r() - .5) * s.w1 * .6; g.beginPath(); g.moveTo(s.x1 + o, s.y1); g.lineTo(s.x2 + o * .7, s.y2); g.stroke(); } }
  if (winter) {   // snow resting on the upper edges of the limbs
    for (const s of tr.segs) { if (s.d > 4) continue; const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy) || 1;
      if (Math.abs(dy / L) > .85) continue;
      g.fillStyle = 'rgba(238,242,250,.95)'; limb(s, s.w1 * .4, s.w2 * .35, 0, -s.w1 * .45); }
    for (const cl of tr.clusters) if (cl.d <= 3 && r() < .5) { g.fillStyle = 'rgba(240,244,252,.9)'; g.beginPath(); g.ellipse(cl.x, cl.y + cl.r * .3, cl.r * .25, cl.r * .1, 0, 0, 6.283); g.fill(); }
    return c;
  }
  // --- canopy: thousands of leaf dabs, lit like soft spheres + warm rim from the sunset ---
  let sets;
  if (state === 0) sets = [LEAF[0][tr.kind]];
  else if (state === 1) sets = [LEAF[1].all];
  else sets = LEAF[2].sets;
  const density = state === 0 ? (tr.kind === 'green' || tr.kind === 'fruit' ? .82 : .95) : state === 1 ? 1 : state === 2 ? .9 : .32;
  const Lx = .62, Ly = -.78;   // light direction (up-right)
  const order = tr.clusters.slice().sort((a, b) => (b.y - a.y) || (a.x - b.x));   // lower/back first
  const dabs = [];
  for (const cl of order) {
    if (r() > density + .05) continue;
    const set = sets[(sets.length > 1) ? Math.floor(hash2(cl.x | 0, cl.y | 0) * sets.length) : 0];
    const n = Math.round((cl.r * cl.r * TS * TS) / 1.9 * (state === 3 ? .45 : 1));
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, rr = Math.sqrt(r()) * cl.r * 1.05;
      const px = cl.x + Math.cos(a) * rr, py = cl.y + Math.sin(a) * rr * .82;
      if (r() > density) continue;
      const nx = (px - cl.x) / cl.r, ny = (py - cl.y) / cl.r;
      let lam = clamp(.5 + .62 * (nx * Lx + ny * Ly) + .12 * (1 - Math.hypot(nx, ny)), 0, 1);
      lam = lam * lam * (3 - 2 * lam);
      if (rr > cl.r * .8 && r() < .35) continue;                       // lacy, broken silhouette
      const inner = clamp(Math.hypot(px - tr.cx, (py - tr.cy) * 1.4) / tr.spanR, 0, 1);   // interior is darker
      const below = clamp((py - (tr.cy - tr.h * .1)) / (tr.h * .35), 0, 1);
      const ao = (.5 + .5 * inner) * (1 - below * .45);
      const rim = Math.max(0, nx * Lx + ny * Ly) ** 3 * (rr / cl.r) * (py < tr.cy ? 1 : .5);
      let col = lam < .5 ? mix3(set[0], set[1], lam * 2) : mix3(set[1], set[2], (lam - .5) * 2);
      col = col.map(v => v * ao);
      col = mix3(col, set[3], clamp(rim * .9, 0, .85));
      const j = (r() - .5) * 22;
      if (state === 0 && (tr.kind === 'pink' || tr.kind === 'white') && r() < .16) col = mix3([70, 100, 50], [130, 160, 76], lam);   // young leaves among blossom
      dabs.push([px, py, (.8 + r() * 1.1) / TS * 1.25, col[0] + j, col[1] + j, col[2] + j * .6, lam]);
    }
    // fruit/blossom specks on the big right tree (spring/summer)
    if (tr.kind === 'fruit' && state <= 1) for (let i = 0; i < (r() < .22 ? 1 : 0); i++) {
      const a = r() * 6.283, rr = Math.sqrt(r()) * cl.r; dabs.push([cl.x + Math.cos(a) * rr, cl.y + Math.sin(a) * rr * .8, .9 / TS, 168, 52, 40, 2]);
    }
  }
  dabs.sort((a, b) => a[6] - b[6]);   // shadows first, highlights on top
  for (const d of dabs) { g.fillStyle = `rgb(${d[3] | 0},${d[4] | 0},${d[5] | 0})`; g.beginPath(); g.arc(d[0], d[1], d[2], 0, 6.283); g.fill(); }
  return c;
}

/* =====================================================================
   4. PAINTED PLATES — sky, ridges, hills: per-pixel painting with noise,
   slope lighting, crest glow, cloud shadows, haze. Noise fields are
   computed once per layer; each season only re-colours them.
   ===================================================================== */
const PS = .34, M = 130;                                     // plate px per design unit, overscan margin
const PW = Math.ceil((DW + 2 * M) * PS), PH = Math.ceil((DH + 2 * M) * PS);
const LAYERS = [ // key, depth, haze amount
  ['sky', 0, 0], ['ridges', .1, 0], ['far', .22, .34], ['meadow', .4, .12], ['right', .55, .06], ['fore', .75, 0],
];
const LAYER_DEPTH = { sky: 0, ridges: .1, far: .22, meadow: .4, right: .55, fore: .75, rei: 1, front: 1.15, lanterns: .3 };
const PLATES = {};          // PLATES[key][season] = canvas
let TREES = [];

function newPlate() { const c = document.createElement('canvas'); c.width = PW; c.height = PH; return c; }
const toDesign = (i, j) => [i / PS - M, j / PS - M];

function paintSky(season, fields) {
  const p = PAL[season], c = newPlate(), g = c.getContext('2d'), img = g.createImageData(PW, PH), d = img.data;
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const k = j * PW + i, [x, y] = toDesign(i, j);
    // gradient: top → lilac → horizon glow
    let col = y < 170 ? mix3(p.skyTop, p.skyMid, sstep(-120, 170, y)) : mix3(p.skyMid, p.horizon, sstep(170, 420, y));
    const sd = Math.hypot((x - SUN.x) * .8, (y - SUN.y) * 1.6);
    col = mix3(col, p.sunCore, Math.exp(-sd / 230) * .75);
    // streaky clouds lit from below by the low sun
    const dens = fields.cloud[k], under = fields.under[k];
    const cov = sstep(p.cover, p.cover + .2, dens);
    if (cov > 0) {
      const sunNear = Math.exp(-Math.hypot(x - SUN.x, (y - SUN.y) * 2) / 520);
      let cc = mix3(p.cloudDark, p.cloudLit, clamp(sunNear * 1.3 + under * .9 - .1, 0, 1));
      cc = mix3(cc, mix3(p.cloudDark, p.skyMid, .5), sstep(.85, .2, sunNear) * .3);
      col = mix3(col, cc, cov * .88);
    }
    const gr = (hash2(i, j) - .5) * 5;
    d[k * 4] = col[0] + gr; d[k * 4 + 1] = col[1] + gr; d[k * 4 + 2] = col[2] + gr; d[k * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
function skyFields() {
  const cloud = new Float32Array(PW * PH), under = new Float32Array(PW * PH);
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const [x, y] = toDesign(i, j), k = j * PW + i;
    const band = Math.exp(-(((y - 215) / 120) ** 2)) + .45 * Math.exp(-(((y - 80) / 70) ** 2));
    const warp = fbm(x * .002, y * .006, 3) * 2.2;
    const n = fbm(x * .0019 + warp, y * .0105, 5);
    cloud[k] = n * band * 1.25;
    under[k] = clamp((n - fbm(x * .0019 + warp, (y - 9) * .0105, 5)) * 9, 0, 1);   // brighter on the underside
  }
  return { cloud, under };
}

function paintRidges(season, f) {
  const p = PAL[season], c = newPlate(), g = c.getContext('2d'), img = g.createImageData(PW, PH), d = img.data;
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const k = j * PW + i, [x, y] = toDesign(i, j);
    const h3 = f.h3[i], h2 = f.h2[i], h1 = f.h1[i];
    if (y < h3 - 2) continue;
    let col, depth, a = 1;
    if (y >= h1) { depth = y - h1; col = mix3(p.ridge1, p.fog, sstep(0, 140, depth) * .55); a = clamp((y - h1) * PS + 1, 0, 1);
      col = col.map(v => v * (.86 + .22 * f.tex[k])); }
    else if (y >= h2) { depth = y - h2; col = mix3(p.ridge2, p.fog, sstep(0, 90, depth) * .6); col = col.map(v => v * (.92 + .12 * f.tex[k])); }
    else { depth = y - h3; col = mix3(p.ridge3, p.fog, sstep(0, 60, depth) * .5); }
    // light catches the crest of each ridge (sunset behind)
    const crest = Math.exp(-depth / 7) * Math.exp(-Math.abs(x - SUN.x) / 700);
    col = mix3(col, p.horizon, crest * .45);
    if (p.snow) { const sn = sstep(.45, .6, f.tex[k] * .6 + .5 - depth / 120); col = mix3(col, [232, 236, 244], sn * .75); }
    const gr = (hash2(i, j) - .5) * 4;
    d[k * 4] = col[0] + gr; d[k * 4 + 1] = col[1] + gr; d[k * 4 + 2] = col[2] + gr; d[k * 4 + 3] = 255 * (y >= h3 ? 1 : 0);
  }
  g.putImageData(img, 0, 0); return c;
}
function ridgeFields() {
  const h3 = new Float32Array(PW), h2 = new Float32Array(PW), h1 = new Float32Array(PW), tex = new Float32Array(PW * PH);
  for (let i = 0; i < PW; i++) { const [x] = toDesign(i, 0); h3[i] = H.r3(x); h2[i] = H.r2(x); h1[i] = H.r1(x); }
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) { const [x, y] = toDesign(i, j); tex[j * PW + i] = fbm(x * .04, y * .05, 3); }
  return { h3, h2, h1, tex };
}

// Ground: rolling grass/snow with slope light, crest rim glow, cloud shadows, tree shadows, flowers
function groundFields(key) {
  const fn = H[key], n = PW * PH;
  const surf = new Float32Array(PW), slope = new Float32Array(PW);
  for (let i = 0; i < PW; i++) { const [x] = toDesign(i, 0); surf[i] = fn(x); slope[i] = (fn(x + 5) - fn(x - 5)) / 10; }
  const n1 = new Float32Array(n), n2 = new Float32Array(n), cs = new Float32Array(n), sh = new Float32Array(n);
  const trees = TREES.filter(t => t.layer === key);
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const [x, y] = toDesign(i, j); if (y < surf[i] - 3) continue; const k = j * PW + i;
    n1[k] = fbm(x * .0065, y * .022, 4);
    n2[k] = vnoise(x * .5, y * .085) * .6 + vnoise(x * 1.3, y * .3) * .4;   // grass blades: vertical streaks
    cs[k] = sstep(.56, .7, fbm(x * .0024 + 13, y * .006, 3));              // drifting cloud shadow patches
    let s = 0; for (const t of trees) { const ex = (x - (t.x - t.h * .12)) / (t.h * .55), ey = (y - (t.y + t.h * .07)) / (t.h * .1); s = Math.max(s, 1 - smooth(Math.hypot(ex, ey))); }
    sh[k] = s;
  }
  return { surf, slope, n1, n2, cs, sh };
}
function paintGround(key, season, f, haze) {
  const p = PAL[season], c = newPlate(), g = c.getContext('2d'), img = g.createImageData(PW, PH), d = img.data;
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const [x, y] = toDesign(i, j), dep = y - f.surf[i];
    if (dep < -2) continue;
    const k = j * PW + i, a = clamp(dep * PS + .6, 0, 1);
    const depthT = clamp(dep / 240, 0, 1), n1 = f.n1[k], n2 = f.n2[k];
    let lit = .5 + (n1 - .5) * .9 - depthT * .38 - f.slope[i] * .55;
    let col = lit < .5 ? mix3(p.gDark, p.gMid, clamp(lit * 2, 0, 1)) : mix3(p.gMid, p.gLit, clamp((lit - .5) * 2.2, 0, 1));
    col = col.map(v => v * (p.snow ? .95 + .08 * n2 : .84 + .3 * n2));      // grass texture (snow is smoother)
    if (p.snow) {                                                             // grass poking through snow
      if (n1 < .34 && n2 > .55) col = mix3(col, [74, 82, 76], .55);
      if (hash2(i * 3, j * 7) < .004) col = [255, 255, 255];
    }
    const sunSide = Math.exp(-Math.abs(x - SUN.x) / 650);
    const rim = Math.exp(-dep / 9) * (.45 + .55 * sunSide);                     // glowing crest
    col = mix3(col, p.gRim, rim * .6);
    col = col.map(v => v * (1 - f.cs[k] * .22 - f.sh[k] * (p.snow ? .25 : .42)));
    if (p.snow && f.sh[k] > 0) col = mix3(col, [110, 128, 168], f.sh[k] * .35);   // blue snow shadows
    // flowers (spring/summer) or leaf litter (autumn)
    if (p.flowers > 0) { const hsh = hash2(i, j), dens = (.014 + depthT * .022) * p.flowers;
      if (hsh < dens * .7) col = mix3(col, p.flowerA, .85); else if (hsh > 1 - dens * .12) col = mix3(col, p.flowerB, .8); }
    col = col.map(v => v * (1 - sstep(640, 960, y) * .32));            // the near grass falls into shadow
    col = mix3(col, p.fog, haze);
    const gr = (hash2(j, i) - .5) * 6;
    d[k * 4] = col[0] + gr; d[k * 4 + 1] = col[1] + gr; d[k * 4 + 2] = col[2] + gr; d[k * 4 + 3] = 255 * a;
  }
  g.putImageData(img, 0, 0); return c;
}

// Mist texture: soft wisps, drawn over the valleys at runtime
const mistTex = document.createElement('canvas');
function paintMist() {
  mistTex.width = 640; mistTex.height = 120; const g = mistTex.getContext('2d'), img = g.createImageData(640, 120), d = img.data;
  for (let j = 0; j < 120; j++) for (let i = 0; i < 640; i++) {
    const v = sstep(.42, .75, fbm(i * .012, j * .045, 4)) * Math.sin(Math.PI * j / 120) ** 1.5, k = (j * 640 + i) * 4;
    d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = v * 255;
  }
  g.putImageData(img, 0, 0);
}

// Only the opening season is painted before the first frame; the other three
// are painted one small step at a time while the scene is already on screen.
const SEASON_TREE_STATES = [[0], [1], [2, 3], [4]];
let seasonsReady = 0;       // seasons 0..seasonsReady-1 are fully painted
const FIELDS = {};
function seasonSteps(s) {
  const steps = [
    () => { PLATES.sky[s] = paintSky(s, FIELDS.sky); },
    () => { PLATES.ridges[s] = paintRidges(s, FIELDS.ridges); },
  ];
  for (const [key, , haze] of LAYERS.slice(2)) steps.push(() => { PLATES[key][s] = paintGround(key, s, FIELDS[key], haze); });
  for (const tr of TREES) steps.push(() => { for (const st of SEASON_TREE_STATES[s]) tr.sprites[st] = paintTreeSprite(tr, st); });
  return steps;
}
const breathe = () => new Promise(r => setTimeout(r, 0));   // let typing and clicks through between chunks
async function paintFirstSeason() {
  TREES = TREE_DEFS.map(buildTree);
  paintMist();
  FIELDS.sky = skyFields(); FIELDS.ridges = ridgeFields();
  for (const [key] of LAYERS) PLATES[key] = [];
  for (const [key] of LAYERS.slice(2)) FIELDS[key] = groundFields(key);
  const steps = seasonSteps(0);
  for (let i = 0; i < steps.length; i++) { if (i % 3 === 0) { await breathe(); if (disposed) return; } steps[i](); }
  for (const tr of TREES) { tr.tmp = document.createElement('canvas'); tr.tmp.width = tr.sprites[0].width; tr.tmp.height = tr.sprites[0].height; }
  seasonsReady = 1;
}
const idle = () => new Promise(r => window.requestIdleCallback ? window.requestIdleCallback(() => r(), { timeout: 120 }) : setTimeout(r, 30));
async function paintRemainingSeasons() {
  for (let s = 1; s < 4; s++) {
    for (const step of seasonSteps(s)) { await idle(); if (disposed) return; step(); }
    seasonsReady = s + 1;
  }
}

/* =====================================================================
   5. PARTICLES
   ===================================================================== */
const pr = rng(7);
const spawn = (p, top) => { p.x = pr() * 2000 - 200; p.y = top ? -20 - pr() * 200 : pr() * 950; p.s = .6 + pr() * .8; p.ph = pr() * 6.28; return p; };
const pool = (n, f = (p) => spawn(p)) => Array.from({ length: n }, () => f({}));
const PT = { petals: pool(150), leaves: pool(110), snow: pool(280), rain: pool(220),
  fireflies: pool(45, (p) => { spawn(p); p.y = 450 + pr() * 450; return p; }), sparkles: pool(16, (p) => { spawn(p); p.y = 250 + pr() * 500; return p; }) };
const STARS = Array.from({ length: 140 }, () => ({ x: pr() * 2000 - 200, y: pr() * 320 - 60, s: pr(), ph: pr() * 6 }));
const windAt = (t) => S.wx.wind * (.8 * Math.sin(t * .9) + .5 * Math.sin(t * 2.3 + 1)) + S.wx.wind * .6;

/* =====================================================================
   6. HEAD STATE
   ===================================================================== */
const head = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, faces: 0, presence: 0, lastSeen: -99 };

/* =====================================================================
   7. COMPOSITOR — draws the painted layers with parallax each frame
   ===================================================================== */
const sc = document.createElement('canvas'), g1 = sc.getContext('2d');
let g = g1;
const reiImg = new Image(); reiImg.src = reiSrc;
const reiBuf = document.createElement('canvas'), rg = reiBuf.getContext('2d');
const VIEW = { s: 1 };
const NATURE_SCN = { dw: DW, dh: DH, cx: REI.x + REI.w / 2, cy: DH / 2, s: 1, ax: 70, ay: 34 };
let SCN = NATURE_SCN;
function setLayer(depth) {   // depth 0 = far (moves most with you), 1 = Rei (anchor)
  const k = 1 - depth, s = SCN.s * (1 + head.z * .05 * (1 - depth * .6)), W = g.canvas.width, Hh = g.canvas.height;
  const ox = W / 2 - SCN.cx * s + head.x * k * SCN.ax * SCN.s, oy = Hh / 2 - SCN.cy * s + head.y * k * SCN.ay * SCN.s;
  g.setTransform(s, 0, 0, s, ox, oy); return { s, ox, oy };
}
// draw a season-blended plate (current season, next fading in)
function drawPlate(key) {
  const L = PLATES[key]; g.globalAlpha = 1; g.drawImage(L[S.k], -M, -M, PW / PS, PH / PS);
  if (S.m > .001) { g.globalAlpha = S.m; g.drawImage(L[S.next], -M, -M, PW / PS, PH / PS); g.globalAlpha = 1; }
}
function treeStates() {
  const out = new Map();
  const add = (st, w) => { if (w > .001) out.set(st, (out.get(st) || 0) + w); };
  for (const [season, w] of [[S.k, 1 - S.m], [S.next, S.m]]) {
    if (season === 2) { const p = season === S.k ? S.p : 0, q = smooth((p - .35) / .55); add(2, w * (1 - q)); add(3, w * q); }
    else add([0, 1, 2, 4][season], w);
  }
  return out;
}
function drawTrees(layer, t, wind, states) {
  for (const tr of TREES) {
    if (tr.layer !== layer) continue;
    const ent = [...states.entries()];
    let src;
    if (ent.length === 1) src = tr.sprites[ent[0][0]];
    else {   // exact cross-fade: (1-m)·A + m·B, composed additively off-screen
      const tg = tr.tmp.getContext('2d'); tg.globalCompositeOperation = 'source-over'; tg.globalAlpha = 1; tg.clearRect(0, 0, tr.tmp.width, tr.tmp.height);
      tg.globalCompositeOperation = 'lighter';
      for (const [st, w] of ent) { tg.globalAlpha = w; tg.drawImage(tr.sprites[st], 0, 0); }
      tg.globalAlpha = 1; tg.globalCompositeOperation = 'source-over'; src = tr.tmp;
    }
    const shear = wind * .022 * (1 + .35 * Math.sin(t * 1.6 + tr.phase)) * (120 / (tr.h + 60));
    g.save(); g.translate(tr.x, tr.y); g.transform(1, 0, -shear, 1, 0, 0);
    g.drawImage(src, tr.bx.x - tr.x, tr.bx.y - tr.y, tr.bx.w, tr.bx.h); g.restore();
  }
}

const LANTERNS = [
  { x: 330, y: 215, label: 'BOUNTIES', type: 'bounty', ph: 0 },
  { x: 610, y: 150, label: 'DIAMOND SCORE', type: 'diamond', ph: 2 },
  { x: 1400, y: 190, label: 'LEADERBOARD', type: 'ranks', ph: 4 },
];

function paintNature(t, dt) {
  const W = g.canvas.width, Hh = g.canvas.height, wx = S.wx, wind = windAt(t), states = treeStates();
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

  setLayer(LAYER_DEPTH.sky); drawPlate('sky');
  if (wx.stars > .02) for (const s of STARS) { g.fillStyle = `rgba(255,248,240,${wx.stars * s.s * (.35 + .65 * Math.sin(t * 2 + s.ph) ** 2)})`; g.fillRect(s.x, s.y, 2.5, 2.5); }
  setLayer(LAYER_DEPTH.ridges); drawPlate('ridges');
  setLayer(LAYER_DEPTH.far); drawPlate('far'); drawTrees('far', t, wind * .4, states);
  setLayer(LAYER_DEPTH.meadow); drawPlate('meadow'); drawTrees('meadow', t, wind, states);
  if (wx.mist > .02) {   // valley mist wisps
    setLayer(.45); g.globalAlpha = wx.mist * .55;
    for (let i = 0; i < 3; i++) { const sp = (t * (10 + i * 5)) % 640; const y = 430 + i * 85;
      for (let r = -1; r < 3; r++) g.drawImage(mistTex, -300 + r * 640 * 1.3 + sp * (i % 2 ? -1 : 1) * 1.3, y, 640 * 1.3, 120); }
    g.globalAlpha = 1;
  }
  setLayer(LAYER_DEPTH.right); drawPlate('right'); drawTrees('right', t, wind * .8, states);
  setLayer(LAYER_DEPTH.fore); drawPlate('fore');

  if (wx.beams > .02) {   // god rays from the low sun
    setLayer(.3); g.globalCompositeOperation = 'lighter'; const bc = wcol('sunCore');
    for (let i = 0; i < 6; i++) { const a = wx.beams * (.035 + .025 * Math.sin(t * .7 + i * 1.9));
      const gr = g.createLinearGradient(SUN.x, SUN.y, 400, 1000); gr.addColorStop(0, rgba(bc, a * 1.6)); gr.addColorStop(1, rgba(bc, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(SUN.x, SUN.y - 20); g.lineTo(80 + i * 250, 1000); g.lineTo(200 + i * 250, 1000); g.closePath(); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }
  // night / rain grading over the landscape
  if (wx.dark > .01) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply';
    g.fillStyle = rgba(mix3([255, 255, 255], [70, 80, 130], wx.dark)); g.fillRect(0, 0, W, Hh); g.globalCompositeOperation = 'source-over'; }

  // lanterns (tappable)
  const lp = setLayer(LAYER_DEPTH.lanterns); g.globalCompositeOperation = 'lighter';
  for (const L of LANTERNS) { const y = L.y + Math.sin(t * 1.1 + L.ph) * 8;
    const lg = g.createRadialGradient(L.x, y, 1, L.x, y, 34); lg.addColorStop(0, 'rgba(255,200,150,.3)'); lg.addColorStop(1, 'rgba(255,170,120,0)');
    g.fillStyle = lg; g.fillRect(L.x - 36, y - 36, 72, 72); g.fillStyle = 'rgba(255,206,168,.75)'; g.fillRect(L.x - 5, y - 8, 10, 16);
    L.sx = (lp.ox + L.x * lp.s) / W; L.sy = (lp.oy + (y + 24) * lp.s) / Hh; }
  g.globalCompositeOperation = 'source-over';

  setLayer(.85); drawParticles(t, dt, wind, 0);

  // Rei — the anchor
  const rp = setLayer(LAYER_DEPTH.rei);
  if (reiImg.complete && reiImg.naturalWidth) {
    const bw = Math.max(1, Math.round(REI.w * rp.s)), bh = Math.max(1, Math.round(REI.h * rp.s));
    if (reiBuf.width !== bw || reiBuf.height !== bh) { reiBuf.width = bw; reiBuf.height = bh; }
    rg.globalCompositeOperation = 'source-over'; rg.clearRect(0, 0, bw, bh); rg.drawImage(reiImg, 0, 0, bw, bh);
    rg.globalCompositeOperation = 'source-atop';
    const tc = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) tc[j] += PAL[i].tint[j] * S.w[i];
    rg.fillStyle = `rgba(${tc[0] | 0},${tc[1] | 0},${tc[2] | 0},${tc[3]})`; rg.fillRect(0, 0, bw, bh);
    if (wx.dark > .01) { rg.fillStyle = `rgba(8,10,28,${wx.dark * .4})`; rg.fillRect(0, 0, bw, bh); }
    g.drawImage(reiBuf, REI.x, REI.y, REI.w, REI.h); REI.tf = rp;
    MASKS[0] = { img: reiBuf, x: REI.x, y: REI.y, w: REI.w, h: REI.h, tf: rp, quads: null };
    const ox = REI.x + REI.w * REI.orbX, oy = REI.y + REI.h * REI.orbY;
    const pulse = .55 + .25 * Math.sin(t * 2.2) + head.presence * .45 + wx.dark * .3;
    g.globalCompositeOperation = 'lighter';
    const og = g.createRadialGradient(ox, oy, 2, ox, oy, 70 + head.presence * 40);
    og.addColorStop(0, `rgba(255,226,150,${.75 * pulse})`); og.addColorStop(.35, `rgba(255,190,110,${.3 * pulse})`); og.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = og; g.fillRect(ox - 120, oy - 120, 240, 240); g.globalCompositeOperation = 'source-over';
    HITS[0] = { x0: (rp.ox + (REI.x + REI.w * .1) * rp.s) / W, x1: (rp.ox + (REI.x + REI.w * .9) * rp.s) / W, y0: (rp.oy + REI.y * rp.s) / Hh, y1: (rp.oy + (REI.y + REI.h) * rp.s) / Hh };
    REI.sx0 = (rp.ox + REI.x * rp.s) / W; REI.sx1 = REI.sx0 + REI.w * rp.s / W; REI.sy0 = (rp.oy + REI.y * rp.s) / Hh; REI.sy1 = REI.sy0 + REI.h * rp.s / Hh;
  }
  setLayer(LAYER_DEPTH.front); drawParticles(t, dt, wind, 1);
}

const MASKS = [null], HITS = [null];
function paintScene(idx, t, dt) { SCN = NATURE_SCN; paintNature(t, dt); }
// banner crop: Rei centred, the sky above her and the outer edges trimmed away
const VIEW_W = 1500, VIEW_H = 560, VIEW_TOP = 262;
function fitScenes(W, H) {
  NATURE_SCN.s = Math.max(W / VIEW_W, H / VIEW_H);
  NATURE_SCN.cy = Math.min(VIEW_TOP + H / NATURE_SCN.s / 2, DH + M - H / NATURE_SCN.s / 2 - 40);
}

function drawParticles(t, dt, wind, half) {
  const wx = S.wx;
  const each = (list, amount, fn) => { const n = Math.round(list.length * amount); for (let i = half; i < n; i += 2) fn(list[i]); };
  if (half === 0) {
    for (const p of PT.petals) { p.x += (wind * 40 + Math.sin(t * 1.3 + p.ph) * 20) * dt; p.y += 38 * p.s * dt; if (p.y > 920 || p.x > 1900) spawn(p, true); }
    for (const p of PT.leaves) { p.x += (wind * 70 + Math.sin(t * 2 + p.ph) * 30) * dt; p.y += 60 * p.s * dt; if (p.y > 920 || p.x > 1900) spawn(p, true); }
    for (const p of PT.snow) { p.x += (wind * 25 + Math.sin(t * .8 + p.ph) * 12) * dt; p.y += 45 * p.s * dt; if (p.y > 920) spawn(p, true); }
    for (const p of PT.rain) { p.x += (wind * 60 - 30) * dt; p.y += 900 * p.s * dt; if (p.y > 920) spawn(p, true); }
    for (const p of PT.fireflies) { p.x += Math.sin(t * .7 + p.ph) * 18 * dt; p.y += Math.cos(t * .9 + p.ph * 1.3) * 12 * dt; }
    for (const p of PT.sparkles) { p.x += (Math.sin(t * .4 + p.ph) * 10 + wind * 6) * dt; p.y -= 6 * dt; if (p.y < 150 || p.x > 1850) { spawn(p); p.y = 700 + pr() * 200; } }
  }
  if (wx.petals > .02) each(PT.petals, wx.petals, (p) => { g.save(); g.translate(p.x, p.y); g.rotate(t * 2 * p.s + p.ph);
    g.fillStyle = 'rgb(246,196,210)'; g.beginPath(); g.ellipse(0, 0, 6, 3.4, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,236,240,.9)'; g.beginPath(); g.ellipse(1.5, -1, 3, 1.6, 0, 0, 6.283); g.fill(); g.restore(); });
  if (wx.leaves > .02) { const lc = [[214, 104, 38], [184, 64, 30], [236, 168, 62], [150, 90, 30]];
    each(PT.leaves, wx.leaves, (p) => { g.save(); g.translate(p.x, p.y); g.rotate(t * 3 * p.s + p.ph); g.scale(1, Math.abs(Math.sin(t * 4 + p.ph)) * .8 + .2);
      g.fillStyle = rgba(lc[(p.ph * 10 | 0) % 4]); g.beginPath(); g.ellipse(0, 0, 7, 4, 0, 0, 6.283); g.fill(); g.restore(); }); }
  if (wx.snow > .02) { g.fillStyle = 'rgba(246,249,255,.95)'; g.beginPath();
    each(PT.snow, wx.snow, (p) => { const r = 1.6 + p.s * 2.6; g.moveTo(p.x + r, p.y); g.arc(p.x, p.y, r, 0, 6.283); }); g.fill(); }
  if (wx.rain > .02) { g.strokeStyle = 'rgba(200,212,232,.5)'; g.lineWidth = 1.6; g.beginPath();
    each(PT.rain, wx.rain, (p) => { g.moveTo(p.x, p.y); g.lineTo(p.x - 6, p.y - 34 * p.s); }); g.stroke(); }
  g.globalCompositeOperation = 'lighter';
  if (wx.fireflies > .02) each(PT.fireflies, wx.fireflies, (p) => { const a = (.4 + .6 * Math.max(0, Math.sin(t * 3 + p.ph * 3))) * wx.fireflies;
    const fg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9); fg.addColorStop(0, `rgba(255,236,140,${a})`); fg.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = fg; g.fillRect(p.x - 9, p.y - 9, 18, 18); });
  each(PT.sparkles, .55 + head.presence * .45, (p) => { const a = .5 + .5 * Math.sin(t * 2.5 + p.ph);
    g.fillStyle = `rgba(255,240,220,${a})`; g.fillRect(p.x - 9, p.y - 1.2, 18, 2.4); g.fillRect(p.x - 1.2, p.y - 9, 2.4, 18); });
  g.globalCompositeOperation = 'source-over';
}

/* =====================================================================
   8. GPU PIPELINE — scene → haze blur → dot / ASCII / pixel shader
   ===================================================================== */
const glc = canvas;
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, powerPreference: 'high-performance' });
const sceneTex = new THREE.CanvasTexture(sc); sceneTex.minFilter = sceneTex.magFilter = THREE.LinearFilter; sceneTex.generateMipmaps = false;
const mc = document.createElement('canvas'), mg = mc.getContext('2d');
const maskTex = new THREE.CanvasTexture(mc); maskTex.minFilter = maskTex.magFilter = THREE.NearestFilter; maskTex.generateMipmaps = false;
function drawMask(m) {
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, mc.width, mc.height); maskTex.needsUpdate = true; if (!m) return;
  if (m.quads) { const [qs, L] = m.quads; mg.setTransform(L.s, 0, 0, L.s, L.ox, L.oy); mg.fillStyle = '#fff';
    for (const q of qs) { mg.beginPath(); mg.moveTo(...q[0]); for (let i = 1; i < 4; i++) mg.lineTo(...q[i]); mg.closePath(); mg.fill(); } }
  mg.setTransform(m.tf.s, 0, 0, m.tf.s, m.tf.ox, m.tf.oy); mg.drawImage(m.img, m.x, m.y, m.w, m.h);
}
const rtA = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), rtB = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
const quadScene = new THREE.Scene(); quadScene.add(quad);
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const blurMat = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false,
  uniforms: { tIn: { value: null }, uDir: { value: new THREE.Vector2() } },
  fragmentShader: `uniform sampler2D tIn; uniform vec2 uDir; varying vec2 vUv;
    void main(){ vec3 s = texture2D(tIn, vUv).rgb * .227;
      s += (texture2D(tIn, vUv + uDir * 1.385).rgb + texture2D(tIn, vUv - uDir * 1.385).rgb) * .316;
      s += (texture2D(tIn, vUv + uDir * 3.231).rgb + texture2D(tIn, vUv - uDir * 3.231).rgb) * .070;
      gl_FragColor = vec4(s, 1.0); }` });
const GLYPHS = ' .:-=+*#%@';
const fontCanvas = document.createElement('canvas'), fontTex = new THREE.CanvasTexture(fontCanvas);
function drawGlyphs() { const s = 48; fontCanvas.width = s * GLYPHS.length; fontCanvas.height = s; const c = fontCanvas.getContext('2d');
  c.clearRect(0, 0, fontCanvas.width, s); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 44px "IBM Plex Mono", ui-monospace, monospace';
  [...GLYPHS].forEach((ch, i) => c.fillText(ch, i * s + s / 2, s / 2 + 2)); fontTex.needsUpdate = true; }
drawGlyphs(); document.fonts?.load('600 44px "IBM Plex Mono"').then(drawGlyphs).catch(() => {});

const NPAL = 24;
const blankPal = () => Array.from({ length: NPAL }, () => new THREE.Vector3());
const finalMat = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false,
  uniforms: { tScene: { value: sceneTex }, tMask: { value: maskTex }, tBlur: { value: rtB.texture }, tFont: { value: fontTex },
    uRes: { value: new THREE.Vector2() }, uGrid: { value: new THREE.Vector2() }, uCell: { value: 6 }, uMode: { value: 0 }, uFull: { value: 0 },
    uHaze: { value: .4 }, uGlow: { value: .4 }, uMix: { value: 0 }, uPalStr: { value: 1 }, uGlyphs: { value: GLYPHS.length }, uPalA: { value: blankPal() }, uPalB: { value: blankPal() } },
  fragmentShader: `
    uniform sampler2D tScene, tMask, tBlur, tFont;
    uniform vec2 uRes, uGrid; uniform float uCell, uMode, uFull, uHaze, uGlow, uMix, uGlyphs, uPalStr;
    uniform vec3 uPalA[${NPAL}]; uniform vec3 uPalB[${NPAL}];
    varying vec2 vUv;
    float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
    float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
    vec3 nearA(vec3 c){ vec3 b = uPalA[0]; float bd = 1e9; for (int i = 0; i < ${NPAL}; i++){ vec3 d = c - uPalA[i]; float e = dot(d, d); if (e < bd){ bd = e; b = uPalA[i]; } } return b; }
    vec3 nearB(vec3 c){ vec3 b = uPalB[0]; float bd = 1e9; for (int i = 0; i < ${NPAL}; i++){ vec3 d = c - uPalB[i]; float e = dot(d, d); if (e < bd){ bd = e; b = uPalB[i]; } } return b; }
    void main(){
      vec2 px = vUv * uRes; float fc = uCell * .5;
      vec2 cellF = floor(px / fc), uvF = (cellF + .5) / (uGrid * 2.);
      bool fine = texture2D(tMask, uvF).a > .5;          // Rei gets dots half the size
      float cs = fine ? fc : uCell;
      vec2 cell = fine ? cellF : floor(px / uCell), local = fract(px / cs);
      vec3 c = texture2D(tScene, fine ? uvF : (cell + .5) / uGrid).rgb;
      float th = bayer4(cell) - .47; vec3 q;
      if (uFull > .5) q = clamp(floor(c * 7. + .5 + th * .55) / 7., 0., 1.);
      else {
        vec3 cd = c + th * .085; vec3 qp = (bayer4(cell + vec2(2., 1.)) < uMix) ? nearB(cd) : nearA(cd);
        vec3 qf = clamp(floor(c * 9. + .5 + th * .45) / 9., 0., 1.);       // finer posterise
        q = mix(qf, qp, fine ? uPalStr * .25 : uPalStr);                  // Rei + screens keep their true colours
      }
      float lum = dot(q, vec3(.299, .587, .114)), mask; vec3 colr = q;
      if (uMode < .5) { float d = length(local - .5), aa = 1.2 / cs; mask = 1. - smoothstep(.43 - aa, .43 + aa, d); }
      else if (uMode < 1.5) { float idx = floor(clamp(sqrt(lum) * 1.1, 0., .999) * uGlyphs);
        mask = texture2D(tFont, vec2((idx + clamp(local.x, .04, .96)) / uGlyphs, local.y)).a; colr = q * 1.7 + .03; }
      else { vec2 e = step(vec2(.07), local) * step(local, vec2(.93)); mask = e.x * e.y; }
      vec3 b = texture2D(tBlur, vUv).rgb;
      vec3 o = colr * mask + b * uHaze * (1. - .55 * mask) + b * b * uGlow;
      float v = smoothstep(1.1, .35, length((vUv - .5) * vec2(uRes.x / uRes.y, 1.)) * .85);
      gl_FragColor = vec4(o * mix(.72, 1., v), 1.);
    }` });
function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }

// Colour palettes per season (24 each). The scene is seeded, so these are the
// values the artwork's palette-learning step always produced; keeping them
// fixed skips that step at startup. Re-derive them if the painting changes.
const PALETTES = [
  [[0.0465,0.0683,0.0401],[0.119,0.1877,0.1037],[0.1489,0.2263,0.1342],[0.2076,0.1919,0.1766],[0.18,0.2602,0.1552],[0.2034,0.2861,0.1815],[0.2326,0.3178,0.1815],[0.3071,0.2303,0.2013],[0.2346,0.2807,0.2614],[0.2685,0.35,0.2032],[0.2766,0.3237,0.2951],[0.4064,0.2663,0.2296],[0.3269,0.3923,0.2231],[0.3127,0.3594,0.3321],[0.5138,0.3011,0.2555],[0.3916,0.447,0.2533],[0.3638,0.4158,0.3393],[0.3818,0.3971,0.426],[0.6227,0.3641,0.3104],[0.477,0.5097,0.3243],[0.5042,0.4697,0.5149],[0.7328,0.4717,0.4081],[0.6065,0.6256,0.3846],[0.9725,0.9569,0.9333]],
  [[0.0303,0.0497,0.0244],[0.1277,0.1555,0.0922],[0.1512,0.2228,0.1298],[0.1645,0.273,0.1433],[0.2306,0.2221,0.192],[0.2027,0.3175,0.1658],[0.3307,0.2508,0.2078],[0.2414,0.3668,0.1833],[0.2277,0.3111,0.2769],[0.2879,0.4364,0.1972],[0.4115,0.2837,0.2339],[0.272,0.3672,0.2981],[0.3534,0.4153,0.2359],[0.5017,0.2904,0.2357],[0.3278,0.4326,0.3437],[0.4857,0.3447,0.2812],[0.4,0.523,0.2441],[0.5779,0.3351,0.2727],[0.4032,0.5122,0.3758],[0.6671,0.3781,0.3109],[0.6238,0.4147,0.3413],[0.5375,0.6163,0.3593],[0.7459,0.4876,0.4014],[0.9725,0.9569,0.9333]],
  [[0.0831,0.0592,0.0479],[0.3071,0.1553,0.0875],[0.2457,0.212,0.1738],[0.3241,0.2357,0.1479],[0.3373,0.2857,0.1537],[0.3125,0.2491,0.2305],[0.3761,0.3203,0.167],[0.4416,0.2598,0.1863],[0.3781,0.2892,0.2244],[0.4179,0.3503,0.1785],[0.4291,0.3302,0.2532],[0.4623,0.3822,0.1916],[0.5313,0.2959,0.2259],[0.4804,0.3727,0.2662],[0.5661,0.3636,0.2037],[0.5234,0.43,0.2163],[0.627,0.3337,0.2624],[0.4733,0.4212,0.3471],[0.561,0.4191,0.2976],[0.6126,0.4839,0.2617],[0.6971,0.416,0.332],[0.5809,0.5263,0.4503],[0.7573,0.5301,0.3822],[0.9725,0.9569,0.9333]],
  [[0.069,0.061,0.0625],[0.2243,0.234,0.2524],[0.3029,0.2713,0.2799],[0.3812,0.2982,0.2955],[0.45,0.2999,0.2907],[0.3283,0.3491,0.4191],[0.4502,0.3538,0.3418],[0.5107,0.3278,0.3153],[0.3785,0.4037,0.4859],[0.551,0.3691,0.3497],[0.6033,0.4064,0.3846],[0.4125,0.4493,0.5537],[0.4471,0.4851,0.5925],[0.6643,0.4658,0.4345],[0.4801,0.5163,0.6238],[0.5051,0.5398,0.6502],[0.5352,0.5679,0.6658],[0.7727,0.5782,0.4972],[0.5717,0.6081,0.6935],[0.612,0.6525,0.7284],[0.6565,0.6946,0.7662],[0.701,0.7346,0.8005],[0.7582,0.784,0.8409],[0.9725,0.9569,0.9333]],
].map(season => season.map(c => new THREE.Vector3(c[0], c[1], c[2])));

/* ---- sizing: follows the canvas's own box, not the window ---- */
const grid = new THREE.Vector2();
function onResize() {
  const cw = Math.max(1, canvas.clientWidth), ch = Math.max(1, canvas.clientHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  renderer.setPixelRatio(dpr); renderer.setSize(cw, ch, false);
  const W = Math.floor(cw * dpr), Hh = Math.floor(ch * dpr), cell = P.cell * dpr;
  grid.set(Math.ceil(W / cell), Math.ceil(Hh / cell));
  sc.width = mc.width = grid.x * 2; sc.height = mc.height = grid.y * 2;
  fitScenes(sc.width, sc.height);
  rtA.setSize(grid.x, grid.y); rtB.setSize(grid.x, grid.y);
  const u = finalMat.uniforms; u.uRes.value.set(W, Hh); u.uGrid.value.copy(grid); u.uCell.value = cell;
  sceneTex.dispose(); maskTex.dispose();
}

/* ---- main loop ---- */
const clock = new THREE.Clock(); clock.stop();
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
function render(t, dt) {
  updateSeasons(t);
  head.tx = Math.sin(t * .23) * .35; head.ty = Math.sin(t * .17) * .15; head.tz = 0;   // idle drift
  head.x = damp(head.x, head.tx, 1.5, dt); head.y = damp(head.y, head.ty, 1.5, dt);
  g = g1; paintScene(0, t, dt);
  drawMask(MASKS[0]); sceneTex.needsUpdate = true;
  const u = finalMat.uniforms;
  u.uPalA.value = PALETTES[S.k]; u.uPalB.value = PALETTES[S.next]; u.uMix.value = S.m; u.uPalStr.value = 1;
  u.uMode.value = P.mode; u.uFull.value = P.full ? 1 : 0; u.uHaze.value = P.haze; u.uGlow.value = P.glow;
  const tx = 1 / grid.x, ty = 1 / grid.y;
  blurMat.uniforms.tIn.value = sceneTex; blurMat.uniforms.uDir.value.set(tx * 1.5, 0); pass(blurMat, rtA);
  blurMat.uniforms.tIn.value = rtA.texture; blurMat.uniforms.uDir.value.set(0, ty * 1.5); pass(blurMat, rtB);
  blurMat.uniforms.tIn.value = rtB.texture; blurMat.uniforms.uDir.value.set(tx * 3, 0); pass(blurMat, rtA);
  blurMat.uniforms.tIn.value = rtA.texture; blurMat.uniforms.uDir.value.set(0, ty * 3); pass(blurMat, rtB);
  pass(finalMat, null);
}
let ready = false, fA = 0, fN = 0, checks = 0, held = 0;
function frame() {
  if (disposed) return;
  const dt = Math.min(clock.getDelta(), .05);
  let t = clock.elapsedTime - held;
  if (seasonsReady < 4) {   // wait at the end of the last painted season rather than fade into an unpainted one
    const limit = seasonsReady * T_SEASON - T_CHANGE - .01;
    if (t > limit) { held += t - limit; t = limit; }
  }
  render(t, dt);
  fA += dt; fN++;
  if (fA >= 1) { const fps = fN / fA; fA = 0; fN = 0;   // drop detail on slow devices
    if (t > 4 && checks++ < 10 && fps < 38) { if (dprCap > 1 && window.devicePixelRatio > 1) dprCap = 1; else if (P.cell < 9) P.cell++; onResize(); } }
  raf = requestAnimationFrame(frame);
}
const still = () => { render(3, 0); render(3, 0); };   // twice: the Rei mask is one frame behind
const ro = new ResizeObserver(() => { if (!ready || disposed) return; onResize(); if (!animate) still(); });
ro.observe(canvas);

(async () => {
  const decoded = reiImg.decode().catch(() => {});   // Rei's picture downloads while the scene is painted
  await paintFirstSeason();
  await decoded;
  if (disposed) return;
  onResize();
  ready = true;
  if (animate) { clock.start(); frame(); paintRemainingSeasons(); } else still();
  onReady?.();
})();

return () => {
  disposed = true; cancelAnimationFrame(raf); ro.disconnect();
  rtA.dispose(); rtB.dispose(); sceneTex.dispose(); maskTex.dispose(); fontTex.dispose();
  blurMat.dispose(); finalMat.dispose(); quad.geometry.dispose(); renderer.dispose();
};
}
