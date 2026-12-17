// The Abremi Originals painter. Each work is built the way a painter builds a canvas, not as a
// set of clean digital shapes:
//   a toned ground → a loose block-in → body strokes → detail where the eye should land →
//   thick impasto lights and dark accents → the small accidents a hand leaves (a drip, a scratch,
//   a thin scumbled patch).
// Colour comes from a limited set of real pigments that mix muddily where they meet.
// Every work has one light direction, and its objects, cast shadows and paint relief all agree
// with it. Each work also gets its own "hand" (loose, tight, heavy, spare, knife, flat gouache,
// ink, wash, mural), so the collection reads as many sittings rather than one process. Works that
// are not oil paintings are made in other media instead (art-media.js): prints, drawings,
// watercolour, mosaic, stained glass, collage and photographs.
// Rendering is deterministic: the same id and title paint the same picture everywhere, with no
// network and no stored image.

import { mulberry32, hashString } from '../core/random.js';
import { renderMedium } from './art-media.js';

const W = 300;
const H = 400;
const cache = new Map();

const R = Math.round;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const pickOf = (r, list) => list[Math.floor(r() * list.length)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h2 = (n) => { const v = n < 0 ? 0 : n > 255 ? 255 : R(n); return (v < 16 ? '0' : '') + v.toString(16); };
const hex = (c, a = 1) => `#${h2(c[0])}${h2(c[1])}${h2(c[2])}${a >= 0.99 ? '' : h2(a * 255)}`;
const w1 = (n) => Math.max(0.3, Math.round(n * 10) / 10);
const lum = (c) => (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255;

// ——— Pigment ———

const PIG = {
  white: [239, 232, 216], naples: [228, 205, 142], ochre: [196, 146, 63], rawSienna: [176, 109, 52],
  burntSienna: [134, 69, 42], umber: [74, 50, 35], rawUmber: [109, 90, 66], cadRed: [181, 56, 43],
  alizarin: [122, 34, 48], cadYellow: [223, 174, 56], ultra: [47, 63, 124], cerulean: [84, 134, 166],
  prussian: [33, 57, 74], viridian: [47, 106, 87], sap: [93, 106, 47], black: [42, 37, 33],
  rose: [200, 139, 134], violet: [108, 80, 121], payne: [59, 70, 80], greenEarth: [112, 121, 88],
};

/** Mix like paint, not like light: the middle of a mix is a little darker and greyer than either end. */
function mix(a, b, t) {
  t = clamp01(t);
  const m = t * (1 - t), k = 1 - 0.3 * m;
  const r = lerp(a[0], b[0], t), g = lerp(a[1], b[1], t), bl = lerp(a[2], b[2], t);
  const grey = (r + g + bl) / 3, d = 0.38 * m;
  return [lerp(r, grey, d) * k, lerp(g, grey, d) * k, lerp(bl, grey, d) * k];
}

// Each movement's pigment box, by role. Real paint colours, no neon.
const FAM = {
  Impressionism: { sky: ['cerulean', 'ultra', 'cerulean'], low: ['naples', 'rose', 'white'], green: ['viridian', 'sap', 'greenEarth'], earth: ['ochre', 'naples', 'rawSienna'], warm: ['cadRed', 'rose', 'cadYellow'], cool: ['ultra', 'violet', 'cerulean'], dark: ['ultra', 'violet', 'prussian'], light: ['white', 'naples'] },
  Expressionism: { sky: ['prussian', 'ultra', 'cadRed', 'cadYellow'], low: ['cadYellow', 'cadRed', 'ochre'], green: ['viridian', 'sap'], earth: ['cadRed', 'burntSienna', 'ochre'], warm: ['cadRed', 'cadYellow', 'alizarin'], cool: ['prussian', 'violet', 'viridian'], dark: ['prussian', 'alizarin', 'black'], light: ['naples', 'cadYellow'] },
  Abstract: { sky: ['ultra', 'prussian', 'alizarin', 'ochre'], low: ['cadYellow', 'naples', 'rose'], green: ['viridian', 'sap'], earth: ['burntSienna', 'ochre', 'umber'], warm: ['cadRed', 'cadYellow', 'alizarin', 'ochre'], cool: ['ultra', 'cerulean', 'viridian', 'violet'], dark: ['black', 'umber', 'prussian'], light: ['white', 'naples'] },
  Minimalism: { sky: ['payne', 'cerulean', 'white', 'rawUmber'], low: ['white', 'naples'], green: ['greenEarth', 'sap'], earth: ['rawUmber', 'naples', 'ochre'], warm: ['ochre', 'rose', 'burntSienna'], cool: ['payne', 'cerulean'], dark: ['payne', 'rawUmber', 'black'], light: ['white', 'naples'] },
  'Pop Art': { sky: ['cerulean', 'ultra', 'cadYellow'], low: ['white', 'naples'], green: ['viridian', 'sap'], earth: ['cadYellow', 'ochre', 'rose'], warm: ['cadRed', 'cadYellow', 'rose'], cool: ['cerulean', 'ultra'], dark: ['black', 'ultra'], light: ['white'] },
  Realism: { sky: ['cerulean', 'payne'], low: ['naples', 'white'], green: ['sap', 'greenEarth', 'viridian'], earth: ['ochre', 'rawSienna', 'rawUmber'], warm: ['burntSienna', 'cadRed', 'ochre'], cool: ['payne', 'cerulean'], dark: ['umber', 'black', 'payne'], light: ['naples', 'white'] },
  Surrealism: { sky: ['ultra', 'cerulean', 'prussian'], low: ['naples', 'rose'], green: ['sap', 'greenEarth'], earth: ['ochre', 'rawSienna', 'naples'], warm: ['cadRed', 'ochre'], cool: ['cerulean', 'ultra'], dark: ['umber', 'prussian'], light: ['white', 'naples'] },
  CubismSynthetic: { sky: ['cerulean', 'ultra', 'ochre'], low: ['naples', 'rose', 'white'], green: ['viridian', 'greenEarth'], earth: ['ochre', 'cadRed', 'rawSienna'], warm: ['cadRed', 'ochre', 'cadYellow', 'rose'], cool: ['ultra', 'cerulean', 'viridian'], dark: ['black', 'prussian', 'umber'], light: ['white', 'naples'] },
  Cubism: { sky: ['payne', 'greenEarth', 'rawUmber'], low: ['naples', 'ochre'], green: ['greenEarth', 'sap'], earth: ['ochre', 'rawSienna', 'rawUmber', 'burntSienna'], warm: ['ochre', 'burntSienna'], cool: ['payne', 'greenEarth'], dark: ['umber', 'black'], light: ['naples', 'white'] },
  Futurism: { sky: ['ultra', 'payne', 'ochre'], low: ['cadYellow', 'naples'], green: ['viridian'], earth: ['ochre', 'burntSienna'], warm: ['cadRed', 'cadYellow', 'ochre'], cool: ['ultra', 'cerulean', 'violet'], dark: ['black', 'ultra'], light: ['white', 'naples'] },
  Vaporwave: { sky: ['violet', 'cerulean', 'rose'], low: ['rose', 'naples'], green: ['greenEarth', 'viridian'], earth: ['rose', 'naples'], warm: ['rose', 'cadRed'], cool: ['violet', 'cerulean', 'payne'], dark: ['violet', 'payne'], light: ['naples', 'white'] },
};

// ——— Noise ———

function makeNoise(seed) {
  const h = (x, y) => {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, o = 3) => {
    let s = 0, a = 0.5, t = 0;
    for (let i = 0; i < o; i++) { s += a * n2(x, y); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; a *= 0.5; }
    return s / t;
  };
  return { n2, fbm };
}

// ——— The work's world: pigments, one light, a focal point ———

/** Times of day: the same subject at dawn, in golden light, at dusk or under cloud reads as a new picture. */
const TIMES = [
  null,
  { top: PIG.cerulean, low: mix(PIG.naples, PIG.cadYellow, 0.5), light: PIG.cadYellow, k: 0.5 },
  { top: mix(PIG.violet, PIG.prussian, 0.4), low: mix(PIG.rose, PIG.cadRed, 0.4), light: PIG.rose, k: 0.55 },
  { top: PIG.payne, low: mix(PIG.white, PIG.payne, 0.3), light: PIG.white, k: 0.5 },
  { top: mix(PIG.cerulean, PIG.violet, 0.3), low: mix(PIG.rose, PIG.naples, 0.5), light: PIG.naples, k: 0.45 },
];

function makeCtx(art, r, tod = null) {
  // Cubism alternates between the earthy analytic palette and the brighter synthetic one.
  const fam = art.style === 'Cubism' && (art.variant ?? hashString(String(art.id))) % 2 ? FAM.CubismSynthetic : FAM[art.style] || FAM.Realism;
  const tint = () => 0.93 + r() * 0.14;
  const pig = (role) => { const p = PIG[pickOf(r, fam[role])]; return [p[0] * tint(), p[1] * tint(), p[2] * tint()]; };
  const side = r() < 0.5 ? -1 : 1;
  let lx = side * (0.5 + r() * 0.45), ly = -(0.35 + r() * 0.6);
  const l2 = Math.hypot(lx, ly); lx /= l2; ly /= l2;
  const lz = 0.55 + r() * 0.35, l3 = Math.hypot(lx, ly, lz);
  const noise = makeNoise(hashString(`${art.id}noise`) % 100000);
  const lightCol0 = mix(pig('light'), PIG.cadYellow, r() * 0.22);
  const lightCol = tod ? mix(lightCol0, tod.light, tod.k * 0.7) : lightCol0;
  const shadowCol = mix(pig('dark'), r() < 0.5 ? PIG.ultra : PIG.umber, 0.35);
  const ctx = {
    r, pig, side, lightCol, shadowCol, tod, flat: false, ...noise,
    L2: [lx, ly], L3: [lx / l3, ly / l3, lz / l3],
    fx: W * (r() < 0.5 ? 0.34 : 0.66) + (r() - 0.5) * 30,
    fy: H * (r() < 0.55 ? 0.42 : 0.62) + (r() - 0.5) * 30,
    azimuth: R((Math.atan2(ly, lx) * 180) / Math.PI + 360) % 360,
    /** Light or shade a colour: lights lean warm toward the light's colour, shadows toward a cool or earthy dark. */
    shade: (col, v) => {
      if (ctx.flat) v = Math.round(v * 2.2) / 2.2;
      return v >= 0 ? mix(col, lightCol, v * 0.6) : mix(col, shadowCol, -v * 0.62);
    },
    /** How much a point on a noisy mass faces the light: density falls toward the light on a lit edge. */
    facing: (m, x, y, k = 5) => clamp01((m(x, y) - m(x + lx * k, y + ly * k)) * 2.5 + 0.5) * 2 - 1,
  };
  return ctx;
}

// ——— Things in a picture ———

function sphere(c, cx, cy, rad, base, gloss = 0.5) {
  const [Lx, Ly, Lz] = c.L3;
  return {
    hit(x, y) {
      const dx = (x - cx) / rad, dy = (y - cy) / rad, d2 = dx * dx + dy * dy;
      const edge = 1 + (c.n2(x * 0.09, y * 0.09) - 0.5) * 0.12;
      if (d2 > edge * edge) return null;
      const nz = Math.sqrt(Math.max(0, 1 - d2)), lam = dx * Lx + dy * Ly + nz * Lz;
      let col = c.shade(base, lam * 1.25 - 0.42);
      if (dy > 0.45 && lam < 0.15) col = mix(col, base, 0.25); // light bounced up from the surface below
      const spec = Math.pow(Math.max(0, lam), 18) * gloss;
      return spec > 0.02 ? mix(col, c.lightCol, spec) : col;
    },
    dir: (x, y) => Math.atan2(y - cy, x - cx) + Math.PI / 2,
    shadow: [cx - c.L2[0] * rad * 1.15, cy + rad * 0.88, rad * 1.35, rad * 0.3],
  };
}

function vessel(c, cx, by, w, h, base) {
  const [Lx, Ly, Lz] = c.L3;
  const hw = (t) => (t > 0.82 ? w * (0.32 + (t - 0.82) * 0.8) : w * (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, t * 1.2))));
  return {
    hit(x, y) {
      const t = (by - y) / h;
      if (t < 0 || t > 1) return null;
      const half = hw(t) * (1 + (c.n2(x * 0.1, y * 0.1) - 0.5) * 0.05), nx = (x - cx) / half;
      if (Math.abs(nx) > 1) return null;
      const nz = Math.sqrt(1 - nx * nx), lam = nx * Lx + nz * Lz - 0.25 * Ly * (t - 0.5);
      let col = c.shade(base, lam * 1.2 - 0.38);
      if (t > 0.96) col = c.shade(base, -0.75); // the dark mouth
      const spec = Math.pow(Math.max(0, lam), 26) * 0.75;
      return spec > 0.02 ? mix(col, c.lightCol, spec) : col;
    },
    dir: (x, y) => ((by - y) / h > 0.85 ? 0 : Math.PI / 2 + ((x - cx) / w) * 0.5),
    shadow: [cx - c.L2[0] * w * 1.5, by - 2, w * 1.6, w * 0.32],
  };
}

/** A building or block: a front face, a receding side, an optional pitched roof, a few windows. */
function block(c, x0, y0, w, h, depth, base, roof, windows) {
  const [Lx, Ly, Lz] = c.L3;
  const face = (nx, ny, nz) => (nx * Lx + ny * Ly + nz * Lz) * 1.15 - 0.3;
  const sideRight = depth > 0, d = Math.abs(depth);
  const roofCol = mix(base, PIG.burntSienna, 0.45);
  const winCol = mix(c.shadowCol, PIG.black, 0.3);
  const wobble = (x, y) => (c.n2(x * 0.15, y * 0.15) - 0.5) * 1.6;
  return {
    hit(x, y) {
      const xx = x + wobble(x, y), yy = y + wobble(y, x);
      if (xx >= x0 && xx <= x0 + w && yy >= y0 && yy <= y0 + h) {
        if (windows) {
          const u = (xx - x0) / w, v = (yy - y0) / h;
          const cu = (u * windows[0]) % 1, cv = (v * windows[1]) % 1;
          if (cu > 0.32 && cu < 0.68 && cv > 0.28 && cv < 0.72 && v > 0.12 && v < 0.9) return windows[2] && (u * 7 + v * 3) % 1 < 0.2 ? mix(c.lightCol, PIG.cadYellow, 0.4) : winCol;
        }
        return c.shade(base, face(0, 0, 1));
      }
      const sx = sideRight ? xx - (x0 + w) : x0 - xx;
      if (sx >= 0 && sx <= d && yy >= y0 - sx * 0.45 && yy <= y0 + h - sx * 0.2) return c.shade(base, face(sideRight ? 0.9 : -0.9, 0, 0.35));
      if (roof && xx >= x0 - 2 && xx <= x0 + w + 2) {
        const peak = y0 - roof, mid = x0 + w / 2, top = peak + (Math.abs(xx - mid) / (w / 2 + 2)) * roof;
        if (yy < y0 && yy >= top) return c.shade(roofCol, face((xx < mid ? -0.5 : 0.5), -0.5, 0.7));
      }
      return null;
    },
    dir: (x, y) => (y < y0 ? 0.5 : Math.PI / 2 + (c.n2(x, y) - 0.5) * 0.3),
    shadow: [x0 + w / 2 - c.L2[0] * w * 0.9, y0 + h + 3, w * 0.95, 6 + d * 0.4],
  };
}

/** A tree: a noisy mass of foliage on a trunk, lit from one side. */
function tree(c, tx, by, rad, green) {
  const cy = by - rad * 1.6;
  const m = (x, y) => 1 - Math.hypot((x - tx) / rad, (y - cy) / (rad * 1.1)) + (c.fbm(x * 0.05, y * 0.05) - 0.5) * 0.95;
  const trunkCol = mix(PIG.umber, green, 0.2);
  return {
    hit(x, y) {
      if (m(x, y) > 0) {
        const sph = ((x - tx) * c.L2[0] + (y - cy) * c.L2[1]) / rad;
        return c.shade(mix(green, PIG.black, 0.15), c.facing(m, x, y, 6) * 0.55 + sph * 0.45 - 0.15);
      }
      const half = rad * 0.11 * (1 + (by - y) / (rad * 3));
      if (y < by && y > cy && Math.abs(x - tx + (c.n2(y * 0.1, 3) - 0.5) * 4) < half) return c.shade(trunkCol, c.L2[0] * Math.sign(x - tx) * 0.5 - 0.2);
      return null;
    },
    dir: (x, y) => Math.atan2(y - cy, x - tx) + Math.PI / 2 + (c.n2(x * 0.1, y * 0.1) - 0.5) * 1.4,
    shadow: [tx - c.L2[0] * rad * 1.9, by + 2, rad * 1.7, rad * 0.28],
  };
}

/** A person seen from behind: head, shoulders, a coat. */
function figure(c, fx, by, ht, coat) {
  const [Lx] = c.L2;
  const head = sphere(c, fx, by - ht * 0.9, ht * 0.075, mix(PIG.umber, PIG.burntSienna, 0.4), 0.15);
  return {
    hit(x, y) {
      const hh = head.hit(x, y);
      if (hh) return hh;
      const t = (by - y) / ht;
      if (t < 0 || t > 0.83) return null;
      const half = ht * (t > 0.7 ? 0.11 + (0.83 - t) * 0.6 : 0.1 + t * 0.12) * (1 + (c.n2(x * 0.12, y * 0.12) - 0.5) * 0.12);
      const nx = (x - fx) / half;
      if (Math.abs(nx) > 1) return null;
      return c.shade(coat, nx * Lx * 0.9 - 0.15 + (t > 0.7 ? 0.1 : 0));
    },
    dir: (x, y) => Math.PI / 2 + (x - fx) * 0.01,
    shadow: [fx - c.L2[0] * ht * 0.45, by + 1, ht * 0.4, ht * 0.05],
  };
}

function shadowOf(items, x, y) {
  let s = 0;
  for (const it of items) {
    if (!it.shadow) continue;
    const [cx, cy, rx, ry] = it.shadow, d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (d < 1) s = Math.max(s, clamp01((1 - d) * 2.5));
  }
  return s;
}

/** Combine a background with things standing in it. */
function compose(c, bg, bgDir, items, groundY = 0) {
  return {
    col(x, y) {
      for (const it of items) { const h = it.hit(x, y); if (h) return h; }
      const b = bg(x, y);
      if (y < groundY) return b;
      const s = shadowOf(items, x, y);
      return s > 0 ? mix(b, c.shadowCol, s * 0.5) : b;
    },
    dir(x, y) {
      for (const it of items) if (it.hit(x, y)) return it.dir(x, y);
      return bgDir(x, y);
    },
  };
}

// ——— Skies, ground, water ———

function skyFn(c, hz, top, low, cloudiness) {
  if (c.tod) { top = mix(top, c.tod.top, c.tod.k); low = mix(low, c.tod.low, c.tod.k); }
  const s = c.r() * 40, ls = (x) => (c.side < 0 ? 1 - x / W : x / W);
  const dens = (x, y) => c.fbm(x * 0.011 + s, y * 0.03, 4) - (1 - cloudiness) * 0.5 - 0.22 + (y / hz) * 0.08;
  const cloudShadow = mix(mix(top, c.shadowCol, 0.35), low, 0.3);
  return (x, y) => {
    const t = clamp01(y / hz);
    let col = mix(top, low, Math.pow(t, 1.25));
    col = mix(col, c.lightCol, 0.3 * ls(x) * t * t);
    const d = dens(x, y);
    if (d > 0) {
      const lit = c.facing(dens, x, y, 7);
      col = mix(col, lit > 0 ? mix(low, c.lightCol, 0.5 + lit * 0.4) : cloudShadow, clamp01(d * 5) * (0.55 + Math.abs(lit) * 0.4));
    }
    return col;
  };
}

const skyDir = (c) => (x, y) => (c.n2(x * 0.015, y * 0.03) - 0.5) * 0.8;

// ——— Subjects ———

function landscape(c, opts = {}) {
  const { r } = c;
  const hz = H * (0.34 + r() * 0.24);
  const top = c.pig('sky'), low = mix(c.pig('low'), top, 0.25);
  const sky = skyFn(c, hz, top, low, 0.3 + r() * 0.6);
  const farCol = mix(mix(c.pig('cool'), top, 0.45), low, 0.2), green = c.pig('green'), earth = c.pig('earth');
  const s = r() * 50;
  const far = (x) => hz - 6 - 38 * c.fbm(x * 0.008 + s, 1.3, 3);
  const near = (x) => hz + 4 + 34 * c.fbm(x * 0.006 + s + 9, 4.1, 3);
  const hgt = (x, y) => c.fbm(x * 0.012 + s, y * 0.02, 3);
  const items = [];
  const by = Math.max(c.fy + 40, near(c.fx) + 30);
  const kind = opts.kind || pickOf(r, ['tree', 'tree', 'house', 'trees', 'figure']);
  if (kind === 'tree') items.push(tree(c, c.fx, by, 26 + r() * 24, mix(green, PIG.sap, r() * 0.5)));
  if (kind === 'trees') for (let i = 0; i < 3; i++) items.push(tree(c, c.fx + (i - 1) * (30 + r() * 20), by - i * 12, 18 + r() * 16, mix(green, PIG.prussian, r() * 0.4)));
  if (kind === 'house') {
    const w = 46 + r() * 30;
    items.push(block(c, c.fx - w / 2, by - w * 0.7, w, w * 0.7, (c.side < 0 ? 1 : -1) * (12 + r() * 14), mix(c.pig('light'), earth, 0.3), 18 + r() * 14, [2 + R(r()), 2, false]));
    items.push(tree(c, c.fx + (c.side < 0 ? -1 : 1) * (w * 0.9), by + 6, 16 + r() * 12, green));
  }
  if (kind === 'figure') items.push(figure(c, c.fx, by + 30, 70 + r() * 40, mix(c.pig('dark'), c.pig('warm'), r() * 0.4)));
  const bg = (x, y) => {
    if (y < far(x)) return sky(x, y);
    if (y < near(x)) {
      const v = c.facing(hgt, x, y, 5) * 0.35 - 0.05;
      return c.shade(mix(farCol, top, 0.15 * (1 - (y - far(x)) / 40)), v);
    }
    const t = clamp01((y - hz) / (H - hz)), p = c.fbm(x * 0.007 + 4, y * 0.06 / (0.3 + t), 3);
    const base = p > 0.55 ? mix(earth, green, 0.25) : mix(mix(green, farCol, 0.35 * (1 - t)), earth, p * 0.5);
    return c.shade(base, c.facing(hgt, x, y, 4) * 0.4 - 0.08 * t);
  };
  const bgDir = (x, y) => {
    if (y < far(x)) return skyDir(c)(x, y);
    if (y < near(x)) return Math.atan2(far(x + 4) - far(x - 4), 8) + (c.n2(x * 0.05, y * 0.05) - 0.5) * 0.6;
    return ((x - W / 2) / W) * 0.6 * ((y - hz) / H) + (c.n2(x * 0.04, y * 0.04) - 0.5) * 0.5;
  };
  return { ...compose(c, bg, bgDir, items, hz), focal: [c.fx, by - 30] };
}

function seascape(c, opts = {}) {
  const { r } = c;
  const hz = H * (opts.low ? 0.6 + r() * 0.12 : 0.36 + r() * 0.2);
  const top = c.pig('sky'), low = mix(c.pig('low'), top, 0.2);
  const sky = skyFn(c, hz, top, low, opts.calm ? 0.15 : 0.25 + r() * 0.6);
  const seaFar = mix(mix(c.pig('cool'), top, 0.35), PIG.prussian, 0.2), seaNear = mix(c.pig('cool'), PIG.viridian, r() * 0.5);
  const lightX = c.side < 0 ? W * 0.18 : W * 0.82;
  const items = [];
  if (!opts.calm && r() < 0.75) {
    const bx = c.fx, byy = hz + 20 + r() * 40, s = 12 + r() * 10, hull = mix(c.pig('dark'), c.pig('warm'), 0.3), sail = mix(c.pig('light'), c.pig('low'), 0.3);
    items.push({
      hit(x, y) {
        const dx = x - bx;
        if (y > byy - 2 && y < byy + s * 0.3 && Math.abs(dx) < s * (1 - (y - byy) / (s * 0.6))) return c.shade(hull, -0.3);
        if (y < byy - 2 && y > byy - s * 2.2 && dx > -s * 0.1 && dx < s * 0.9 * ((y - (byy - s * 2.2)) / (s * 2.2))) return c.shade(sail, c.L2[0] < 0 ? 0.35 : -0.15);
        if (Math.abs(dx + s * 0.12) < 0.9 && y < byy && y > byy - s * 2.4) return hull;
        return null;
      },
      dir: () => Math.PI / 2,
    });
  }
  const rockSide = c.side < 0 ? 1 : -1;
  const rock = (x) => H - 30 - 60 * c.fbm(x * 0.02, 7.7, 3) - (rockSide > 0 ? x / W : 1 - x / W) * 90;
  const hasRock = !opts.calm && r() < 0.6;
  const rockCol = mix(c.pig('dark'), c.pig('earth'), 0.35);
  const rh = (x, y) => c.fbm(x * 0.04, y * 0.04, 3);
  const bg = (x, y) => {
    if (y < hz) return sky(x, y);
    if (hasRock && y > rock(x)) return c.shade(rockCol, c.facing(rh, x, y, 4) * 0.7 - 0.2);
    const t = clamp01((y - hz) / (H - hz));
    let col = mix(seaFar, seaNear, Math.pow(t, 0.7));
    const wave = c.n2(x * 0.03, y * 0.25 / (0.2 + t));
    col = c.shade(col, (wave - 0.5) * 0.5);
    const path = clamp01(1 - Math.abs(x - lightX) / (30 + t * 70)) * (1 - t * 0.6);
    if (path > 0 && wave > 0.45) col = mix(col, c.lightCol, path * 0.7);
    return col;
  };
  const bgDir = (x, y) => (y < hz ? skyDir(c)(x, y) : hasRock && y > rock(x) ? -0.9 * rockSide + (c.n2(x * 0.05, y * 0.05) - 0.5) : (c.n2(x * 0.02, y * 0.08) - 0.5) * 0.25);
  return { ...compose(c, bg, bgDir, items, H), focal: [c.fx, hz + 30] };
}

