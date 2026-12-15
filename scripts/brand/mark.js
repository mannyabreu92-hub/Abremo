// The Abremi mark: a letter A painted in two sweeping brushstrokes that rise and cross at the apex,
// with warm light glowing through the seam between them. Generated, not drawn by hand, so every
// size comes from one source and the result is repeatable (seeded randomness).
//
//  - markSVG({ background })  the painted master (bristle texture, feathered edges, dry-brush lift).
//                             background: null (transparent) or a colour such as INK.
//  - smallMarkSVG({ id, background, rounded })  the simplified mark for 12–64 px (favicons, header,
//                             badges): the same two strokes and seam, without bristle detail.
//
// Palette: oxblood → antique brass (left), brass → warm ivory (right), lamplight seam. No yellow.

export const INK = '#060505';
export const BRASS = '#C6A15B';
export const IVORY = '#F5F0E6';
export const OXBLOOD = '#5A161C';

// ——— Seeded randomness and smooth 1-D noise ———
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function noise1(seed, cells = 16) {
  const r = rng(seed);
  const v = Array.from({ length: cells + 2 }, () => r() * 2 - 1);
  return (x) => {
    const f = Math.max(0, Math.min(0.9999, x)) * cells;
    const i = Math.floor(f);
    const t = f - i;
    const s = t * t * (3 - 2 * t);
    return v[i] * (1 - s) + v[i + 1] * s;
  };
}

// ——— Geometry ———
const cubic = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};
const f1 = (n) => Math.round(n * 10) / 10;
const pts = (list) => list.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');

/** A smooth closed path through points (Catmull-Rom → cubic Béziers). */
function smoothClosed(p) {
  const n = p.length;
  let d = `M${f1(p[0][0])},${f1(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f1(c1[0])},${f1(c1[1])} ${f1(c2[0])},${f1(c2[1])} ${f1(p2[0])},${f1(p2[1])}`;
  }
  return `${d}Z`;
}

// The two strokes, both painted upward (heavy where the brush lands, dry where it lifts off).
// viewBox 0 0 1000 1000.
const STROKES = {
  left: { p: [[262, 874], [318, 650], [418, 352], [548, 112]], w: 142, seed: 11 },
  right: { p: [[770, 880], [700, 650], [594, 372], [446, 106]], w: 122, seed: 29 },
};

/** Width along the stroke: the press of the landing, a swell, then a taper as the brush lifts. */
function widthAt(t, w, wob) {
  const land = t < 0.06 ? 0.78 + (t / 0.06) * 0.22 : 1;
  const lift = t > 0.6 ? 1 - Math.pow((t - 0.6) / 0.4, 1.4) * 0.62 : 1;
  const swell = 1 + 0.07 * Math.sin(t * Math.PI * 1.3);
  return w * land * lift * swell * (1 + 0.05 * wob(t));
}

function frame(s, t) {
  const [p0, p1, p2, p3] = s.p;
  const a = cubic(p0, p1, p2, p3, t);
  const b = cubic(p0, p1, p2, p3, Math.min(1, t + 0.002));
  const c = cubic(p0, p1, p2, p3, Math.max(0, t - 0.002));
  const dx = b[0] - c[0], dy = b[1] - c[1];
  const len = Math.hypot(dx, dy) || 1;
  return { pt: a, tan: [dx / len, dy / len], nor: [-dy / len, dx / len] };
}

/** The body outline of a stroke, with edges that wobble like a real brush. */
function outline(s, { steps = 90, jitter = 1, end = 0.9 } = {}) {
  const wobA = noise1(s.seed, 9), wobB = noise1(s.seed + 1, 23), wobW = noise1(s.seed + 2, 7);
  const r = rng(s.seed + 3);
  const L = [], R = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * end;
    const { pt, nor } = frame(s, t);
    const tip = t > end - 0.07 ? 1 - Math.pow((t - (end - 0.07)) / 0.07, 2) * 0.55 : 1; // no hard cut where hairs take over
    const w = (widthAt(t, s.w, wobW) / 2) * tip;
    const ea = w * (1 + jitter * (0.05 * wobA(t) + 0.025 * (r() - 0.5)));
    const eb = w * (1 + jitter * (0.05 * wobB(t) + 0.025 * (r() - 0.5)));
    L.push([pt[0] + nor[0] * ea, pt[1] + nor[1] * ea]);
    R.push([pt[0] - nor[0] * eb, pt[1] - nor[1] * eb]);
  }
  // The landing: a rounded, slightly flattened heel where the loaded brush touched down.
  const { pt: st, tan } = frame(s, 0);
  const w0 = widthAt(0, s.w, wobW) / 2;
  const heel = [];
  for (let k = 1; k < 8; k++) {
    const ang = Math.PI * (k / 8);
    const cx = Math.cos(ang), sy = Math.sin(ang);
    const nor = frame(s, 0).nor;
    heel.push([st[0] - nor[0] * w0 * cx - tan[0] * w0 * 0.34 * sy, st[1] - nor[1] * w0 * cx - tan[1] * w0 * 0.34 * sy]);
  }
  return [...L, ...R.reverse(), ...heel];
}

