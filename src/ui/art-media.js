// The other media an Abremi Original can be made in. paint() in art-painted.js builds a canvas stroke
// by stroke, the way an oil painter works. The renderers here take the same scene (a colour at every
// point, a flow direction and a focal point) and make it the way a printmaker, a draughtsman, a
// watercolourist, a mosaicist, a glazier, a collagist, a pastellist, an encaustic painter or a photographer would, so the collection
// holds many kinds of work instead of one kind of paint.
// Everything is deterministic: it draws only on the work's own random stream (c.r).

const W = 300;
const H = 400;
const R = Math.round;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const f1 = (v) => Math.round(v * 10) / 10;

/** The scene sampled on a grid, with luminance normalised to the picture's own range (0 darkest, 1 lightest). */
function field(scene, cs, lum) {
  const gw = Math.ceil(W / cs), gh = Math.ceil(H / cs), n = gw * gh;
  const col = new Array(n), L = new Float32Array(n), N = new Float32Array(n);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const cc = scene.col(Math.min(W - 1, i * cs + cs / 2), Math.min(H - 1, j * cs + cs / 2)), k = j * gw + i;
    col[k] = cc; L[k] = lum(cc);
  }
  const sorted = Float32Array.from(L).sort();
  const lo = sorted[Math.floor(n * 0.04)], hi = sorted[Math.floor(n * 0.96)], span = Math.max(0.08, hi - lo);
  for (let k = 0; k < n; k++) N[k] = clamp01((L[k] - lo) / span);
  const idx = (x, y) => Math.min(gh - 1, Math.max(0, Math.floor(y / cs))) * gw + Math.min(gw - 1, Math.max(0, Math.floor(x / cs)));
  return { gw, gh, cs, col, N, idx, n: (x, y) => N[idx(x, y)], c: (x, y) => col[idx(x, y)] };
}

/** The cells passing a test, as one path of horizontal runs (edges run past the canvas so filters don't eat them). */
function runs(f, test) {
  const { gw, gh, cs } = f;
  let d = '';
  for (let j = 0; j < gh; j++) {
    const y0 = j === 0 ? -10 : j * cs, y1 = j === gh - 1 ? H + 10 : (j + 1) * cs;
    let i = 0;
    while (i < gw) {
      if (!test(j * gw + i)) { i++; continue; }
      const s = i;
      while (i < gw && test(j * gw + i)) i++;
      const x0 = s === 0 ? -10 : s * cs, x1 = i === gw ? W + 10 : i * cs;
      d += `M${f1(x0)} ${f1(y0)}h${f1(x1 - x0)}v${f1(y1 - y0)}h${f1(x0 - x1)}z`;
    }
  }
  return d;
}

function meanCol(f, test, fallback = [128, 128, 128]) {
  let a = 0, b = 0, c = 0, m = 0;
  for (let k = 0; k < f.col.length; k++) if (test(k)) { a += f.col[k][0]; b += f.col[k][1]; c += f.col[k][2]; m++; }
  return m ? [a / m, b / m, c / m] : fallback;
}
const sat = (c, k) => { const g = (c[0] + c[1] + c[2]) / 3; return c.map((v) => g + (v - g) * k); };
const lift = (c, k) => c.map((v) => v + (255 - v) * k);
const darken = (c, k) => c.map((v) => v * (1 - k));
const tilt = (c, r, k) => c.map((v) => v * (1 + (r() - 0.5) * k));

/** Edges of flat shapes made organic: an optional wobble, then blurred and cut back to a crisp edge. */
const gooFilter = (fid, seed, rough = 0, blur = 2.4, freq = 0.06) => `<filter id="${fid}" x="-10%" y="-10%" width="120%" height="120%">${rough
  ? `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="${rough}" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="${blur}"/>`
  : `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}"/>`}<feComponentTransfer><feFuncA type="linear" slope="9" intercept="-4"/></feComponentTransfer></filter>`;

/** Monochrome grain to lay over a whole picture. */
const grainFilter = (fid, seed, freq = 0.8) => `<filter id="${fid}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="1 1"/></feComponentTransfer></filter>`;
const grainRect = (fid, opacity, blend = 'multiply') => `<rect width="${W}" height="${H}" filter="url(#${fid})" opacity="${opacity}" style="mix-blend-mode:${blend}"/>`;

/** A tapered mark: wide where the tool goes in, pointed where it leaves (a gouge, a chalk stroke). */
function taper(x, y, a, len, wd) {
  const ca = Math.cos(a), sa = Math.sin(a), nx = -sa * wd / 2, ny = ca * wd / 2, hl = len / 2;
  const x0 = x - ca * hl, y0 = y - sa * hl;
  return `M${f1(x0 + nx)} ${f1(y0 + ny)}L${f1(x + ca * hl)} ${f1(y + sa * hl)}L${f1(x0 - nx)} ${f1(y0 - ny)}Z`;
}

