// The Abremi Originals renderer: luminous, painterly generative works, one feeling per movement.
// Each movement is composed for a mood (see MOODS in core/originals.js): Impressionism paints reverie
// in dawn light on water, Expressionism longing under a burning sky, Abstract awe in glowing colour
// fields, Minimalism stillness on a single horizon of light, and so on. Every work is deterministic:
// it renders the same from its id and title, everywhere, with no network and no stored image.

import { mulberry32, hashString } from '../core/random.js';

const W = 300;
const H = 400;
const cache = new Map();

const f = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pickOf = (r, list) => list[Math.floor(r() * list.length)];

// Five-colour moods: [deepest shadow, shadow, mid, light, brightest light].
const MOOD_PALETTES = {
  Impressionism: [['#1d2b4f', '#4a6fa5', '#f4c78a', '#f7e3b5', '#fff6e0'], ['#2a2550', '#7b6fb0', '#f0a6a0', '#f9d9b8', '#fffaf0'], ['#1f3b2c', '#4f7a52', '#e8c547', '#f5e6a8', '#fffbe8']],
  Expressionism: [['#160a10', '#5c1424', '#c2362f', '#f08a3c', '#ffd27a'], ['#0a0f1f', '#1f3a66', '#c23b4a', '#f2a65a', '#ffe9b0'], ['#0c1410', '#24493a', '#d0643a', '#f2b24a', '#fff0c2']],
  Abstract: [['#120b0b', '#5b1a1a', '#b23a2a', '#e8833a', '#ffd9a0'], ['#05060f', '#1b1f4a', '#3d5fd1', '#8fd3ff', '#fff4e0'], ['#0d0a14', '#3b1f4f', '#9b3b6e', '#f39a6b', '#ffe8c8']],
  Minimalism: [['#1a1d2b', '#3b4160', '#8a8fb0', '#e8d9c4', '#fff6e5'], ['#141414', '#3a3632', '#8c8378', '#e6dccb', '#fffaf0'], ['#0e1820', '#27414f', '#6f93a3', '#d9e6e8', '#fbfdfd']],
  'Pop Art': [['#2b0b3f', '#8338ec', '#ff3d7f', '#ffbe0b', '#fffbe6'], ['#06283d', '#1363df', '#ff5d8f', '#ffd23f', '#fffdf0'], ['#3a0a0a', '#e63946', '#ff9f1c', '#ffe66d', '#fffff2']],
  Realism: [['#2b1d14', '#6b4226', '#c98a4b', '#f2c27b', '#fff1d0'], ['#0e1a2b', '#2b4a6f', '#7f9cbf', '#f0c59a', '#fff3df'], ['#16201a', '#3e5a45', '#a3a875', '#f1d49a', '#fff8e4']],
  Surrealism: [['#0b0820', '#2c1f5e', '#7a4fb5', '#f6b26b', '#fff1c9'], ['#03141a', '#0f4c5c', '#5fa8a0', '#f2d0a4', '#fffaf0'], ['#1a0d12', '#4f2340', '#c0567a', '#f7c59f', '#fff4ea']],
  Cubism: [['#1a1410', '#4b3b2a', '#a6763f', '#e7c07a', '#fbf1d6'], ['#10141f', '#2e3f5c', '#6c8ebf', '#e9b872', '#fff5e1'], ['#1b0f0f', '#5a2a27', '#b5653d', '#e9c46a', '#fdf3dc']],
  Futurism: [['#05030f', '#2a0f4f', '#ff3c78', '#ffb238', '#fff3d6'], ['#020812', '#0b3d6b', '#21c7d9', '#f7f06d', '#ffffff'], ['#0a0505', '#4a0e0e', '#ff5a36', '#ffd166', '#fffaf0']],
  Vaporwave: [['#140a2e', '#3d1a6e', '#ff6ec7', '#ffb3a7', '#fff0f5'], ['#0d1030', '#30307a', '#7b6cf6', '#ff9de2', '#fdf2ff'], ['#0b1a2e', '#1e4d7a', '#3fd0d4', '#ff8fab', '#fff5fb']],
};

// ——— Light ———

const blur = (id, sd) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
const sky = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c, a = 1]) => `<stop offset="${o}%" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const halo = (id, c) => `<radialGradient id="${id}"><stop offset="0%" stop-color="${c}" stop-opacity="1"/><stop offset="18%" stop-color="${c}" stop-opacity=".55"/><stop offset="55%" stop-color="${c}" stop-opacity=".12"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

/** A light source: a wide halo, a bloom and a bright core. */
function sun(id, cx, cy, r, glow, core) {
  return `<g style="mix-blend-mode:screen"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 7)}" fill="url(#${id}h)"/>
<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 1.6)}" fill="${glow}" opacity=".55" filter="url(#${id}b)"/></g>
<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${core}"/>`;
}

/** Shafts of light falling from a source. */
function rays(id, r, cx, cy, color, n = 7, spread = 1.1, down = Math.PI / 2) {
  let out = `<g style="mix-blend-mode:screen" filter="url(#${id}s)" opacity=".5">`;
  for (let i = 0; i < n; i++) {
    const a = down + (r() - 0.5) * spread, w = 0.03 + r() * 0.05, len = 380 + r() * 200;
    const p = (ang) => `${f(cx + Math.cos(ang) * len)},${f(cy + Math.sin(ang) * len)}`;
    out += `<polygon points="${f(cx)},${f(cy)} ${p(a - w)} ${p(a + w)}" fill="${color}" opacity="${f(0.25 + r() * 0.4)}"/>`;
  }
  return `${out}</g>`;
}