function stillLife(c, opts = {}) {
  const { r } = c;
  const ty = H * (0.55 + r() * 0.15);
  const wall = mix(c.pig(opts.dark ? 'dark' : 'earth'), c.pig('dark'), opts.dark ? 0.5 : 0.35 + r() * 0.3);
  const table = mix(c.pig('earth'), c.pig('warm'), r() * 0.5);
  const cloth = r() < 0.5 ? mix(c.pig('light'), c.pig('low'), 0.3) : null;
  const items = [];
  const cx = c.fx, n = 2 + Math.floor(r() * 3);
  const vw = 30 + r() * 18;
  items.push(vessel(c, cx + (r() - 0.5) * 20, ty + 26, vw, vw * (2 + r() * 1.4), mix(c.pig(r() < 0.5 ? 'cool' : 'warm'), c.pig('light'), r() * 0.3)));
  for (let i = 0; i < n; i++) {
    const rad = 14 + r() * 14, ox = (i % 2 ? 1 : -1) * (vw * 0.9 + 18 + i * 18 + r() * 10);
    items.unshift(sphere(c, cx + ox, ty + 30 + r() * 26 - rad + 6 + i * 6, rad, c.pig(pickOf(r, ['warm', 'warm', 'earth', 'green', 'light'])), 0.45));
  }
  if (r() < 0.6) items.push(vessel(c, cx + (c.side < 0 ? 1 : -1) * (vw + 38), ty + 18, vw * 0.7, vw * 1.4, c.pig('dark')));
  const lx = c.side < 0 ? 0 : W;
  const bg = (x, y) => {
    if (y < ty) {
      const fall = Math.hypot((x - lx) / W, (y - H * 0.2) / H);
      return c.shade(wall, 0.35 - fall * 0.9 + (c.fbm(x * 0.02, y * 0.02) - 0.5) * 0.35);
    }
    if (y < ty + 3) return c.shade(table, 0.45);
    const base = cloth && Math.abs(x - cx - 10) < 70 + c.n2(y * 0.05, 1) * 20 ? cloth : table;
    const front = y > H - 40 + c.n2(x * 0.02, 5) * 10;
    return c.shade(base, front ? -0.55 : 0.1 - ((y - ty) / H) * 0.6 + (c.fbm(x * 0.03, y * 0.1) - 0.5) * 0.3);
  };
  const bgDir = (x, y) => (y < ty ? 0.9 * c.side + (c.n2(x * 0.01, y * 0.01) - 0.5) * 1.2 : (c.n2(x * 0.04, y * 0.04) - 0.5) * 0.3);
  return { ...compose(c, bg, bgDir, items, ty), focal: [cx, ty - 10] };
}

function interior(c) {
  const { r } = c;
  const wall = mix(c.pig('earth'), c.pig('light'), 0.3 + r() * 0.4);
  const floorY = H * (0.66 + r() * 0.1), floor = mix(c.pig('earth'), c.pig('dark'), 0.35);
  const winL = c.side < 0, wx0 = winL ? 30 + r() * 30 : W - 110 - r() * 30, ww = 70 + r() * 20, wy0 = H * (0.16 + r() * 0.1), wh = H * 0.36;
  const sky = skyFn(c, wy0 + wh, c.pig('sky'), mix(c.pig('low'), c.pig('light'), 0.4), 0.4);
  const frame = mix(c.pig('light'), wall, 0.4);
  const sh = -c.L2[0] * 0.9;
  const items = [];
  if (r() < 0.55) items.push(figure(c, c.fx, floorY + 30 + r() * 20, 120 + r() * 30, mix(c.pig('dark'), c.pig('warm'), 0.3)));
  else items.push(vessel(c, c.fx, floorY + 12, 20 + r() * 10, 60 + r() * 30, c.pig('warm')));
  const bg = (x, y) => {
    if (x > wx0 && x < wx0 + ww && y > wy0 && y < wy0 + wh) {
      const u = (x - wx0) / ww, v = (y - wy0) / wh;
      if (Math.abs(u - 0.5) < 0.025 || Math.abs(v - 0.45) < 0.02 || u < 0.04 || u > 0.96 || v < 0.03 || v > 0.97) return c.shade(frame, 0.15);
      return mix(sky(x, y), c.lightCol, 0.35);
    }
    if (y > floorY) {
      const py = (y - floorY) / (H - floorY), px = wx0 + (y - floorY) * sh * 1.2;
      const inPatch = x > px - 10 && x < px + ww * (1 + py * 0.6) && py > 0.1 && py < 0.85;
      return c.shade(floor, inPatch ? 0.55 : -0.25 - py * 0.2 + (c.fbm(x * 0.05, y * 0.2) - 0.5) * 0.3);
    }
    const lit = 1 - Math.min(1, Math.abs(x - (wx0 + ww / 2)) / W);
    return c.shade(wall, lit * 0.45 - 0.35 + (c.fbm(x * 0.02, y * 0.02) - 0.5) * 0.3);
  };
  const bgDir = (x, y) => (y > floorY ? 0 : Math.PI / 2 + (c.n2(x * 0.02, y * 0.02) - 0.5) * 0.8);
  return { ...compose(c, bg, bgDir, items, floorY), focal: [c.fx, floorY - 30] };
}

function floral(c) {
  const { r } = c;
  const base = stillLife(c, { dark: r() < 0.6 });
  const cx = c.fx, cy = H * (0.3 + r() * 0.12), spread = 50 + r() * 30;
  const heads = [];
  const colors = [c.pig('warm'), c.pig('warm'), c.pig('light'), c.pig('low'), PIG.cadYellow];
  for (let i = 0; i < 14 + r() * 10; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    heads.push(sphere(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 6 + r() * 10, pickOf(r, colors), 0.2));
  }
  const leaf = c.pig('green');
  const lm = (x, y) => 1 - Math.hypot((x - cx) / (spread * 1.3), (y - cy - 10) / (spread * 1.1)) + (c.fbm(x * 0.06, y * 0.06) - 0.5) * 0.9;
  return {
    col(x, y) {
      for (const h of heads) { const v = h.hit(x, y); if (v) return v; }
      if (lm(x, y) > 0 && y < H * 0.62) return c.shade(leaf, c.facing(lm, x, y, 5) * 0.6 - 0.25);
      return base.col(x, y);
    },
    dir(x, y) {
      for (const h of heads) if (h.hit(x, y)) return h.dir(x, y);
      if (lm(x, y) > 0) return Math.atan2(y - cy, x - cx) + (c.n2(x * 0.1, y * 0.1) - 0.5);
      return base.dir(x, y);
    },
    focal: [cx, cy],
  };
}

function town(c) {
  const { r } = c;
  const hz = H * (0.3 + r() * 0.15);
  const sky = skyFn(c, hz + 60, c.pig('sky'), mix(c.pig('low'), c.pig('sky'), 0.2), 0.2 + r() * 0.5);
  const street = mix(c.pig('earth'), c.pig('dark'), 0.4), skew = c.r() < 0.5 ? 0 : (r() - 0.5) * 0.25;
  const items = [];
  let x = -20;
  const rows = H * (0.62 + r() * 0.12);
  while (x < W + 10) {
    const w = 34 + r() * 40, h = 60 + r() * 110;
    items.push(block(c, x, rows - h, w, h, (c.side < 0 ? 1 : -1) * (6 + r() * 8), c.pig(pickOf(r, ['light', 'earth', 'warm', 'low'])), r() < 0.6 ? 10 + r() * 20 : 0, [2 + Math.floor(r() * 2), 2 + Math.floor(r() * 4), r() < 0.3]));
    x += w + 2 + r() * 6;
  }
  items.sort((a, b) => Math.abs((a.shadow[0]) - c.fx) - Math.abs(b.shadow[0] - c.fx));
  const bg = (xx, y) => {
    if (y < rows) return sky(xx, y);
    return c.shade(street, -0.15 + (c.fbm(xx * 0.03, y * 0.08) - 0.5) * 0.5);
  };
  const base = compose(c, bg, (xx, y) => (y < rows ? skyDir(c)(xx, y) : 0.1), items, rows);
  const warp = (xx, y) => xx + (rows - y) * skew;
  return { col: (xx, y) => base.col(warp(xx, y), y), dir: (xx, y) => base.dir(warp(xx, y), y), focal: [c.fx, rows - 50] };
}

function nocturne(c) {
  const { r } = c;
  const hz = H * (0.55 + r() * 0.15);
  const top = mix(c.pig('dark'), PIG.prussian, 0.4), low = mix(c.pig('cool'), c.pig('dark'), 0.4);
  const mx = c.side < 0 ? W * (0.2 + r() * 0.15) : W * (0.65 + r() * 0.15), my = H * (0.14 + r() * 0.14), mr = 10 + r() * 8;
  const moon = mix(c.lightCol, PIG.naples, 0.3);
  const shore = (x) => hz + 6 + 18 * c.fbm(x * 0.01, 3.3, 3);
  const sky = skyFn(c, hz, top, low, 0.25 + r() * 0.3);
  const land = mix(PIG.black, c.pig('dark'), 0.4);
  const lights = [];
  for (let i = 0; i < 8 + r() * 10; i++) lights.push([r() * W, 0]);
  return {
    col(x, y) {
      const dm = Math.hypot(x - mx, y - my);
      if (dm < mr * (1 + (c.n2(x * 0.2, y * 0.2) - 0.5) * 0.1)) return mix(moon, PIG.white, 0.2 + (x - mx) * c.L2[0] * -0.01);
      if (y < hz) return mix(sky(x, y), moon, clamp01(1 - dm / (mr * 4)) * 0.18);
      if (y < shore(x)) {
        for (const [lx] of lights) if (Math.abs(x - lx) < 1.6 && Math.abs(y - shore(x) + 6) < 2) return mix(PIG.cadYellow, PIG.naples, 0.4);
        return land;
      }
      const t = clamp01((y - hz) / (H - hz)), wave = c.n2(x * 0.03, y * 0.3 / (0.2 + t));
      let col = mix(mix(top, low, 0.4), PIG.black, t * 0.4);
      const col2 = clamp01(1 - Math.abs(x - mx) / (10 + t * 40));
      if (col2 > 0 && wave > 0.5) col = mix(col, moon, col2 * 0.8);
      return c.shade(col, (wave - 0.5) * 0.3);
    },
    dir: (x, y) => (y < hz ? skyDir(c)(x, y) : (c.n2(x * 0.02, y * 0.1) - 0.5) * 0.2),
    focal: [mx, hz + 20],
  };
}

function forest(c) {
  const { r } = c;
  const ground = H * (0.72 + r() * 0.1);
  const back = mix(c.pig('green'), c.pig('low'), 0.45), light = mix(c.lightCol, c.pig('low'), 0.3);
  const trunks = [];
  for (let i = 0; i < 6 + r() * 7; i++) trunks.push([r() * W, 4 + r() * 12, r()]);
  trunks.sort((a, b) => a[1] - b[1]);
  const leaf = (x, y) => c.fbm(x * 0.03, y * 0.03, 4);
  const trunkCol = mix(c.pig('dark'), PIG.umber, 0.4);
  return {
    col(x, y) {
      for (let i = trunks.length - 1; i >= 0; i--) {
        const [tx, tw] = trunks[i], wob = (c.n2(y * 0.03, i * 7) - 0.5) * 8;
        if (Math.abs(x - tx - wob) < tw && y < ground + tw) return c.shade(mix(trunkCol, back, 0.25 * (1 - tw / 16)), ((x - tx - wob) / tw) * c.L2[0] * 0.7 - 0.1);
      }
      if (y > ground) return c.shade(mix(c.pig('earth'), c.pig('green'), 0.5), (leaf(x, y * 2) - 0.5) * 0.9 - 0.1);
      const d = leaf(x, y), lit = c.side < 0 ? 1 - x / W : x / W;
      if (d > 0.58 - lit * 0.15) return mix(back, light, 0.5 + lit * 0.3);
      return c.shade(back, (d - 0.5) * 1.2 - 0.25);
    },
    dir: (x, y) => {
      for (const [tx, tw] of trunks) if (Math.abs(x - tx) < tw && y < ground) return Math.PI / 2;
      return (c.n2(x * 0.05, y * 0.05) - 0.5) * 3;
    },
    focal: [c.fx, ground - 40],
  };
}

function colourField(c) {
  const { r } = c;
  const bgc = c.pig(pickOf(r, ['dark', 'warm', 'earth', 'sky']));
  const n = 2 + Math.floor(r() * 2), bands = [];
  let y = 26 + r() * 20;
  const gap = 10 + r() * 14, total = H - 2 * y - gap * (n - 1);
  for (let i = 0; i < n; i++) {
    const h = (total / n) * (0.7 + r() * 0.6);
    bands.push([y, Math.min(H - 26, y + h), c.pig(pickOf(r, ['warm', 'cool', 'low', 'light', 'earth', 'dark']))]);
    y += h + gap;
  }
  const mx = 24 + r() * 16;
  return {
    col(x, yy) {
      const ragged = (c.fbm(x * 0.06, yy * 0.06) - 0.5) * 14;
      for (const [y0, y1, col] of bands) {
        if (yy > y0 + ragged && yy < y1 - ragged && x > mx + ragged && x < W - mx - ragged) {
          const rub = c.fbm(x * 0.02 + y0, yy * 0.05, 4);
          return c.shade(mix(col, bgc, clamp01((0.35 - rub) * 1.2)), (rub - 0.5) * 0.5 + ((W - x) / W - 0.5) * c.side * 0.2);
        }
      }
      return c.shade(bgc, (c.fbm(x * 0.03, yy * 0.03) - 0.5) * 0.4);
    },
    dir: (x, yy) => (c.n2(x * 0.01, yy * 0.04) - 0.5) * 0.6 + (c.n2(x * 0.3, yy * 0.3) > 0.85 ? Math.PI / 2 : 0),
    focal: [W / 2, bands[0][1]],
  };
}

function gesture(c, opts = {}) {
  const { r } = c;
  const cols = [c.pig('warm'), c.pig('cool'), c.pig('dark'), c.pig('light'), c.pig('earth')];
  const s = r() * 30, freq = 0.005 + r() * 0.007, swirl = opts.motion ? 0.6 : 2 + r() * 3;
  const theta = opts.motion ? -0.5 - r() * 0.5 : 0;
  const warp = 60 + r() * 60;
  const field = (x, y) => {
    const wx = x + (c.fbm(x * 0.008 + 3, y * 0.008, 2) - 0.5) * warp, wy = y + (c.fbm(x * 0.008, y * 0.008 + 5, 2) - 0.5) * warp;
    return c.fbm(wx * freq + s, wy * freq * (opts.motion ? 0.4 : 1), 2);
  };
  const accent = c.pig('warm');
  return {
    col(x, y) {
      const v = field(x, y), u = c.fbm(x * freq * 1.7 + 9, y * freq * 1.7, 3);
      const pos = clamp01(v * 1.5 - 0.25) * (cols.length - 1), i = Math.floor(pos), f = pos - i;
      let col = mix(cols[i], cols[Math.min(cols.length - 1, i + 1)], clamp01((f - 0.25) * 2));
      col = mix(col, accent, clamp01((u - 0.62) * 3) * 0.5);
      if (opts.motion) {
        const band = Math.sin((x * Math.cos(theta) + y * Math.sin(theta)) * 0.08 + v * 6);
        col = c.shade(col, band * 0.35);
      }
      return c.shade(col, c.facing(field, x, y, 6) * 0.45);
    },
    dir: (x, y) => (opts.motion ? theta + (c.n2(x * 0.02, y * 0.02) - 0.5) * 0.5 : field(x * 0.6, y * 0.6) * swirl * Math.PI),
    focal: [c.fx, c.fy],
    sweeps: [accent, c.pig('dark'), c.pig('light'), c.pig('cool')],
  };
}

function desert(c) {
  const { r } = c;
  const hz = H * (0.55 + r() * 0.12);
  const top = mix(c.pig('sky'), PIG.prussian, 0.3), low = mix(c.pig('low'), PIG.white, 0.3);
  const sky = skyFn(c, hz, top, low, r() * 0.35);
  const sand = mix(c.pig('earth'), PIG.naples, 0.3);
  const items = [];
  const kind = pickOf(r, ['stone', 'door', 'both']);
  const gy = hz + 30 + r() * 40;
  if (kind !== 'door') {
    const s = sphere(c, c.fx, gy - 70 - r() * 60, 16 + r() * 16, mix(c.pig('earth'), c.pig('light'), 0.4), 0.3);
    s.shadow = [c.fx - c.L2[0] * 60, gy + 6, 30, 5];
    items.push(s);
  }
  if (kind !== 'stone') {
    const dx = kind === 'both' ? W - c.fx : c.fx, w = 28 + r() * 10;
    const door = block(c, dx - w / 2, gy - w * 2.1, w, w * 2.1, (c.side < 0 ? 1 : -1) * 4, mix(c.pig('cool'), c.pig('light'), 0.3), 0, null);
    const inner = mix(top, low, 0.5);
    door.shadow = [dx - c.L2[0] * w * 2.2, gy + 2, w * 2.3, 5];
    const hit = door.hit;
    door.hit = (x, y) => (x > dx - w / 2 + 4 && x < dx + w / 2 - 4 && y > gy - w * 2.1 + 5 && y < gy ? sky(x, (y - gy + w * 2.1) * (hz / (w * 2.1))) || inner : hit(x, y));
    items.push(door);
  }
  const bg = (x, y) => (y < hz ? sky(x, y) : c.shade(sand, -((y - hz) / H) * 0.3 + (c.fbm(x * 0.01, y * 0.06) - 0.5) * 0.35));
  const scene = compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : (c.n2(x * 0.02, y * 0.05) - 0.5) * 0.3), items, hz);
  return { ...scene, focal: [c.fx, gy - 40] };
}

/** A sculpture. Its form, material and setting are dealt in turn (n), so no two neighbours match. */
function study(c, n = Math.floor(c.r() * 1e6)) {
  const { r } = c;
  const KINDS = ['egg', 'statue', 'ring', 'stack', 'monolith', 'bust', 'pair', 'vessel'];
  const SETTINGS = ['wall', 'garden', 'colour', 'wall', 'garden'];
  const kind = KINDS[n % KINDS.length], setting = SETTINGS[Math.floor(n / KINDS.length + n) % SETTINGS.length];
  const material = pickOf(r, ['marble', 'bronze', 'painted', 'stone']);
  const ty = H * (0.62 + r() * 0.1);
  const stone = material === 'marble' ? mix(PIG.white, c.pig('light'), 0.3)
    : material === 'bronze' ? mix(PIG.burntSienna, PIG.umber, 0.35 + r() * 0.3)
    : material === 'painted' ? c.pig(pickOf(r, ['warm', 'cool']))
    : mix(c.pig('light'), c.pig(pickOf(r, ['earth', 'cool'])), 0.3 + r() * 0.4);
  const gloss = material === 'bronze' ? 0.8 : material === 'painted' ? 0.5 : 0.25;
  const wall = setting === 'colour' ? c.pig(pickOf(r, ['warm', 'cool', 'green', 'low'])) : mix(c.pig('dark'), c.pig('earth'), 0.25 + r() * 0.3);
  const items = [];
  const pw = 70 + r() * 30;
  const plinth = block(c, c.fx - pw / 2, ty, pw, H - ty + 10, (c.side < 0 ? 1 : -1) * 14, mix(setting === 'garden' ? PIG.white : stone, wall, 0.35), 0, null);
  const add = (it) => { it.shadow = null; items.push(it); };
  if (kind === 'egg') add(sphere(c, c.fx, ty - 40, 38 + r() * 10, stone, gloss));
  if (kind === 'stack') for (let i = 0; i < 3; i++) add(sphere(c, c.fx + (r() - 0.5) * 12, ty - 22 - i * 34, 24 - i * 4, stone, gloss));
  if (kind === 'bust') { add(sphere(c, c.fx, ty - 110, 28, stone, gloss)); add(vessel(c, c.fx, ty, 44, 80, stone)); }
  if (kind === 'vessel') add(vessel(c, c.fx, ty, 40 + r() * 10, 110 + r() * 40, stone));
  if (kind === 'statue') add(figure(c, c.fx, ty, 150 + r() * 40, stone));
  if (kind === 'monolith') { const w = 34 + r() * 20, h = 120 + r() * 60; add(block(c, c.fx - w / 2, ty - h, w, h, (c.side < 0 ? 1 : -1) * 10, stone, 0, null)); }
  if (kind === 'pair') { add(sphere(c, c.fx - 26, ty - 34, 34, stone, gloss)); add(sphere(c, c.fx + 30, ty - 20, 20, mix(stone, c.pig('dark'), 0.3), gloss)); }
  if (kind === 'ring') {
    const rcx = c.fx, rcy = ty - 72, rr = 52 + r() * 12, th = 15 + r() * 6;
    const [Lx, Ly, Lz] = c.L3;
    add({
      hit(x, y) {
        const d = Math.hypot(x - rcx, y - rcy), off = (d - rr) / th;
        if (Math.abs(off) > 1 && !(y > rcy + rr && y < ty && Math.abs(x - rcx) < th * 0.6)) return null;
        if (Math.abs(off) > 1) return c.shade(stone, -0.2);
        const nx = ((x - rcx) / d) * off, ny = ((y - rcy) / d) * off, nz = Math.sqrt(Math.max(0, 1 - off * off));
        return c.shade(stone, (nx * Lx + ny * Ly + nz * Lz) * 1.2 - 0.38);
      },
      dir: (x, y) => Math.atan2(y - rcy, x - rcx) + Math.PI / 2,
    });
  }
  items.push(plinth);
  const lx = c.side < 0 ? 0 : W;
  const hz = H * (0.42 + r() * 0.1);
  const sky = setting === 'garden' ? skyFn(c, hz, c.pig('sky'), mix(c.pig('low'), c.pig('sky'), 0.2), 0.3 + r() * 0.5) : null;
  const bg = setting === 'garden'
    ? (x, y) => (y < hz - 20 * c.fbm(x * 0.01, 2) ? sky(x, y) : c.shade(mix(c.pig('green'), c.pig('earth'), (y - hz) / H), (c.fbm(x * 0.02, y * 0.05) - 0.5) * 0.5 - 0.05))
    : (x, y) => c.shade(wall, 0.3 - Math.hypot((x - lx) / W, (y - H * 0.25) / H) + (c.fbm(x * 0.02, y * 0.02) - 0.5) * 0.4);
  // The form's shadow falls on the wall behind it, away from the light.
  const sh = (x, y) => (setting === 'garden' ? 0 : clamp01(1 - Math.hypot((x - c.fx + c.L2[0] * 46) / 46, (y - ty + 60) / 90)) * 0.9);
  const scene = compose(c, (x, y) => mix(bg(x, y), c.shadowCol, sh(x, y) * 0.5), (x, y) => (setting === 'garden' && y < hz ? skyDir(c)(x, y) : 0.9 * c.side + (c.n2(x * 0.01, y * 0.01) - 0.5) * 1.2), items, H);
  return { ...scene, focal: [c.fx, ty - 50] };
}

// ——— More subjects, so the collection never repeats itself ———