// ——— Screenprint ———
// Three inks pulled one after another through the screen, each a little out of register, a
// halftone tint in the light band, on a sheet of off-white paper.
function screenprint(c, scene, id, T) {
  const { r } = c, f = field(scene, 4, T.lum), seed = R(r() * 999);
  const paper = T.mix(T.PIG.white, T.PIG.naples, 0.06 + r() * 0.1);
  const t = [0.8, 0.55, 0.3].map((v) => v + (r() - 0.5) * 0.06);
  const band = (lo, hi) => meanCol(f, (k) => f.N[k] >= lo && f.N[k] < hi);
  const top = band(t[0], 1.01), sheet = T.lum(top) < 0.78 ? lift(sat(top, 1.5), 0.12) : null;
  const c1 = lift(sat(band(t[1], t[0]), 1.7), 0.08), c2 = sat(band(t[2], t[1]), 1.8), c3 = darken(sat(band(0, t[2]), 1.4), 0.5);
  const off = () => `${f1((r() - 0.5) * 3.4)} ${f1((r() - 0.5) * 3.4)}`;
  const dot = 1 + r() * 0.5, pitch = 4.2 + r() * 1.2;
  const defs = `${gooFilter(`${id}g`, seed, 1.4)}${grainFilter(`${id}n`, seed)}`
    + `<pattern id="${id}h" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse" patternTransform="rotate(${R(15 + r() * 60)})"><circle cx="${pitch / 2}" cy="${pitch / 2}" r="${f1(dot)}" fill="${T.hex(c2)}"/></pattern>`
    + `<mask id="${id}m"><g filter="url(#${id}g)"><path d="${runs(f, (k) => f.N[k] >= t[1] && f.N[k] < t[1] + 0.14)}" fill="#fff"/></g></mask>`;
  const body = `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${T.hex(paper)}"/>`
    + (sheet ? `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="${T.hex(sheet)}" filter="url(#${id}g)"/>` : '')
    + `<g filter="url(#${id}g)"${sheet ? ' style="mix-blend-mode:multiply"' : ''}><path d="${runs(f, (k) => f.N[k] < t[0])}" fill="${T.hex(c1)}"/></g>`
    + `<g transform="translate(${off()})" style="mix-blend-mode:multiply"><g filter="url(#${id}g)"><path d="${runs(f, (k) => f.N[k] < t[1])}" fill="${T.hex(c2)}"/></g><rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="url(#${id}h)" mask="url(#${id}m)"/></g>`
    + `<g transform="translate(${off()})" style="mix-blend-mode:multiply" filter="url(#${id}g)"><path d="${runs(f, (k) => f.N[k] < t[2])}" fill="${T.hex(c3)}"/></g>`
    + grainRect(`${id}n`, 0.1);
  return { defs, body };
}

// ——— Linocut ———
// One block of dark ink, cut away with a gouge: the cuts follow the forms and thicken toward the
// light. Some prints sit over a flat colour block printed first, slightly out of register.
function linocut(c, scene, id, T) {
  const { r } = c, f = field(scene, 4, T.lum), seed = R(r() * 999);
  const paper = T.mix(T.PIG.white, T.PIG.naples, 0.12 + r() * 0.15);
  const ink = darken(sat(meanCol(f, (k) => f.N[k] < 0.25, [40, 36, 34]), 0.5), 0.72);
  const thr = 0.42 + (r() - 0.5) * 0.08;
  let cuts = '', ticks = '';
  for (let y = 1; y < H; y += 3.3) for (let x = 1; x < W; x += 3.3) {
    const px = x + (r() - 0.5) * 3, py = y + (r() - 0.5) * 3, n = f.n(px, py);
    const a = scene.dir(px, py) + (r() - 0.5) * 0.25;
    if (n < thr && n > 0.12) {
      const p = (n - 0.12) / (thr - 0.12);
      if (r() < p * 0.8) cuts += taper(px, py, a, 4 + r() * 8, 0.6 + p * 1.5);
    } else if (n >= thr && n < thr + 0.2 && r() < ((thr + 0.2 - n) / 0.2) * 0.4) {
      ticks += taper(px, py, a, 3 + r() * 6, 0.5 + r() * 0.7);
    }
  }
  const block = r() < 0.65;
  const bc = sat(meanCol(f, (k) => f.N[k] >= 0.4 && f.N[k] < 0.85), 1.6);
  const full = T.lum(meanCol(f, (k) => f.N[k] >= 0.85)) < 0.72;
  const defs = `${gooFilter(`${id}g`, seed, 2.2, 1.5)}${grainFilter(`${id}n`, seed, 0.9)}`
    + `<filter id="${id}i" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="${seed}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.5"/><feComponentTransfer result="ink"><feFuncA type="linear" slope="9" intercept="-4"/></feComponentTransfer>`
    + `<feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="1" seed="${seed + 3}" result="s"/><feColorMatrix in="s" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 14 0 0 0 -9.4" result="holes"/><feComposite in="ink" in2="holes" operator="out"/></filter>`;
  const body = `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${T.hex(paper)}"/>`
    + (block ? `<g transform="translate(${f1((r() - 0.5) * 4)} ${f1((r() - 0.5) * 4)})" filter="url(#${id}g)" opacity=".9"><path d="${full ? `M-10 -10h${W + 20}v${H + 20}h-${W + 20}z` : runs(f, (k) => f.N[k] < 0.82)}" fill="${T.hex(bc)}"/></g>` : '')
    + `<g style="mix-blend-mode:multiply"><g filter="url(#${id}i)"><path d="${runs(f, (k) => f.N[k] < thr)}" fill="${T.hex(ink)}"/></g>`
    + `<path d="${cuts}" fill="${T.hex(block ? bc : paper)}"/><path d="${ticks}" fill="${T.hex(ink)}"/></g>`
    + grainRect(`${id}n`, 0.08);
  return { defs, body };
}