/** Soft drifting mist across a band of the picture. */
function mist(id, r, y, h, color, n = 7, opacity = 0.45) {
  let out = `<g filter="url(#${id}m)" opacity="${opacity}">`;
  for (let i = 0; i < n; i++) out += `<ellipse cx="${f(r() * W)}" cy="${f(y + r() * h)}" rx="${f(60 + r() * 90)}" ry="${f(6 + r() * 14)}" fill="${color}"/>`;
  return `${out}</g>`;
}

function stars(r, n, maxY, color = '#fff') {
  let out = '<g>';
  for (let i = 0; i < n; i++) {
    const s = r() ** 3 * 1.6 + 0.3;
    out += `<circle cx="${f(r() * W)}" cy="${f(r() * maxY)}" r="${f(s)}" fill="${color}" opacity="${f(0.35 + r() * 0.65)}"/>`;
  }
  return `${out}</g>`;
}

/** Floating motes of light. */
function motes(id, r, n, color, area = [0, 0, W, H]) {
  let out = `<g style="mix-blend-mode:screen">`;
  for (let i = 0; i < n; i++) {
    const x = area[0] + r() * area[2], y = area[1] + r() * area[3], s = 0.6 + r() ** 2 * 5;
    out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 3)}" fill="url(#${id}h)" opacity="${f(0.4 + r() * 0.5)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.45)}" fill="${color}"/>`;
  }
  return `${out}</g>`;
}

/** Shared filters and gradients every composition can use. */
function baseDefs(id, p) {
  return `${blur(`${id}b`, 7)}${blur(`${id}s`, 5)}${blur(`${id}m`, 9)}${blur(`${id}f`, 2.2)}${blur(`${id}x`, 16)}
${halo(`${id}h`, p[4])}${halo(`${id}g`, p[3])}
<radialGradient id="${id}v" cx="50%" cy="46%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".55"/></radialGradient>
<filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .5"/></feComponentTransfer></filter>
<filter id="${id}c" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035 .6" numOctaves="2" seed="3"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .35"/></feComponentTransfer></filter>`;
}

/** The finish of a painting: canvas weave, varnish glow and a gentle vignette. */
function finish(id, p, { grain = 0.22, canvas = 0.5, glaze = 0.1 } = {}) {
  return `<rect width="${W}" height="${H}" fill="${p[3]}" opacity="${glaze}" style="mix-blend-mode:soft-light"/>
<rect width="${W}" height="${H}" filter="url(#${id}c)" opacity="${canvas}" style="mix-blend-mode:overlay"/>
<rect width="${W}" height="${H}" filter="url(#${id}n)" opacity="${grain}" style="mix-blend-mode:overlay"/>
<rect width="${W}" height="${H}" fill="url(#${id}v)"/>`;
}

/** A painterly brush stroke: a tapered quadratic ribbon. */
function stroke(x0, y0, cx, cy, x1, y1, w, color, opacity) {
  return `<path d="M${f(x0)} ${f(y0)} Q${f(cx)} ${f(cy)} ${f(x1)} ${f(y1)}" stroke="${color}" stroke-width="${f(w)}" stroke-linecap="round" fill="none" opacity="${f(opacity)}"/>`;
}

// ——— Movements ———

/** Reverie: dawn breaking over still water, the light broken into a thousand dabs. */
function impressionism(r, p, id) {
  const hy = 225 + r() * 40, sx = 70 + r() * 160, sy = hy - 40 - r() * 70, sr = 13 + r() * 8;
  let out = `<defs>${sky(`${id}k`, [[0, p[1]], [55, p[2]], [100, p[4]]])}${sky(`${id}w`, [[0, p[3]], [40, p[2]], [100, p[0]]])}</defs>
<rect width="${W}" height="${f(hy)}" fill="url(#${id}k)"/><rect y="${f(hy)}" width="${W}" height="${f(H - hy)}" fill="url(#${id}w)"/>`;
  // The far shore, lost in light.
  let d = `M0 ${f(hy)}`;
  for (let x = 0; x <= W; x += 15) d += ` L${x} ${f(hy - 6 - Math.abs(Math.sin(x / 37 + r())) * 14)}`;
  out += `<path d="${d} L${W} ${f(hy)} Z" fill="${p[1]}" opacity=".55" filter="url(#${id}f)"/>`;
  // Sky and water, painted in dabs.
  for (let i = 0; i < 380; i++) {
    const y = r() * H, x = r() * W, water = y > hy;
    const near = Math.abs(x - sx) < 28 + (y - hy) * 0.3 && water;
    const glow = Math.max(0, 1 - Math.hypot(x - sx, y - sy) / 140);
    const c = near || glow > 0.55 ? pickOf(r, [p[4], '#ffffff', p[3]]) : water ? pickOf(r, [p[1], p[2], p[3], p[0]]) : pickOf(r, [p[2], p[3], p[3], p[4]]);
    const rx = water ? 4 + r() * 9 : 2 + r() * 4;
    out += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(water ? 1 + r() * 1.6 : 1 + r() * 1.8)}" fill="${c}" opacity="${f(near ? 0.9 : water ? 0.35 + r() * 0.45 : 0.18 + r() * 0.3)}" transform="rotate(${f(water ? (r() - 0.5) * 8 : (r() - 0.5) * 50)} ${f(x)} ${f(y)})"/>`;
  }
  out += sun(id, sx, sy, sr, p[4], '#fffdf5');
  out += mist(id, r, hy - 30, 30, p[4], 6, 0.55);
  // A small boat, holding still.
  if (r() < 0.6) {
    const bx = 40 + r() * 200, by = hy + 40 + r() * 50;
    out += `<path d="M${f(bx)} ${f(by)} q22 8 44 0 l-6 6 h-32 z" fill="${p[0]}" opacity=".85"/><line x1="${f(bx + 20)}" y1="${f(by)}" x2="${f(bx + 20)}" y2="${f(by - 28)}" stroke="${p[0]}" stroke-width="1.4" opacity=".8"/>`;
  }
  return out + finish(id, p, { glaze: 0.14 });
}