/** Ranges of mountains, nearer ones darker, with snow where the light reaches; a lake or meadow below. */
function mountains(c) {
  const { r } = c;
  const hz = H * (0.5 + r() * 0.12);
  const top = c.pig('sky'), low = mix(c.pig('low'), top, 0.3);
  const sky = skyFn(c, hz, top, low, 0.2 + r() * 0.5);
  const s = r() * 40, lake = r() < 0.55;
  const ridges = [0, 1, 2].map((i) => {
    const base = hz - 10 + i * 18, amp = (150 - i * 45) * (0.7 + r() * 0.5), f = 0.006 + i * 0.004;
    return (x) => base - amp * Math.pow(c.fbm(x * f + s + i * 9, i * 3.1, 4), 1.6) * 1.6;
  });
  const rock = c.pig('cool'), snow = mix(c.pig('light'), PIG.white, 0.5), meadow = c.pig('green'), water = mix(c.pig('cool'), top, 0.4);
  const hgt = (x, y) => c.fbm(x * 0.02 + s, y * 0.02, 3);
  const col = (x, y) => {
    for (let i = 2; i >= 0; i--) {
      const ry = ridges[i](x);
      if (y > ry && y < hz + 30 + i * 10) {
        const depth = 1 - i / 3, base = mix(mix(rock, PIG.prussian, i * 0.15), top, 0.45 * depth);
        const lit = c.facing(hgt, x, y, 4);
        if (i === 0 && y < ry + 24 + c.n2(x * 0.1, 2) * 20 && lit > -0.2) return mix(snow, c.lightCol, 0.3);
        return c.shade(base, lit * 0.5 - i * 0.12);
      }
    }
    if (y < hz + 30) return sky(x, y);
    if (lake) {
      const t = clamp01((y - hz - 30) / (H - hz)), my = hz + 30 - (y - hz - 30) * 1.2;
      const refl = my > 0 ? mix(sky(x, Math.max(0, my)), water, 0.45) : water;
      return c.shade(mix(refl, PIG.prussian, t * 0.3), (c.n2(x * 0.04, y * 0.4) - 0.5) * 0.35);
    }
    return c.shade(mix(meadow, c.pig('earth'), c.fbm(x * 0.01, y * 0.03) * 0.6), c.facing(hgt, x, y, 4) * 0.4);
  };
  const dir = (x, y) => (y < hz ? -0.6 * c.side + (c.n2(x * 0.03, y * 0.03) - 0.5) : (c.n2(x * 0.02, y * 0.1) - 0.5) * 0.3);
  return { col, dir, focal: [c.fx, hz - 40] };
}

/** A road or path running away to the horizon, lined with tall trees. */
function road(c) {
  const { r } = c;
  const hz = H * (0.38 + r() * 0.14);
  const vx = W * (0.3 + r() * 0.4);
  const top = c.pig('sky'), low = mix(c.pig('low'), top, 0.2);
  const sky = skyFn(c, hz, top, low, 0.3 + r() * 0.5);
  const green = c.pig('green'), earth = mix(c.pig('earth'), c.pig('light'), 0.25), field = mix(green, c.pig('earth'), 0.3 + r() * 0.4);
  const items = [];
  const n = 4 + Math.floor(r() * 3), side = r() < 0.5 ? -1 : 1, both = r() < 0.5;
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / (n + 1), y = hz + Math.pow(t, 1.6) * (H - hz) * 0.95, spread = (y - hz) * 1.4 + 6;
    const rad = 6 + t * 30;
    for (const sd of both ? [-1, 1] : [side]) items.push(tree(c, vx + sd * spread, y, rad * 0.55, mix(green, PIG.prussian, 0.2 + (1 - t) * 0.3)));
  }
  items.reverse();
  if (r() < 0.5) items.unshift(figure(c, vx + (r() - 0.5) * 20, hz + (H - hz) * 0.35, 34 + r() * 14, c.pig('dark')));
  const bg = (x, y) => {
    if (y < hz) return sky(x, y);
    const half = (y - hz) * 0.55 + 1.5, dx = Math.abs(x - vx - (c.n2(y * 0.02, 4) - 0.5) * 6);
    if (dx < half) return c.shade(earth, (c.fbm(x * 0.05, y * 0.2) - 0.5) * 0.5 - ((y - hz) / H) * 0.2 + (dx / half > 0.8 ? -0.25 : 0));
    return c.shade(field, (c.fbm(x * 0.01, y * 0.05) - 0.5) * 0.6 - 0.05);
  };
  const bgDir = (x, y) => (y < hz ? skyDir(c)(x, y) : Math.atan2(y - hz, x - vx));
  return { ...compose(c, bg, bgDir, items, hz), focal: [vx, hz + 20] };
}

/** A harbour: a quay of houses on one side, boats with masts on still water, their reflections below. */
function harbour(c) {
  const { r } = c;
  const wl = H * (0.5 + r() * 0.12);
  const top = c.pig('sky'), low = mix(c.pig('low'), top, 0.25);
  const sky = skyFn(c, wl, top, low, 0.25 + r() * 0.5);
  const qs = c.side < 0 ? 1 : -1;
  const items = [];
  let x = qs > 0 ? W * 0.55 : -10;
  const end = qs > 0 ? W + 10 : W * 0.45;
  while (x < end) {
    const w = 22 + r() * 24, h = 40 + r() * 70;
    items.push(block(c, x, wl - h, w, h, qs * (4 + r() * 6), c.pig(pickOf(r, ['light', 'warm', 'earth', 'low'])), r() < 0.5 ? 8 + r() * 12 : 0, [2, 3 + Math.floor(r() * 2), r() < 0.25]));
    x += w + 1;
  }
  const boats = [];
  for (let i = 0; i < 2 + Math.floor(r() * 3); i++) boats.push([W * (qs > 0 ? 0.08 + r() * 0.45 : 0.5 + r() * 0.42), wl + 14 + r() * 50, 12 + r() * 12, c.pig(pickOf(r, ['warm', 'dark', 'light', 'cool']))]);
  const water = mix(c.pig('cool'), top, 0.35);
  const scene = compose(c, (xx, y) => sky(xx, y), skyDir(c), items, H);
  const boatAt = (xx, y) => {
    for (const [bx, by, s, colr] of boats) {
      const dx = xx - bx;
      if (y > by - 3 && y < by + s * 0.28 && Math.abs(dx) < s * (1.2 - (y - by) / (s * 0.5))) return c.shade(colr, -0.1 + c.L2[0] * Math.sign(dx) * 0.2);
      if (Math.abs(dx) < 0.9 && y < by && y > by - s * 2.6) return c.shade(PIG.umber, 0);
    }
    return null;
  };
  return {
    col(xx, y) {
      const b = boatAt(xx, y);
      if (b) return b;
      if (y < wl) return scene.col(xx, y);
      const t = clamp01((y - wl) / (H - wl)), ripple = (c.n2(xx * 0.05, y * 0.35) - 0.5) * 8 * (0.3 + t);
      const my = wl - (y - wl) * 1.1;
      const refl = my > 0 ? scene.col(xx + ripple, my) : water;
      return c.shade(mix(refl, water, 0.4 + t * 0.3), (c.n2(xx * 0.03, y * 0.4) - 0.5) * 0.35);
    },
    dir: (xx, y) => (y < wl ? scene.dir(xx, y) : (c.n2(xx * 0.02, y * 0.1) - 0.5) * 0.2),
    focal: [boats[0][0], boats[0][1] - 10],
  };
}

/** A stone bridge arching over a river, with its reflection closing the circle. */
function bridge(c) {
  const { r } = c;
  const by = H * (0.5 + r() * 0.1);
  const top = c.pig('sky'), low = mix(c.pig('low'), top, 0.25);
  const sky = skyFn(c, by - 20, top, low, 0.3 + r() * 0.4);
  const stone = mix(c.pig('earth'), c.pig('light'), 0.3 + r() * 0.3), green = c.pig('green'), water = mix(c.pig('cool'), c.pig('green'), 0.3);
  const ax = W * (0.35 + r() * 0.3), ar = 60 + r() * 40, deck = by - ar - 14 - r() * 10;
  const bankL = (y) => 40 + c.fbm(y * 0.03, 1) * 40, bankR = (y) => W - 40 - c.fbm(y * 0.03, 5) * 40;
  const s = r() * 30;
  const trees = (x) => by - 30 - 70 * c.fbm(x * 0.012 + s, 2.2, 3);
  const isBridge = (x, y) => y > deck && y < by && !(Math.hypot((x - ax) / ar, (y - by) / (ar * 0.95)) < 1);
  const scene = (x, y) => {
    if (isBridge(x, y)) {
      const course = (Math.floor((y - deck) / 7) % 2) * 0.08, joint = ((x + (Math.floor((y - deck) / 7) % 2) * 6) % 13) < 1.2;
      return c.shade(stone, (joint ? -0.35 : 0.05) + course - 0.1 + c.L2[0] * ((x - ax) / W) * -0.4);
    }
    if (y < trees(x)) return sky(x, y);
    if (y < by) return c.shade(mix(green, PIG.prussian, 0.25), c.facing((xx, yy) => c.fbm(xx * 0.04, yy * 0.04, 3), x, y, 5) * 0.55 - 0.15);
    return null;
  };
  return {
    col(x, y) {
      const v = scene(x, y);
      if (v) return v;
      if (x < bankL(y) || x > bankR(y)) return c.shade(mix(green, c.pig('earth'), 0.4), (c.fbm(x * 0.03, y * 0.05) - 0.5) * 0.5 - 0.1);
      const my = by - (y - by), rx = x + (c.n2(x * 0.05, y * 0.4) - 0.5) * 6;
      const refl = (my > 0 && scene(rx, my)) || sky(rx, Math.max(0, my));
      return c.shade(mix(refl, water, 0.4), (c.n2(x * 0.03, y * 0.5) - 0.5) * 0.3 - 0.1);
    },
    dir: (x, y) => (isBridge(x, y) ? 0 : y > by ? (c.n2(x * 0.02, y * 0.1) - 0.5) * 0.2 : skyDir(c)(x, y)),
    focal: [ax, by - ar * 0.5],
  };
}

/** A lighthouse on a cliff above the sea. */
function lighthouse(c) {
  const { r } = c;
  const hz = H * (0.42 + r() * 0.12);
  const top = c.pig('sky'), low = mix(c.pig('low'), top, 0.2);
  const sky = skyFn(c, hz, top, low, 0.3 + r() * 0.5);
  const cs = c.side < 0 ? 1 : -1;
  const cliff = (x) => { const t = cs > 0 ? x / W : 1 - x / W; return t > 0.42 ? hz + 30 - (t - 0.42) * 120 + (c.fbm(x * 0.03, 4) - 0.5) * 24 : H + 10; };
  const tx = cs > 0 ? W * (0.66 + r() * 0.12) : W * (0.22 + r() * 0.12), ty = cliff(tx), th = 110 + r() * 50, tw = 18 + r() * 6;
  const white = mix(c.pig('light'), PIG.white, 0.4), band = c.pig('warm'), rockCol = mix(c.pig('earth'), c.pig('dark'), 0.4), grass = c.pig('green');
  const sea = mix(c.pig('cool'), top, 0.3);
  return {
    col(x, y) {
      const t = (ty - y) / th;
      if (t > 0 && t < 1) {
        const half = tw * (1 - t * 0.35) / 2;
        if (Math.abs(x - tx) < half) {
          const nx = (x - tx) / half, banded = Math.floor(t * 5) % 2 === 1;
          return c.shade(banded ? band : white, nx * c.L2[0] * 0.8 - 0.1);
        }
      }
      if (t >= 1 && t < 1.12 && Math.abs(x - tx) < tw * 0.42) return mix(c.lightCol, PIG.cadYellow, 0.5);
      if (t >= 1.12 && t < 1.2 && Math.abs(x - tx) < tw * 0.5 * (1.2 - t) * 8) return c.shade(PIG.black, 0);
      const cy = cliff(x);
      if (y > cy) return y < cy + 8 ? c.shade(grass, 0.1) : c.shade(rockCol, c.facing((xx, yy) => c.fbm(xx * 0.04, yy * 0.04, 3), x, y, 4) * 0.7 - 0.15);
      if (y < hz) return sky(x, y);
      const tt = clamp01((y - hz) / (H - hz)), wave = c.n2(x * 0.03, y * 0.3 / (0.2 + tt));
      let col = c.shade(mix(sea, PIG.prussian, tt * 0.35), (wave - 0.5) * 0.5);
      if (wave > 0.72 && tt > 0.3) col = mix(col, PIG.white, 0.5);
      return col;
    },
    dir: (x, y) => (y > cliff(x) ? -0.8 * cs : y > hz ? (c.n2(x * 0.02, y * 0.08) - 0.5) * 0.3 : skyDir(c)(x, y)),
    focal: [tx, ty - th * 0.6],
  };
}

/** A head-and-shoulders portrait against a plain wall. */
function portrait(c) {
  const { r } = c;
  const wall = c.pig(pickOf(r, ['warm', 'cool', 'earth', 'green', 'low']));
  const skin = mix(pickOf(r, [PIG.naples, PIG.rawSienna, PIG.burntSienna, PIG.umber, PIG.rose]), PIG.rose, r() * 0.3);
  const hair = c.pig('dark'), coat = c.pig(pickOf(r, ['dark', 'cool', 'warm']));
  const hx = W * (0.42 + r() * 0.16), hy = H * (0.34 + r() * 0.06), hr = 40 + r() * 10;
  const turn = (r() - 0.5) * 0.5;
  const head = sphere(c, hx, hy, hr, skin, 0.2);
  const hairShape = (x, y) => {
    const d = Math.hypot((x - hx - turn * 10) / (hr * 1.12), (y - hy + 6) / (hr * 1.2));
    return d < 1 + (c.fbm(x * 0.08, y * 0.08) - 0.5) * 0.3 && (y < hy - hr * 0.2 + (Math.abs(x - hx) > hr * 0.7 ? hr * 1.4 : 0));
  };
  return {
    col(x, y) {
      const sy = hy + hr * 1.3, sw = hr * 2.6 + (y - sy) * 0.5;
      if (y > sy && Math.abs(x - hx) < sw) return c.shade(coat, ((x - hx) / sw) * c.L2[0] * 0.8 - 0.1);
      if (y > hy + hr * 0.8 && y < sy + 4 && Math.abs(x - hx) < hr * 0.42) return c.shade(skin, ((x - hx) / hr) * c.L2[0] * 0.8 - 0.35);
      if (hairShape(x, y)) return c.shade(hair, c.facing((xx, yy) => c.fbm(xx * 0.06, yy * 0.06, 2), x, y, 4) * 0.5 - 0.1);
      const h = Math.hypot((x - hx) / hr, (y - hy) / (hr * 1.22)) < 1 ? head.hit(hx + (x - hx), hy + (y - hy) / 1.22) : null;
      if (h) {
        const ey = hy - hr * 0.05, ex = hr * 0.36;
        if (Math.abs(y - ey) < 2.5 && (Math.abs(x - hx - turn * 12 - ex) < 5 || Math.abs(x - hx - turn * 12 + ex) < 5)) return mix(h, PIG.black, 0.6);
        if (Math.abs(y - hy - hr * 0.5) < 1.6 && Math.abs(x - hx - turn * 10) < hr * 0.28) return mix(h, PIG.alizarin, 0.5);
        return h;
      }
      const fall = Math.hypot((x - (c.side < 0 ? 0 : W)) / W, (y - H * 0.2) / H);
      return c.shade(wall, 0.3 - fall * 0.7 + (c.fbm(x * 0.02, y * 0.02) - 0.5) * 0.35);
    },
    dir: (x, y) => (Math.hypot(x - hx, y - hy) < hr * 1.3 ? Math.atan2(y - hy, x - hx) + Math.PI / 2 : 0.9 * c.side + (c.n2(x * 0.01, y * 0.01) - 0.5)),
    focal: [hx, hy],
  };
}

/** A city skyline seen across water, low against a big sky. */
function skyline(c) {
  const { r } = c;
  const wl = H * (0.58 + r() * 0.12);
  const top = c.pig('sky'), low = mix(c.pig('low'), c.pig('warm'), 0.3);
  const sky = skyFn(c, wl, top, low, 0.2 + r() * 0.5);
  const towers = [];
  let x = -5;
  while (x < W + 5) { const w = 6 + r() * 16; towers.push([x, w, 20 + Math.pow(r(), 2) * 110 * (0.5 + c.fbm(x * 0.01, 1))]); x += w + r() * 3; }
  const city = mix(c.pig('dark'), top, 0.35), lit = r() < 0.6;
  const water = mix(c.pig('cool'), top, 0.3);
  const cityAt = (xx, y) => {
    for (const [tx, tw, th] of towers) if (xx >= tx && xx < tx + tw && y > wl - th) {
      if (lit && ((xx - tx) % 4 < 1.4) && ((y - wl) % 6 < -3.5) && c.n2(xx * 0.5, y * 0.5) > 0.55) return mix(PIG.cadYellow, PIG.naples, 0.4);
      return c.shade(city, ((xx - tx) / tw - 0.5) * c.L2[0] * 0.4);
    }
    return null;
  };
  return {
    col(xx, y) {
      if (y < wl) return cityAt(xx, y) || sky(xx, y);
      const t = clamp01((y - wl) / (H - wl)), ripple = (c.n2(xx * 0.05, y * 0.4) - 0.5) * 6 * (0.4 + t);
      const my = wl - (y - wl) * 1.4;
      const refl = cityAt(xx + ripple, my) || sky(xx + ripple, Math.max(0, my));
      return c.shade(mix(refl, water, 0.35 + t * 0.3), (c.n2(xx * 0.03, y * 0.5) - 0.5) * 0.3);
    },
    dir: (xx, y) => (y > wl ? (c.n2(xx * 0.02, y * 0.1) - 0.5) * 0.15 : cityAt(xx, y) ? Math.PI / 2 : skyDir(c)(xx, y)),
    focal: [c.fx, wl - 40],
  };
}

/** Rolling fields in strips, a few haystacks or one lone tree. */
function fields(c) {
  const { r } = c;
  const hz = H * (0.3 + r() * 0.2);
  const top = c.pig('sky'), low = mix(c.pig('low'), top, 0.2);
  const sky = skyFn(c, hz, top, low, 0.3 + r() * 0.5);
  const s = r() * 50;
  const crops = [c.pig('green'), c.pig('earth'), mix(c.pig('earth'), PIG.cadYellow, 0.4), mix(c.pig('green'), PIG.sap, 0.5), c.pig('low')];
  const items = [];
  if (r() < 0.5) {
    for (let i = 0; i < 2 + Math.floor(r() * 3); i++) {
      const hs = sphere(c, c.fx + (i - 1) * (40 + r() * 20), hz + 60 + i * 22 + r() * 20, 14 + i * 4, mix(PIG.ochre, PIG.cadYellow, 0.4), 0.15);
      items.push(hs);
    }
  } else items.push(tree(c, c.fx, hz + 50 + r() * 40, 24 + r() * 14, c.pig('green')));
  const hill = (x, y) => c.fbm(x * 0.006 + s, y * 0.012, 3);
  const bg = (x, y) => {
    if (y < hz - 10 * c.fbm(x * 0.01 + s, 1)) return sky(x, y);
    const t = (y - hz) / (H - hz), band = Math.floor((hill(x, y) * 3 + t * 6));
    const base = crops[((band % crops.length) + crops.length) % crops.length];
    const stripes = Math.sin((x + (y - hz) * (x - W / 2) * 0.01) * 0.25 / (0.2 + t)) * 0.15;
    return c.shade(mix(base, top, 0.25 * (1 - t)), stripes + c.facing(hill, x, y, 5) * 0.35);
  };
  const bgDir = (x, y) => (y < hz ? skyDir(c)(x, y) : Math.atan2(hill(x, y + 4) - hill(x, y - 4), 1) * 0.5 + (x - W / 2) * 0.002);
  return { ...compose(c, bg, bgDir, items, hz), focal: [c.fx, hz + 60] };
}

/** A beach with striped umbrellas and small figures at the water's edge. */
function beach(c) {
  const { r } = c;
  const hz = H * (0.32 + r() * 0.12), shore = hz + 30 + r() * 40;
  const top = c.pig('sky'), low = mix(c.pig('low'), top, 0.15);
  const sky = skyFn(c, hz, top, low, 0.1 + r() * 0.4);
  const sea = mix(c.pig('cool'), PIG.cerulean, 0.3), sand = mix(c.pig('earth'), PIG.naples, 0.45);
  const umbrellas = [];
  for (let i = 0; i < 3 + Math.floor(r() * 4); i++) umbrellas.push([20 + r() * (W - 40), shore + 40 + r() * (H - shore - 70), 18 + r() * 14, c.pig(pickOf(r, ['warm', 'cool', 'light'])), c.pig('light')]);
  umbrellas.sort((a, b) => b[1] - a[1]);
  const items = [];
  for (let i = 0; i < 2 + Math.floor(r() * 3); i++) items.push(figure(c, 20 + r() * (W - 40), shore + 10 + r() * 20, 26 + r() * 10, c.pig(pickOf(r, ['dark', 'warm']))));
  for (const [ux, uy, us, a, b] of umbrellas) {
    items.unshift({
      hit(x, y) {
        const dx = x - ux, dy = uy - us * 1.6 - y;
        if (dy > -2 && dy < us * 0.5 && Math.abs(dx) < us * (1 - dy / (us * 0.5))) return c.shade(Math.floor((dx / us + 1) * 3) % 2 ? a : b, -dy / us * 0.3 + dx * c.L2[0] * 0.01);
        if (Math.abs(dx) < 1 && y < uy && y > uy - us * 1.6) return PIG.umber;
        return null;
      },
      dir: () => 0,
      shadow: [ux - c.L2[0] * us, uy + 2, us * 0.9, us * 0.25],
    });
  }
  const bg = (x, y) => {
    if (y < hz) return sky(x, y);
    const edge = shore + (c.n2(x * 0.02, 3) - 0.5) * 16;
    if (y < edge) { const t = (y - hz) / (edge - hz); return c.shade(mix(sea, PIG.viridian, t * 0.4), (c.n2(x * 0.04, y * 0.4) - 0.5) * 0.4 + (y > edge - 4 ? 0.5 : 0)); }
    return c.shade(sand, (c.fbm(x * 0.02, y * 0.05) - 0.5) * 0.35 - ((y - edge) / H) * 0.2);
  };
  return { ...compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : (c.n2(x * 0.02, y * 0.05) - 0.5) * 0.3), items, shore), focal: [umbrellas[0][0], umbrellas[0][1] - 20] };
}

/** A window seen from inside: a sill with a plant, and a view of the sea or the land outside. */
function windowView(c) {
  const { r } = c;
  const outside = (r() < 0.5 ? seascape : landscape)(c, { calm: true });
  const wall = mix(c.pig('earth'), c.pig('light'), 0.3 + r() * 0.3), frame = mix(c.pig('light'), PIG.white, 0.3);
  const x0 = W * (0.12 + r() * 0.08), x1 = W * (0.88 - r() * 0.08), y0 = H * (0.1 + r() * 0.06), y1 = H * (0.66 + r() * 0.08);
  const sill = y1 + 10;
  const plant = r() < 0.65;
  const px = x0 + (x1 - x0) * (r() < 0.5 ? 0.25 : 0.75);
  const pot = vessel(c, px, sill, 18, 30, c.pig('warm'));
  const leaves = (x, y) => 1 - Math.hypot((x - px) / 34, (y - sill + 56) / 36) + (c.fbm(x * 0.07, y * 0.07) - 0.5) * 0.9;
  return {
    col(x, y) {
      if (plant) { const p = pot.hit(x, y); if (p) return p; if (leaves(x, y) > 0) return c.shade(c.pig('green'), c.facing(leaves, x, y, 5) * 0.6 - 0.2); }
      if (x > x0 && x < x1 && y > y0 && y < y1) {
        const u = (x - x0) / (x1 - x0), v = (y - y0) / (y1 - y0);
        if (Math.abs(u - 0.5) < 0.015 || u < 0.025 || u > 0.975 || v < 0.02 || v > 0.98) return c.shade(frame, 0.1);
        return outside.col((x - x0) / (x1 - x0) * W, (y - y0) / (y1 - y0) * H);
      }
      if (y > y1 && y < sill + 6 && x > x0 - 14 && x < x1 + 14) return c.shade(frame, y < sill ? 0.35 : -0.3);
      return c.shade(wall, (c.fbm(x * 0.02, y * 0.02) - 0.5) * 0.3 - 0.25 - Math.abs(x - W / 2) / W * 0.3);
    },
    dir: (x, y) => (x > x0 && x < x1 && y > y0 && y < y1 ? outside.dir((x - x0) / (x1 - x0) * W, (y - y0) / (y1 - y0) * H) : Math.PI / 2),
    focal: [(x0 + x1) / 2, (y0 + y1) / 2],
  };
}

// ——— Abstract compositions ———

/** A patchwork of rough rectangles, like a quilt or a wall of posters. */
function patchwork(c) {
  const { r } = c;
  const cols = 3 + Math.floor(r() * 4), rows = 4 + Math.floor(r() * 4);
  const xs = [0], ys = [0];
  for (let i = 1; i < cols; i++) xs.push((i / cols + (r() - 0.5) * 0.12) * W);
  for (let j = 1; j < rows; j++) ys.push((j / rows + (r() - 0.5) * 0.1) * H);
  xs.push(W); ys.push(H);
  const palette = [c.pig('warm'), c.pig('cool'), c.pig('light'), c.pig('earth'), c.pig('dark'), c.pig('low')];
  const cell = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) cell.push([pickOf(r, palette), r() < 0.5]);
  const find = (x, y) => {
    let i = 0, j = 0;
    const rx = x + (c.fbm(x * 0.05, y * 0.05) - 0.5) * 10, ry = y + (c.fbm(y * 0.05, x * 0.05) - 0.5) * 10;
    while (i < cols - 1 && rx > xs[i + 1]) i++;
    while (j < rows - 1 && ry > ys[j + 1]) j++;
    return j * cols + i;
  };
  return {
    col: (x, y) => { const [col] = cell[find(x, y)]; return c.shade(col, (c.fbm(x * 0.03, y * 0.03, 3) - 0.5) * 0.45); },
    dir: (x, y) => (cell[find(x, y)][1] ? 0 : Math.PI / 2),
    focal: [c.fx, c.fy],
  };
}