// ——— Charcoal ———
// A drawing on toned paper: a smudged lay-in, hatching that thickens and crosses in the darks,
// contours found along the edges, and a few touches of white chalk in the lights.
function charcoal(c, scene, id, T) {
  const { r } = c, f = field(scene, 4, T.lum), seed = R(r() * 999);
  const sanguine = r() < 0.3;
  const paper = sanguine ? T.mix(T.PIG.white, T.PIG.naples, 0.3) : T.mix(T.mix(T.PIG.white, T.PIG.rawUmber, 0.12 + r() * 0.14), T.PIG.payne, r() * 0.15);
  const stick = sanguine ? [118, 48, 34] : [30, 28, 28];
  const smudge = [[0.14, 0.5], [0.32, 0.34], [0.52, 0.2], [0.72, 0.09]].map(([t, a]) => `<path d="${runs(f, (k) => f.N[k] < t)}" fill="${T.hex(stick)}" opacity="${a}"/>`).join('');
  const base = -0.95 + (r() - 0.5) * 0.5;
  const lines = ['', '', ''];
  for (let y = 0; y < H; y += 5) for (let x = 0; x < W; x += 5) {
    if (lines[0].length + lines[1].length + lines[2].length > 48000) break; // a very dark sheet: enough hatching
    const px = x + (r() - 0.5) * 5, py = y + (r() - 0.5) * 5, d = 1 - f.n(px, py);
    if (d < 0.42 || r() > (d - 0.42) * 1.5) continue;
    const a = base + (r() - 0.5) * 0.12, len = 8 + r() * 9, w = d > 0.82 ? 2 : d > 0.62 ? 1 : 0;
    lines[w] += `M${f1(px)} ${f1(py)}l${f1(Math.cos(a) * len)} ${f1(Math.sin(a) * len)}`;
    if (d > 0.72 && r() < 0.6) { const b = a + 1.25; lines[w] += `M${f1(px)} ${f1(py)}l${f1(Math.cos(b) * len * 0.8)} ${f1(Math.sin(b) * len * 0.8)}`; }
  }
  // Contours: short strokes laid along edges, where the tone changes quickly.
  let edge = '';
  for (let y = 2; y < H - 2; y += 3.6) for (let x = 2; x < W - 2; x += 3.6) {
    const gx = f.n(x + 3, y) - f.n(x - 3, y), gy = f.n(x, y + 3) - f.n(x, y - 3), g = Math.hypot(gx, gy);
    if (g < 0.26 || r() > 0.55) continue;
    const a = Math.atan2(gx, -gy) + (r() - 0.5) * 0.2, len = 4 + r() * 6;
    edge += `M${f1(x - Math.cos(a) * len / 2)} ${f1(y - Math.sin(a) * len / 2)}l${f1(Math.cos(a) * len)} ${f1(Math.sin(a) * len)}`;
  }
  let chalk = '';
  for (let i = 0; i < 900; i++) {
    const px = r() * W, py = r() * H;
    if (f.n(px, py) > 0.88 && r() < 0.5) chalk += taper(px, py, base + 0.4 + (r() - 0.5) * 0.3, 5 + r() * 8, 1 + r() * 1.4);
  }
  const defs = `<filter id="${id}s" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3.4"/></filter>`
    + `<filter id="${id}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="${seed}" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 4 0 0 0 -1.4" result="tooth"/><feComposite in="SourceGraphic" in2="tooth" operator="in"/></filter>`
    + grainFilter(`${id}n`, seed, 0.6);
  const col = T.hex(stick);
  const body = `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${T.hex(paper)}"/>`
    + `<g filter="url(#${id}s)">${smudge}</g>`
    + `<g fill="none" stroke="${col}" stroke-linecap="round" filter="url(#${id}t)"><path d="${lines[0]}" stroke-width=".5" opacity=".45"/><path d="${lines[1]}" stroke-width=".7" opacity=".55"/><path d="${lines[2]}" stroke-width=".95" opacity=".65"/><path d="${edge}" stroke-width="1.4" opacity=".85"/></g>`
    + (sanguine ? '' : `<path d="${chalk}" fill="#f6f2ea" opacity=".75" filter="url(#${id}t)"/>`)
    + grainRect(`${id}n`, 0.12);
  return { defs, body };
}