/** Bristle streaks: thin lines along the stroke; near the lift they break into dry-brush gaps. */
function bristles(s, { count = 64, colorAt }) {
  const r = rng(s.seed + 7);
  const wobW = noise1(s.seed + 2, 7);
  const out = [];
  for (let b = 0; b < count; b++) {
    const u = (b / (count - 1)) * 2 - 1; // −1 … 1 across the brush
    const edge = Math.abs(u);
    const end = 0.86 - edge * edge * (0.1 + r() * 0.1) - r() * 0.03; // inside the body; the dry end is painted separately
    const start = 0.01 + r() * 0.05;
    const drift = noise1(s.seed + 100 + b, 6);
    const segs = [];
    let cur = [];
    const steps = 70;
    for (let i = 0; i <= steps; i++) {
      const t = start + (end - start) * (i / steps);
      const dry = t > 0.7 ? (t - 0.7) / 0.3 : 0; // dry-brush: gaps grow as paint runs out
      const gap = dry > 0 && r() < dry * 0.22;
      const { pt, nor } = frame(s, t);
      const w = widthAt(t, s.w, wobW) / 2;
      const off = u * w * 0.96 * (t > 0.94 ? 1 - (t - 0.94) * 4 : 1) + drift(t) * 2;
      if (gap) { if (cur.length > 1) segs.push(cur); cur = []; continue; }
      cur.push([pt[0] + nor[0] * off, pt[1] + nor[1] * off]);
    }
    if (cur.length > 1) segs.push(cur);
    const tone = r();
    const light = tone > 0.62;
    const sw = 1.4 + r() * 4.2;
    const op = light ? 0.08 + r() * 0.16 : 0.1 + r() * 0.2;
    for (const seg of segs) {
      out.push(`<polyline points="${pts(seg)}" stroke="${light ? colorAt(true) : colorAt(false)}" stroke-width="${f1(sw)}" stroke-opacity="${f1(op * 100) / 100}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }
  return out.join('');
}

/** Where the brush lifts: the body breaks into separate dry streaks of the same paint. */
function dryEnd(s, paint) {
  const r = rng(s.seed + 17);
  const wobW = noise1(s.seed + 2, 7);
  const out = [];
  const N = 30;
  for (let b = 0; b < N; b++) {
    const u = (b / (N - 1)) * 2 - 1;
    const t0 = 0.82;
    const t1 = 0.92 + (1 - u * u) * 0.07 + r() * 0.05; // centre hairs carry paint furthest
    const splay = 1 + (r() - 0.5) * 0.25;
    const at = (t) => {
      const tt = Math.min(1, t);
      const { pt, nor, tan } = frame(s, tt);
      const w = widthAt(Math.min(tt, 0.9), s.w, wobW) / 2;
      const extra = t > 1 ? (t - 1) * 700 : 0;
      const off = u * w * 0.94 * (t > 0.9 ? splay : 1);
      return [pt[0] + nor[0] * off + tan[0] * extra, pt[1] + nor[1] * off + tan[1] * extra];
    };
    const line = (from, to, sw, op) => {
      const seg = [];
      for (let i = 0; i <= 10; i++) seg.push(at(from + (to - from) * (i / 10)));
      out.push(`<polyline points="${pts(seg)}" stroke="${paint}" stroke-width="${f1(sw)}" stroke-opacity="${f1(op * 100) / 100}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
    };
    const sw = 2.2 + r() * 3.2;
    const mid = t0 + (t1 - t0) * 0.6;
    line(t0, mid, sw * 1.5, 0.9);
    line(mid - 0.005, t1 - 0.015, sw, 0.75);
    line(t1 - 0.02, t1, sw * 0.5, 0.5);
  }
  return out.join('');
}

function strokeGradient(id, s, stops) {
  const [a] = s.p, d = s.p[3];
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a[0]}" y1="${a[1]}" x2="${d[0]}" y2="${d[1]}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
}

const LEFT_STOPS = [[0, '#3A0C11'], [0.2, '#5A161C'], [0.48, '#7A3422'], [0.75, '#A57A3E'], [1, BRASS]];
const RIGHT_STOPS = [[0, '#8A6A34'], [0.3, BRASS], [0.66, '#E2D3B2'], [1, IVORY]];

// The seam: a vertical slit of lamplight in the counter of the A, brightest at its middle.
const SEAM = { x: 500, top: 236, bottom: 842, mid: 560 };