/** Longing: a lone figure under a sky that burns and turns. */
function expressionism(r, p, id) {
  const cx = 90 + r() * 120, cy = 110 + r() * 60;
  let out = `<defs>${sky(`${id}k`, [[0, p[0]], [60, p[1]], [100, p[2]]])}</defs><rect width="${W}" height="${H}" fill="url(#${id}k)"/>`;
  out += `<g style="mix-blend-mode:screen"><circle cx="${f(cx)}" cy="${f(cy)}" r="150" fill="url(#${id}g)" opacity=".6"/></g>`;
  // The turning sky: strokes swirling around the light.
  for (let ring = 0; ring < 9; ring++) {
    const rad = 18 + ring * 17;
    for (let s = 0; s < 6 + ring; s++) {
      const a0 = r() * Math.PI * 2, sweep = 0.5 + r() * 0.9;
      const pt = (a, rr) => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85];
      const [x0, y0] = pt(a0, rad), [x1, y1] = pt(a0 + sweep, rad + 6), [qx, qy] = pt(a0 + sweep / 2, rad + 14);
      const c = ring < 3 ? pickOf(r, [p[4], p[3]]) : pickOf(r, [p[3], p[2], p[1], p[4]]);
      out += stroke(x0, y0, qx, qy, x1, y1, 3 + r() * 6, c, 0.45 + r() * 0.5);
    }
  }
  out += sun(id, cx, cy, 10 + r() * 6, p[4], '#fff8e8');
  // Hills, dark and close.
  const hy = 300 + r() * 20;
  out += `<path d="M0 ${f(hy)} Q${f(80 + r() * 60)} ${f(hy - 50 - r() * 30)} ${f(170 + r() * 40)} ${f(hy - 10)} T${W} ${f(hy - 20)} V${H} H0 Z" fill="${p[0]}"/>`;
  for (let i = 0; i < 26; i++) out += stroke(r() * W, hy + 10 + r() * 80, r() * W, hy + r() * 90, r() * W, hy + 20 + r() * 80, 2 + r() * 4, pickOf(r, [p[1], p[2]]), 0.35);
  // The figure, small against it all, lit from behind.
  const fx = 60 + r() * 180, fy = hy - 8;
  out += `<g><ellipse cx="${f(fx)}" cy="${f(fy - 32)}" rx="5.5" ry="6.5" fill="${p[0]}"/><path d="M${f(fx - 7)} ${f(fy)} Q${f(fx - 6)} ${f(fy - 26)} ${f(fx)} ${f(fy - 27)} Q${f(fx + 6)} ${f(fy - 26)} ${f(fx + 7)} ${f(fy)} Z" fill="${p[0]}"/>
<path d="M${f(fx - 7)} ${f(fy)} Q${f(fx - 6)} ${f(fy - 26)} ${f(fx)} ${f(fy - 27)}" stroke="${p[3]}" stroke-width=".9" fill="none" opacity=".8"/></g>`;
  return out + finish(id, p, { canvas: 0.65, glaze: 0.08 });
}

/** Awe: stacked fields of colour that seem lit from within. */
function abstract(r, p, id) {
  let out = `<defs>${sky(`${id}k`, [[0, p[1]], [100, p[0]]])}${blur(`${id}e`, 1.8)}</defs><rect width="${W}" height="${H}" fill="url(#${id}k)"/>`;
  if (r() < 0.35) {
    // A field of colour gathered into one slow orb of light.
    const cy = 170 + r() * 60;
    for (let i = 6; i > 0; i--) out += `<circle cx="150" cy="${f(cy)}" r="${f(i * 24 + r() * 8)}" fill="${p[Math.min(4, 6 - i)]}" opacity="${f(0.5 + (6 - i) * 0.08)}" filter="url(#${id}e)"/>`;
    out += `<g style="mix-blend-mode:screen"><circle cx="150" cy="${f(cy)}" r="120" fill="url(#${id}h)"/></g>`;
    for (let k = 0; k < 30; k++) { const a = r() * Math.PI * 2, rr = 20 + r() * 140; out += stroke(150 + Math.cos(a) * rr, cy + Math.sin(a) * rr, 150 + Math.cos(a + 0.2) * (rr + 6), cy + Math.sin(a + 0.2) * (rr + 6), 150 + Math.cos(a + 0.4) * rr, cy + Math.sin(a + 0.4) * rr, 1 + r() * 2.5, pickOf(r, [p[3], p[4], p[2]]), 0.2 + r() * 0.25); }
    return out + finish(id, p, { canvas: 0.6, grain: 0.18 });
  }
  const n = 2 + Math.floor(r() * 2), gap = 14 + r() * 10, top = 26, avail = H - 52 - gap * (n - 1);
  const weights = Array.from({ length: n }, () => 0.6 + r());
  const sum = weights.reduce((a, b) => a + b, 0);
  let y = top;
  weights.forEach((wt, i) => {
    const h = (avail * wt) / sum, c = p[(2 + i + Math.floor(r() * 2)) % 5];
    out += `<rect x="24" y="${f(y)}" width="252" height="${f(h)}" rx="6" fill="${c}" filter="url(#${id}e)" opacity=".95"/>`;
    // Light from within: a soft bloom at each field's heart.
    out += `<g style="mix-blend-mode:screen"><ellipse cx="150" cy="${f(y + h / 2)}" rx="120" ry="${f(h / 2.2)}" fill="url(#${id}g)" opacity="${f(0.35 + r() * 0.3)}" filter="url(#${id}m)"/></g>`;
    // Brushed horizontals, the hand in the field.
    for (let k = 0; k < 22; k++) out += `<rect x="${f(26 + r() * 30)}" y="${f(y + r() * h)}" width="${f(150 + r() * 90)}" height="${f(0.8 + r() * 3)}" fill="${pickOf(r, [p[3], p[4], p[1], p[0]])}" opacity="${f(0.1 + r() * 0.2)}" filter="url(#${id}f)"/>`;
    y += h + gap;
  });
  // The seam of light between the fields.
  out += `<g style="mix-blend-mode:screen" filter="url(#${id}s)"><rect x="40" y="${f(top + (avail * weights[0]) / sum + gap / 2 - 1.5)}" width="220" height="3" fill="${p[4]}" opacity=".8"/></g>`;
  return out + finish(id, p, { canvas: 0.6, grain: 0.18 });
}