// ——— Watercolour ———
// Light washes first, leaving the white of the paper for the lights, then smaller and darker ones on
// top. Each wash dries with a darker rim where the pigment ran to its edge.
function watercolor(c, scene, id, T) {
  const { r } = c, f = field(scene, 4, T.lum), g = field(scene, 12, T.lum), seed = R(r() * 999);
  const paper = T.mix(T.PIG.white, [255, 255, 255], 0.5);
  let sheet = '';
  for (let j = 0; j < g.gh; j++) for (let i = 0; i < g.gw; i++) sheet += `<rect x="${i * 12 - 6}" y="${j * 12 - 6}" width="24" height="24" fill="${T.hex(sat(g.col[j * g.gw + i], 1.35))}"/>`;
  const washes = [{ t: 0.88, op: 0.5 }, { t: 0.56, op: 0.45 }, { t: 0.28, op: 0.5 }];
  let defs = `<filter id="${id}w" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${seed}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.6"/><feComponentTransfer><feFuncA type="linear" slope="3" intercept="-1"/></feComponentTransfer></filter>`
    + `<filter id="${id}b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7"/></filter>`
    + `<filter id="${id}e" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="erode" radius="1.6" result="er"/><feComposite in="SourceAlpha" in2="er" operator="out" result="ring"/><feGaussianBlur in="ring" stdDeviation=".7" result="rb"/><feFlood flood-color="#2a1c14" flood-opacity=".3"/><feComposite in2="rb" operator="in" result="dk"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dk"/></feMerge></filter>`
    + grainFilter(`${id}n`, seed, 0.5) + `<g id="${id}k" filter="url(#${id}b)">${sheet}</g>`;
  let body = `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${T.hex(paper)}"/>`;
  washes.forEach((w, i) => {
    const t = w.t + (r() - 0.5) * 0.06;
    defs += `<mask id="${id}m${i}"><g filter="url(#${id}w)"><path d="${runs(f, (k) => f.N[k] < t)}" fill="#fff"/></g></mask>`;
    body += `<g style="mix-blend-mode:multiply" opacity="${w.op}" filter="url(#${id}e)"><use href="#${id}k" mask="url(#${id}m${i})"/></g>`;
  });
  // A light pencil underdrawing that still shows, and a few splashes.
  let pencil = '';
  for (let y = 2; y < H - 2; y += 3) for (let x = 2; x < W - 2; x += 3) {
    const gx = f.n(x + 3, y) - f.n(x - 3, y), gy = f.n(x, y + 3) - f.n(x, y - 3);
    if (Math.hypot(gx, gy) < 0.32 || r() > 0.3) continue;
    const a = Math.atan2(gx, -gy), len = 4 + r() * 5;
    pencil += `M${f1(x - Math.cos(a) * len / 2)} ${f1(y - Math.sin(a) * len / 2)}l${f1(Math.cos(a) * len)} ${f1(Math.sin(a) * len)}`;
  }
  let splash = '';
  const [fx, fy] = scene.focal;
  for (let i = 0; i < 14 + r() * 16; i++) {
    const a = r() * Math.PI * 2, d = 20 + r() * 120, x = fx + Math.cos(a) * d, y = fy + Math.sin(a) * d;
    splash += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.6 + r() * r() * 3)}" fill="${T.hex(sat(f.c(x, y), 1.3))}" opacity="${f1(0.35 + r() * 0.4)}"/>`;
  }
  body += `<path d="${pencil}" fill="none" stroke="#6f675d" stroke-width=".45" opacity=".35"/><g style="mix-blend-mode:multiply">${splash}</g>${grainRect(`${id}n`, 0.1)}`;
  return { defs, body };
}