/** The painted master. */
export function markSVG({ background = null, size = 1000 } = {}) {
  const L = STROKES.left, R = STROKES.right;
  const lOut = smoothClosed(outline(L));
  const rOut = smoothClosed(outline(R));
  const bg = background ? `<rect width="1000" height="1000" fill="${background}"/>` : '';
  const seamH = SEAM.bottom - SEAM.top;
  const midO = (SEAM.mid - SEAM.top) / seamH;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="${size}" height="${size}">
<defs>
  ${strokeGradient('am-l', L, LEFT_STOPS)}
  ${strokeGradient('am-r', R, RIGHT_STOPS)}
  <radialGradient id="am-halo" cx="500" cy="${SEAM.mid}" r="470" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#D9A866" stop-opacity=".34"/><stop offset=".28" stop-color="#A86C38" stop-opacity=".16"/>
    <stop offset=".6" stop-color="#5A3418" stop-opacity=".06"/><stop offset="1" stop-color="#2A160A" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="am-pool" cx="500" cy="${SEAM.mid}" r="190" gradientUnits="userSpaceOnUse" gradientTransform="translate(500 ${SEAM.mid}) scale(.55 1) translate(-500 -${SEAM.mid})">
    <stop offset="0" stop-color="#F3D9A8" stop-opacity=".5"/><stop offset=".5" stop-color="#C8904E" stop-opacity=".16"/><stop offset="1" stop-color="#C8904E" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="am-seam" gradientUnits="userSpaceOnUse" x1="0" y1="${SEAM.top}" x2="0" y2="${SEAM.bottom}">
    <stop offset="0" stop-color="#E8C98E" stop-opacity="0"/><stop offset="${f1(midO * 0.45 * 100) / 100}" stop-color="#F0D7A6" stop-opacity=".55"/>
    <stop offset="${f1(midO * 100) / 100}" stop-color="#FCEBCB"/><stop offset="${f1((midO + (1 - midO) * 0.55) * 100) / 100}" stop-color="#EBCB92" stop-opacity=".5"/>
    <stop offset="1" stop-color="#E0B97A" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="am-rim" cx="500" cy="${SEAM.mid}" r="300" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#FFE7BE" stop-opacity=".55"/><stop offset=".55" stop-color="#E2B474" stop-opacity=".12"/><stop offset="1" stop-color="#E2B474" stop-opacity="0"/>
  </radialGradient>
  <filter id="am-soft" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="am-glow" x="-200%" y="-10%" width="500%" height="120%"><feGaussianBlur stdDeviation="11"/></filter>
  <filter id="am-core" x="-200%" y="-10%" width="500%" height="120%"><feGaussianBlur stdDeviation="2.4"/></filter>
  <!-- Painted, not printed: edges feather and wobble, the surface has canvas tooth. -->
  <filter id="am-paint" x="-8%" y="-8%" width="116%" height="116%">
    <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="7" result="n1"/>
    <feDisplacementMap in="SourceGraphic" in2="n1" scale="9" xChannelSelector="R" yChannelSelector="G" result="d1"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="grain"/>
    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.38" result="tooth"/>
    <feComposite in="d1" in2="tooth" operator="in" result="toothed"/>
    <feGaussianBlur in="toothed" stdDeviation=".5" result="feather"/>
    <feMerge><feMergeNode in="feather"/><feMergeNode in="toothed"/></feMerge>
  </filter>
  <clipPath id="am-lc"><path d="${lOut}"/></clipPath>
  <clipPath id="am-rc"><path d="${rOut}"/></clipPath>
</defs>
${bg}
<circle cx="500" cy="${SEAM.mid}" r="470" fill="url(#am-halo)"/>
<ellipse cx="500" cy="${SEAM.mid}" rx="120" ry="250" fill="url(#am-pool)"/>
<g>
  <rect x="${SEAM.x - 70}" y="${SEAM.top}" width="140" height="${seamH}" fill="url(#am-seam)" opacity=".45" filter="url(#am-soft)"/>
  <rect x="${SEAM.x - 15}" y="${SEAM.top + 20}" width="30" height="${seamH - 40}" rx="15" fill="url(#am-seam)" opacity=".8" filter="url(#am-glow)"/>
  <rect x="${SEAM.x - 3.6}" y="${SEAM.top + 40}" width="7.2" height="${seamH - 100}" rx="3.6" fill="url(#am-seam)" filter="url(#am-core)"/>
</g>
<g filter="url(#am-paint)">
  <g>
    <path d="${lOut}" fill="url(#am-l)"/>
    <g>${dryEnd(L, 'url(#am-l)')}</g>
    <g clip-path="url(#am-lc)">${bristles(L, { colorAt: (light) => (light ? '#D7B27A' : '#2A0709') })}
      <path d="${lOut}" fill="url(#am-rim)" style="mix-blend-mode:screen"/></g>
  </g>
  <g>
    <path d="${rOut}" fill="url(#am-r)"/>
    <g>${dryEnd(R, 'url(#am-r)')}</g>
    <g clip-path="url(#am-rc)">${bristles(R, { colorAt: (light) => (light ? '#FFF8EC' : '#6E5228') })}
      <path d="${rOut}" fill="url(#am-rim)" style="mix-blend-mode:screen"/></g>
  </g>
</g>
</svg>`;
}

/** The simplified strokes for small sizes (no bristles, light wobble, full length so the tips still cross). */
export function smallPaths() {
  return {
    left: smoothClosed(outline(STROKES.left, { steps: 26, jitter: 0.45, end: 0.985 })),
    right: smoothClosed(outline(STROKES.right, { steps: 26, jitter: 0.45, end: 0.985 })),
  };
}