/** Stillness: a single horizon of light, and something small that waits before it. */
function minimalism(r, p, id) {
  if (r() < 0.4) {
    // A single vertical seam of light in a deep field.
    const x = 70 + r() * 160, w = 2 + r() * 4;
    let out = `<defs>${sky(`${id}k`, [[0, p[0]], [100, p[1]]])}</defs><rect width="${W}" height="${H}" fill="url(#${id}k)"/>`;
    out += mist(id, r, 60, 280, p[2], 8, 0.35);
    out += `<g style="mix-blend-mode:screen"><ellipse cx="${f(x)}" cy="200" rx="60" ry="230" fill="url(#${id}h)" opacity=".7"/><rect x="${f(x - w / 2)}" y="-10" width="${f(w)}" height="${H + 20}" fill="#fffdf6" filter="url(#${id}f)"/></g>`;
    return out + finish(id, p, { canvas: 0.55, grain: 0.16, glaze: 0.08 });
  }
  const hy = 210 + r() * 70;
  let out = `<defs>${sky(`${id}k`, [[0, p[1]], [hy / H * 100 - 6, p[2]], [hy / H * 100, p[4]], [hy / H * 100 + 6, p[2]], [100, p[0]]])}</defs><rect width="${W}" height="${H}" fill="url(#${id}k)"/>`;
  out += mist(id, r, hy - 50, 100, p[3], 9, 0.5);
  out += `<g style="mix-blend-mode:screen"><rect x="-20" y="${f(hy - 1.2)}" width="${W + 40}" height="2.4" fill="#fff" filter="url(#${id}f)"/><ellipse cx="150" cy="${f(hy)}" rx="210" ry="22" fill="url(#${id}h)" opacity=".85"/></g>`;
  const mx = 70 + r() * 160, mh = 16 + r() * 30, mw = 4 + r() * 6;
  out += `<rect x="${f(mx - mw / 2)}" y="${f(hy - mh)}" width="${f(mw)}" height="${f(mh)}" fill="${p[0]}" opacity=".9"/>`;
  out += `<rect x="${f(mx - mw / 2)}" y="${f(hy)}" width="${f(mw)}" height="${f(mh * 1.4)}" fill="${p[0]}" opacity=".25" filter="url(#${id}f)"/>`;
  return out + finish(id, p, { canvas: 0.4, grain: 0.16, glaze: 0.12 });
}

/** Joy: a burst of colour around a heart of light. */
function popArt(r, p, id) {
  const cx = 150, cy = 170 + r() * 40, n = 18 + Math.floor(r() * 8) * 2;
  let out = `<rect width="${W}" height="${H}" fill="${p[1]}"/>`;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, R = 520;
    out += `<polygon points="${cx},${f(cy)} ${f(cx + Math.cos(a0) * R)},${f(cy + Math.sin(a0) * R)} ${f(cx + Math.cos(a1) * R)},${f(cy + Math.sin(a1) * R)}" fill="${i % 2 ? p[2] : p[1]}"/>`;
  }
  // Halftone light, strongest near the heart.
  for (let y = 8; y < H; y += 12) {
    for (let x = (y / 12) % 2 ? 6 : 0; x < W; x += 12) {
      const d = Math.hypot(x - cx, y - cy), s = Math.max(0, 3.6 - d / 70);
      if (s > 0.3) out += `<circle cx="${x}" cy="${y}" r="${f(s)}" fill="${p[4]}" opacity=".55"/>`;
    }
  }
  out += `<g style="mix-blend-mode:screen"><circle cx="${cx}" cy="${f(cy)}" r="140" fill="url(#${id}h)"/></g>`;
  const R = 58 + r() * 14;
  const heart = `M${cx} ${f(cy + R * 0.9)} C${f(cx - R * 1.5)} ${f(cy + R * 0.1)} ${f(cx - R * 0.9)} ${f(cy - R * 1.05)} ${cx} ${f(cy - R * 0.35)} C${f(cx + R * 0.9)} ${f(cy - R * 1.05)} ${f(cx + R * 1.5)} ${f(cy + R * 0.1)} ${cx} ${f(cy + R * 0.9)} Z`;
  const k = r(), pts = 5 + Math.floor(r() * 3);
  const star = Array.from({ length: pts * 2 }, (_, i) => { const rad = i % 2 ? R * 0.48 : R * 1.15, a = (Math.PI * i) / pts - Math.PI / 2; return `${f(cx + rad * Math.cos(a))},${f(cy + rad * Math.sin(a))}`; }).join(' ');
  const shape = k < 0.4 ? `<path d="${heart}" fill="${p[3]}" stroke="#141014" stroke-width="6" stroke-linejoin="round"/>`
    : k < 0.7 ? `<polygon points="${star}" fill="${p[3]}" stroke="#141014" stroke-width="6" stroke-linejoin="round"/>`
      : `<circle cx="${cx}" cy="${f(cy)}" r="${f(R)}" fill="${p[3]}" stroke="#141014" stroke-width="6"/>`;
  out += shape + `<ellipse cx="${f(cx - R * 0.35)}" cy="${f(cy - R * 0.35)}" rx="${f(R * 0.22)}" ry="${f(R * 0.12)}" fill="#fff" opacity=".85" transform="rotate(-30 ${f(cx - R * 0.35)} ${f(cy - R * 0.35)})"/>`;
  for (let i = 0; i < 7; i++) {
    const x = 20 + r() * 260, y = 20 + r() * 360, s = 5 + r() * 9;
    out += `<path d="M${f(x)} ${f(y - s)} L${f(x + s * 0.25)} ${f(y - s * 0.25)} L${f(x + s)} ${f(y)} L${f(x + s * 0.25)} ${f(y + s * 0.25)} L${f(x)} ${f(y + s)} L${f(x - s * 0.25)} ${f(y + s * 0.25)} L${f(x - s)} ${f(y)} L${f(x - s * 0.25)} ${f(y - s * 0.25)} Z" fill="${p[4]}"/>`;
  }
  return out + finish(id, p, { canvas: 0.25, grain: 0.12, glaze: 0.05 });
}