// ——— Mosaic ———
// Cut stone and glass tesserae in a limited set of colours, set by hand in grout: larger in the
// background, smaller where the eye should land.
function mosaic(c, scene, id, T) {
  const { r } = c, seed = R(r() * 999);
  const grout = r() < 0.5 ? [176, 168, 154] : [52, 48, 44];
  const [fx, fy] = scene.focal, fr = 62 + r() * 20;
  const groups = new Map();
  const quant = (v) => Math.min(255, Math.round(v / 30) * 30 + 6);
  const tile = (x, y, s) => {
    const base = scene.col(Math.min(W - 1, Math.max(0, x)), Math.min(H - 1, Math.max(0, y)));
    const col = sat(base, 1.25).map(quant);
    const key = T.hex(tilt(col, r, 0.06));
    const a = (r() - 0.5) * 0.3, ca = Math.cos(a), sa = Math.sin(a), h = s / 2;
    const jt = h * 0.32, pts = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([px, py]) => { const qx = px + (r() - 0.5) * jt, qy = py + (r() - 0.5) * jt; return [x + qx * ca - qy * sa, y + qx * sa + qy * ca]; });
    groups.set(key, (groups.get(key) || '') + `M${pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`);
  };
  const big = 11.5, small = 7;
  for (let j = -0.5; j * big < H + big; j++) for (let i = -0.5; i * big < W + big; i++) {
    const x = i * big + (r() - 0.5) * 2.2, y = j * big + (r() - 0.5) * 2.2;
    if (Math.hypot(x - fx, y - fy) < fr) continue;
    tile(x, y, big - 2.2);
  }
  for (let j = Math.floor((fy - fr) / small); j * small < fy + fr; j++) for (let i = Math.floor((fx - fr) / small); i * small < fx + fr; i++) {
    const x = i * small + (r() - 0.5) * 0.8, y = j * small + (r() - 0.5) * 0.8;
    if (Math.hypot(x - fx, y - fy) >= fr) continue;
    tile(x, y, small - 1.5);
  }
  let tiles = '';
  for (const [k, d] of groups) tiles += `<path d="${d}" fill="${k}"/>`;
  const defs = `<filter id="${id}l" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/><feDiffuseLighting in="b" surfaceScale="2.4" diffuseConstant="1" lighting-color="#fff" result="li"><feDistantLight azimuth="${c.azimuth}" elevation="48"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="li" operator="arithmetic" k1="1.05" k2="0" k3="0" k4="0" result="lit"/><feComposite in="lit" in2="SourceAlpha" operator="in"/></filter>`
    + grainFilter(`${id}n`, seed, 0.9);
  const body = `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${T.hex(grout)}"/><g filter="url(#${id}l)">${tiles}</g>${grainRect(`${id}n`, 0.1, 'soft-light')}`;
  return { defs, body };
}

// ——— Stained glass ———
// The picture cut into panes of coloured glass, held in lead, with light coming through: panes are
// smaller where the edges and the focal point are.
function glass(c, scene, id, T) {
  const { r } = c, f = field(scene, 5, T.lum), seed = R(r() * 999);
  const [fx, fy] = scene.focal;
  const seeds = [];
  const step = 36;
  for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) seeds.push([x + (r() - 0.5) * step * 0.8, y + (r() - 0.5) * step * 0.8]);
  for (let i = 0; i < 1400 && seeds.length < 200; i++) {
    const x = r() * W, y = r() * H;
    const e = Math.hypot(f.n(x + 4, y) - f.n(x - 4, y), f.n(x, y + 4) - f.n(x, y - 4));
    const near = clamp01(1 - Math.hypot(x - fx, y - fy) / 110);
    if (r() < e * 1.6 + near * 0.12) seeds.push([x, y]);
  }
  const panes = [];
  for (let i = 0; i < seeds.length; i++) {
    const [sx, sy] = seeds[i];
    let poly = [[-6, -6], [W + 6, -6], [W + 6, H + 6], [-6, H + 6]];
    for (let j = 0; j < seeds.length && poly.length; j++) {
      if (i === j) continue;
      const [tx, ty] = seeds[j];
      if (Math.abs(tx - sx) > 120 || Math.abs(ty - sy) > 120) continue;
      // keep the half-plane closer to seed i
      const mx = (sx + tx) / 2, my = (sy + ty) / 2, nx = tx - sx, ny = ty - sy;
      const side = (p) => (p[0] - mx) * nx + (p[1] - my) * ny;
      const out = [];
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k], b = poly[(k + 1) % poly.length], da = side(a), db = side(b);
        if (da <= 0) out.push(a);
        if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
      poly = out;
    }
    if (poly.length < 3) continue;
    let acc = [0, 0, 0];
    for (const [ox, oy] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) { const cc = f.c(sx + ox, sy + oy); acc = acc.map((v, q) => v + cc[q] / 5); }
    const col = tilt(lift(sat(acc, 1.75), 0.06), r, 0.18);
    panes.push(`<path d="M${poly.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z" fill="${T.hex(col)}"/>`);
  }
  const lead = panes.join('').replace(/fill="[^"]*"/g, '');
  const gx = c.side < 0 ? 0.25 : 0.75;
  const defs = `<linearGradient id="${id}r" x1="${gx}" y1="0" x2="${1 - gx}" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>`
    + `<filter id="${id}x" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".02 .12" numOctaves="3" seed="${seed}"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="1 1"/></feComponentTransfer></filter>`;
  const body = `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="#1a1715"/>${panes.join('')}`
    + `<rect width="${W}" height="${H}" filter="url(#${id}x)" opacity=".28" style="mix-blend-mode:overlay"/>`
    + `<rect width="${W}" height="${H}" fill="url(#${id}r)" style="mix-blend-mode:soft-light"/>`
    + `<g fill="none" stroke="#1d1a17" stroke-width="2.6" stroke-linejoin="round">${lead}</g>`
    + `<g fill="none" stroke="#6b645a" stroke-width=".6" stroke-linejoin="round" opacity=".5" transform="translate(-.5 -.5)">${lead}</g>`;
  return { defs, body };
}