/** A disc above an explosive dark mass on an open field. */
function burst(c) {
  const { r } = c;
  const field = c.pig(pickOf(r, ['low', 'light', 'earth', 'sky']));
  const sun = c.pig('warm'), mass = c.pig('dark');
  const sx = W * (0.35 + r() * 0.3), sy = H * (0.22 + r() * 0.1), sr = 34 + r() * 22;
  const mx = W * (0.4 + r() * 0.2), my = H * (0.68 + r() * 0.08);
  const m = (x, y) => 1 - Math.hypot((x - mx) / 90, (y - my) / 70) + (c.fbm(x * 0.03, y * 0.03, 4) - 0.5) * 1.4;
  return {
    col(x, y) {
      if (Math.hypot(x - sx, y - sy) < sr * (1 + (c.n2(x * 0.1, y * 0.1) - 0.5) * 0.12)) return c.shade(sun, (c.fbm(x * 0.05, y * 0.05) - 0.5) * 0.3);
      if (m(x, y) > 0) return c.shade(mass, (c.fbm(x * 0.06, y * 0.06) - 0.5) * 0.5);
      return c.shade(field, (c.fbm(x * 0.015, y * 0.015, 3) - 0.5) * 0.35);
    },
    dir: (x, y) => (m(x, y) > 0 ? Math.atan2(y - my, x - mx) : (c.n2(x * 0.01, y * 0.02) - 0.5) * 0.8),
    focal: [sx, sy],
  };
}

/** Wide diagonal bands of colour, laid with a loaded brush. */
function bands(c) {
  const { r } = c;
  const ang = (r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.6);
  const palette = [c.pig('warm'), c.pig('cool'), c.pig('light'), c.pig('dark'), c.pig('earth')];
  const widths = [];
  let tot = 0;
  while (tot < 700) { const w = 18 + r() * 60; widths.push([tot, w, pickOf(r, palette)]); tot += w; }
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const at = (x, y) => {
    const u = x * sa + y * ca + 200 + (c.fbm(x * 0.03, y * 0.03) - 0.5) * 16;
    for (const [s0, w, col] of widths) if (u >= s0 && u < s0 + w) return col;
    return palette[0];
  };
  return {
    col: (x, y) => c.shade(at(x, y), (c.fbm(x * 0.02, y * 0.04, 3) - 0.5) * 0.4),
    dir: () => -ang,
    focal: [c.fx, c.fy],
  };
}

/** Rings rippling out from a point off-centre, like a target painted by hand. */
function rings(c) {
  const { r } = c;
  const cx = W * (0.3 + r() * 0.4), cy = H * (0.3 + r() * 0.4);
  const palette = [c.pig('warm'), c.pig('cool'), c.pig('light'), c.pig('dark'), c.pig('low')];
  const step = 14 + r() * 18, seq = Array.from({ length: 30 }, () => pickOf(r, palette));
  return {
    col(x, y) {
      const d = Math.hypot(x - cx, y - cy) + (c.fbm(x * 0.03, y * 0.03) - 0.5) * 14;
      return c.shade(seq[Math.floor(Math.max(0, d) / step) % seq.length], (c.fbm(x * 0.04, y * 0.04) - 0.5) * 0.35);
    },
    dir: (x, y) => Math.atan2(y - cy, x - cx) + Math.PI / 2,
    focal: [cx, cy],
  };
}

/** Cubism: the same subject broken into facets, each with its own light. */
function facets(c, inner) {
  const { r } = c;
  const seeds = [];
  for (let i = 0; i < 12 + r() * 10; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 180;
    seeds.push([inner.focal[0] + Math.cos(a) * d * 0.8, inner.focal[1] + Math.sin(a) * d, (r() - 0.5) * 0.04, (r() - 0.5) * 0.04, r() * Math.PI]);
  }
  const near = (x, y) => {
    let b = 0, bd = 1e9, sd = 1e9;
    for (let i = 0; i < seeds.length; i++) {
      const d = (x - seeds[i][0]) ** 2 + (y - seeds[i][1]) ** 2;
      if (d < bd) { sd = bd; bd = d; b = i; } else if (d < sd) sd = d;
    }
    return [b, Math.sqrt(sd) - Math.sqrt(bd)];
  };
  return {
    col(x, y) {
      const [i, edge] = near(x, y), s = seeds[i];
      const base = inner.col(lerp(x, s[0], 0.55), lerp(y, s[1], 0.55));
      const v = ((x - s[0]) * s[2] + (y - s[1]) * s[3]) * 1.6;
      return edge < 2.2 ? mix(base, c.shadowCol, 0.55) : c.shade(base, v);
    },
    dir: (x, y) => seeds[near(x, y)[0]][4],
    focal: inner.focal,
  };
}

/** A mural: the picture painted straight onto a wall. The wall is the ground, and its brick or render shows through the paint. */
function mural(c, inner) {
  const { r } = c;
  const brick = r() < 0.6;
  const wall = brick ? mix(PIG.burntSienna, PIG.rawUmber, r() * 0.5) : mix(PIG.white, PIG.rawUmber, 0.25 + r() * 0.2);
  return { ...inner, ground: wall, brick };
}

// ——— A life in pictures (the LIFE_SERIES Originals) ———
// Santo Domingo, young fatherhood, U.S. Army service and the Caribbean, each with a scene of its own.
// Colours here are named pigments chosen for the place (the island's painted walls, olive drab, the
// two flags) rather than dealt from the movement's box, so the series reads as one hand's memories.

const CARIB = {
  turquoise: mix(PIG.cerulean, PIG.viridian, 0.35), coral: mix(PIG.cadRed, PIG.rose, 0.5),
  mango: mix(PIG.cadYellow, PIG.naples, 0.35), pink: mix(PIG.rose, PIG.white, 0.3), mint: mix(PIG.viridian, PIG.white, 0.45),
  ochre: mix(PIG.ochre, PIG.cadYellow, 0.3), palm: mix(PIG.sap, PIG.viridian, 0.5),
  olive: mix(PIG.sap, PIG.umber, 0.45), flagBlue: mix(PIG.ultra, PIG.prussian, 0.3), flagRed: mix(PIG.cadRed, PIG.alizarin, 0.2),
};
const fract = (v) => v - Math.floor(v);
/** Distance from a point to a segment. */
function segDist(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}
/** A painted line (a kite string, a held hand, a flagpole). */
function line(ax, ay, bx, by, wdt, col) {
  const x0 = Math.min(ax, bx) - wdt, x1 = Math.max(ax, bx) + wdt, y0 = Math.min(ay, by) - wdt, y1 = Math.max(ay, by) + wdt;
  return { hit: (x, y) => (x < x0 || x > x1 || y < y0 || y > y1 ? null : segDist(x, y, ax, ay, bx, by) < wdt ? col : null), dir: () => Math.atan2(by - ay, bx - ax) };
}
/** Put things in front of a finished scene. */
function overlay(base, items, focal) {
  return {
    ...base,
    col(x, y) { for (const it of items) { const h = it.hit(x, y); if (h) return h; } return base.col(x, y); },
    dir(x, y) { for (const it of items) if (it.hit(x, y)) return it.dir(x, y); return base.dir(x, y); },
    focal: focal || base.focal,
  };
}

/** A coconut palm: a leaning ringed trunk and drooping, feathered fronds. */
function palm(c, bx, by, ht, lean = 0.3, green = mix(CARIB.palm, PIG.prussian, 0.2)) {
  const { r } = c;
  const k = ht / 200, cx = bx + lean * ht * 0.35, cy = by - ht;
  const trunkCol = mix(PIG.rawUmber, PIG.naples, 0.3);
  const fronds = [];
  for (let i = 0; i < 8; i++) fronds.push([-Math.PI + (i + 0.5) * (Math.PI / 8) + (r() - 0.5) * 0.3, ht * (0.34 + r() * 0.14), 0.5 + r() * 0.35]);
  fronds.push([0.35, ht * 0.3, 0.6], [Math.PI - 0.35, ht * 0.3, 0.6]);
  const frondAt = (x, y) => {
    const dx = x - cx, dy = y - cy;
    if (Math.abs(dx) > ht * 0.55 || dy < -ht * 0.5 || dy > ht * 0.45) return null;
    for (const [th, len, droop] of fronds) {
      const ux = Math.cos(th), uy = Math.sin(th), s = dx * ux + dy * uy;
      if (s < 0 || s > len) continue;
      const ox = cx + ux * s, oy = cy + uy * s + droop * (s * s) / len;
      const pd = Math.hypot(x - ox, y - oy), wd = ht * 0.085 * (Math.sin(Math.PI * Math.min(1, s / len + 0.08)) * 0.9 + 0.1);
      if (pd < wd * (0.35 + 0.65 * Math.abs(Math.sin(s * 0.8 / k)))) return [th, s / len, pd / wd, uy];
    }
    return null;
  };
  const nuts = [sphere(c, cx - 4 * k, cy + 6 * k, 4.5 * k, mix(PIG.sap, PIG.ochre, 0.5), 0.3), sphere(c, cx + 4 * k, cy + 7 * k, 4.5 * k, mix(PIG.sap, PIG.ochre, 0.4), 0.3)];
  return {
    hit(x, y) {
      const f = frondAt(x, y);
      if (f) return c.shade(green, 0.3 - f[1] * 0.35 - f[2] * 0.25 + (f[3] < -0.3 ? 0.15 : -0.1) + Math.cos(f[0]) * c.L2[0] * 0.25);
      for (const n of nuts) { const h = n.hit(x, y); if (h) return h; }
      if (y > cy && y < by) {
        const t = (by - y) / ht, tx = bx + lean * ht * 0.35 * t * t, half = (8 - 3.5 * t) * k;
        const nx = (x - tx) / half;
        if (Math.abs(nx) <= 1) return c.shade(fract((by - y) / (7 * k)) < 0.18 ? mix(trunkCol, PIG.umber, 0.4) : trunkCol, nx * c.L2[0] * 0.8 - 0.1);
      }
      return null;
    },
    dir(x, y) { const f = frondAt(x, y); return f ? f[0] + f[1] * 0.6 : Math.PI / 2 + lean * 0.3; },
    shadow: [bx - c.L2[0] * ht * 0.3, by + 2, ht * 0.28, ht * 0.05],
  };
}

/** A soldier seen from behind: a figure in olive drab with a patrol cap. */
function soldier(c, fx, by, ht) {
  const body = figure(c, fx, by, ht, CARIB.olive);
  const hy = by - ht * 0.9, hr = ht * 0.075, cap = mix(CARIB.olive, PIG.black, 0.25);
  return {
    hit(x, y) {
      if (y > hy - hr * 1.15 && y < hy - hr * 0.25 && Math.abs(x - fx) < hr * 1.1) return c.shade(cap, (x - fx) / hr * c.L2[0] * 0.5);
      return body.hit(x, y);
    },
    dir: body.dir,
    shadow: body.shadow,
  };
}

/** A small child: a bigger head for the body, a bright shirt, arms up when running to someone. */
function child(c, fx, by, ht, shirt, armsUp = false) {
  const body = figure(c, fx, by, ht, shirt);
  const skin = mix(PIG.umber, PIG.burntSienna, 0.4);
  const arms = armsUp ? [line(fx - ht * 0.1, by - ht * 0.72, fx - ht * 0.26, by - ht * 1.02, ht * 0.035, skin), line(fx + ht * 0.1, by - ht * 0.72, fx + ht * 0.26, by - ht * 1.02, ht * 0.035, skin)] : [];
  const head = sphere(c, fx, by - ht * 0.88, ht * 0.11, mix(PIG.umber, PIG.burntSienna, 0.35), 0.15);
  return {
    hit(x, y) { for (const a of arms) { const h = a.hit(x, y); if (h) return c.shade(h, -0.1); } return head.hit(x, y) || body.hit(x, y); },
    dir: body.dir,
    shadow: body.shadow,
  };
}

/** Santo Domingo's old city: painted colonial houses, a cobbled street, a boy flying a kite. */
function colonial(c) {
  const { r } = c;
  const rows = H * 0.74;
  const sky = skyFn(c, rows, mix(PIG.cerulean, PIG.ultra, 0.25), mix(PIG.white, PIG.cerulean, 0.35), 0.25);
  const paints = [CARIB.turquoise, CARIB.coral, CARIB.mango, CARIB.pink, CARIB.mint, CARIB.ochre];
  const items = [];
  const bx = c.fx, bby = rows + 64, kx = bx + (c.side < 0 ? -1 : 1) * 60, ky = H * 0.13;
  items.push({
    hit(x, y) {
      const dx = Math.abs(x - kx) / 20, dy = Math.abs(y - ky) / 28;
      if (dx + dy < 1) return (x < kx) === (y < ky) ? mix(PIG.cadRed, PIG.rose, 0.2) : mix(PIG.cadYellow, PIG.naples, 0.2);
      for (let i = 0; i < 4; i++) { const tx = kx + Math.sin(i * 1.3) * 8, ty = ky + 36 + i * 13; if (Math.abs(x - tx) < 5 && Math.abs(y - ty) < 2.6) return i % 2 ? CARIB.turquoise : PIG.cadRed; }
      return null;
    },
    dir: () => 0.3,
  });
  items.push(line(bx + 7, bby - 34, kx, ky + 28, 0.9, mix(PIG.white, PIG.naples, 0.3)));
  items.push(child(c, bx, bby, 62, mix(PIG.white, PIG.naples, 0.15)));
  items.push(palm(c, c.side < 0 ? W - 26 : 26, rows + 26, 250, c.side < 0 ? -0.25 : 0.25));
  let x = -14, i = Math.floor(r() * paints.length);
  while (x < W + 10) {
    const w = 48 + r() * 28, h = 110 + r() * 70;
    items.push(block(c, x, rows - h, w, h, 0, paints[i++ % paints.length], 0, [2, 3, false]));
    x += w + 1;
  }
  const cob = mix(PIG.rawUmber, PIG.naples, 0.45);
  const bg = (xx, y) => {
    if (y < rows) return sky(xx, y);
    const t = (y - rows) / (H - rows), v = (y - rows) / (4 + t * 8), u = xx / (7 + t * 12) + (Math.floor(v) % 2) * 0.5;
    const joint = fract(u) < 0.12 || fract(v) < 0.16;
    return c.shade(cob, (joint ? -0.45 : 0.05) + (c.n2(Math.floor(u), Math.floor(v)) - 0.5) * 0.4 - t * 0.15);
  };
  return { ...compose(c, bg, (xx, y) => (y < rows ? skyDir(c)(xx, y) : 0), items, rows), focal: [bx, rows + 10] };
}

/** The Malecón at dusk: the seawall, palms, a grown-up and a boy watching the sea. */
function malecon(c) {
  const hz = H * 0.46, wallTop = H * 0.7, wallBot = H * 0.77;
  const sky = skyFn(c, hz, mix(PIG.cerulean, PIG.ultra, 0.3), mix(PIG.naples, PIG.rose, 0.4), 0.35);
  const sx = c.side < 0 ? W * 0.28 : W * 0.72, sy = hz - 24, sr = 15;
  const stone = mix(PIG.naples, PIG.rawUmber, 0.35), walk = mix(PIG.rose, PIG.rawUmber, 0.4);
  const fx = W * 0.5 + (c.side < 0 ? 22 : -22);
  const items = [
    figure(c, fx, wallTop + 22, 74, mix(PIG.ultra, PIG.payne, 0.4)),
    child(c, fx + 26, wallTop + 22, 46, PIG.cadRed),
    palm(c, 34, H - 6, 270, 0.35), palm(c, W - 40, H - 2, 240, -0.3),
  ];
  const bg = (x, y) => {
    const ds = Math.hypot(x - sx, y - sy);
    if (y < hz) return ds < sr ? mix(PIG.cadYellow, PIG.white, 0.4) : mix(sky(x, y), PIG.cadYellow, clamp01(1 - ds / (sr * 5)) * 0.35);
    if (y < wallTop) {
      const t = (y - hz) / (wallTop - hz), wave = c.n2(x * 0.03, y * 0.3 / (0.2 + t));
      let col = mix(mix(PIG.cerulean, PIG.prussian, 0.3), CARIB.turquoise, t);
      const path = clamp01(1 - Math.abs(x - sx) / (14 + t * 50));
      if (path > 0 && wave > 0.45) col = mix(col, mix(PIG.cadYellow, PIG.naples, 0.3), path * 0.8);
      return c.shade(col, (wave - 0.5) * 0.45);
    }
    if (y < wallBot) {
      const v = (y - wallTop) / (wallBot - wallTop);
      const joint = v > 0.18 && (fract(x / 28 + (v > 0.6 ? 0.5 : 0)) < 0.05 || Math.abs(v - 0.6) < 0.05);
      return c.shade(stone, v < 0.18 ? 0.45 : joint ? -0.5 : -0.05 + (c.fbm(x * 0.06, y * 0.1) - 0.5) * 0.4);
    }
    return c.shade(walk, -0.1 + (fract(x / 24 + y / 60) < 0.06 ? -0.3 : 0) + (c.fbm(x * 0.03, y * 0.08) - 0.5) * 0.3);
  };
  return { ...compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : y < wallTop ? (c.n2(x * 0.02, y * 0.08) - 0.5) * 0.2 : 0), items, wallBot), focal: [fx + 10, wallTop - 10] };
}

/** A Dominican kitchen counter: the greca on the stove, a small cup of café, a mango, shutters open to a palm. */
function abuela(c) {
  const ty = H * 0.64, gx = c.fx, gby = ty + 26, gw = 32, gh = 112;
  const plaster = mix(CARIB.mango, PIG.white, 0.15), bare = mix(PIG.naples, PIG.rawUmber, 0.35);
  const wx0 = c.side < 0 ? W * 0.56 : W * 0.1, ww = W * 0.34, wy0 = H * 0.1, wh = H * 0.36;
  const sky = skyFn(c, wy0 + wh, PIG.cerulean, mix(PIG.white, PIG.cerulean, 0.3), 0.3);
  const outside = palm(c, wx0 + ww * 0.55, wy0 + wh + 70, 190, 0.2);
  const metal = mix(PIG.white, PIG.payne, 0.3), hs = c.L2[0] > 0 ? -1 : 1;
  const greca = {
    hit(x, y) {
      const t = (gby - y) / gh;
      if (t > 1 && t < 1.1 && Math.abs(x - gx) < 4) return mix(PIG.black, metal, 0.2);
      if (t < 0 || t > 1) {
        return null;
      }
      const hw = t < 0.46 ? gw * (1 - (0.3 * t) / 0.46) : t < 0.54 ? gw * 0.7 : gw * (0.7 + (0.3 * (t - 0.54)) / 0.46) * (t > 0.95 ? 1 - (t - 0.95) * 4 : 1);
      const nx = (x - gx) / hw;
      if (Math.abs(nx) > 1) {
        const hx = gx + hs * (gw * 0.95 + 11), hy = gby - gh * 0.74, d = Math.hypot((x - hx) / 12, (y - hy) / 20);
        return Math.abs(d - 1) < 0.3 && (x - gx) * hs > 0 ? mix(PIG.black, PIG.umber, 0.3) : null;
      }
      const f = Math.round(nx * 4) / 4, lam = f * c.L3[0] + Math.sqrt(Math.max(0, 1 - f * f)) * c.L3[2];
      if (Math.abs(t - 0.5) < 0.04) return c.shade(metal, -0.6);
      const col = c.shade(metal, lam * 1.3 - 0.45);
      return lam > 0.85 ? mix(col, PIG.white, 0.5) : col;
    },
    dir: (x, y) => ((gby - y) / gh > 0.5 ? Math.PI / 2 : Math.PI / 2 + 0.1),
    shadow: [gx - c.L2[0] * gw * 1.6, gby - 2, gw * 1.6, 6],
  };
  const cupX = gx + (c.side < 0 ? -64 : 64);
  const saucer = { hit: (x, y) => (Math.hypot((x - cupX) / 24, (y - gby - 4) / 5) < 1 ? c.shade(PIG.white, 0.1 - (y - gby) * 0.05) : null), dir: () => 0 };
  const items = [greca, vessel(c, cupX, gby, 13, 22, mix(PIG.white, PIG.naples, 0.2)), saucer, sphere(c, gx + (c.side < 0 ? 52 : -52), gby - 12, 15, mix(PIG.cadYellow, PIG.cadRed, 0.4), 0.4)];
  const steam = (x, y) => y < gby - 26 && y > gby - 80 && Math.abs(x - cupX - Math.sin(y * 0.12) * 4) < 1.4 && c.n2(x * 0.3, y * 0.1) > 0.4;
  const bg = (x, y) => {
    if (steam(x, y)) return mix(plaster, PIG.white, 0.6);
    if (x > wx0 && x < wx0 + ww && y > wy0 && y < wy0 + wh) {
      const u = (x - wx0) / ww;
      if (u < 0.05 || u > 0.95 || (y - wy0) / wh < 0.04 || (y - wy0) / wh > 0.96) return c.shade(mix(PIG.white, CARIB.mint, 0.3), 0.1);
      return outside.hit(x, y) || mix(sky(x, y), c.lightCol, 0.25);
    }
    const shut = (x > wx0 - ww * 0.28 && x < wx0) || (x > wx0 + ww && x < wx0 + ww * 1.28);
    if (shut && y > wy0 && y < wy0 + wh) return c.shade(CARIB.mint, fract((y - wy0) / 7) < 0.3 ? -0.4 : 0.1);
    if (y < ty) {
      const flake = c.fbm(x * 0.03, y * 0.03, 3) > 0.72;
      return c.shade(flake ? bare : plaster, 0.2 - Math.abs(x - (wx0 + ww / 2)) / W * 0.6 + (c.fbm(x * 0.02, y * 0.02) - 0.5) * 0.3);
    }
    const u = x / 44, v = (y - ty) / 30, tile = (Math.floor(u) + Math.floor(v)) % 2 ? mix(PIG.white, PIG.naples, 0.3) : mix(CARIB.turquoise, PIG.white, 0.45);
    return c.shade(tile, (fract(u) < 0.04 || fract(v) < 0.05 ? -0.3 : 0) - (y - ty) / H * 0.8);
  };
  return { ...compose(c, bg, (x, y) => (y < ty ? Math.PI / 2 + (c.n2(x * 0.02, y * 0.02) - 0.5) : 0), items, ty), focal: [gx, ty - 30] };
}

/** Leaving the island: a plane climbing over the coast, palms on the shore below. */
function farewell(c) {
  const hz = H * 0.6;
  const sky = skyFn(c, hz, mix(PIG.cerulean, PIG.ultra, 0.2), mix(PIG.naples, PIG.rose, 0.35), 0.35);
  const px = W * (c.side < 0 ? 0.62 : 0.38), py = H * 0.2, dirn = c.side < 0 ? 1 : -1, a = -0.28 * dirn, ca = Math.cos(a), sa = Math.sin(a);
  const local = (x, y) => [((x - px) * ca + (y - py) * sa) * dirn, -(x - px) * sa + (y - py) * ca];
  const body = mix(PIG.white, PIG.payne, 0.15);
  const plane = {
    hit(x, y) {
      const [u, v] = local(x, y);
      if (Math.abs(u) > 30 || Math.abs(v) > 20) return null;
      if (u > -22 && u < 22 && Math.abs(v) < 2.8 * (u > 17 ? (22 - u) / 5 : 1)) return c.shade(body, -v * 0.12);
      if (Math.abs(v) < 17 && u > -5 + Math.abs(v) * 0.5 && u < 2 + Math.abs(v) * 0.5) return c.shade(body, -0.2);
      if (u > -22 && u < -15 && v < 0 && v > -8 + (u + 22) * 0.4) return c.shade(body, -0.1);
      return null;
    },
    dir: () => a,
  };
  const shoreY = (x) => H * 0.76 + (dirn > 0 ? x / W : 1 - x / W) * H * 0.3 + (c.fbm(x * 0.02, 2) - 0.5) * 16;
  const land = mix(CARIB.palm, PIG.ochre, 0.3), sand = mix(PIG.naples, PIG.white, 0.2);
  const items = [plane];
  for (let i = 0; i < 3; i++) { const bx = dirn > 0 ? 30 + i * 42 : W - 30 - i * 42; items.push(palm(c, bx, shoreY(bx) + 30 + i * 8, 150 - i * 20, dirn * (0.2 + i * 0.1))); }
  const bg = (x, y) => {
    if (y < hz) {
      const [u, v] = local(x, y);
      const s = sky(x, y);
      if (u < -24 && u > -220 && Math.abs(v + (u + 24) * 0.0) < 1.3 + (-u - 24) * 0.02) return mix(s, PIG.white, 0.65 * (1 + (u + 24) / 196));
      return s;
    }
    const sy = shoreY(x);
    if (y > sy + 8) return c.shade(land, (c.fbm(x * 0.04, y * 0.05) - 0.5) * 0.6 - 0.1);
    if (y > sy) return c.shade(sand, 0.2);
    const t = (y - hz) / (H - hz), wave = c.n2(x * 0.03, y * 0.3 / (0.2 + t));
    return c.shade(mix(mix(PIG.cerulean, PIG.prussian, 0.3), CARIB.turquoise, t * 1.4), (wave - 0.5) * 0.4 + (y > sy - 3 ? 0.5 : 0));
  };
  return { ...compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : (c.n2(x * 0.02, y * 0.08) - 0.5) * 0.2), items, H), focal: [px, py + 10] };
}