/** Nostalgia: the last light of the day across ridges and still water. */
function realism(r, p, id) {
  const hy = 270 + r() * 25, sx = 60 + r() * 180, sy = hy - 70 - r() * 60;
  let out = `<defs>${sky(`${id}k`, [[0, p[1]], [45, p[2]], [85, p[3]], [100, p[4]]])}</defs><rect width="${W}" height="${H}" fill="url(#${id}k)"/>`;
  out += sun(id, sx, sy, 15 + r() * 6, p[4], '#fffaf0');
  // Clouds catching the light.
  for (let i = 0; i < 6; i++) {
    const cyy = 40 + r() * (sy - 30), cxx = r() * W;
    out += `<ellipse cx="${f(cxx)}" cy="${f(cyy)}" rx="${f(40 + r() * 60)}" ry="${f(5 + r() * 7)}" fill="${p[1]}" opacity=".55" filter="url(#${id}f)"/><ellipse cx="${f(cxx + 4)}" cy="${f(cyy + 3)}" rx="${f(34 + r() * 40)}" ry="2.2" fill="${p[4]}" opacity=".7" filter="url(#${id}f)"/>`;
  }
  out += rays(id, r, sx, sy, p[4], 8, 1.6);
  // Ridges fading into the distance.
  for (let l = 0; l < 4; l++) {
    const base = hy - 70 + l * 20;
    let d = `M0 ${H} L0 ${f(base)}`;
    for (let x = 0; x <= W; x += 10) d += ` L${x} ${f(base - Math.abs(Math.sin(x / (45 + l * 15) + l + r() * 0.2)) * (45 - l * 8) - r() * 3)}`;
    const shade = [p[3], p[2], p[1], p[0]][l];
    out += `<path d="${d} L${W} ${H} Z" fill="${shade}" opacity="${f(0.55 + l * 0.15)}"${l < 2 ? ` filter="url(#${id}f)"` : ''}/>`;
  }
  out += mist(id, r, hy - 50, 40, p[4], 6, 0.35);
  // Water holding the sky.
  out += `<rect y="${f(hy + 18)}" width="${W}" height="${f(H - hy - 18)}" fill="${p[0]}" opacity=".88"/>`;
  for (let i = 0; i < 40; i++) {
    const y = hy + 22 + r() * (H - hy - 26), near = Math.abs(r() * W - sx) < 60;
    out += `<rect x="${f(sx - 10 - r() * 40)}" y="${f(y)}" width="${f(20 + r() * 80)}" height="1.3" fill="${near ? p[4] : p[3]}" opacity="${f(0.25 + r() * 0.5)}"/>`;
  }
  // One window still lit.
  const hx = 30 + r() * 220, hb = hy + 18;
  out += `<path d="M${f(hx)} ${f(hb)} v-12 l9 -8 l9 8 v12 z" fill="${p[0]}"/><rect x="${f(hx + 6)}" y="${f(hb - 9)}" width="5" height="5" fill="${p[4]}"/><g style="mix-blend-mode:screen"><circle cx="${f(hx + 8.5)}" cy="${f(hb - 6.5)}" r="12" fill="url(#${id}h)"/></g>`;
  return out + finish(id, p, { glaze: 0.12 });
}