// ——— Collage ———
// Cut and torn paper: a few coloured sheets laid one over another from light to dark, each with
// the white core of the paper showing at its torn edge and a small shadow under it; one sheet is
// printed matter.
function collage(c, scene, id, T) {
  const { r } = c, f = field(scene, 5, T.lum), seed = R(r() * 999);
  // Paper is cut in shapes, not grains: smooth the tones first so no crumbs are left.
  for (let pass = 0; pass < 3; pass++) {
    const M = Float32Array.from(f.N);
    for (let j = 0; j < f.gh; j++) for (let i = 0; i < f.gw; i++) {
      let s = 0, m = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < f.gw && jj < f.gh) { s += M[jj * f.gw + ii]; m++; }
      }
      f.N[j * f.gw + i] = s / m;
    }
  }
  const t = [1.01, 0.78, 0.55, 0.32];
  const target = [0.82, 0.62, 0.42, 0.22];
  const printed = 1 + Math.floor(r() * 2);
  /** A sheet's colour: the band's own hue, at a lightness of its own so sheets read apart. */
  const sheetCol = (lo, hi, l) => {
    const m = sat(meanCol(f, (k) => f.N[k] >= lo && f.N[k] < hi), 1.5), now = Math.max(0.05, T.lum(m));
    return tilt(m.map((v) => v * (l / now)), r, 0.06);
  };
  let body = '', defs = `<filter id="${id}p" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="${seed}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="6" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="2.2"/><feComponentTransfer result="cut"><feFuncA type="linear" slope="9" intercept="-4"/></feComponentTransfer>`
    + `<feMorphology in="cut" operator="dilate" radius="1" result="dil"/><feFlood flood-color="#f7f3ea"/><feComposite in2="dil" operator="in" result="core"/>`
    + `<feDropShadow in="core" dx=".8" dy="1.4" stdDeviation="1.3" flood-color="#000" flood-opacity=".3" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="cut"/></feMerge></filter>`
    + `<pattern id="${id}q" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(${R(r() * 180)})"><rect width="3.2" height="1.1" fill="#000" opacity=".22"/></pattern>`
    + grainFilter(`${id}n`, seed, 0.7);
  for (let i = 0; i < t.length; i++) {
    const lo = i + 1 < t.length ? t[i + 1] : 0;
    const col = sheetCol(lo, t[i], target[i]);
    if (i === 0) { body += `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${T.hex(col)}"/>`; continue; }
    const d = runs(f, (k) => f.N[k] < t[i]);
    if (!d) continue;
    body += `<g transform="translate(${f1((r() - 0.5) * 3)} ${f1((r() - 0.5) * 3)})" filter="url(#${id}p)"><path d="${d}" fill="${T.hex(col)}"/>${i === printed ? `<path d="${d}" fill="url(#${id}q)"/>` : ''}</g>`;
  }
  body += grainRect(`${id}n`, 0.12);
  return { defs, body };
}