/** Three in the morning: a young father walks the floor with his newborn; the crib waits in the lamplight. */
function firstnight(c) {
  const floorY = H * 0.82, wall = mix(PIG.prussian, PIG.ultra, 0.4), floor = mix(PIG.umber, PIG.prussian, 0.3);
  const winL = c.side < 0, wx0 = winL ? W * 0.08 : W * 0.6, ww = W * 0.32, wy0 = H * 0.12, wh = H * 0.36;
  const mx = wx0 + ww * 0.7, my = wy0 + wh * 0.3;
  const lampX = winL ? W * 0.88 : W * 0.12, lampY = H * 0.5;
  const cx0 = winL ? W * 0.62 : W * 0.04, cw = W * 0.34, cTop = H * 0.56;
  const fx = W * 0.5, ht = 210, by = floorY + 24;
  const bundle = { hit: (x, y) => (Math.hypot((x - fx - ht * 0.1) / (ht * 0.1), (y - by + ht * 0.76) / (ht * 0.07)) < 1 + (c.n2(x * 0.2, y * 0.2) - 0.5) * 0.15 ? c.shade(mix(PIG.rose, PIG.white, 0.5), (x - fx) * 0.01 * c.L2[0] - 0.1) : null), dir: () => 0.4 };
  const baby = sphere(c, fx + ht * 0.06, by - ht * 0.83, ht * 0.042, mix(PIG.burntSienna, PIG.naples, 0.3), 0.15);
  const items = [baby, bundle, figure(c, fx, by, ht, mix(PIG.payne, PIG.black, 0.3))];
  const bg = (x, y) => {
    const glow = clamp01(1 - Math.hypot(x - lampX, (y - lampY) * 1.2) / 150);
    if (x > wx0 && x < wx0 + ww && y > wy0 && y < wy0 + wh) {
      const u = (x - wx0) / ww, v = (y - wy0) / wh;
      if (Math.abs(u - 0.5) < 0.03 || Math.abs(v - 0.5) < 0.03 || u < 0.04 || u > 0.96 || v < 0.04 || v > 0.96) return mix(wall, PIG.black, 0.3);
      if (Math.hypot(x - mx, y - my) < 10) return mix(PIG.naples, PIG.white, 0.4);
      const star = c.n2(x * 0.9, y * 0.9) > 0.93;
      return star ? mix(PIG.naples, PIG.white, 0.5) : mix(mix(PIG.prussian, PIG.black, 0.35), PIG.ultra, v * 0.4);
    }
    if (x > cx0 && x < cx0 + cw && y > cTop && y < floorY) {
      const bar = fract((x - cx0) / 10) < 0.22 || y < cTop + 6 || Math.abs(y - floorY + 30) < 3;
      if (bar) return c.shade(mix(PIG.white, PIG.naples, 0.4), glow * 1.2 - 0.6);
    }
    if (y > floorY) return c.shade(floor, glow * 0.6 - 0.4 + (fract(x / 34) < 0.04 ? -0.3 : 0));
    if (Math.hypot(x - lampX, y - lampY) < 9) return mix(PIG.cadYellow, PIG.white, 0.4);
    return mix(c.shade(wall, (c.fbm(x * 0.02, y * 0.02) - 0.5) * 0.4 - 0.3), mix(PIG.cadYellow, PIG.ochre, 0.4), glow * 0.75);
  };
  return { ...compose(c, bg, (x, y) => (y > floorY ? 0 : Math.atan2(y - lampY, x - lampX) + Math.PI / 2), items, floorY), focal: [fx + 10, by - ht * 0.8] };
}

/** Walking to school: a tall figure and a small one, hand in hand, long shadows toward us. */
function twoshadows(c) {
  const { r } = c;
  const hz = H * 0.42, vx = W * 0.5;
  const sky = skyFn(c, hz, mix(PIG.cerulean, PIG.naples, 0.2), mix(PIG.naples, PIG.cadYellow, 0.4), 0.25);
  const road = mix(PIG.naples, PIG.rawUmber, 0.3), verge = mix(CARIB.palm, PIG.ochre, 0.35);
  const by = H * 0.84, fx = vx - 20, kx = vx + 18;
  const dad = figure(c, fx, by, 130, mix(PIG.ultra, PIG.payne, 0.3)), kid = child(c, kx, by, 72, mix(PIG.cerulean, PIG.white, 0.3));
  dad.shadow = [fx, by + 70, 11, 70]; kid.shadow = [kx, by + 40, 8, 40];
  const pack = { hit: (x, y) => (Math.abs(x - kx) < 9 && y > by - 54 && y < by - 30 ? c.shade(PIG.cadRed, (x - kx) * 0.04 * c.L2[0]) : null), dir: () => Math.PI / 2 };
  const items = [pack, line(fx + 15, by - 60, kx - 8, by - 32, 1.8, mix(PIG.umber, PIG.burntSienna, 0.4)), kid, dad];
  for (let i = 0; i < 4; i++) {
    const t = (i + 1) / 5, y = hz + Math.pow(t, 1.6) * (H - hz) * 0.9, spread = (y - hz) * 1.5 + 8;
    for (const sd of [-1, 1]) items.push(i % 2 ? tree(c, vx + sd * spread, y, 6 + t * 18, mix(CARIB.palm, PIG.prussian, 0.2)) : palm(c, vx + sd * spread, y, 30 + t * 150, sd * 0.2));
  }
  items.push(block(c, vx - 22, hz - 26, 44, 26, 6, mix(PIG.cadYellow, PIG.naples, 0.3), 8, [3, 1, false]));
  const sunX = vx + (r() - 0.5) * 20;
  const bg = (x, y) => {
    if (y < hz) return mix(sky(x, y), PIG.cadYellow, clamp01(1 - Math.hypot(x - sunX, y - hz + 8) / 90) * 0.5);
    const half = (y - hz) * 0.6 + 2;
    if (Math.abs(x - vx) < half) return c.shade(road, (c.fbm(x * 0.05, y * 0.2) - 0.5) * 0.4 - (y - hz) / H * 0.2);
    return c.shade(verge, (c.fbm(x * 0.02, y * 0.05) - 0.5) * 0.6 - 0.05);
  };
  return { ...compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : Math.atan2(y - hz, x - vx)), items, hz), focal: [vx, by - 60] };
}

/** Formation at dawn: ranks of soldiers on the parade field, the flag up, barracks on the horizon. */
function formation(c) {
  const hz = H * 0.52;
  const sky = skyFn(c, hz, mix(PIG.payne, PIG.ultra, 0.3), mix(PIG.rose, PIG.naples, 0.5), 0.3);
  const field = mix(PIG.sap, PIG.naples, 0.35);
  const items = [];
  for (let k = 2; k >= 0; k--) {
    const by = H * (0.66 + k * 0.12), ht = 46 + k * 20, gap = ht * 0.62, n = 5;
    for (let i = 0; i < n; i++) items.unshift(soldier(c, W * 0.44 + (i - (n - 1) / 2) * gap + (c.side < 0 ? 10 : -10), by, ht));
  }
  const poleX = c.side < 0 ? W * 0.86 : W * 0.14, top = H * 0.1, fw = 48, fh = 28, fd = c.side < 0 ? -1 : 1;
  items.push(line(poleX, top - 2, poleX, hz + 20, 1.3, mix(PIG.white, PIG.payne, 0.4)));
  items.push({
    hit(x, y) {
      const u = (x - poleX) * fd;
      if (u < 0 || u > fw) return null;
      const yy = y - Math.sin(u * 0.16) * 3 * (u / fw);
      if (yy < top || yy > top + fh) return null;
      const v = (yy - top) / fh;
      if (u < fw * 0.42 && v < 0.54) return c.shade(CARIB.flagBlue, c.n2(u * 0.6, v * 9) > 0.7 ? 0.8 : 0);
      return c.shade(Math.floor(v * 13) % 2 ? mix(PIG.white, PIG.naples, 0.2) : CARIB.flagRed, Math.cos(u * 0.16) * 0.3);
    },
    dir: () => 0,
  });
  for (let x = -10; x < W; x += 70) items.push(block(c, x, hz - 22, 60, 22, 0, mix(PIG.naples, PIG.rawUmber, 0.4), 0, [6, 1, true]));
  const bg = (x, y) => (y < hz ? sky(x, y) : c.shade(field, (c.fbm(x * 0.02, y * 0.06) - 0.5) * 0.5 - (y - hz) / H * 0.3 + (fract((y - hz) / 30) < 0.05 ? -0.15 : 0)));
  return { ...compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : 0), items, hz), focal: [W * 0.44, H * 0.62] };
}

/** Dog tags on olive drab beside a newborn's hospital bracelet. */
function dogtags(c) {
  const cloth = mix(CARIB.olive, PIG.black, 0.2), steel = mix(PIG.white, PIG.payne, 0.25);
  const tag = (cx, cy, a) => {
    const ca = Math.cos(a), sa = Math.sin(a), hw = 36, hh = 22, rr = 9;
    return {
      hit(x, y) {
        const u = (x - cx) * ca + (y - cy) * sa, v = -(x - cx) * sa + (y - cy) * ca;
        const qx = Math.max(Math.abs(u) - (hw - rr), 0), qy = Math.max(Math.abs(v) - (hh - rr), 0);
        if (Math.hypot(qx, qy) > rr) return null;
        if (Math.hypot(u + hw - 8, v) < 3.2) return null;
        if (u > hw - 4 && Math.abs(v) < 4) return null;
        if (rr - Math.hypot(qx, qy) < 1.4 || hw - Math.abs(u) < 1.4 || hh - Math.abs(v) < 1.4) return mix(PIG.black, steel, 0.25);
        const rim = rr - Math.hypot(qx, qy) < 2.4 || Math.abs(Math.abs(u) - hw) < 2.4 || Math.abs(Math.abs(v) - hh) < 2.4;
        const emb = Math.abs(v) < 13 && u > -hw + 14 && u < hw - 8 && fract((v + 13) / 6.5) > 0.45 && c.n2(u * 0.6, v) > 0.35;
        const brush = (c.n2(u * 0.05, v * 2.5) - 0.5) * 0.4;
        return c.shade(steel, (rim ? 0.55 * Math.sign(-v * c.L2[1] - u * c.L2[0] + 0.1) : 0.1) + brush + (emb ? -0.35 : 0) + u * 0.006 * c.L2[0]);
      },
      dir: () => a,
      shadow: [cx - c.L2[0] * 6, cy + 6, hw * 1.05, hh * 1.05],
    };
  };
  const t1 = tag(W * 0.46, H * 0.44, -0.35), t2 = tag(W * 0.64, H * 0.6, 0.3);
  const balls = [];
  for (let i = 0; i < 70; i++) {
    const t = i / 69, x = lerp(W * 0.5 - 30, W * 0.2, t) + Math.sin(t * Math.PI) * 60, y = lerp(H * 0.42, -10, t) + Math.sin(t * 6) * 6;
    balls.push(sphere(c, x, y, 2.4, steel, 0.8));
  }
  const chain = { hit(x, y) { if (x > W * 0.6 || y > H * 0.48) return null; for (const b of balls) { const h = b.hit(x, y); if (h) return h; } return null; }, dir: () => 1 };
  const bcx = W * 0.32, bcy = H * 0.76, band = mix(PIG.cerulean, PIG.white, 0.5);
  const bracelet = {
    hit(x, y) {
      const d = Math.hypot((x - bcx) / 40, (y - bcy) / 17);
      if (Math.abs(x - bcx - 18) < 12 && Math.abs(y - bcy - 15) < 5) return c.shade(PIG.white, 0.2);
      return Math.abs(d - 1) < 0.14 ? c.shade(band, (y - bcy) / 17 * -c.L2[1] * 0.4) : null;
    },
    dir: (x, y) => Math.atan2(y - bcy, x - bcx) + Math.PI / 2,
    shadow: [bcx, bcy + 6, 42, 18],
  };
  const fold = (x, y) => Math.sin(x * 0.025 + c.fbm(x * 0.01, y * 0.01) * 4 + y * 0.012);
  const bg = (x, y) => c.shade(cloth, fold(x, y) * 0.35 - 0.1 + (c.n2(x * 0.6, y * 0.6) - 0.5) * 0.1);
  return { ...compose(c, bg, (x, y) => 0.4 + fold(x, y) * 0.3, [chain, t2, t1, bracelet], 0), focal: [W * 0.54, H * 0.5] };
}

/** Combat boots by the door and the small red sneakers beside them. */
function boots(c) {
  const floorY = H * 0.56, wall = mix(PIG.cadYellow, PIG.naples, 0.3), wood = mix(PIG.naples, PIG.ochre, 0.45);
  const doorX = c.side < 0 ? W * 0.72 : W * 0.04, doorW = W * 0.24;
  const boot = (x, by, s, col, sole, low = false) => {
    const sh = low ? 0.45 : 1.05;
    return {
      hit(px, py) {
        const u = (px - x) / s, v = (by - py) / s;
        if (v < 0 || v > sh || u < -0.08 || u > 1.05) return null;
        if (v < 0.09 && u < 1.02) return c.shade(sole, -0.2);
        const foot = v < 0.36 && ((u - 0.48) / 0.56) ** 4 + ((v - 0.18) / 0.2) ** 2 < 1;
        const shaft = u > 0.02 && u < 0.5 && v < sh;
        if (!foot && !shaft) return null;
        if (shaft && u > 0.3 && u < 0.48 && v > 0.3 && fract(v * 9 + (u - 0.3) * 4) < 0.25) return mix(sole, PIG.white, 0.2);
        return c.shade(col, (u - 0.4) * c.L2[0] * 0.9 + (v > sh - 0.06 ? -0.3 : 0) + (c.n2(px * 0.3, py * 0.3) - 0.5) * 0.2);
      },
      dir: () => Math.PI / 2,
      shadow: [x + s * 0.45 - c.L2[0] * s * 0.4, by + 2, s * 0.65, s * 0.08],
    };
  };
  const tan = mix(PIG.ochre, PIG.umber, 0.5), dark = mix(PIG.umber, PIG.black, 0.5);
  const bx = c.side < 0 ? W * 0.14 : W * 0.22;
  const items = [
    boot(bx + 106, floorY + 126, 54, PIG.cadRed, PIG.white, true), boot(bx + 136, floorY + 136, 54, PIG.cadRed, PIG.white, true),
    boot(bx - 6, floorY + 140, 116, tan, dark), boot(bx - 30, floorY + 104, 108, mix(tan, PIG.umber, 0.25), dark),
  ];
  const bg = (x, y) => {
    if (y > floorY) {
      const t = (y - floorY) / (H - floorY), plank = fract(y / (8 + t * 18)) < 0.08 || fract(x / 90 + Math.floor(y / (8 + t * 18)) * 0.37) < 0.01;
      return c.shade(wood, plank ? -0.45 : (c.fbm(x * 0.01, y * 0.2) - 0.5) * 0.4 - t * 0.2);
    }
    if (x > doorX && x < doorX + doorW) {
      const u = (x - doorX) / doorW;
      return u < 0.1 || u > 0.9 ? c.shade(PIG.white, 0.2) : c.shade(mix(PIG.burntSienna, PIG.umber, 0.4), (Math.abs(u - 0.5) < 0.3 && fract(y / 90) < 0.05) ? -0.4 : -0.1);
    }
    if (y > floorY - 10) return c.shade(PIG.white, 0.1);
    return c.shade(wall, 0.2 - Math.hypot(x - W * 0.5, y - H * 0.2) / W * 0.6 + (c.n2(x * 0.3, y * 0.3) > 0.8 ? 0.15 : 0));
  };
  return { ...compose(c, bg, (x, y) => (y > floorY ? 0 : Math.PI / 2), items, floorY), focal: [bx + 70, floorY + 60] };
}

/** Homecoming: a soldier with a duffel on the path, a child running out of the house with arms raised. */
function homecoming(c) {
  const hz = H * 0.5;
  const sky = skyFn(c, hz, mix(PIG.cerulean, PIG.naples, 0.15), mix(PIG.naples, PIG.cadYellow, 0.45), 0.3);
  const yard = mix(CARIB.palm, PIG.ochre, 0.35), path = mix(PIG.naples, PIG.rawUmber, 0.35);
  const hx = c.side < 0 ? W * 0.18 : W * 0.44, house = block(c, hx, hz - 70, 120, 84, 10, CARIB.turquoise, 26, [3, 2, false]);
  const doorX = hx + 60, sx = c.side < 0 ? W * 0.68 : W * 0.26, sby = H * 0.94, ht = 170;
  const duffel = { hit: (x, y) => { const u = x - sx - ht * 0.1, v = y - sby + ht * 0.66, a = 0.6; const p = u * Math.cos(a) + v * Math.sin(a), q = -u * Math.sin(a) + v * Math.cos(a); return Math.hypot(p / (ht * 0.2), q / (ht * 0.07)) < 1 ? c.shade(mix(CARIB.olive, PIG.ochre, 0.2), -q * 0.03 * c.L2[1] - 0.05) : null; }, dir: () => 0.6 };
  const items = [duffel, soldier(c, sx, sby, ht), child(c, doorX + (sx - doorX) * 0.35, hz + 60, 62, PIG.cadYellow, true), palm(c, hx + (c.side < 0 ? 150 : -24), hz + 30, 200, 0.25), house];
  const bg = (x, y) => {
    if (y < hz) return sky(x, y);
    const t = (y - hz) / (sby - hz), cxp = lerp(doorX, sx, clamp01(t));
    if (Math.abs(x - cxp) < 6 + t * 30) return c.shade(path, (c.fbm(x * 0.05, y * 0.1) - 0.5) * 0.4);
    return c.shade(yard, (c.fbm(x * 0.02, y * 0.06) - 0.5) * 0.6 - 0.05);
  };
  return { ...compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : 0.2), items, hz), focal: [lerp(doorX, sx, 0.4), hz + 50] };
}

/** Two flags in one picture, broken into planes: the Dominican cross and quarters, the American stripes. */
function twoflags(c) {
  const blue = CARIB.flagBlue, red = CARIB.flagRed, white = mix(PIG.white, PIG.naples, 0.25);
  const split = (x) => H * 0.58 - (x - W / 2) * 0.55;
  const inner = {
    col(x, y) {
      if (y < split(x)) {
        const cx = W * 0.42, cy = H * 0.3;
        if (Math.abs(x - cx) < 10 || Math.abs(y - cy) < 10) return Math.hypot(x - cx, y - cy) < 14 ? mix(PIG.sap, PIG.ochre, 0.4) : white;
        return (x < cx) === (y < cy) ? blue : red;
      }
      if (x > W * 0.52 && y < split(x) + 110) return fract(x / 14) < 0.3 && fract(y / 14) < 0.3 ? white : blue;
      return Math.floor(y / 22) % 2 ? white : red;
    },
    dir: (x, y) => (y < split(x) ? 0.3 : 0),
    focal: [W * 0.48, H * 0.45],
  };
  return facets(c, inner);
}

/** Sunday at Boca Chica: the beach, with palms leaning over the sand. */
function sundaybeach(c) {
  const base = beach(c);
  return overlay(base, [palm(c, 26, H + 10, 300, 0.3), palm(c, W - 20, H + 20, 260, -0.35)]);
}

// ——— A Life in Pictures, second set: Yamasá, Santo Domingo in the 90s, the Army years in Texas, fatherhood ———

/** A banana plant: a short trunk and broad, torn leaves that droop under their own weight. */
function banana(c, bx, by, ht) {
  const { r } = c;
  const tx = bx, ty = by - ht * 0.55, green = mix(PIG.sap, PIG.viridian, 0.4);
  const leaves = [];
  for (let i = 0; i < 6; i++) leaves.push([-Math.PI / 2 + (i - 2.5) * 0.48 + (r() - 0.5) * 0.2, ht * (0.42 + r() * 0.18)]);
  const leafAt = (x, y) => {
    for (const [a, len] of leaves) {
      const ux = Math.cos(a), uy = Math.sin(a), s = (x - tx) * ux + (y - ty) * uy;
      if (s < 0 || s > len) continue;
      const cx = tx + ux * s, cy = ty + uy * s + (s * s) / len * 0.45, d = Math.hypot(x - cx, y - cy), wd = len * 0.17 * Math.sin(Math.PI * s / len);
      if (d > wd) continue;
      if (d > wd * 0.3 && fract(s / 7 + a) < 0.1) continue; // torn by the wind
      return [d / wd, s / len, a];
    }
    return null;
  };
  return {
    hit(x, y) {
      const l = leafAt(x, y);
      if (l) return c.shade(l[0] < 0.08 ? mix(green, PIG.naples, 0.3) : green, 0.25 - l[0] * 0.4 + Math.cos(l[2]) * c.L2[0] * 0.3);
      if (y > ty && y < by && Math.abs(x - tx) < ht * 0.045) return c.shade(mix(PIG.sap, PIG.rawUmber, 0.4), (x - tx) / (ht * 0.045) * c.L2[0] * 0.6);
      return null;
    },
    dir(x, y) { const l = leafAt(x, y); return l ? l[2] + Math.PI / 2 : Math.PI / 2; },
    shadow: [bx - c.L2[0] * ht * 0.2, by + 2, ht * 0.3, ht * 0.05],
  };
}

/** A live oak: a low, wide, dark canopy on a short trunk that splits into heavy limbs. */
function liveOak(c, tx, by, w) {
  const cy = by - w * 0.55, green = mix(PIG.sap, PIG.prussian, 0.35);
  const m = (x, y) => 1 - Math.hypot((x - tx) / w, (y - cy) / (w * 0.42)) + (c.fbm(x * 0.06, y * 0.06) - 0.5) * 0.9;
  const bark = mix(PIG.umber, PIG.payne, 0.3);
  return {
    hit(x, y) {
      if (m(x, y) > 0) return c.shade(green, c.facing(m, x, y, 6) * 0.5 - 0.15 - (y - cy) / w * 0.4);
      if (y < by && y > cy) {
        const t = (by - y) / (by - cy), spread = t * t * w * 0.45;
        for (const s of [-1, 0, 1]) if (Math.abs(x - tx - s * spread) < w * (0.07 - t * 0.03)) return c.shade(bark, s * c.L2[0] * 0.3 - 0.2);
      }
      return null;
    },
    dir: (x, y) => Math.atan2(y - cy, x - tx) + Math.PI / 2 + (c.n2(x * 0.1, y * 0.1) - 0.5) * 1.2,
    shadow: [tx - c.L2[0] * w * 0.4, by + 3, w * 1.05, w * 0.14],
  };
}

/** Light a scene at night from one warm lamp: everything falls into blue dark away from it. */
function lamplit(scene, lx, ly, rad, warm) {
  return {
    ...scene,
    col(x, y) {
      const g = clamp01(1 - Math.hypot(x - lx, (y - ly) * 1.15) / rad);
      return mix(mix(scene.col(x, y), mix(PIG.prussian, PIG.black, 0.5), 0.42 * (1 - g)), warm, g * g * 0.45);
    },
  };
}

/** The cacao hills of Yamasá: red earth, a farmer on the path, pods ripening on the trunks. */
function cacao(c) {
  const hz = H * 0.34;
  const sky = skyFn(c, hz, mix(PIG.cerulean, PIG.white, 0.15), mix(PIG.naples, PIG.white, 0.4), 0.45);
  const hill = (x, k) => hz + k * 30 + 26 * c.fbm(x * 0.007 + k * 7, k * 3.1, 3);
  const tones = [mix(mix(CARIB.palm, PIG.cerulean, 0.5), PIG.white, 0.3), mix(CARIB.palm, PIG.cerulean, 0.25), mix(CARIB.palm, PIG.sap, 0.45)];
  const earth = mix(PIG.burntSienna, PIG.cadRed, 0.3);
  const pathX = (y) => W * 0.5 + Math.sin(y * 0.018 + 1) * 46 * (1 - y / H);
  const pod = (px, py, s, col) => ({
    hit(x, y) { const u = (x - px) / (s * 0.45), v = (y - py) / s; if (u * u + v * v > 1) return null; return c.shade(col, u * c.L2[0] * 0.8 + (Math.abs(Math.sin(u * 4.5)) < 0.22 ? -0.3 : 0.05)); },
    dir: () => Math.PI / 2,
  });
  const pods = [mix(PIG.cadYellow, PIG.ochre, 0.3), mix(PIG.cadRed, PIG.ochre, 0.3), mix(PIG.alizarin, PIG.cadRed, 0.4)];
  const items = [];
  const big = [[c.side < 0 ? W - 40 : 40, H * 0.98, 74], [c.side < 0 ? 34 : W - 34, H * 0.9, 58]];
  for (const [tx, by, rad] of big) for (let i = 0; i < 5; i++) items.push(pod(tx + (i % 2 ? 9 : -9) + (c.r() - 0.5) * 4, by - rad * (0.35 + i * 0.2), 13 + c.r() * 4, pods[i % 3]));
  const fy = H * 0.7, fx = pathX(fy);
  items.push({ hit: (x, y) => (Math.hypot((x - fx) / 20, (y - fy + 70) / 4.5) < 1 ? c.shade(mix(PIG.naples, PIG.ochre, 0.3), 0.2) : null), dir: () => 0 }); // a straw hat
  items.push(figure(c, fx, fy, 72, mix(PIG.white, PIG.cerulean, 0.3)));
  for (const [tx, by, rad] of big) items.push(tree(c, tx, by, rad, mix(CARIB.palm, PIG.prussian, 0.3)));
  for (let i = 0; i < 5; i++) { const x = 20 + i * 64 + c.r() * 20; items.push(i % 2 ? palm(c, x, hill(x, 2) + 14, 90, (c.r() - 0.5) * 0.5) : tree(c, x, hill(x, 2) + 16, 16, mix(CARIB.palm, PIG.sap, 0.3))); }
  const bg = (x, y) => {
    const h0 = hill(x, 0), h1 = Math.max(h0 + 6, hill(x, 1)), h2 = Math.max(h1 + 6, hill(x, 2) + 14);
    if (y < h0) return sky(x, y);
    if (y < h1) return c.shade(tones[0], (c.fbm(x * 0.03, y * 0.03) - 0.5) * 0.3);
    if (y < h2) return c.shade(tones[1], (c.fbm(x * 0.04, y * 0.04) - 0.5) * 0.45);
    const t = (y - h2) / (H - h2);
    if (Math.abs(x - pathX(y)) < 5 + t * 38) return c.shade(earth, (c.fbm(x * 0.06, y * 0.1) - 0.5) * 0.5 - 0.05);
    return c.shade(tones[2], (c.fbm(x * 0.05, y * 0.08) - 0.5) * 0.7 - t * 0.2);
  };
  return { ...compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : (c.n2(x * 0.03, y * 0.03) - 0.5) * 1.2), items, hz), focal: [fx, fy - 30] };
}