/** Wonder: an open door of light on an endless plain, under a moon too large. */
function surrealism(r, p, id) {
  const hy = 250 + r() * 40, mx = 60 + r() * 180, my = 80 + r() * 50, mr = 46 + r() * 26;
  let out = `<defs>${sky(`${id}k`, [[0, p[0]], [65, p[1]], [100, p[3]]])}${sky(`${id}p`, [[0, p[3]], [30, p[2]], [100, p[0]]])}
<radialGradient id="${id}o" cx="40%" cy="38%"><stop offset="0%" stop-color="#fffdf5"/><stop offset="55%" stop-color="${p[4]}"/><stop offset="100%" stop-color="${p[3]}"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#${id}k)"/>${stars(r, 70, hy - 40, p[4])}`;
  out += `<g style="mix-blend-mode:screen"><circle cx="${f(mx)}" cy="${f(my)}" r="${f(mr * 2.6)}" fill="url(#${id}h)" opacity=".7"/></g><circle cx="${f(mx)}" cy="${f(my)}" r="${f(mr)}" fill="url(#${id}o)"/>`;
  for (let i = 0; i < 4; i++) out += `<circle cx="${f(mx + (r() - 0.5) * mr)}" cy="${f(my + (r() - 0.5) * mr)}" r="${f(4 + r() * 9)}" fill="${p[3]}" opacity=".25"/>`;
  out += `<rect y="${f(hy)}" width="${W}" height="${f(H - hy)}" fill="url(#${id}p)"/>`;
  out += mist(id, r, hy - 12, 24, p[4], 6, 0.5);
  // Floating stones, each with its shadow far below.
  for (let i = 0; i < 3 + Math.floor(r() * 3); i++) {
    const x = 20 + r() * 260, y = 60 + r() * (hy - 120), s = 6 + r() * 16;
    out += `<path d="M${f(x - s)} ${f(y)} C${f(x - s)} ${f(y - s * 0.7)} ${f(x + s)} ${f(y - s * 0.7)} ${f(x + s)} ${f(y)} C${f(x + s * 0.8)} ${f(y + s * 1.1)} ${f(x - s * 0.6)} ${f(y + s * 1.2)} ${f(x - s)} ${f(y)} Z" fill="${p[0]}"/><path d="M${f(x - s)} ${f(y)} C${f(x - s)} ${f(y - s * 0.7)} ${f(x + s)} ${f(y - s * 0.7)} ${f(x + s)} ${f(y)}" stroke="${p[4]}" stroke-width="1.4" fill="none" opacity=".85"/>
<ellipse cx="${f(x + 10)}" cy="${f(hy + 20 + r() * 60)}" rx="${f(s * 1.1)}" ry="${f(s * 0.18)}" fill="#000" opacity=".3"/>`;
  }
  // The door, open onto light.
  const dx = 120 + r() * 70, dw = 30 + r() * 10, dh = 70 + r() * 20;
  out += `<g style="mix-blend-mode:screen"><rect x="${f(dx - 20)}" y="${f(hy - dh - 20)}" width="${f(dw + 40)}" height="${f(dh + 40)}" fill="url(#${id}h)" filter="url(#${id}b)"/></g>
${r() < 0.5 ? `<rect x="${f(dx - 3)}" y="${f(hy - dh - 3)}" width="${f(dw + 6)}" height="${f(dh + 3)}" fill="${p[0]}"/><rect x="${f(dx)}" y="${f(hy - dh)}" width="${f(dw)}" height="${f(dh)}" fill="#fffaf0"/>`
    : `<path d="M${f(dx - 3)} ${f(hy)} V${f(hy - dh + dw / 2)} A${f(dw / 2 + 3)} ${f(dw / 2 + 3)} 0 0 1 ${f(dx + dw + 3)} ${f(hy - dh + dw / 2)} V${f(hy)} Z" fill="${p[0]}"/><path d="M${f(dx)} ${f(hy)} V${f(hy - dh + dw / 2)} A${f(dw / 2)} ${f(dw / 2)} 0 0 1 ${f(dx + dw)} ${f(hy - dh + dw / 2)} V${f(hy)} Z" fill="#fffaf0"/>`}
<polygon points="${f(dx)},${f(hy)} ${f(dx + dw)},${f(hy)} ${f(dx + dw + 70)},${H} ${f(dx - 50)},${H}" fill="${p[4]}" opacity=".4" style="mix-blend-mode:screen"/>`;
  return out + finish(id, p, { glaze: 0.1, canvas: 0.4 });
}

/** Revelation: the picture broken into facets, each catching a hidden light. */
function cubism(r, p, id) {
  const lx = 80 + r() * 140, ly = 100 + r() * 160;
  const cols = 6, rows = 8, pts = [];
  for (let y = 0; y <= rows; y++) {
    pts.push([]);
    for (let x = 0; x <= cols; x++) {
      const ex = x === 0 || x === cols, ey = y === 0 || y === rows;
      pts[y].push([(x / cols) * W + (ex ? 0 : (r() - 0.5) * 40), (y / rows) * H + (ey ? 0 : (r() - 0.5) * 40)]);
    }
  }
  const tone = (cx, cy) => {
    const d = Math.hypot(cx - lx, cy - ly) / 260 + (r() - 0.5) * 0.25;
    return d < 0.15 ? p[4] : d < 0.35 ? p[3] : d < 0.6 ? p[2] : d < 0.85 ? p[1] : p[0];
  };
  let out = `<rect width="${W}" height="${H}" fill="${p[0]}"/>`;
  const tri = (a, b, c) => {
    const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3;
    return `<polygon points="${[a, b, c].map((q) => `${f(q[0])},${f(q[1])}`).join(' ')}" fill="${tone(cx, cy)}" stroke="${p[3]}" stroke-width=".7" stroke-opacity=".55"/>`;
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const a = pts[y][x], b = pts[y][x + 1], c = pts[y + 1][x], d = pts[y + 1][x + 1];
      out += r() < 0.5 ? tri(a, b, d) + tri(a, d, c) : tri(a, b, c) + tri(b, d, c);
    }
  }
  // Gold lines where the planes meet the light.
  for (let i = 0; i < 6; i++) {
    const a = r() * Math.PI * 2, len = 60 + r() * 120;
    out += `<line x1="${f(lx)}" y1="${f(ly)}" x2="${f(lx + Math.cos(a) * len)}" y2="${f(ly + Math.sin(a) * len)}" stroke="${p[4]}" stroke-width="1.4" opacity=".7"/>`;
  }
  out += `<g style="mix-blend-mode:screen"><circle cx="${f(lx)}" cy="${f(ly)}" r="150" fill="url(#${id}h)" opacity=".8"/></g>`;
  return out + finish(id, p, { canvas: 0.55 });
}