// ——— Photograph ———
// A soft photographic image: continuous tone, shallow depth of field around the subject, a colour
// grade, film grain and a falling-off vignette. The pixels are sampled from the scene into a small
// bitmap that the browser enlarges smoothly.
function bmp(f) {
  const { gw, gh, col } = f, row = Math.ceil((gw * 3) / 4) * 4, size = 54 + row * gh;
  const b = new Uint8Array(size), dv = new DataView(b.buffer);
  b[0] = 66; b[1] = 77; dv.setUint32(2, size, true); dv.setUint32(10, 54, true); dv.setUint32(14, 40, true);
  dv.setInt32(18, gw, true); dv.setInt32(22, -gh, true); dv.setUint16(26, 1, true); dv.setUint16(28, 24, true); dv.setUint32(34, row * gh, true);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const cc = col[j * gw + i], o = 54 + j * row + i * 3;
    b[o] = Math.max(0, Math.min(255, R(cc[2]))); b[o + 1] = Math.max(0, Math.min(255, R(cc[1]))); b[o + 2] = Math.max(0, Math.min(255, R(cc[0])));
  }
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return `data:image/bmp;base64,${btoa(s)}`;
}
function photo(c, scene, id, T) {
  const { r } = c, seed = R(r() * 999);
  const f = field(scene, 4, T.lum);
  const [fx, fy] = scene.focal;
  const warm = r() < 0.5;
  const grade = warm ? '1.08 .04 0 0 .01  .02 1.02 0 0 0  0 .02 .9 0 0  0 0 0 1 0' : '.94 0 .02 0 0  0 1.0 .04 0 0  0 .04 1.1 0 .01  0 0 0 1 0';
  const defs = `<image id="${id}a" href="${bmp(f)}" x="-4" y="-4" width="${W + 8}" height="${H + 8}" preserveAspectRatio="none"/>`
    + `<filter id="${id}d" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3.2"/></filter>`
    + `<filter id="${id}c" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="1.1"/><feColorMatrix values="${grade}"/><feComponentTransfer><feFuncR type="table" tableValues="0.04 0.3 0.62 0.9 1"/><feFuncG type="table" tableValues="0.04 0.3 0.62 0.9 1"/><feFuncB type="table" tableValues="0.06 0.32 0.62 0.88 0.98"/></feComponentTransfer></filter>`
    + `<radialGradient id="${id}f" cx="${f1(fx / W)}" cy="${f1(fy / H)}" r=".38"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
    + `<mask id="${id}m"><rect width="${W}" height="${H}" fill="url(#${id}f)"/></mask>`
    + `<radialGradient id="${id}v" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>`
    + grainFilter(`${id}n`, seed, 0.95);
  const body = `<g filter="url(#${id}c)"><use href="#${id}a" filter="url(#${id}d)"/><use href="#${id}a" mask="url(#${id}m)"/></g>`
    + `<rect width="${W}" height="${H}" fill="url(#${id}v)"/>${grainRect(`${id}n`, 0.14, 'overlay')}`;
  return { defs, body };
}

// ——— Soft pastel ———
// Chalk on a sheet of toned paper. Broad strokes laid with the side of the stick, smudged together
// with a finger underneath, then sharper strokes with the tip where the eye should land. The paper's
// tooth catches the chalk, so its colour shows through everywhere.
function pastel(c, scene, id, T) {
  const { r } = c, f = field(scene, 4, T.lum), g = field(scene, 16, T.lum), seed = R(r() * 999);
  const papers = [[82, 78, 92], [150, 132, 108], [60, 68, 78], [178, 162, 136], [96, 64, 56]];
  const paper = papers[Math.floor(r() * papers.length)];
  const [fx, fy] = scene.focal;
  const chalky = (col) => lift(sat(col, 1.15), 0.06);
  const q = (v) => Math.min(255, Math.max(0, Math.round(v / 20) * 20));
  const groups = new Map();
  const put = (col, d) => { const k = T.hex(chalky(col).map(q)); groups.set(k, (groups.get(k) || '') + d); };
  // The smudged underlayer.
  let smudge = '';
  for (let j = 0; j < g.gh; j++) for (let i = 0; i < g.gw; i++) smudge += `<rect x="${i * 16 - 5}" y="${j * 16 - 5}" width="26" height="26" fill="${T.hex(chalky(g.col[j * g.gw + i]))}"/>`;
  // A chalk mark in whole pixels, to keep the sheet light.
  const mark = (x, y, a, len, wd) => {
    // A short, blunt-ended bar, a little narrower where the stick lifts off.
    const ca = Math.cos(a), sa = Math.sin(a), nx = -sa * wd / 2, ny = ca * wd / 2, hl = len / 2;
    const x0 = x - ca * hl, y0 = y - sa * hl, x1 = x + ca * hl, y1 = y + sa * hl;
    return `M${R(x0 + nx)} ${R(y0 + ny)}L${R(x1 + nx * 0.6)} ${R(y1 + ny * 0.6)}L${R(x1 - nx * 0.6)} ${R(y1 - ny * 0.6)}L${R(x0 - nx)} ${R(y0 - ny)}Z`;
  };
  const angleAt = (x, y) => {
    const gx = f.n(x + 4, y) - f.n(x - 4, y), gy = f.n(x, y + 4) - f.n(x, y - 4);
    return Math.hypot(gx, gy) > 0.12 ? Math.atan2(gx, -gy) : scene.dir(x, y);
  };
  // Side strokes: wide and short, over the whole sheet.
  for (let y = 0; y < H + 8; y += 10) for (let x = 0; x < W + 8; x += 10) {
    const px = x + (r() - 0.5) * 10, py = y + (r() - 0.5) * 10;
    put(f.c(px, py), mark(px, py, angleAt(px, py) + (r() - 0.5) * 0.4, 16 + r() * 10, 6 + r() * 4));
  }
  // Tip strokes: thin and many near the focal point, a few elsewhere.
  for (let i = 0; i < 1200; i++) {
    const near = r() < 0.6, a0 = r() * Math.PI * 2, d0 = Math.abs((r() + r() - 1)) * 120;
    const px = near ? fx + Math.cos(a0) * d0 : r() * W, py = near ? fy + Math.sin(a0) * d0 * 1.2 : r() * H;
    if (!near && r() < 0.5) continue;
    put(f.c(px, py), mark(px, py, angleAt(px, py) + (r() - 0.5) * 0.25, 6 + r() * 7, 1.3 + r() * 1.5));
  }
  // The last touches: the lightest lights, pressed hard.
  for (let i = 0; i < 260; i++) {
    const px = r() * W, py = r() * H;
    if (f.n(px, py) < 0.85) continue;
    put(lift(f.c(px, py), 0.35), mark(px, py, angleAt(px, py), 5 + r() * 6, 1.6 + r()));
  }
  let strokes = '';
  for (const [k, d] of groups) strokes += `<path d="${d}" fill="${k}"/>`;
  const defs = `<filter id="${id}s" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="5"/></filter>`
    + `<filter id="${id}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="${seed}" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.2 0 0 0 -.25" result="tooth"/><feComposite in="SourceGraphic" in2="tooth" operator="in"/></filter>`
    + grainFilter(`${id}n`, seed, 0.7);
  const body = `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${T.hex(paper)}"/>`
    + `<g filter="url(#${id}s)" opacity=".9">${smudge}</g>`
    + `<g data-medium="pastel" filter="url(#${id}t)">${strokes}</g>`
    + grainRect(`${id}n`, 0.1, 'soft-light');
  return { defs, body };
}