/** Afternoon rain on the zinc roof of a little painted house in the campo, banana plants by the porch. */
function zincroof(c) {
  const ground = H * 0.74, hx = c.side < 0 ? W * 0.12 : W * 0.2, hw = W * 0.68, wallTop = H * 0.44;
  const sky = skyFn(c, H * 0.5, mix(PIG.payne, PIG.white, 0.2), mix(PIG.white, PIG.payne, 0.35), 0.8);
  const wall = c.r() < 0.5 ? CARIB.pink : CARIB.turquoise, trim = c.r() < 0.5 ? CARIB.mango : PIG.white, zinc = mix(PIG.white, PIG.payne, 0.45);
  const roofTop = wallTop - 46;
  const house = {
    hit(x, y) {
      if (x < hx - 14 || x > hx + hw + 14 || y < roofTop || y > ground) return null;
      const roofY = roofTop + (x - hx + 14) / (hw + 28) * 22;
      if (y < roofY + 18 && y > roofY) return c.shade(zinc, (fract((x - hx) / 8) < 0.3 ? 0.35 : -0.15) + (c.n2(x * 0.1, y) > 0.7 ? -0.3 : 0)); // corrugated, a little rusted
      if (y < roofY + 18 || x < hx || x > hx + hw) return null;
      const u = (x - hx) / hw;
      if (y > ground - 46 && y < ground - 40) return c.shade(trim, 0.1); // porch rail
      if (y > ground - 46 && fract(u * 9) < 0.06) return c.shade(trim, 0); // balusters
      if (u > 0.42 && u < 0.58 && y > wallTop + 6) return c.shade(mix(trim, PIG.umber, 0.4), -0.2); // the door
      if ((Math.abs(u - 0.2) < 0.1 || Math.abs(u - 0.8) < 0.1) && y > wallTop + 6 && y < wallTop + 46) return c.shade(trim, fract((y - wallTop) / 6) < 0.3 ? -0.35 : 0.05); // louvred shutters
      return c.shade(wall, (fract(u * 14) < 0.05 ? -0.3 : 0) + (c.fbm(x * 0.05, y * 0.05) - 0.5) * 0.3 - 0.1); // painted planks
    },
    dir: (x, y) => (y < wallTop ? 0.1 : Math.PI / 2),
    shadow: [hx + hw / 2, ground + 4, hw * 0.6, 8],
  };
  const items = [banana(c, c.side < 0 ? W - 30 : 28, H * 0.98, 170), banana(c, c.side < 0 ? W * 0.06 : W * 0.94, ground + 10, 120), house, palm(c, hx + hw * 0.7, wallTop - 10, 150, 0.2)];
  const bg = (x, y) => {
    if (y < ground - 30) return mix(sky(x, y), c.shade(CARIB.palm, (c.fbm(x * 0.02, y * 0.04) - 0.5) * 0.4), clamp01((y - H * 0.3 - 30 * c.fbm(x * 0.01, 3)) / 40) * 0.8);
    const wet = fract(y / 9 + c.n2(x * 0.02, y * 0.1)) < 0.12;
    return c.shade(mix(PIG.burntSienna, CARIB.palm, 0.45), (c.fbm(x * 0.04, y * 0.1) - 0.5) * 0.5 + (wet ? 0.35 : -0.05));
  };
  const base = { ...compose(c, bg, () => Math.PI / 2, items, ground), focal: [hx + hw * 0.5, wallTop + 30] };
  // The rain: thin slanting streaks over everything.
  return { ...base, col(x, y) { const s = fract((x + y * 0.28) / 6.5); return s < 0.07 && c.n2(x * 0.05, y * 0.012) > 0.5 ? mix(base.col(x, y), PIG.white, 0.45) : base.col(x, y); }, dir: (x, y) => (fract((x + y * 0.28) / 6.5) < 0.07 ? 1.3 : base.dir(x, y)) };
}

/** Apagón: the power is out, so the block plays dominoes outside by the light of one lamp. */
function apagon(c) {
  const ground = H * 0.62, tx = W * 0.5, ty = H * 0.7;
  const night = mix(PIG.prussian, PIG.ultra, 0.25);
  const items = [];
  const lamp = { hit: (x, y) => { if (Math.hypot((x - tx) / 5, (y - ty + 26) / 9) < 1) return mix(PIG.cadYellow, PIG.white, 0.6); if (Math.abs(x - tx) < 7 && y > ty - 18 && y < ty - 2) return mix(PIG.ochre, PIG.naples, 0.3); return null; }, dir: () => Math.PI / 2 };
  const tiles = {
    hit(x, y) {
      for (let i = 0; i < 7; i++) {
        const dx = tx - 40 + i * 13 + (i > 3 ? 10 : 0), dy = ty + 4 + (i % 2) * 5;
        if (Math.abs(x - dx) < 4 && Math.abs(y - dy) < 2.4) return Math.hypot(x - dx - 1.8, y - dy) < 0.9 || Math.hypot(x - dx + 1.8, y - dy) < 0.9 ? PIG.black : mix(PIG.white, PIG.naples, 0.2);
      }
      return null;
    },
    dir: () => 0,
  };
  const table = { hit: (x, y) => { if (Math.hypot((x - tx) / 62, (y - ty - 6) / 13) < 1) return c.shade(mix(PIG.burntSienna, PIG.umber, 0.3), 0.3 - (y - ty) * 0.03); if (y > ty + 6 && y < ty + 52 && (Math.abs(x - tx + 48) < 3 || Math.abs(x - tx - 48) < 3)) return mix(PIG.umber, PIG.black, 0.3); return null; }, dir: () => 0 };
  items.push(lamp, tiles, table);
  const shirts = [CARIB.coral, mix(PIG.white, PIG.naples, 0.3), CARIB.turquoise, CARIB.mango];
  items.push(figure(c, tx - 70, ty + 62, 120, shirts[0]), figure(c, tx + 72, ty + 62, 118, shirts[2]), figure(c, tx - 12, ty - 10, 84, shirts[1]), child(c, tx + 34, ty - 6, 50, shirts[3]));
  let x = -10;
  const fronts = [CARIB.turquoise, CARIB.pink, CARIB.mango, CARIB.mint];
  for (let i = 0; x < W + 10; i++) { const w = 70 + c.r() * 30, h = 90 + c.r() * 50; items.push(block(c, x, ground - h, w, h, 0, fronts[i % 4], 0, [2, 2, false])); x += w + 2; }
  const bg = (x2, y) => {
    if (y < ground - 60) {
      const star = c.n2(x2 * 0.8, y * 0.8) > 0.94;
      return star ? mix(PIG.white, PIG.naples, 0.4) : mix(night, PIG.black, clamp01(1 - y / H) * 0.6);
    }
    return c.shade(mix(PIG.rawUmber, PIG.payne, 0.3), (c.fbm(x2 * 0.04, y * 0.08) - 0.5) * 0.4);
  };
  const base = { ...compose(c, bg, (x2, y) => Math.atan2(y - ty, x2 - tx) + Math.PI / 2, items, ground), focal: [tx, ty - 10] };
  return lamplit(base, tx, ty - 20, 240, mix(PIG.cadYellow, PIG.ochre, 0.3));
}

/** The colmado on the corner: a striped awning, plantains by the door, crates out front, a motoconcho waiting. */
function colmado(c) {
  const ground = H * 0.78, top = H * 0.16, awn = H * 0.34;
  const facade = c.r() < 0.5 ? CARIB.mango : CARIB.mint, sky = mix(PIG.cerulean, PIG.white, 0.2);
  const mx = c.side < 0 ? W * 0.28 : W * 0.72, my = ground + 52;
  const moto = {
    hit(x, y) {
      for (const wx of [mx - 34, mx + 34]) { const d = Math.hypot(x - wx, y - my); if (d < 17 && d > 11) return PIG.black; if (d < 4) return mix(PIG.white, PIG.payne, 0.3); }
      if (segDist(x, y, mx - 30, my - 10, mx + 26, my - 14) < 6) return c.shade(PIG.cadRed, -0.05);
      if (segDist(x, y, mx + 24, my - 14, mx + 32, my - 40) < 2.2) return mix(PIG.white, PIG.payne, 0.4);
      return null;
    },
    dir: () => 0,
    shadow: [mx, my + 16, 50, 5],
  };
  /** @type {any[]} */
  const items = [figure(c, mx - 4, my - 6, 92, mix(PIG.ultra, PIG.cerulean, 0.4)), moto];
  // Crates of bottles stacked out front.
  const crate = (cx, cy) => ({ hit(x, y) { const u = x - cx, v = y - cy; if (u < 0 || u > 40 || v < 0 || v > 22) return null; if (v < 9 && fract(u / 6.6) > 0.25) return c.shade(mix(PIG.ochre, PIG.umber, 0.4), 0.3 - v * 0.04); return c.shade(c.side < 0 ? PIG.cadYellow : PIG.cadRed, v > 9 && v < 12 ? -0.3 : 0); }, dir: () => 0 });
  const cxs = c.side < 0 ? W * 0.62 : W * 0.06;
  items.push(crate(cxs, ground - 22), crate(cxs + 42, ground - 22), crate(cxs + 20, ground - 44));
  // Plantains hanging by the door.
  const pl = c.side < 0 ? W * 0.56 : W * 0.4;
  items.push({ hit(x, y) { for (let i = 0; i < 6; i++) { const a = 0.6 + i * 0.18, cx = pl + Math.cos(a) * 14, cy = awn + 30 + i * 6; if (Math.hypot((x - cx) / 4, (y - cy) / 13) < 1) return c.shade(mix(PIG.sap, PIG.cadYellow, 0.55), (x - cx) * 0.1 * c.L2[0]); } return null; }, dir: () => Math.PI / 2 });
  const bg = (x, y) => {
    if (y < top) return c.shade(sky, (c.n2(x * 0.02, y * 0.05) - 0.5) * 0.2);
    if (y < top + 30) return c.shade(PIG.cadRed, fract(x / 22) < 0.5 ? 0.1 : -0.2); // the painted sign band
    if (y < awn) { const s = fract((x - (y - top) * 0.5) / 26) < 0.5; return c.shade(s ? PIG.white : (c.side < 0 ? PIG.ultra : PIG.cadRed), (y - top - 30) / (awn - top) * -0.4 + 0.15); }
    if (y < awn + 6) return mix(PIG.black, PIG.umber, 0.4); // the awning's shadow edge
    if (y < ground) {
      const u = x / W;
      if (u > 0.15 && u < 0.85) {
        // Shelves inside the open front, packed with tins and bottles.
        const shelf = fract((y - awn) / 26);
        if (shelf < 0.12) return mix(PIG.umber, PIG.black, 0.2);
        const k = Math.floor(x / 7) + Math.floor((y - awn) / 26) * 5;
        return c.shade(pickOf(() => fract(Math.sin(k * 12.9898) * 43758.5), [PIG.cadRed, PIG.cadYellow, PIG.cerulean, PIG.white, PIG.viridian, PIG.ochre]), -0.25 + (fract(x / 7) < 0.15 ? -0.3 : 0));
      }
      return c.shade(facade, (c.fbm(x * 0.03, y * 0.03) - 0.5) * 0.3);
    }
    return c.shade(mix(PIG.payne, PIG.naples, 0.4), (c.fbm(x * 0.03, y * 0.1) - 0.5) * 0.4 + (y < ground + 6 ? 0.3 : 0));
  };
  return { ...compose(c, bg, (x, y) => (y < awn && y > top + 30 ? -0.5 : y < ground ? Math.PI / 2 : 0), items, ground), focal: [mx, my - 40] };
}

/** A carro público on the avenida: six in a car made for four, the city streaming past. */
function guagua(c) {
  const road = H * 0.68, cx = W * 0.5, cy = H * 0.66, dirn = c.side < 0 ? -1 : 1;
  const body = c.r() < 0.5 ? mix(CARIB.turquoise, PIG.white, 0.2) : mix(PIG.cadYellow, PIG.white, 0.15);
  const car = {
    hit(x, y) {
      const u = (x - cx) * dirn, v = y - cy;
      for (const wu of [-70, 62]) { const d = Math.hypot(u - wu, v - 24); if (d < 17) return d < 6 ? mix(PIG.white, PIG.payne, 0.3) : PIG.black; }
      if (u > -110 && u < 108 && v > -6 && v < 26) return c.shade(body, (v < 4 ? 0.25 : -0.05) + (Math.hypot(u + 20, v - 10) < 10 ? -0.25 : 0)); // the dented door
      if (v <= -6 && v > -48) {
        const lo = -82 + (-6 - v) * 0.5, hi = 64 - (-6 - v) * 0.8;
        if (u < lo || u > hi) return null;
        if (v < -44) return c.shade(body, 0.2);
        if (fract((u + 90) / 50) < 0.08) return c.shade(body, 0); // door pillars
        return c.shade(mix(PIG.payne, PIG.black, 0.5), -0.2); // open windows, the passengers in front
      }
      return null;
    },
    dir: () => 0,
    shadow: [cx, cy + 40, 120, 6],
  };
  const heads = [];
  for (let i = 0; i < 6; i++) heads.push(sphere(c, cx + dirn * (-66 + i * 25 + (i % 2) * 4), cy - 24 - (i % 2) * 4, 9.5, mix(PIG.umber, PIG.burntSienna, 0.2 + (i % 3) * 0.15), 0.2));
  const arm = line(cx + dirn * 58, cy - 6, cx + dirn * 80, cy - 24, 3, mix(PIG.umber, PIG.burntSienna, 0.35));
  const items = [arm, ...heads, car];
  const sky = skyFn(c, road, mix(PIG.cerulean, PIG.white, 0.1), mix(PIG.naples, PIG.white, 0.3), 0.4);
  const fronts = [CARIB.pink, CARIB.mango, CARIB.mint, CARIB.coral, CARIB.turquoise];
  const wires = (x, y) => [0.12, 0.17, 0.22].some((k, i) => Math.abs(y - (H * k + Math.pow((fract(x / 140 + i * 0.3) - 0.5) * 2, 2) * -16 + 16)) < 0.9);
  const bg = (x, y) => {
    if (wires(x, y)) return PIG.black;
    if (y > road) return c.shade(mix(PIG.payne, PIG.rawUmber, 0.3), (c.fbm(x * 0.004, y * 0.15) - 0.5) * 0.6 + (Math.abs(y - H * 0.86) < 2 && fract(x / 40) < 0.5 ? 0.9 : 0));
    // The street streaks past behind the car.
    const k = Math.floor(c.fbm(x * 0.0035 + 3, y * 0.004) * 9);
    if (y > H * 0.3) return c.shade(fronts[k % fronts.length], (c.fbm(x * 0.002, y * 0.2) - 0.5) * 0.8);
    return sky(x, y);
  };
  return { ...compose(c, bg, (x, y) => (y > H * 0.3 ? (c.n2(x * 0.01, y * 0.05) - 0.5) * 0.08 : skyDir(c)(x, y)), items, road), focal: [cx, cy - 20] };
}

/** A soldier in profile under a heavy ruck, leaning into the march: a silhouette against the light. */
function marcher(c, fx, by, ht, dirn, stride, col) {
  const hipX = fx, hipY = by - ht * 0.48, shX = fx + dirn * ht * 0.09, shY = by - ht * 0.79;
  const segs = [
    [hipX, hipY, shX, shY, ht * 0.06], // the torso, leaning forward
    [hipX, hipY, fx + dirn * ht * 0.17 * stride, by, ht * 0.04], // the leading leg
    [hipX, hipY, fx - dirn * ht * 0.15 * stride, by, ht * 0.04], // the trailing leg
    [shX, shY + ht * 0.03, fx + dirn * ht * 0.15, by - ht * 0.55, ht * 0.03], // an arm on the strap
  ];
  const hx = shX + dirn * ht * 0.05, hy = by - ht * 0.89, hr = ht * 0.065;
  const rx = fx - dirn * ht * 0.06, ry = by - ht * 0.69, rw = ht * 0.11, rh = ht * 0.17;
  return {
    hit(x, y) {
      if (Math.hypot(x - hx, y - hy) < hr) return col;
      if (y < hy && Math.hypot((x - hx) / (hr * 1.35), (y - hy) / hr) < 1.05) return col; // the helmet's brim and dome
      const u = (x - rx) / rw, v = (y - ry) / rh;
      if (u ** 4 + v ** 4 < 1) return v < -0.75 ? mix(col, PIG.naples, 0.15) : col; // the ruck, a little light on its top edge
      for (const [ax, ay, bx2, by2, wd] of segs) if (segDist(x, y, ax, ay, bx2, by2) < wd) return col;
      return null;
    },
    dir: () => Math.PI / 2,
  };
}

/** 2013: a line of new soldiers under heavy rucks, crossing a rise as the sun comes up behind them. */
function ruck(c) {
  const dirn = c.side < 0 ? -1 : 1;
  const crest = (x) => H * 0.7 - (dirn > 0 ? x / W : 1 - x / W) * 26 + (c.fbm(x * 0.01, 4.4, 2) - 0.5) * 12;
  const sky = skyFn(c, H * 0.72, mix(PIG.payne, PIG.violet, 0.3), mix(PIG.cadYellow, PIG.rose, 0.35), 0.3);
  const sunX = W * (dirn > 0 ? 0.62 : 0.38), sunY = H * 0.6;
  const dark = mix(PIG.black, CARIB.olive, 0.25);
  const items = [];
  for (let i = 0; i < 7; i++) {
    const fx = (dirn > 0 ? 18 : W - 18) + dirn * i * 44 + (c.r() - 0.5) * 8;
    items.push(marcher(c, fx, crest(fx) + 2, 74 - i * 3 + (c.r() - 0.5) * 6, dirn, i % 2 ? 1 : -0.6, dark));
  }
  const bg = (x, y) => {
    const cr = crest(x);
    if (y < cr) {
      const d = Math.hypot(x - sunX, y - sunY);
      if (d < 18) return mix(PIG.cadYellow, PIG.white, 0.5);
      return mix(sky(x, y), mix(PIG.cadYellow, PIG.naples, 0.3), clamp01(1 - d / 150) * 0.6);
    }
    return c.shade(mix(dark, PIG.umber, 0.4), (c.fbm(x * 0.05, y * 0.08) - 0.5) * 0.35 + (y < cr + 3 ? 0.35 : -0.1));
  };
  return { ...compose(c, bg, (x, y) => (y < crest(x) ? skyDir(c)(x, y) : 0.1), items, H), focal: [W * 0.5, H * 0.6] };
}

/** Cavalry scouts on a limestone ridge in Central Texas: the vehicle, a scout with binoculars, the guidon. */
function scouts(c) {
  const hz = H * 0.5, dirn = c.side < 0 ? -1 : 1;
  const sky = skyFn(c, hz, mix(PIG.ultra, PIG.violet, 0.2), mix(PIG.cadYellow, PIG.cadRed, 0.35), 0.35);
  const ridge = (x) => H * 0.6 - 26 * c.fbm(x * 0.006, 2.2, 3) - (dirn > 0 ? 1 - x / W : x / W) * 30;
  const vx = W * (dirn > 0 ? 0.36 : 0.64), vy = ridge(vx) + 2, tan = mix(PIG.naples, PIG.ochre, 0.45);
  const truck = {
    hit(x, y) {
      const u = (x - vx) * dirn, v = vy - y;
      for (const wu of [-34, 30]) { const d = Math.hypot(u - wu, v - 9); if (d < 10) return d < 4 ? mix(PIG.black, tan, 0.3) : PIG.black; }
      if (u > -50 && u < 50 && v > 8 && v < 28) return c.shade(tan, (v > 24 ? 0.25 : -0.05) + u * 0.004 * c.L2[0]);
      if (u > -26 && u < 20 && v >= 28 && v < 46) return Math.abs(v - 37) < 5 && u > -20 && u < 14 ? mix(PIG.payne, PIG.black, 0.3) : c.shade(tan, 0.1);
      if (u > -46 && u < -42 && v > 28 && v < 96) return mix(PIG.black, tan, 0.2); // the antenna
      if (u > -42 && u < -10 && v > 74 && v < 94 && !(u > -20 && Math.abs(v - 84) < (u + 20) * 0.5)) return v > 84 ? CARIB.flagRed : mix(PIG.white, PIG.naples, 0.2); // a red-and-white guidon
      return null;
    },
    dir: () => 0,
    shadow: [vx, vy + 3, 60, 5],
  };
  const sx = vx + dirn * 74, sb = ridge(sx) + 4;
  const scout = soldier(c, sx, sb, 78);
  const glasses = line(sx - 6, sb - 66, sx + 6, sb - 66, 3.2, PIG.black);
  const rock = mix(PIG.white, PIG.naples, 0.5);
  const items = [glasses, scout, truck, liveOak(c, dirn > 0 ? W * 0.88 : W * 0.12, H * 0.84, 70), liveOak(c, dirn > 0 ? W * 0.12 : W * 0.86, H * 0.98, 54)];
  const bg = (x, y) => {
    const mesa = hz - 14 + 10 * c.fbm(x * 0.01, 7.3, 2) + (fract(x / 160) < 0.4 ? -14 : 0);
    if (y < mesa) return mix(sky(x, y), PIG.cadYellow, clamp01(1 - Math.hypot(x - W * 0.5 * (1 - dirn * 0.5), y - hz) / 120) * 0.35);
    if (y < ridge(x)) return c.shade(mix(mix(PIG.violet, PIG.payne, 0.4), PIG.rose, (y - mesa) / 60 * 0.4), -0.1);
    const ledge = fract((y - ridge(x)) / 18 + c.n2(x * 0.03, 1) * 0.4);
    return c.shade(ledge < 0.14 ? mix(rock, PIG.rawUmber, 0.5) : rock, (ledge < 0.14 ? -0.4 : 0.15) + (c.fbm(x * 0.05, y * 0.06) - 0.5) * 0.4 - (y - H * 0.6) / H * 0.5);
  };
  return { ...compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : 0.05), items, hz), focal: [lerp(vx, sx, 0.5), vy - 40] };
}

/** Spring in Central Texas: bluebonnets right up to the ruts of the tank trail, a live oak, a water tower far off. */
function bluebonnets(c) {
  const hz = H * 0.42, vx = W * (c.side < 0 ? 0.62 : 0.38);
  const sky = skyFn(c, hz, mix(PIG.cerulean, PIG.white, 0.1), mix(PIG.white, PIG.naples, 0.3), 0.55);
  const twX = c.side < 0 ? W * 0.18 : W * 0.82, twY = hz - 8;
  const tower = { hit: (x, y) => { if (Math.hypot((x - twX) / 13, (y - twY + 46) / 10) < 1) return c.shade(mix(PIG.white, PIG.cerulean, 0.3), (x - twX) * 0.04 * c.L2[0]); if (y > twY - 40 && y < twY && (Math.abs(x - twX + 8 + (y - twY) * 0.1) < 1 || Math.abs(x - twX - 8 - (y - twY) * 0.1) < 1)) return mix(PIG.payne, PIG.white, 0.3); return null; }, dir: () => 0 };
  const items = [liveOak(c, c.side < 0 ? W * 0.84 : W * 0.16, hz + 50, 66), tower];
  const bonnet = mix(PIG.ultra, PIG.violet, 0.25), grass = mix(PIG.sap, PIG.greenEarth, 0.4), dirt = mix(PIG.naples, PIG.rawUmber, 0.45);
  const bg = (x, y) => {
    if (y < hz) return sky(x, y);
    const t = (y - hz) / (H - hz), off = (x - vx) / (2 + t * 130);
    if (Math.abs(Math.abs(off) - 0.6) < 0.22) return c.shade(dirt, (fract(y / (2 + t * 10)) < 0.25 ? -0.3 : 0.1) + (c.fbm(x * 0.05, y * 0.1) - 0.5) * 0.3); // two ruts with tread marks
    if (Math.abs(off) < 0.38) return c.shade(grass, -0.05 + (c.fbm(x * 0.05, y * 0.05) - 0.5) * 0.4);
    const dense = c.fbm(x * 0.03 / (0.3 + t), y * 0.06 / (0.3 + t), 3);
    if (dense > 0.42) {
      const f = c.n2(x * (0.9 - t * 0.5), y * (0.9 - t * 0.5));
      return f > 0.78 ? mix(PIG.white, bonnet, 0.15) : c.shade(bonnet, (f - 0.5) * 0.8 - t * 0.1);
    }
    return c.shade(grass, (c.fbm(x * 0.06, y * 0.1) - 0.5) * 0.5 - t * 0.15);
  };
  return { ...compose(c, bg, (x, y) => (y < hz ? skyDir(c)(x, y) : -Math.PI / 2 + (c.n2(x * 0.1, y * 0.1) - 0.5) * 0.6), items, hz), focal: [vx, hz + 70] };
}