/** Exhilaration: light itself, moving faster than the eye. */
function futurism(r, p, id) {
  const vx = 60 + r() * 180, vy = 140 + r() * 120;
  let out = `<defs>${sky(`${id}k`, [[0, p[0]], [100, p[1]]])}</defs><rect width="${W}" height="${H}" fill="url(#${id}k)"/>`;
  out += `<g style="mix-blend-mode:screen" filter="url(#${id}f)">`;
  for (let i = 0; i < 46; i++) {
    const side = r() < 0.5 ? -1 : 1, sx = r() < 0.5 ? (side < 0 ? -20 : W + 20) : r() * W, sy = r() < 0.5 ? H + 20 : r() * H;
    const bend = (r() - 0.5) * 160;
    const c = pickOf(r, [p[2], p[3], p[4], p[4]]);
    out += `<path d="M${f(sx)} ${f(sy)} Q${f((sx + vx) / 2 + bend)} ${f((sy + vy) / 2 - bend * 0.4)} ${f(vx)} ${f(vy)}" stroke="${c}" stroke-width="${f(0.6 + r() ** 2 * 5)}" fill="none" opacity="${f(0.35 + r() * 0.6)}" stroke-linecap="round"/>`;
  }
  out += '</g>';
  out += sun(id, vx, vy, 7 + r() * 5, p[4], '#ffffff');
  out += motes(id, r, 14, '#ffffff');
  return out + finish(id, p, { canvas: 0.2, grain: 0.15, glaze: 0.04 });
}

/** Melancholy: a sun setting forever over a glowing grid. */
function vaporwave(r, p, id) {
  const hy = 230 + r() * 30, sr = 50 + r() * 40, sx = 90 + r() * 120;
  let out = `<defs>${sky(`${id}k`, [[0, p[0]], [55, p[1]], [100, p[2]]])}${sky(`${id}u`, [[0, p[4]], [50, p[3]], [100, p[2]]])}
<clipPath id="${id}q">${Array.from({ length: 12 }, (_, i) => `<rect x="0" y="${f(hy - sr * 2 + i * (sr * 2 / 12))}" width="${W}" height="${f(sr * 2 / 12 - i * 0.6)}"/>`).join('')}</clipPath></defs>
<rect width="${W}" height="${H}" fill="url(#${id}k)"/>${stars(r, 40, hy - sr * 1.6, p[4])}`;
  out += `<g style="mix-blend-mode:screen"><circle cx="${f(sx)}" cy="${f(hy - 10)}" r="${f(sr * 2.4)}" fill="url(#${id}g)" opacity=".75"/></g>`;
  out += `<circle cx="${f(sx)}" cy="${f(hy - 10)}" r="${f(sr)}" fill="url(#${id}u)" clip-path="url(#${id}q)"/>`;
  if (r() < 0.6) {
    let d = `M0 ${f(hy)}`;
    for (let x = 0; x <= W; x += 25) d += ` L${x} ${f(hy - 8 - Math.abs(Math.sin(x / 41 + r())) * (20 + r() * 26))}`;
    out += `<path d="${d} L${W} ${f(hy)} Z" fill="${p[0]}" stroke="${p[2]}" stroke-width="1" opacity=".92"/>`;
  }
  out += `<rect y="${f(hy)}" width="${W}" height="${f(H - hy)}" fill="${p[0]}"/>`;
  out += `<g style="mix-blend-mode:screen" stroke="${p[2]}" stroke-width="1.3" filter="url(#${id}f)">`;
  for (let i = 1; i < 11; i++) { const y = hy + (i * i) * ((H - hy) / 100); out += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" opacity="${f(0.4 + i * 0.05)}"/>`; }
  for (let i = -9; i <= 9; i++) out += `<line x1="150" y1="${f(hy)}" x2="${150 + i * 55}" y2="${H}" opacity=".7"/>`;
  out += '</g>';
  out += `<g style="mix-blend-mode:screen"><rect y="${f(hy - 2)}" width="${W}" height="4" fill="${p[4]}" filter="url(#${id}f)"/></g>`;
  out += mist(id, r, hy - 20, 30, p[3], 5, 0.35);
  return out + finish(id, p, { canvas: 0.2, grain: 0.16, glaze: 0.06 });
}

const MOVEMENTS = {
  Impressionism: impressionism, Expressionism: expressionism, Abstract: abstract, Minimalism: minimalism,
  'Pop Art': popArt, Realism: realism, Surrealism: surrealism, Cubism: cubism, Futurism: futurism, Vaporwave: vaporwave,
};

// ——— Media ———

/** Sculpture: a luminous form on a plinth in a dark room, under one spotlight. */
function sculpture(r, p, id, art) {
  let out = `<defs>${sky(`${id}k`, [[0, '#0c0b0d'], [100, '#1d1b1f']])}
<radialGradient id="${id}o" cx="38%" cy="30%"><stop offset="0%" stop-color="#fffdf6"/><stop offset="35%" stop-color="${p[4]}"/><stop offset="75%" stop-color="${p[2]}"/><stop offset="100%" stop-color="${p[0]}"/></radialGradient>
<linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p[4]}" stop-opacity=".55"/><stop offset="100%" stop-color="${p[4]}" stop-opacity="0"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#${id}k)"/>
<polygon points="128,0 172,0 250,340 50,340" fill="url(#${id}l)" style="mix-blend-mode:screen" filter="url(#${id}s)"/>
<ellipse cx="150" cy="342" rx="120" ry="16" fill="${p[4]}" opacity=".18" filter="url(#${id}b)"/>
<rect x="96" y="262" width="108" height="80" fill="#2a272b"/><rect x="96" y="262" width="108" height="3" fill="${p[4]}" opacity=".5"/>`;
  const fill = `url(#${id}o)`;
  switch (art.style) {
    case 'Minimalism':
      out += `<polygon points="150,118 204,146 150,174 96,146" fill="${p[4]}"/><polygon points="96,146 150,174 150,262 96,234" fill="${p[2]}"/><polygon points="204,146 150,174 150,262 204,234" fill="${p[1]}"/>`;
      break;
    case 'Realism':
      out += `<path d="M100 262 Q104 196 150 190 Q196 196 200 262 Z" fill="${fill}"/><ellipse cx="150" cy="146" rx="34" ry="44" fill="${fill}"/><path d="M150 102 Q120 110 118 146" stroke="#fffdf6" stroke-width="2" fill="none" opacity=".7"/>`;
      break;
    case 'Futurism':
      for (let i = 0; i < 8; i++) out += `<polygon points="150,${f(262 - r() * 20)} ${f(86 + r() * 128)},${f(86 + r() * 100)} ${f(120 + r() * 60)},${f(196 + r() * 40)}" fill="${fill}" opacity=".9"/>`;
      break;
    default:
      out += `<path d="M150 ${f(100 + r() * 20)} C${f(214 + r() * 20)} ${f(110 + r() * 20)} ${f(220 + r() * 10)} 230 150 262 C${f(80 - r() * 10)} 230 ${f(88 - r() * 20)} ${f(110 + r() * 20)} 150 ${f(100 + r() * 20)} Z" fill="${fill}"/>
<ellipse cx="${f(142 + r() * 16)}" cy="${f(176 + r() * 16)}" rx="${f(12 + r() * 8)}" ry="${f(24 + r() * 10)}" fill="#141215" opacity=".85"/>`;
  }
  out += `<g style="mix-blend-mode:screen"><circle cx="150" cy="160" r="110" fill="url(#${id}h)" opacity=".35"/></g>`;
  out += motes(id, r, 10, p[4], [60, 20, 180, 220]);
  return out + finish(id, p, { canvas: 0.15, grain: 0.2, glaze: 0.03 });
}

/** Street: a mural glowing on a wall at night, under one streetlight. */
function street(r, p, id, art) {
  let out = `<defs><pattern id="${id}p" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#2a1d1a"/><rect x="1" y="1" width="38" height="8" fill="#3a2823"/><rect x="-19" y="11" width="38" height="8" fill="#33241f"/><rect x="21" y="11" width="38" height="8" fill="#372621"/></pattern></defs>
<rect width="${W}" height="${H}" fill="url(#${id}p)"/>`;
  out += `<g style="mix-blend-mode:screen"><ellipse cx="${f(60 + r() * 180)}" cy="40" rx="200" ry="240" fill="url(#${id}g)" opacity=".55"/></g>`;
  // The mural: the work's movement, painted onto the wall.
  const mural = MOVEMENTS[art.style] || surrealism;
  out += `<g opacity=".92" style="mix-blend-mode:screen"><svg x="30" y="60" width="240" height="250" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${baseDefs(`${id}w`, p)}</defs>${mural(r, p, `${id}w`)}</svg></g>`;
  for (let i = 0; i < 12; i++) {
    const x = 40 + r() * 220, y = 300 + r() * 10, len = 10 + r() * 50;
    out += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x)}" y2="${f(y + len)}" stroke="${pickOf(r, [p[3], p[4]])}" stroke-width="${f(1.5 + r() * 2)}" stroke-linecap="round" opacity=".8"/>`;
  }
  out += `<rect y="360" width="${W}" height="40" fill="#0e0b0b" opacity=".85"/>`;
  return out + finish(id, p, { canvas: 0.1, grain: 0.25, glaze: 0.04 });
}