// ——— Encaustic ———
// Pigment in hot beeswax, brushed on in layers and fused with heat: colour pools into soft-edged
// shapes, the surface is glossy and uneven, the wax warms everything a little toward amber, and
// lines are scratched back into it.
function encaustic(c, scene, id, T) {
  const { r } = c, f = field(scene, 5, T.lum), seed = R(r() * 999);
  const lv = (n) => Array.from({ length: n }, (_, i) => f1(0.04 + (0.94 * i) / (n - 1))).join(' ');
  const defs = `<image id="${id}a" href="${bmp(f)}" x="-6" y="-6" width="${W + 12}" height="${H + 12}" preserveAspectRatio="none"/>`
    + `<filter id="${id}w" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="2.4" result="b"/>`
    + `<feComponentTransfer in="b" result="p"><feFuncR type="discrete" tableValues="${lv(7)}"/><feFuncG type="discrete" tableValues="${lv(7)}"/><feFuncB type="discrete" tableValues="${lv(6)}"/></feComponentTransfer>`
    + `<feTurbulence type="fractalNoise" baseFrequency=".024" numOctaves="3" seed="${seed}" result="t"/><feDisplacementMap in="p" in2="t" scale="12" xChannelSelector="R" yChannelSelector="G" result="d"/>`
    + `<feGaussianBlur in="d" stdDeviation=".8" result="soft"/>`
    + `<feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="2" seed="${seed + 7}" result="h"/>`
    + `<feSpecularLighting in="h" surfaceScale="3" specularConstant=".6" specularExponent="30" lighting-color="#fff3d8" result="sp"><feDistantLight azimuth="${c.azimuth}" elevation="48"/></feSpecularLighting>`
    + `<feComposite in="soft" in2="sp" operator="arithmetic" k2="1" k3=".22"/></filter>`
    + grainFilter(`${id}n`, seed, 0.65);
  // Wax brushed over the top in translucent strokes, then lines scratched back through it.
  const [fx, fy] = scene.focal;
  let glaze = '';
  for (let i = 0; i < 220; i++) {
    const px = r() * W, py = r() * H, a = scene.dir(px, py) + (r() - 0.5) * 0.6, len = 14 + r() * 20;
    glaze += `<path d="M${f1(px - Math.cos(a) * len / 2)} ${f1(py - Math.sin(a) * len / 2)}l${f1(Math.cos(a) * len)} ${f1(Math.sin(a) * len)}" stroke="${T.hex(lift(sat(f.c(px, py), 1.2), 0.12))}" stroke-width="${f1(5 + r() * 6)}" stroke-linecap="round"/>`;
  }
  let scratch = '';
  for (let y = 4; y < H - 4; y += 4) for (let x = 4; x < W - 4; x += 4) {
    const gx = f.n(x + 4, y) - f.n(x - 4, y), gy = f.n(x, y + 4) - f.n(x, y - 4);
    if (Math.hypot(gx, gy) < 0.35 || r() > 0.25 || Math.hypot(x - fx, y - fy) > 150) continue;
    const a = Math.atan2(gx, -gy), len = 5 + r() * 8;
    scratch += `M${f1(x - Math.cos(a) * len / 2)} ${f1(y - Math.sin(a) * len / 2)}l${f1(Math.cos(a) * len)} ${f1(Math.sin(a) * len)}`;
  }
  const body = `<g filter="url(#${id}w)"><use href="#${id}a"/></g>`
    + `<g data-medium="encaustic" opacity=".22" style="mix-blend-mode:multiply">${glaze}</g>`
    + `<path d="${scratch}" fill="none" stroke="#2a1d12" stroke-width=".7" opacity=".55"/><path d="${scratch}" fill="none" stroke="#fff6e2" stroke-width=".5" opacity=".35" transform="translate(.7 .7)"/>`
    + `<rect width="${W}" height="${H}" fill="#e9c98f" opacity=".14" style="mix-blend-mode:multiply"/>`
    + grainRect(`${id}n`, 0.08, 'soft-light');
  return { defs, body };
}

export const MEDIA = { screenprint, linocut, charcoal, watercolor, mosaic, glass, collage, photo, pastel, encaustic };

/** Make a scene in one of the media above. T carries the painter's colour helpers (mix, hex, lum, PIG). */
export function renderMedium(kind, c, scene, id, T) {
  return MEDIA[kind](c, scene, id, T);
}