/** Two boys, one backyard: a father tosses the ball, the little one reaches, the big one is ready. */
function twoboys(c) {
  const ground = H * 0.6, fence = H * 0.4;
  const sky = skyFn(c, fence, mix(PIG.cerulean, PIG.white, 0.1), mix(PIG.naples, PIG.white, 0.35), 0.35);
  const dx = W * (c.side < 0 ? 0.68 : 0.32), by = H * 0.9, dirn = c.side < 0 ? -1 : 1;
  const ballX = W * 0.5, ballY = H * 0.26;
  const items = [
    sphere(c, ballX, ballY, 9, mix(PIG.white, PIG.cadRed, 0.15), 0.6),
    line(dx + dirn * 12, by - 150, dx + dirn * 34, by - 196, 4, mix(PIG.umber, PIG.burntSienna, 0.4)),
    child(c, dx + dirn * 150, by - 30, 70, PIG.cadRed, true),
    child(c, dx + dirn * 86, by - 4, 96, PIG.ultra),
    figure(c, dx, by, 190, mix(PIG.payne, PIG.cerulean, 0.3)),
  ];
  const tx = c.side < 0 ? W * 0.12 : W * 0.88, ringX = tx - dirn * 34, ringY = H * 0.5;
  items.push(line(ringX, H * 0.18, ringX, ringY - 14, 1, PIG.black), { hit: (x, y) => { const d = Math.hypot((x - ringX) / 15, (y - ringY) / 17); return d < 1 && d > 0.55 ? c.shade(PIG.black, 0.1) : null; }, dir: () => 0 }); // the tire swing
  items.push(tree(c, tx, ground + 30, 60, mix(CARIB.palm, PIG.sap, 0.3)));
  const fenceCol = mix(PIG.naples, PIG.rawUmber, 0.3), grass = mix(PIG.sap, PIG.viridian, 0.3);
  const bg = (x, y) => {
    if (y < fence) return sky(x, y);
    if (y < ground) return c.shade(fenceCol, (fract(x / 16) < 0.08 ? -0.45 : 0) + (Math.abs(y - fence - 20) < 2 ? -0.3 : 0) + (c.n2(x * 0.3, y * 0.05) - 0.5) * 0.3);
    return c.shade(grass, (c.fbm(x * 0.04, y * 0.08) - 0.5) * 0.6 - (y - ground) / H * 0.3);
  };
  return { ...compose(c, bg, (x, y) => (y < fence ? skyDir(c)(x, y) : y < ground ? Math.PI / 2 : -Math.PI / 2 + (c.n2(x * 0.2, y * 0.2) - 0.5)), items, ground), focal: [lerp(dx, ballX, 0.5), ballY + 60] };
}

/** A father's white coat on the hook, a stethoscope over it, lecture notes and books on the desk below a chalkboard. */
function whitecoat(c) {
  const desk = H * 0.8, wall = mix(PIG.greenEarth, PIG.naples, 0.35), coat = mix(PIG.white, PIG.cerulean, 0.08);
  const hx = c.side < 0 ? W * 0.66 : W * 0.34, hy = H * 0.14;
  const half = (v) => (v < 30 ? 20 + v * 1.6 : 68 + (v - 30) * 0.12);
  const coatHit = {
    hit(x, y) {
      const v = y - hy;
      if (Math.abs(x - hx) < 3 && v > -16 && v < 4) return mix(PIG.umber, PIG.black, 0.3); // the hook
      if (v < 2 || v > 250) return null;
      const u = (x - hx) / half(v);
      if (Math.abs(u) > 1) return null;
      const lapel = v < 120 && Math.abs(Math.abs(u) - (v - 2) / 130) < 0.05;
      const pocket = u * (c.side < 0 ? 1 : -1) > 0.35 && u * (c.side < 0 ? 1 : -1) < 0.75 && v > 140 && v < 180 && (Math.abs(v - 140) < 2 || Math.abs(Math.abs(u) - 0.35) < 0.03 || Math.abs(Math.abs(u) - 0.75) < 0.03);
      const fold = Math.sin(u * 9 + c.n2(x * 0.03, y * 0.01) * 3) * 0.2;
      if (lapel || pocket) return c.shade(coat, -0.4);
      if (Math.abs(u) < 0.02 && v > 118) return c.shade(coat, -0.3); // the opening
      return c.shade(coat, u * c.L2[0] * 0.5 + fold - 0.05 + (Math.abs(u) > 0.82 ? -0.2 : 0)); // the sleeves hang at the sides
    },
    dir: (x, y) => Math.PI / 2 + (x - hx) * 0.004,
    shadow: [hx + c.L2[0] * -14, hy + 140, 70, 130],
  };
  // The stethoscope: tubing around the neck, down over the chest, the chest piece resting on the coat.
  const sp = [[hx - 30, hy + 30], [hx - 22, hy + 90], [hx - 4, hy + 120], [hx + 14, hy + 96], [hx + 30, hy + 30]];
  const chest = sphere(c, hx - 4, hy + 132, 8, mix(PIG.white, PIG.payne, 0.35), 0.9);
  const steth = { hit(x, y) { for (let i = 1; i < sp.length; i++) if (segDist(x, y, sp[i - 1][0], sp[i - 1][1], sp[i][0], sp[i][1]) < 2.4) return c.shade(PIG.black, 0.15); return chest.hit(x, y); }, dir: () => Math.PI / 2 };
  const bx = c.side < 0 ? W * 0.1 : W * 0.6, books = [PIG.cadRed, PIG.ultra, PIG.viridian, PIG.ochre];
  const items = [steth, coatHit];
  books.forEach((b, i) => items.push(block(c, bx + (i % 2) * 6, desk - 14 - i * 14, 84 - i * 6, 13, 6, b, 0, null)));
  items.push(vessel(c, bx + 100 * (c.side < 0 ? 1 : -0.3), desk, 12, 26, mix(PIG.white, PIG.naples, 0.3))); // a coffee mug
  const board = [c.side < 0 ? W * 0.05 : W * 0.55, H * 0.1, W * 0.4, H * 0.32];
  const bg = (x, y) => {
    if (y > desk) return c.shade(mix(PIG.burntSienna, PIG.umber, 0.35), (fract(y / 9 + c.n2(x * 0.01, y * 0.2)) < 0.1 ? -0.3 : 0.05) - (y - desk) / H * 1.2);
    const [x0, y0, bw, bh] = board;
    if (x > x0 && x < x0 + bw && y > y0 && y < y0 + bh) {
      const u = (x - x0) / bw, v = (y - y0) / bh;
      if (u < 0.03 || u > 0.97 || v < 0.04 || v > 0.96) return c.shade(mix(PIG.ochre, PIG.umber, 0.4), 0);
      const chalk = fract(v * 6) < 0.12 && fract(u * 3 + Math.floor(v * 6) * 0.37) < 0.7 && c.n2(x * 0.5, y * 0.5) > 0.4; // lines of working, too far off to read
      return chalk ? mix(PIG.white, PIG.viridian, 0.2) : c.shade(mix(PIG.viridian, PIG.black, 0.55), (c.fbm(x * 0.05, y * 0.05) - 0.5) * 0.3);
    }
    return c.shade(wall, 0.15 - Math.hypot(x - hx, y - H * 0.3) / W * 0.5 + (c.fbm(x * 0.02, y * 0.02) - 0.5) * 0.2);
  };
  return { ...compose(c, bg, (x, y) => (y > desk ? 0 : Math.PI / 2), items, desk), focal: [hx, hy + 110] };
}

/** Graduation day: caps thrown against a blue sky, gowns from behind, a diploma held up high. */
function graduation(c) {
  const { r } = c;
  const sky = skyFn(c, H * 0.62, mix(PIG.cerulean, PIG.ultra, 0.3), mix(PIG.white, PIG.cerulean, 0.25), 0.4);
  const gown = mix(PIG.black, PIG.ultra, 0.25), gold = mix(PIG.cadYellow, PIG.naples, 0.2);
  const cap = (cx, cy, s, a) => ({
    hit(x, y) {
      const u = (x - cx) * Math.cos(a) + (y - cy) * Math.sin(a), v = -(x - cx) * Math.sin(a) + (y - cy) * Math.cos(a);
      if (Math.abs(u) + Math.abs(v * 2.2) < s) return c.shade(gown, -v * 0.06 + 0.15);
      if (u > 0 && u < s * 0.9 && Math.abs(v - u * 0.5 - s * 0.1) < 1.2) return gold; // the tassel
      return null;
    },
    dir: () => a,
  });
  const items = [];
  for (let i = 0; i < 9; i++) items.push(cap(20 + r() * (W - 40), 20 + r() * H * 0.45, 12 + r() * 14, (r() - 0.5) * 2));
  const hx = W * (c.side < 0 ? 0.62 : 0.38), hb = H + 10;
  items.push({ hit: (x, y) => (Math.abs(x - hx - 26) < 22 && Math.abs(y - (hb - 236)) < 6 ? (Math.abs(x - hx - 26) < 3 ? CARIB.flagRed : mix(PIG.white, PIG.naples, 0.3)) : null), dir: () => 0 }); // the diploma
  items.push(line(hx + 14, hb - 150, hx + 26, hb - 230, 4.5, gown));
  for (let i = 0; i < 5; i++) {
    const fx = (i + 0.5) * (W / 5) + (r() - 0.5) * 16, ht = i === Math.round((hx / W) * 5 - 0.5) ? 0 : 160 + r() * 40;
    if (ht) items.push(cap(fx, hb - ht * 0.98, 15, 0.05), figure(c, fx, hb + 30, ht, gown));
  }
  items.push(cap(hx, hb - 210 * 0.98, 16, -0.05), figure(c, hx, hb, 210, gown));
  const bg = (x, y) => {
    const conf = c.n2(x * 0.7, y * 0.7);
    if (conf > 0.95) return pickOf(() => fract(conf * 97), [gold, PIG.cadRed, PIG.white, CARIB.turquoise]);
    return sky(x, y);
  };
  return { ...compose(c, bg, skyDir(c), items, H), focal: [hx + 20, hb - 230] };
}

const LIFE_SCENES = {
  colonial, malecon, abuela, farewell, firstnight, twoshadows, formation, dogtags, boots, homecoming, twoflags, sundaybeach,
  cacao, zincroof, apagon, colmado, guagua, ruck, scouts, bluebonnets, twoboys, whitecoat, graduation,
};
const LIGHTS = { day: 0, golden: 1, dusk: 2, overcast: 3, dawn: 4 };
/** Whether the painter has a dedicated scene for a work (the life series). */
export const hasLifeScene = (art) => !!(art && LIFE_SCENES[art.scene]);

// ——— Hands ———

const HANDS = {
  loose: { layers: [[13, { thr: 30, maxLen: 8 }], [6.5, { thr: 70 }], [3.2, { thr: 70, maxLen: 4, cap: 300 }]], scale: 1, loose: 0.45, den: 0.85, dry: 0.3, knife: 0.04, bristle: 0.2, broken: 0.35, impasto: 1, val: 0.16 },
  tight: { layers: [[10, { thr: 30, fc: 0.8, maxLen: 8 }], [5, { thr: 50, fc: 0.8 }], [2.4, { thr: 50, maxLen: 4, fc: 0.8, streak: 0, cap: 380 }]], scale: 1, loose: 0.16, den: 1.2, dry: 0.08, knife: 0, bristle: 0.15, broken: 0.14, impasto: 0.55, val: 0.08 },
  heavy: { layers: [[14, { thr: 30, alpha: 1, maxLen: 8 }], [7, { thr: 65, alpha: 1 }], [3.5, { thr: 70, maxLen: 4, cap: 260 }]], scale: 1, loose: 0.42, den: 1, dry: 0.2, knife: 0.18, bristle: 0.2, broken: 0.25, impasto: 1.6, val: 0.14, dark: 0.22 },
  spare: { layers: [[16, { thr: 30, skip: 0.3, alpha: 0.75, maxLen: 8 }], [7, { thr: 100, maxLen: 5 }], [3, { thr: 120, maxLen: 3, cap: 160 }]], scale: 1, loose: 0.35, den: 0.42, dry: 0.5, knife: 0, bristle: 0.2, broken: 0.18, impasto: 0.45, val: 0.12, thin: true },
  knife: { layers: [[12, { thr: 30, maxLen: 3 }], [6, { thr: 70, maxLen: 3 }], [3, { thr: 80, maxLen: 3, knife: false, cap: 260 }]], scale: 1, loose: 0.3, den: 0.75, dry: 0.1, knife: 0.6, bristle: 0.1, broken: 0.25, impasto: 1.2, val: 0.12 },
  flat: { layers: [[11, { thr: 30, fc: 0.85, alpha: 1, maxLen: 8 }], [5, { thr: 60, fc: 0.85, alpha: 1 }], [2.5, { thr: 80, maxLen: 3, streak: 0, cap: 260 }]], scale: 1, loose: 0.2, den: 0.9, dry: 0.04, knife: 0, bristle: 0.2, broken: 0.05, impasto: 0.35, val: 0.05, contour: 1, flat: true },
  ink: { layers: [[16, { thr: 30, skip: 0.3, alpha: 0.45, streak: 0, toGround: 0.1, minLen: 3, maxLen: 8, fc: 0.85 }], [8, { thr: 70, alpha: 0.5, streak: 0, minLen: 2, fc: 0.85 }]], scale: 1, loose: 0.3, den: 0.3, dry: 0.15, knife: 0, bristle: 0.1, broken: 0.1, impasto: 0, val: 0.06, paper: true, wash: true, contour: 1, hatch: 1 },
  wash: { layers: [[18, { thr: 30, skip: 0.08, alpha: 0.6, streak: 0, minLen: 3, maxLen: 8, fc: 0.85 }], [9, { thr: 60, alpha: 0.55, streak: 0, minLen: 2, fc: 0.85 }], [4.5, { thr: 55, alpha: 0.7, minLen: 2, maxLen: 5, streak: 0, cap: 260, fc: 0.85 }]], scale: 1, loose: 0.4, den: 0.45, dry: 0.05, knife: 0, bristle: 0, broken: 0.2, impasto: 0, val: 0.1, paper: true, wash: true, contour: 0.35 },
  // Acrylic: opaque, quick-drying and bright; crisp edges, flat passages, almost no relief.
  acrylic: { layers: [[12, { thr: 30, alpha: 1, maxLen: 8, fc: 0.8 }], [6, { thr: 55, alpha: 1, fc: 0.8, streak: 0.1 }], [3, { thr: 65, maxLen: 4, cap: 300, streak: 0 }]], scale: 1, loose: 0.25, den: 0.9, dry: 0.12, knife: 0, bristle: 0.25, broken: 0.1, impasto: 0.25, val: 0.06, chroma: 1.3, contour: 0.15 },
  // Gouache: matte, opaque colour on paper, laid in flat and chalky, with the paper showing at the edges.
  gouache: { layers: [[14, { thr: 30, alpha: 1, maxLen: 6, fc: 0.85, streak: 0 }], [7, { thr: 55, alpha: 1, fc: 0.85, streak: 0 }], [3, { thr: 70, maxLen: 3, cap: 260, streak: 0 }]], scale: 1, loose: 0.3, den: 0.8, dry: 0.3, knife: 0, bristle: 0, broken: 0.08, impasto: 0, val: 0.05, paper: true, contour: 0.25, chroma: 1.12, chalk: 0.08 },
  mural: { layers: [[12, { thr: 30, fc: 0.85, alpha: 1, maxLen: 8 }], [6, { thr: 60, fc: 0.85, alpha: 1 }], [3, { thr: 80, maxLen: 3, streak: 0, cap: 240 }]], scale: 1, loose: 0.35, den: 0.8, dry: 0.12, knife: 0, bristle: 0.3, broken: 0.1, impasto: 0.4, val: 0.08, contour: 0.6, flat: true, drips: 6 },
};

const HAND_BY_CATEGORY = {
  oil: ['loose', 'heavy', 'knife', 'tight', 'loose'],
  photography: ['tight', 'tight', 'spare'],
  digital: ['loose', 'flat', 'wash', 'heavy', 'spare', 'knife'],
  ai: ['loose', 'wash', 'heavy', 'spare', 'tight'],
  nft: ['flat', 'loose', 'knife', 'wash', 'heavy', 'spare'],
  street: ['mural'],
  mixed: ['knife', 'heavy', 'loose'],
  illustration: ['ink', 'ink', 'wash'],
  sculpture: ['tight', 'loose', 'heavy'],
};

const figureLand = (c) => landscape(c, { kind: 'figure' });
const houseLand = (c) => landscape(c, { kind: 'house' });
const calmSea = (c) => seascape(c, { calm: true, low: c.r() < 0.5 });
const motion = (c) => gesture(c, { motion: true });
const SUBJECTS = {
  Impressionism: [landscape, seascape, floral, road, town, fields, forest, bridge, figureLand, beach, harbour, mountains],
  Expressionism: [town, nocturne, figureLand, portrait, forest, road, skyline, houseLand, mountains, lighthouse],
  Abstract: [gesture, colourField, patchwork, burst, bands, rings, motion],
  Minimalism: [colourField, calmSea, interior, bands, windowView, desert, fields],
  'Pop Art': [stillLife, portrait, floral, beach, town, rings, skyline, patchwork],
  Realism: [stillLife, interior, landscape, portrait, seascape, harbour, houseLand, bridge, lighthouse, road, mountains],
  Surrealism: [desert, nocturne, windowView, interior, lighthouse, road, skyline],
  Cubism: [(c) => facets(c, stillLife(c)), (c) => facets(c, portrait(c)), (c) => facets(c, interior(c)), (c) => facets(c, town(c)), (c) => facets(c, harbour(c)), (c) => facets(c, bridge(c))],
  Futurism: [motion, (c) => facets(c, motion(c)), bands, gesture, (c) => facets(c, skyline(c)), road],
  Vaporwave: [(c) => seascape(c, { calm: c.r() < 0.6 }), skyline, nocturne, beach, windowView, interior, mountains, landscape],
};

// ——— The painter ———