/** Mixed media: leaves of gold laid over the painting. */
function goldLeaf(r, p) {
  let out = '<g>';
  for (let i = 0; i < 4; i++) {
    const w = 12 + r() * 34, h = 10 + r() * 26, x = r() * (W - w), y = r() * (H - h);
    out += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="#d4a63a" opacity="${f(0.55 + r() * 0.3)}" style="mix-blend-mode:hard-light" transform="rotate(${f((r() - 0.5) * 20)} ${f(x + w / 2)} ${f(y + h / 2)})"/>`;
  }
  return `${out}</g>`;
}

/** Digital, AI and NFT works: the painting, with light drifting through it. */
const withMotes = (gen) => (r, p, id, art) => gen(r, p, id, art) + motes(id, r, 18, '#ffffff');

function generatorFor(art) {
  const movement = MOVEMENTS[art.style] || surrealism;
  switch (art.category) {
    case 'sculpture': return sculpture;
    case 'street': return street;
    case 'digital': case 'ai': case 'nft': return withMotes(movement);
    case 'mixed': return (r, p, id) => movement(r, p, id) + goldLeaf(r, p);
    default: return movement;
  }
}

export function moodPalette(art, r) {
  return pickOf(r, MOOD_PALETTES[art.style] || MOOD_PALETTES.Surrealism);
}

/** An Original as standalone SVG markup. */
export function luminousSVG(art) {
  if (cache.has(art.id)) return cache.get(art.id);
  const r = mulberry32(hashString(`${art.id}${art.title}luminous`));
  const p = moodPalette(art, r);
  const id = `l${art.id.replace(/[^a-z0-9]/gi, '')}`;
  const body = generatorFor(art)(r, p, id, art);
  const svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(art.title)}"><defs>${baseDefs(id, p)}</defs>${body}</svg>`;
  cache.set(art.id, svg);
  return svg;
}