function paint(c, scene, hand, id) {
  const { r } = c;
  const S = hand.scale;
  const paper = hand.paper ? mix(PIG.white, PIG.naples, 0.15 + r() * 0.2) : null;
  const ground = scene.ground || paper || mix(mix(c.pig(pickOf(r, ['earth', 'earth', 'warm', 'cool'])), PIG.rawUmber, 0.3 + r() * 0.3), PIG.naples, r() * 0.35);
  const pigs = Object.keys(FAM.Realism).map((k) => c.pig(k));
  const darkKey = hand.dark || 0;
  const [fx, fy] = scene.focal;
  const sample = (x, y) => {
    let col = scene.col(x, y);
    if (darkKey) col = mix(col, PIG.umber, darkKey * (1 - lum(col)));
    if (hand.chroma) { const g = (col[0] + col[1] + col[2]) / 3; col = col.map((v) => g + (v - g) * hand.chroma); }
    if (hand.chalk) col = col.map((v) => v + (255 - v) * hand.chalk);
    return col;
  };
  const near = () => { const a = r() * Math.PI * 2, d = Math.abs((r() + r() + r() - 1.5) / 1.5) * 90; return [fx + Math.cos(a) * d, fy + Math.sin(a) * d * 1.2]; };
  const anywhere = () => [r() * (W + 24) - 12, r() * (H + 24) - 12];
  const edgeAt = (x, y) => Math.abs(lum(sample(x + 3, y)) - lum(sample(x - 3, y))) + Math.abs(lum(sample(x, y + 3)) - lum(sample(x, y - 3)));

  const brush = (x, y, len, wid, col, a, ang, bend, extra = '') => {
    const ca = Math.cos(ang), sa = Math.sin(ang), hl = len / 2;
    const cx = x + -sa * bend * len, cy = y + ca * bend * len;
    return `<path d="M${R(x - ca * hl)} ${R(y - sa * hl)}Q${R(cx)} ${R(cy)} ${R(x + ca * hl)} ${R(y + sa * hl)}" stroke="${hex(col, a)}" stroke-width="${w1(wid)}"${extra}/>`;
  };
  /** A loaded brush mark: rounded where the brush lands, then tapering as the paint runs out. */
  const mark = (x, y, len, wid, col, a, ang, bend) => {
    const ca = Math.cos(ang), sa = Math.sin(ang), hl = len / 2, nx = -sa, ny = ca;
    const w0 = wid * (0.42 + r() * 0.12), wm = wid * 0.62, we = wid * (0.05 + r() * 0.15);
    const x0 = x - ca * hl, y0 = y - sa * hl, x1 = x + ca * hl, y1 = y + sa * hl;
    const cx = x + nx * bend * len, cy = y + ny * bend * len;
    const P = (px, py) => `${R(px)} ${R(py)}`;
    return `<path d="M${P(x0 - nx * w0, y0 - ny * w0)}Q${P(x0 - ca * w0 * 1.3, y0 - sa * w0 * 1.3)} ${P(x0 + nx * w0, y0 + ny * w0)}Q${P(cx + nx * wm * 1.5, cy + ny * wm * 1.5)} ${P(x1 + nx * we, y1 + ny * we)}L${P(x1 - nx * we, y1 - ny * we)}Q${P(cx - nx * wm * 1.5, cy - ny * wm * 1.5)} ${P(x0 - nx * w0, y0 - ny * w0)}Z" fill="${hex(col, a)}"/>`;
  };
  const knifeMark = (x, y, len, wid, col, ang) => {
    const ca = Math.cos(ang), sa = Math.sin(ang), hl = len / 2, hw = wid / 2, sk = (r() - 0.5) * wid;
    const p = [[x - ca * hl - sa * hw + sk, y - sa * hl + ca * hw], [x + ca * hl - sa * hw, y + sa * hl + ca * hw], [x + ca * hl + sa * hw, y + sa * hl - ca * hw], [x - ca * hl + sa * hw - sk, y - sa * hl - ca * hw]];
    const facingLight = (-sa * c.L2[0] + ca * c.L2[1]) < 0;
    const [ea, eb] = facingLight ? [p[2], p[3]] : [p[0], p[1]];
    return `<path d="M${p.map((q) => `${R(q[0])} ${R(q[1])}`).join('L')}Z" fill="${hex(col)}" stroke="none"/><path d="M${R(ea[0])} ${R(ea[1])}L${R(eb[0])} ${R(eb[1])}" stroke="${hex(mix(col, c.lightCol, 0.55), 0.8)}" stroke-width=".8"/>`;
  };

  // ——— Layered painting ———
  // A big brush lays in the whole picture. Then each smaller brush goes only where the canvas still
  // differs from the subject, and works harder near the focal point. Strokes run along the edges of
  // forms, and across flat passages they follow the scene's own direction.
  const CS = 4, OFF = 8, GW = Math.ceil((W + 2 * OFF) / CS), GH = Math.ceil((H + 2 * OFF) / CS);
  const tgt = new Float32Array(GW * GH * 3), cv = new Float32Array(GW * GH * 3);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const col = sample(i * CS - OFF + 2, j * CS - OFF + 2), k = (j * GW + i) * 3;
    tgt[k] = col[0]; tgt[k + 1] = col[1]; tgt[k + 2] = col[2];
    cv[k] = ground[0]; cv[k + 1] = ground[1]; cv[k + 2] = ground[2];
  }
  const cell = (x, y) => {
    const i = Math.min(GW - 1, Math.max(0, Math.floor((x + OFF) / CS))), j = Math.min(GH - 1, Math.max(0, Math.floor((y + OFF) / CS)));
    return (j * GW + i) * 3;
  };
  const diff = (k) => Math.abs(tgt[k] - cv[k]) + Math.abs(tgt[k + 1] - cv[k + 1]) + Math.abs(tgt[k + 2] - cv[k + 2]);
  const tl = (x, y) => { const k = cell(x, y); return (0.3 * tgt[k] + 0.59 * tgt[k + 1] + 0.11 * tgt[k + 2]) / 255; };
  const stamp = (x, y, rad, col, a) => {
    const rc = Math.max(0, Math.round(rad / CS)), ci = Math.floor((x + OFF) / CS), cj = Math.floor((y + OFF) / CS);
    for (let j = cj - rc; j <= cj + rc; j++) for (let i = ci - rc; i <= ci + rc; i++) {
      if (i < 0 || j < 0 || i >= GW || j >= GH || (i - ci) ** 2 + (j - cj) ** 2 > rc * rc + 1) continue;
      const k = (j * GW + i) * 3;
      cv[k] += (col[0] - cv[k]) * a; cv[k + 1] += (col[1] - cv[k + 1]) * a; cv[k + 2] += (col[2] - cv[k + 2]) * a;
    }
  };
  const strokeFrom = (x0, y0, rad, o) => {
    const k0 = cell(x0, y0);
    let col = [tgt[k0], tgt[k0 + 1], tgt[k0 + 2]];
    if (r() < hand.broken) col = mix(col, pickOf(r, pigs), 0.05 + r() * 0.12);
    col = c.shade(col, (r() - 0.5) * hand.val * 2);
    if (o.toGround) col = mix(col, ground, o.toGround);
    const pts = [[x0, y0]];
    let x = x0, y = y0, pdx = 0, pdy = 0;
    const maxLen = Math.max(o.minLen + 1, Math.round(o.maxLen * (0.45 + r() * 0.8)));
    for (let i = 1; i <= maxLen; i++) {
      const k = cell(x, y);
      if (i > o.minLen) {
        const toStroke = Math.abs(tgt[k] - col[0]) + Math.abs(tgt[k + 1] - col[1]) + Math.abs(tgt[k + 2] - col[2]);
        if (toStroke > diff(k)) break;
      }
      const gx = tl(x + 4, y) - tl(x - 4, y), gy = tl(x, y + 4) - tl(x, y - 4), g = Math.hypot(gx, gy);
      let dx, dy;
      if (g < 0.03) { const a = scene.dir(x, y) + (r() - 0.5) * hand.loose; dx = Math.cos(a); dy = Math.sin(a); } else { dx = -gy / g; dy = gx / g; }
      if (pdx * dx + pdy * dy < 0) { dx = -dx; dy = -dy; }
      if (i > 1) { dx = o.fc * dx + (1 - o.fc) * pdx; dy = o.fc * dy + (1 - o.fc) * pdy; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n; }
      x += dx * rad * o.step; y += dy * rad * o.step; pdx = dx; pdy = dy;
      pts.push([x, y]);
    }
    for (const [px, py] of pts) stamp(px, py, rad * 0.8, col, o.alpha);
    return [pts, col];
  };
  const emit = (pts, col, rad, o) => {
    if (o.knife && r() < hand.knife) {
      const [a, b] = [pts[0], pts[pts.length - 1]], len = Math.max(rad * 1.6, Math.hypot(b[0] - a[0], b[1] - a[1]));
      return knifeMark((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len, rad * 1.8, col, Math.atan2(b[1] - a[1], b[0] - a[0]) || scene.dir(a[0], a[1]));
    }
    let px = R(pts[0][0]), py = R(pts[0][1]), d = `M${px} ${py}l`;
    for (let i = 1; i < pts.length; i++) { const nx = R(pts[i][0]), ny = R(pts[i][1]); d += `${nx - px} ${ny - py} `; px = nx; py = ny; }
    if (pts.length === 1) d += '0 0';
    const wd = rad * 2 * (0.85 + r() * 0.5), a = o.alpha < 0.6 ? 0.85 + r() * 0.15 : Math.min(1, o.alpha * (0.85 + r() * 0.3));
    if (pts.length > 2 && r() < hand.dry * o.dry) {
      // Dry brush: the paint catches on the weave and breaks into streaks that run with the stroke.
      const [a0, b0] = [pts[0], pts[pts.length - 1]], L = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1;
      const nx = -(b0[1] - a0[1]) / L, ny = (b0[0] - a0[0]) / L;
      let dd = '';
      for (let t = 0; t < 4; t++) {
        const off = (r() - 0.5) * wd, from = Math.floor(r() * (pts.length - 2)), to = Math.min(pts.length, from + 2 + Math.floor(r() * pts.length));
        let qx = R(pts[from][0] + nx * off), qy = R(pts[from][1] + ny * off);
        dd += `M${qx} ${qy}l`;
        for (let i = from + 1; i < to; i++) { const ex = R(pts[i][0] + nx * off), ey = R(pts[i][1] + ny * off); dd += `${ex - qx} ${ey - qy} `; qx = ex; qy = ey; }
      }
      return `<path d="${dd.trim()}" stroke="${hex(col, a)}" stroke-width="${w1(wd * (0.18 + r() * 0.12))}"/>`;
    }
    let out = `<path d="${d.trim()}" stroke="${hex(col, a)}" stroke-width="${w1(wd)}"${r() < 0.25 ? ' stroke-linecap="butt"' : ''}/>`;
    if (o.streak && rad >= 4.5 && pts.length > 2 && r() < o.streak) {
      // A bristle track inside the stroke, a shade lighter or darker than the paint around it.
      const [a0, b0] = [pts[0], pts[pts.length - 1]], L = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1;
      const ox = (-(b0[1] - a0[1]) / L) * rad * (r() - 0.5) * 1.2, oy = ((b0[0] - a0[0]) / L) * rad * (r() - 0.5) * 1.2;
      let qx = R(a0[0] + ox), qy = R(a0[1] + oy), sd = `M${qx} ${qy}l`;
      const upto = Math.max(2, Math.ceil(pts.length * (0.5 + r() * 0.5)));
      for (let i = 1; i < upto; i++) { const nx = R(pts[i][0] + ox), ny = R(pts[i][1] + oy); sd += `${nx - qx} ${ny - qy} `; qx = nx; qy = ny; }
      out += `<path d="${sd.trim()}" stroke="${hex(c.shade(col, r() < 0.5 ? 0.13 : -0.18), 0.5)}" stroke-width="${w1(0.5 + r() * 0.6)}"/>`;
    }
    return out;
  };
  let paintLayer = '';
  for (const [rad0, opt] of hand.layers) {
    const rad = rad0 * S, o = { maxLen: 7, minLen: 1, step: 1, fc: 0.6, alpha: 0.9, thr: 60, dry: 0.5, streak: 0.22, knife: true, cap: 420, ...opt };
    const g = Math.max(1, Math.round((rad * 1.35) / CS));
    const cand = [];
    for (let j = 0; j < GH; j += g) for (let i = 0; i < GW; i += g) cand.push([i, j]);
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    let out = '', placed = 0;
    for (const [i, j] of cand) {
      if (placed >= o.cap) break;
      let sum = 0, n = 0, best = -1, bi = i, bj = j;
      for (let jj = j; jj < Math.min(GH, j + g); jj++) for (let ii = i; ii < Math.min(GW, i + g); ii++) {
        const dd = diff((jj * GW + ii) * 3); sum += dd; n++;
        if (dd > best) { best = dd; bi = ii; bj = jj; }
      }
      const x = bi * CS - OFF + 2 + (r() - 0.5) * CS * g, y = bj * CS - OFF + 2 + (r() - 0.5) * CS * g;
      if (o.skip && r() < o.skip) continue;
      const focus = clamp01(1.25 - Math.hypot(x - fx, y - fy) / 150);
      if (sum / n < o.thr * (1.6 - focus)) continue;
      const [pts, col] = strokeFrom(x, y, rad, o);
      out += emit(pts, col, rad, o);
      placed++;
    }
    paintLayer += o.alpha < 0.6
      ? `<g fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${o.alpha}" filter="url(#${id}e)">${out}</g>` // a wash: one sheet, darker where it pooled at its edge
      : `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${out}</g>`;
  }
  if (scene.sweeps) {
    // Gestural sweeps: a few long, decided movements of the arm across the canvas, through the focal point.
    let sw = '';
    const n = 4 + Math.floor(r() * 5);
    for (let k = 0; k < n; k++) {
      const col = pickOf(r, scene.sweeps), wd = (4 + r() * 9) * S;
      let [x, y] = k < 2 ? [fx + (r() - 0.5) * 60, fy + (r() - 0.5) * 60] : anywhere();
      let a = scene.dir(x, y) + (r() - 0.5) * 1.5, turn = (r() - 0.5) * 0.35;
      const pts = [[x, y]], steps = 10 + Math.floor(r() * 12);
      for (let i = 0; i < steps; i++) { a += turn + (r() - 0.5) * 0.15; x += Math.cos(a) * 11; y += Math.sin(a) * 11; pts.push([x, y]); }
      const base = c.shade(col, (r() - 0.5) * 0.3), dryFrom = Math.floor(pts.length * (0.45 + r() * 0.3));
      // Loaded: a full stroke whose width follows the pressure of the arm.
      for (let i = 1; i < dryFrom; i++) {
        const t = i / pts.length, pw = wd * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.4)));
        sw += `<path d="M${R(pts[i - 1][0])} ${R(pts[i - 1][1])}L${R(pts[i][0])} ${R(pts[i][1])}" stroke="${hex(base, 0.93)}" stroke-width="${w1(pw)}"/>`;
      }
      // Running dry: the stroke breaks into separate bristle tracks.
      const ang0 = Math.atan2(pts[dryFrom][1] - pts[dryFrom - 1][1], pts[dryFrom][0] - pts[dryFrom - 1][0]);
      let tracks = '';
      for (let tr = 0; tr < 5; tr++) {
        const off = (tr / 4 - 0.5) * wd * 0.9, ox = -Math.sin(ang0) * off, oy = Math.cos(ang0) * off;
        const end = Math.min(pts.length, dryFrom + 1 + Math.floor(r() * (pts.length - dryFrom)));
        let qx = R(pts[dryFrom - 1][0] + ox), qy = R(pts[dryFrom - 1][1] + oy);
        tracks += `M${qx} ${qy}l`;
        for (let i = dryFrom; i < end; i++) { const ex = R(pts[i][0] + ox + (r() - 0.5)), ey = R(pts[i][1] + oy + (r() - 0.5)); tracks += `${ex - qx} ${ey - qy} `; qx = ex; qy = ey; }
      }
      sw += `<path d="${tracks.trim()}" stroke="${hex(base, 0.85)}" stroke-width="${w1(wd * 0.16)}"/>`;
    }
    paintLayer += `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${sw}</g>`;
  }
  void edgeAt; void mark;

  // Ink: contours along the edges of things, hatching in the shadows.
  let ink = '';
  if (hand.contour) {
    const inkCol = hand.paper ? mix(PIG.umber, PIG.black, 0.6) : mix(c.shadowCol, PIG.black, 0.6);
    const grad = (x, y) => [lum(sample(x + 2, y)) - lum(sample(x - 2, y)), lum(sample(x, y + 2)) - lum(sample(x, y - 2))];
    for (let i = 0, k = 0; i < 700 * hand.contour && k < 140 * hand.contour; i++) {
      let [x, y] = r() < 0.6 ? near() : anywhere();
      let [gx, gy] = grad(x, y);
      if (Math.abs(gx) + Math.abs(gy) < 0.2) continue;
      let d = `M${R(x)} ${R(y)}`, prev = null;
      const steps = 3 + Math.floor(r() * 5), stepLen = 3 + r() * 2.5;
      for (let j = 0; j < steps; j++) {
        let ang = Math.atan2(gy, gx) + Math.PI / 2;
        if (prev !== null && Math.cos(ang - prev) < 0) ang += Math.PI;
        prev = ang;
        x += Math.cos(ang) * stepLen + (r() - 0.5) * 0.8; y += Math.sin(ang) * stepLen + (r() - 0.5) * 0.8;
        d += `L${R(x)} ${R(y)}`;
        [gx, gy] = grad(x, y);
        if (Math.abs(gx) + Math.abs(gy) < 0.08) break;
      }
      if (d.split('L').length < 4) continue;
      k++;
      ink += `<path d="${d}" stroke="${hex(inkCol, 0.7 + r() * 0.3)}" stroke-width="${w1((hand.paper ? 0.5 : 0.9) + r() * 0.8)}"/>`;
    }
    if (hand.hatch) {
      const ha = -Math.PI / 4 + c.side * 0.2;
      for (let i = 0, k = 0; i < 900 && k < 170; i++) {
        const [x, y] = anywhere(), l = lum(sample(x, y));
        if (l > 0.33) continue;
        k++;
        const ang = l < 0.26 && r() < 0.5 ? ha + Math.PI / 2 : ha, ca = Math.cos(ang), sa = Math.sin(ang);
        for (let j = 0; j < 4; j++) ink += brush(x - sa * j * 2.2, y + ca * j * 2.2, 5 + r() * 5, 0.5, inkCol, 0.7, ang, 0.04);
      }
    }
    ink = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${ink}</g>`;
  }
  // Impasto: thick light catching on the brightest, lit passages; dark accents in the deepest shadows.
  let thick = '';
  if (hand.impasto) {
    for (let i = 0, k = 0; i < 500 && k < 14 * hand.impasto; i++) {
      const [x, y] = near(), col = sample(x, y);
      if (lum(col) < 0.62 || Math.hypot(x - fx, y - fy) > 80) continue;
      k++;
      thick += brush(x, y, (10 + r() * 14) * S, (1.6 + r() * 2.2) * S, mix(col, c.lightCol, 0.1 + r() * 0.15), 0.95, scene.dir(x, y) + (r() - 0.5) * 0.4, (r() - 0.5) * 0.2, r() < 0.5 ? ' stroke-linecap="butt"' : '');
    }
  }
  let darks = '';
  for (let i = 0, k = 0; i < 300 && k < 34; i++) {
    const [x, y] = near(), col = sample(x, y);
    if (lum(col) > 0.3) continue;
    k++;
    darks += brush(x, y, 4 + r() * 8, 1 + r() * 1.6, mix(col, PIG.black, 0.35), 0.9, scene.dir(x, y) + (r() - 0.5) * 0.6, 0.1);
  }
  // Accidents a hand leaves in.
  let acc = '';
  const drips = (hand.drips || 0) + (!hand.paper && r() < 0.45 ? 1 + Math.floor(r() * 2) : 0);
  for (let i = 0; i < drips; i++) {
    const x = 12 + r() * (W - 24), y = 20 + r() * H * 0.6, len = 14 + r() * 50, col = c.shade(sample(x, y), -0.15), w = 1 + r() * 1.3;
    acc += `<path d="M${R(x)} ${R(y)}c${R((r() - 0.5) * 3)} ${R(len * 0.3)} ${R((r() - 0.5) * 3)} ${R(len * 0.7)} ${R((r() - 0.5) * 2)} ${R(len)}" stroke="${hex(col, 0.85)}" stroke-width="${w1(w)}" fill="none" stroke-linecap="round"/><ellipse cx="${R(x)}" cy="${R(y + len)}" rx="${w1(w * 0.9)}" ry="${w1(w * 1.3)}" fill="${hex(col, 0.9)}"/>`;
  }
  if (!hand.paper && r() < 0.6) {
    for (let i = 0; i < 1 + r() * 2; i++) {
      const x = r() * W, y = r() * H, a = r() * Math.PI, l = 20 + r() * 50;
      acc += brush(x, y, l, 0.6, mix(ground, PIG.naples, 0.3), 0.8, a, (r() - 0.5) * 0.4, ' fill="none"'); // a scratch back to the ground
    }
  }
  if (r() < 0.55) {
    const [sx, sy] = anywhere(), col = pickOf(r, [c.lightCol, ground, c.shadowCol]);
    const ang = scene.dir(sx, sy);
    for (let i = 0; i < 14; i++) acc += brush(sx + (r() - 0.5) * 30, sy + (r() - 0.5) * 24, 8 + r() * 16, 0.6 + r() * 1.2, col, 0.35, ang + (r() - 0.5) * 0.5, (r() - 0.5) * 0.2, ' fill="none"'); // a thin scumbled patch
  }
  if (r() < 0.5) {
    const [sx, sy] = anywhere(), col = mix(pickOf(r, [c.shadowCol, pickOf(r, pigs)]), PIG.umber, 0.3);
    for (let i = 0; i < 4 + r() * 10; i++) acc += `<circle cx="${R(sx + (r() - 0.5) * 40)}" cy="${R(sy + (r() - 0.5) * 40)}" r="${w1(0.5 + r() * 1.4)}" fill="${hex(col, 0.9)}"/>`;
  }

  const relief = hand.paper ? 0.12 : 0.32;
  const defs = `<filter id="${id}f" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="${R(r() * 999)}" result="t"/>
<feDisplacementMap in="SourceGraphic" in2="t" scale="${hand.paper ? 2 : 4}" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feColorMatrix in="d" type="luminanceToAlpha" result="l"/><feGaussianBlur in="l" stdDeviation=".9" result="lb"/>
<feSpecularLighting in="lb" surfaceScale="2.2" specularConstant=".5" specularExponent="18" lighting-color="#fff6e6" result="sp"><feDistantLight azimuth="${c.azimuth}" elevation="40"/></feSpecularLighting>
<feComposite in="d" in2="sp" operator="arithmetic" k2="1" k3="${relief}" result="lit"/>
<feTurbulence type="fractalNoise" baseFrequency="${hand.paper ? '.6 .6' : '.9 .7'}" numOctaves="2" seed="${R(r() * 999)}" result="g"/>
<feDiffuseLighting in="g" surfaceScale="${hand.paper ? 1 : 1.6}" diffuseConstant="1" lighting-color="#fff" result="gl"><feDistantLight azimuth="${c.azimuth}" elevation="50"/></feDiffuseLighting>
<feComposite in="lit" in2="gl" operator="arithmetic" k1=".2" k2=".86"/></filter>
<filter id="${id}i" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="1" result="b"/>
<feOffset in="b" dx="${-c.L2[0] * 1.3}" dy="${-c.L2[1] * 1.3}" result="o"/><feFlood flood-color="#1a120c" flood-opacity=".45"/><feComposite in2="o" operator="in" result="cast"/>
<feSpecularLighting in="b" surfaceScale="3" specularConstant=".65" specularExponent="16" lighting-color="#fffaf0" result="s"><feDistantLight azimuth="${c.azimuth}" elevation="42"/></feSpecularLighting>
<feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
<feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k2="1" k3=".5" result="top"/>
<feMerge><feMergeNode in="cast"/><feMergeNode in="top"/></feMerge></filter>
<filter id="${id}e" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="${R(r() * 999)}" result="wt"/><feDisplacementMap in="SourceGraphic" in2="wt" scale="14" xChannelSelector="R" yChannelSelector="B" result="wd"/><feGaussianBlur in="wd" stdDeviation=".7" result="wet"/><feComponentTransfer in="wet" result="sheet"><feFuncA type="linear" slope="1.6" intercept="-.1"/></feComponentTransfer><feMorphology in="sheet" operator="erode" radius="1.3" result="in"/><feComposite in="sheet" in2="in" operator="out" result="rim"/><feColorMatrix in="rim" type="matrix" values="0 0 0 0 .16 0 0 0 0 .11 0 0 0 0 .08 0 0 0 .45 0" result="pool"/><feMerge><feMergeNode in="sheet"/><feMergeNode in="pool"/></feMerge></filter>
<linearGradient id="${id}l" x1="${c.side < 0 ? 0 : 1}" y1="0" x2="${c.side < 0 ? 1 : 0}" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a120c" stop-opacity="${hand.paper ? 0.06 : 0.16}"/></linearGradient>
<pattern id="${id}w" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 .5h3M.5 0v3" stroke="#000" stroke-opacity=".5" stroke-width=".6"/></pattern>
<filter id="${id}j"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="${R(r() * 999)}" result="bt"/><feDisplacementMap in="SourceGraphic" in2="bt" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  return { defs, body: `<g filter="url(#${id}f)"><rect x="-12" y="-12" width="${W + 24}" height="${H + 24}" fill="${hex(ground)}"/>${paintLayer}${thick ? `<g fill="none" stroke-linecap="round" filter="url(#${id}i)">${thick}</g>` : ''}<g fill="none" stroke-linecap="round">${darks}</g>${ink}${acc}</g>${scene.brick ? `<g opacity=".13" filter="url(#${id}j)" stroke="#1a120c" fill="none">${bricks(r)}</g>` : hand.paper || scene.ground ? '' : `<rect width="${W}" height="${H}" fill="url(#${id}w)" opacity=".07"/>`}<rect width="${W}" height="${H}" fill="url(#${id}l)"/>` };
}

/** Mortar lines laid by hand: courses drift, joints wander, and some are lost under the paint. */
function bricks(r) {
  let d = '';
  for (let y = 4 + r() * 6, row = 0; y < H; y += 12 + r() * 4, row++) {
    d += `M0 ${R(y)}l${W} ${R((r() - 0.5) * 6)}`;
    for (let x = (row % 2) * 14 + r() * 6; x < W; x += 24 + r() * 10) if (r() < 0.8) d += `M${R(x)} ${R(y)}l${R((r() - 0.5) * 2)} 12`;
  }
  return `<path d="${d}" stroke-width="1.1"/>`;
}

/** The hand a work is painted in. Varies by medium so the collection reads as many sittings. */
export function handFor(art) {
  const r = mulberry32(hashString(`${art.id}hand`));
  const hand = pickOf(r, HAND_BY_CATEGORY[art.category] || HAND_BY_CATEGORY.oil);
  return hand === 'flat' && (art.style === 'Abstract' || art.style === 'Futurism') ? 'knife' : hand;
}

// What a work is made in. Oil works, street murals and sculpture studies are painted with a brush
// (the hands above); everything else is made in a medium of its own, so the collection holds prints,
// drawings, watercolours, mosaics, stained glass, collage and photographs as well as paint.
const MEDIA_BY_CATEGORY = {
  oil: ['paint', 'paint', 'acrylic', 'encaustic', 'gouache'],
  street: ['paint'],
  sculpture: ['paint', 'charcoal', 'charcoal', 'pastel', 'encaustic'],
  photography: ['photo'],
  illustration: ['linocut', 'charcoal', 'watercolor', 'pastel', 'gouache'],
  digital: ['screenprint', 'glass', 'collage', 'mosaic', 'watercolor', 'acrylic', 'pastel'],
  ai: ['watercolor', 'glass', 'photo', 'mosaic', 'pastel', 'encaustic', 'gouache'],
  nft: ['screenprint', 'mosaic', 'glass', 'linocut', 'acrylic', 'watercolor'],
  mixed: ['collage', 'collage', 'linocut', 'encaustic', 'acrylic'],
};

/** The medium a work is made in: 'paint', 'acrylic' or 'gouache' (brushed), or one of the media in art-media.js. */
// Works from A Life in Pictures keep the medium their story needs (the two flags stay painted, so both keep their colours).
const LIFE_MEDIA = {
  // The first set keeps exactly the media it was first shown in.
  colonial: 'paint', firstnight: 'paint', abuela: 'paint', dogtags: 'photo', twoflags: 'paint', boots: 'screenprint',
  sundaybeach: 'watercolor', malecon: 'paint', farewell: 'watercolor', formation: 'paint', twoshadows: 'mosaic', homecoming: 'paint',
  cacao: 'watercolor', zincroof: 'gouache', apagon: 'encaustic', colmado: 'acrylic', guagua: 'pastel', ruck: 'watercolor',
  scouts: 'paint', bluebonnets: 'pastel', twoboys: 'gouache', whitecoat: 'encaustic', graduation: 'acrylic',
};
/** Media made with a brush by paint(): oil in one of several hands, or acrylic and gouache in their own. */
const BRUSHED = new Set(['paint', 'acrylic', 'gouache']);

export function mediumFor(art) {
  if (LIFE_MEDIA[art.scene]) return LIFE_MEDIA[art.scene];
  const r = mulberry32(hashString(`${art.id}medium`));
  const list = MEDIA_BY_CATEGORY[art.category] || MEDIA_BY_CATEGORY.oil;
  const m = pickOf(r, list);
  if (BRUSHED.has(m) || m === 'encaustic' || list.length === 1) return m;
  if (art.style === 'Pop Art' && r() < 0.3) return 'screenprint';
  if (art.style === 'Cubism' && r() < 0.3) return 'collage';
  return m;
}

/** Which scene and time of day a work with a variant is dealt (for tests and checks). */
export function sceneKey(art) {
  const subjects = SUBJECTS[art.style] || SUBJECTS.Realism, v = art.variant;
  return { scene: v % subjects.length, time: (Math.floor(v / subjects.length) + hashString(String(art.style))) % TIMES.length, scenes: subjects.length };
}

/** Paint one Abremi Original as an SVG string. */
export function paintedSVG(art) {
  if (cache.has(art.id)) return cache.get(art.id);
  const r = mulberry32(hashString(`${art.id}${art.title}painted`));
  // Works are dealt their subject and time of day in turn within their movement (art.variant), so
  // neighbours never share a scene; without a variant they are chosen at random.
  const subjects = SUBJECTS[art.style] || SUBJECTS.Realism;
  const v = Number.isInteger(art.variant) ? art.variant : Math.floor(r() * 1e6);
  const life = LIFE_SCENES[art.scene];
  const tod = life ? TIMES[LIGHTS[art.light] ?? 0] : TIMES[(Math.floor(v / subjects.length) + hashString(String(art.style)) ) % TIMES.length];
  const c = makeCtx(art, r, tod);
  const medium = mediumFor(art);
  const hand = HANDS[medium === 'acrylic' || medium === 'gouache' ? medium : handFor(art)];
  c.flat = !!hand.flat;
  let scene;
  if (life) scene = life(c);
  else if (art.category === 'sculpture') scene = study(c, v);
  else scene = subjects[v % subjects.length](c);
  if (art.category === 'street') scene = mural(c, scene);
  const id = `p${String(art.id).replace(/[^a-z0-9]/gi, '')}`;
  const { defs, body } = BRUSHED.has(medium) ? paint(c, scene, hand, id) : renderMedium(medium, c, scene, id, { mix, hex, lum, PIG });
  const svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(art.title)}"><defs>${defs}</defs>${body}</svg>`;
  cache.set(art.id, svg);
  return svg;
}
