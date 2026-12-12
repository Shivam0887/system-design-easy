// 2.5D Isometric SVG Entity Renderers
// Replicates designed-to-scale.vercel.app's 7-pass shaded blocks, pop-shadow pills,
// device screens, database cylinders, HUD panels, zones, queues, and analog story shapes.

import { TOP_GLYPHS, drawGlyph } from './icons.js';
import {
  boundsOf,
  filletPath,
  isoProject,
  lineHeightFor,
  matLeftWall,
  matRightPlane,
  matTopPlane,
  measureLabelLines,
  measureTextWidth,
  rnd,
  roundPoly,
} from './iso.js';
import {
  CARD_DARK_STROKE,
  DROP_DARK,
  INK,
  SLAB_DARK_STROKE,
  getPillTone,
  getRamps,
  isDarkTheme,
  protectSvg,
  resolveColorName,
} from './palette.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const ESC_AMP = /&(?![a-z#0-9]+;)/g;
const escapeXml = (str) => String(str ?? '').replace(ESC_AMP, '&amp;').replace(/</g, '&lt;');

const formatRichText = (text) =>
  escapeXml(text)
    .split('**')
    .map((part, i) => (i % 2 ? `<tspan font-weight="800" fill="${INK}">${part}</tspan>` : part))
    .join('');

const renderCenteredText = (x, y, text, size = 12.5, weight = 700, extra = '') =>
  `<text x="${rnd(x)}" y="${rnd(y)}" text-anchor="middle" font-size="${size}" font-weight="${weight}" fill="${INK}" ${extra}>${escapeXml(text)}</text>`;

const isDarkSlab = (color) => resolveColorName(color) === 'slab' && isDarkTheme();

// Compute 7-pass isometric prism geometry points & SVG paths (`di`)
export function buildPrismGeo({ x0, x1, y0, y1, h, radius = 9 }) {
  const T = isoProject(x0, y1, h);
  const R = isoProject(x1, y1, h);
  const B = isoProject(x1, y0, h);
  const L = isoProject(x0, y0, h);
  const Rd = isoProject(x1, y1, 0);
  const Bd = isoProject(x1, y0, 0);
  const Ld = isoProject(x0, y0, 0);
  const sideR = Math.max(1, Math.min(radius, h / 2 - 0.5));
  const ty = isoProject((x0 + x1) / 2, (y0 + y1) / 2, h)[1];
  const outline = [T, R, Rd, Bd, Ld, L];

  const nudge = (a, b, d) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = Math.min(0.4, d / len);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };

  return {
    T,
    R,
    B,
    L,
    Rd,
    Bd,
    Ld,
    ty,
    outline,
    sil: roundPoly(outline, [radius + 1, sideR, sideR, radius + 3, sideR, sideR]),
    top: roundPoly([T, R, B, L], [radius + 1, sideR, 6, sideR]),
    sheen: roundPoly(
      [T, R, B, L].map(([px, py]) => [px, py - 3 + (py - ty) * -0.25]),
      [radius + 1, sideR, 6, sideR],
    ),
    right: roundPoly([B, R, Rd, Bd], [6, sideR, sideR, radius + 3]),
    bevel: filletPath([nudge(B, L, sideR * 0.75), B, nudge(B, R, sideR * 0.75)], 8),
  };
}

// 7-pass gradient shaded prism (`pi`)
export function renderPrismFaces(geo, rawColor = 'blue', { stroke = INK, sw = 1.9 } = {}) {
  const color = resolveColorName(rawColor);
  const dark = isDarkTheme();
  const darkSlab = color === 'slab' && dark;
  const content = `
    <path d="${geo.sil}" fill="url(#g-${color}-side)"/>
    <path d="${geo.right}" fill="#3a2a14" opacity="${dark ? (darkSlab ? 0.2 : 0.11) : 0.05}"/>
    <path d="${geo.top}" fill="url(#g-${color}-top)"/>
    <path d="${geo.sheen}" fill="#fff" opacity="${darkSlab ? 0.05 : 0.22}" filter="url(#blur-sm)"/>
    <path d="${geo.bevel}" transform="translate(0 1.4)" fill="none" stroke="#fff" stroke-opacity="${darkSlab ? 0.2 : 0.75}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="${geo.bevel}" transform="translate(0 3.4)" fill="none" stroke="#5a4123" stroke-opacity=".07" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${geo.sil}" fill="none" stroke="${darkSlab ? SLAB_DARK_STROKE : stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  return darkSlab ? content : protectSvg(content);
}

// Blurred ground contact shadow under floating/grounded prism (`mi`)
export function renderFloorShadow(geo, h, lift = 0, opacity = 0.26) {
  const baseDrop = Math.min(9, 3 + h * 0.15);
  const fade = 1 - Math.min(1, lift / 140) * 0.85;
  return `<path d="${geo.sil}" transform="translate(0 ${rnd(baseDrop + lift)})" fill="#6b5236" opacity="${rnd(opacity * fade)}" filter="url(#blur-lg)"/>`;
}

// Sharp-edged architectural mini cube (device screen / keyboard / chimney / roof accents) (`Oi`)
export function renderMiniCube({ x0, x1, y0, y1, z0, z1 }, { top, front, left, sw = 1.5, r = 2 }) {
  const pTop = [isoProject(x0, y0, z1), isoProject(x0, y1, z1), isoProject(x1, y1, z1), isoProject(x1, y0, z1)];
  const pFront = [isoProject(x1, y0, z1), isoProject(x1, y1, z1), isoProject(x1, y1, z0), isoProject(x1, y0, z0)];
  const pLeft = [isoProject(x0, y0, z1), isoProject(x1, y0, z1), isoProject(x1, y0, z0), isoProject(x0, y0, z0)];
  const pOut = [
    isoProject(x0, y0, z1),
    isoProject(x0, y1, z1),
    isoProject(x1, y1, z1),
    isoProject(x1, y1, z0),
    isoProject(x1, y0, z0),
    isoProject(x0, y0, z0),
  ];
  return `
    <path d="${roundPoly(pLeft, r)}" fill="${left}"/>
    <path d="${roundPoly(pFront, r)}" fill="${front}"/>
    <path d="${roundPoly(pTop, r)}" fill="${top}"/>
    <path d="${roundPoly(pOut, r)}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

// Compact space-saving nameplate integrated directly onto a shape's front plinth/face
export function renderInlinePlate(cx, cy, text, tone = 'paper') {
  const palette = getPillTone(tone);
  const str = String(text ?? '');
  const tw = measureTextWidth(str, 9.5);
  const w = tw + 12;
  const h = 16;
  const x = cx - w / 2;
  const y = cy - h / 2;
  return `
    <g class="pill pill--inline">
      <rect x="${rnd(x)}" y="${rnd(y + 1.5)}" width="${rnd(w)}" height="${h}" rx="5.5" fill="${DROP_DARK}"/>
      <rect x="${rnd(x)}" y="${rnd(y)}" width="${rnd(w)}" height="${h}" rx="5.5" fill="${palette.bg}" stroke="${palette.line || '#211e1b'}" stroke-width="1.2"/>
      <text x="${rnd(cx)}" y="${rnd(cy + 3.3)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${palette.fg}">${escapeXml(str)}</text>
    </g>`;
}

// Crisp pop-shadow pill badge (`ii`)
export function renderPill(cx, cy, text, { tone = 'paper', size = 10.5, icon = null } = {}) {
  const palette = getPillTone(tone);
  const iconPad = icon ? 15 : 0;
  const { lines, tw, h } = measureLabelLines(text, size);
  const w = tw + 18 + iconPad;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const lh = lineHeightFor(size);
  const textSvg = lines
    .map(
      (line, idx) =>
        `<text x="${rnd(x + 9 + iconPad + tw / 2)}" y="${rnd(cy + size * 0.36 + (idx - (lines.length - 1) / 2) * lh)}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${palette.fg}">${escapeXml(line)}</text>`,
    )
    .join('');

  return `
    <g class="pill">
      <rect x="${rnd(x)}" y="${rnd(y + 2)}" width="${rnd(w)}" height="${h}" rx="10.5" fill="${DROP_DARK}"/>
      <rect x="${rnd(x)}" y="${rnd(y)}" width="${rnd(w)}" height="${h}" rx="10.5" fill="${palette.bg}" stroke="${palette.line || '#211e1b'}" stroke-width="${palette.line ? 1.4 : 1.3}"/>
      ${icon ? drawGlyph(icon, x + 9 + 6, cy, 12, { stroke: 2.2, color: palette.icon || palette.fg }) : ''}
      ${textSvg}
    </g>`;
}

// Live CPU utilization meter pill (`li`)
export function renderCpuPill(cx, cy, cpu) {
  const pct = Math.round(clamp01(cpu) * 100);
  const barColor = cpu < 0.6 ? '#7fc278' : cpu < 0.85 ? '#efb041' : '#e5534b';
  const x = cx - 43;
  const y = cy - 10.5;
  const barX = x + 23;
  const tone = getPillTone('paper');
  return `
    <g class="pill">
      <rect x="${rnd(x)}" y="${rnd(y + 2)}" width="86" height="21" rx="10.5" fill="${DROP_DARK}"/>
      <rect x="${rnd(x)}" y="${rnd(y)}" width="86" height="21" rx="10.5" fill="${tone.bg}" stroke="${tone.line || '#211e1b'}" stroke-width="1.3"/>
      ${drawGlyph('cpu', x + 13, cy, 11, { stroke: 2.2, color: '#6f6961' })}
      <rect x="${rnd(barX)}" y="${rnd(cy - 3.5)}" width="28" height="7" rx="3.5" fill="#e6ddd0"/>
      <rect x="${rnd(barX)}" y="${rnd(cy - 3.5)}" width="${rnd(Math.max(3, 28 * clamp01(cpu)))}" height="7" rx="3.5" fill="${barColor}"/>
      <text x="${rnd(x + 86 - 9)}" y="${rnd(cy + 3.6)}" text-anchor="end" font-size="10.5" font-weight="800" fill="${INK}">${pct}%</text>
    </g>`;
}

const maxPillHalfWidth = (e) =>
  Math.max(
    0,
    e.cpu >= 0 ? 43 : 0,
    ...(e.tags || []).map((t) => (measureTextWidth(t.text, 10.5) + 18 + (t.icon ? 15 : 0)) / 2),
  );

const widenBoundsForPills = (bounds, cx, halfW) =>
  halfW ? [Math.min(bounds[0], cx - halfW - 5), bounds[1], Math.max(bounds[2], cx + halfW + 5), bounds[3]] : bounds;

const deviceBoundsPad = (tags = [], screenX, outline) => {
  const half = Math.max(
    0,
    ...tags.map((t) => (measureTextWidth(t.text, 10.5) + 18 + (t.icon ? 15 : 0)) / 2),
  );
  const xs = outline.map((p) => p[0]);
  const padL = Math.max(8, Math.min(...xs) - (screenX - half) + 8);
  const padR = Math.max(8, screenX + half + 8 - Math.max(...xs));
  return [padL, 18 + tags.length * 26, padR, 40];
};

// --- 1. BLOCK ENTITY (`block`: servers, balancers, routers, caches, gateways, workers) ---
export function renderBlock(e) {
  const half = (e.s || 4) / 2;
  const h = e.h ?? 46;
  const geo = buildPrismGeo({
    x0: e.x - half,
    x1: e.x + half,
    y0: e.y - half,
    y1: e.y + half,
    h,
    radius: e.radius ?? 9,
  });
  const lift = e.lift || 0;
  const cx = geo.T[0];
  const cy = geo.ty;
  const fadeContent = 1 - (e.dead || 0) * 0.5 - (e.dim || 0) * 0.35;
  const slabMode = isDarkSlab(e.color);
  const wrapInk = slabMode ? (s) => s : protectSvg;

  const rawLines = Array.isArray(e.label) ? e.label : e.label ? [String(e.label)] : [];
  const labelOffsetY = cy + ((e.s || 4) * 14 * 0.5 + h) * 0.4;
  let labelSvg = '';
  if (rawLines.length) {
    if (rawLines.length === 1 && !e.sub) {
      labelSvg = renderCenteredText(cx, labelOffsetY + 4.5, rawLines[0], 13.5, 800);
    } else if (rawLines.length === 1) {
      labelSvg =
        renderCenteredText(cx, labelOffsetY, rawLines[0], 13.5, 800) +
        renderCenteredText(cx, labelOffsetY + 14, e.sub, 10, 600);
    } else if (e.sub) {
      labelSvg =
        renderCenteredText(cx, labelOffsetY - 9, rawLines[0], 13, 800) +
        renderCenteredText(cx, labelOffsetY + 6.5, rawLines[1], 13, 800) +
        renderCenteredText(cx, labelOffsetY + 20.5, e.sub, 10, 600);
    } else {
      labelSvg =
        renderCenteredText(cx, labelOffsetY - 3.5, rawLines[0], 13, 800) +
        renderCenteredText(cx, labelOffsetY + 12, rawLines[1], 13, 800);
    }
  }

  const iconScale = e.s >= 6 ? 1.15 : e.s < 3.5 ? 0.8 : 1;
  const iconCenterY = rawLines.length ? cy - 1 : cy + 2;
  const glyphInk = slabMode ? '#f2f3f5' : INK;
  let glyphSvg = '';
  if (TOP_GLYPHS[e.glyph]) {
    glyphSvg = TOP_GLYPHS[e.glyph](cx, iconCenterY, iconScale, glyphInk);
  } else if (e.glyph) {
    glyphSvg = drawGlyph(e.glyph, cx, cy - 1, 24 * (e.s >= 6 ? 1.1 : 1), { stroke: 1.9, color: glyphInk });
  }

  const deadX =
    e.dead > 0.01
      ? `<g opacity="${rnd(e.dead)}" stroke="#c0392b" stroke-width="3.2" stroke-linecap="round">
           <path d="M${rnd(cx - 9)},${rnd(cy - 10)} L${rnd(cx + 9)},${rnd(cy + 8)} M${rnd(cx + 9)},${rnd(cy - 10)} L${rnd(cx - 9)},${rnd(cy + 8)}"/>
         </g>`
      : '';

  const body = `
    <g opacity="${rnd(e.opacity ?? 1)}">
      ${renderFloorShadow(geo, h, lift, 0.26)}
      <g transform="translate(0 ${rnd(-lift)})">
        ${e.heat > 0.01 ? `<g class="pulse"><path d="${geo.sil}" fill="#f0552f" opacity="${rnd(e.heat * 0.7)}" filter="url(#glow)"/></g>` : ''}
        ${renderPrismFaces(geo, e.color)}
        ${e.heat > 0.01 ? `<path d="${geo.sil}" fill="#f0552f" opacity="${rnd(e.heat * 0.3)}"/>` : ''}
        ${e.dead > 0.01 ? wrapInk(`<path d="${geo.sil}" fill="${slabMode ? '#15171C' : '#b9b2a8'}" opacity="${rnd(e.dead * 0.62)}"/><path d="${geo.sil}" fill="none" stroke="${slabMode ? SLAB_DARK_STROKE : INK}" stroke-width="1.9" stroke-linejoin="round"/>`) : ''}
        ${e.dim > 0.01 ? `<path d="${geo.sil}" fill="${isDarkTheme() ? '#101217' : '#f4ebe0'}" opacity="${rnd(e.dim * (isDarkTheme() ? 0.55 : 0.45))}"/>` : ''}
        <g opacity="${rnd(fadeContent)}">${wrapInk(`${(e.dead || 0) > 0.5 ? '' : glyphSvg}<g opacity="${rnd(e.labelFade ?? 1)}">${labelSvg}</g>`)}</g>
        ${deadX}
      </g>
    </g>`;

  const below = e.pills === 'below';
  let pillY = below ? geo.Bd[1] - lift + 20 : geo.T[1] - lift - 17;
  const pills = [];
  if (e.cpu >= 0) pills.push(renderCpuPill(cx, 0, e.cpu));
  for (const tag of e.tags || []) {
    pills.push(`<g opacity="${rnd(e.tagFade ?? 1)}">${renderPill(cx, 0, tag.text, tag)}</g>`);
  }
  let over = '';
  for (const p of pills) {
    over += `<g transform="translate(0 ${rnd(pillY)})">${p}</g>`;
    pillY += below ? 26 : -26;
  }
  over = over ? `<g opacity="${rnd(e.opacity ?? 1)}">${over}</g>` : '';

  const poly = geo.outline.map(([px, py]) => [px, py - lift]);
  const rawBounds = boundsOf(
    geo.outline,
    below ? [8, 8, 8, 14 + pills.length * 26] : [8, 8 + Math.max(pills.length, 1) * 26, 8, 14],
  );
  return {
    body,
    over,
    poly,
    bounds: widenBoundsForPills(rawBounds, cx, maxPillHalfWidth(e)),
  };
}

// --- 2. CROWD ENTITY (`crowd`: homes, ISPs, customer networks, user bases) ---
const CROWD_COLORS = ['#F3B47F', '#A9C5E8', '#B3D79F', '#CBBAE6', '#F6CD82'];
const crowdHash = (i, j) => {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function renderPerson(x, y, z, scaleAlpha, color) {
  const [sx, sy] = isoProject(x, y, z);
  const s = (0.35 + 0.65 * scaleAlpha) * 1.3;
  return `
    <g opacity="${rnd(scaleAlpha)}" transform="translate(${rnd(sx)} ${rnd(sy - (1 - scaleAlpha) * 10)}) scale(${rnd(s)})">
      <ellipse cx="0" cy="0" rx="5.6" ry="2.8" fill="#6b5236" opacity=".18"/>
      <path d="M-5.2,0 V-9 A5.2,5.2 0 0 1 5.2,-9 V0 A5.2,2.4 0 0 1 -5.2,0 Z" fill="${color}" stroke="${INK}" stroke-width="1.25"/>
      <circle cx="0" cy="-17.6" r="4.3" fill="#fdf6ec" stroke="${INK}" stroke-width="1.25"/>
    </g>`;
}

export function renderCrowd(e) {
  const geo = buildPrismGeo({ x0: e.x0, x1: e.x1, y0: e.y0, y1: e.y1, h: 10, radius: 8 });
  const mx = (e.x0 + e.x1) / 2;
  const my = (e.y0 + e.y1) / 2;
  const spanX = (e.x1 - e.x0) / 2 - 0.85;
  const spanY = (e.y1 - e.y0) / 2 - 0.85;
  const step = 1.75;
  const nx = Math.max(0, Math.floor(spanX / step));
  const ny = Math.max(0, Math.floor(spanY / step));
  const slots = [];
  for (let i = -nx; i <= nx; i++) {
    for (let j = -ny; j <= ny; j++) {
      slots.push({ i, j, key: Math.abs(i) + crowdHash(i, j) * 1.6 });
    }
  }
  slots.sort((a, b) => a.key - b.key);
  const peopleSvg = slots
    .map((slot, idx) => ({ ...slot, a: clamp01((e.count ?? 0) - idx) }))
    .filter((s) => s.a > 0.01)
    .sort((a, b) => a.i - a.j - (b.i - b.j))
    .map((s) =>
      renderPerson(
        mx + s.i * step,
        my + s.j * step,
        10,
        s.a,
        CROWD_COLORS[Math.abs(s.i * 3 + s.j * 7) % CROWD_COLORS.length],
      ),
    )
    .join('');

  const lift = e.lift || 0;
  const [plateX, plateY] = geo.Bd;
  const body = `
    <g opacity="${rnd(e.opacity ?? 1)}">
      ${renderFloorShadow(geo, 10, lift, 0.2)}
      <g transform="translate(0 ${rnd(-lift)})">
        ${renderPrismFaces(geo, 'slab', { stroke: '#3b3631', sw: 1.5 })}
        ${protectSvg(peopleSvg)}
      </g>
    </g>`;

  const over = e.label
    ? `<g opacity="${rnd((e.opacity ?? 1) * (e.labelFade ?? 1))}" transform="translate(0 ${rnd(-lift)})">${renderInlinePlate(plateX, plateY - 4, e.label)}</g>`
    : '';
  return {
    body,
    over,
    poly: geo.outline.map(([px, py]) => [px, py - lift]),
    bounds: boundsOf(geo.outline, [8, 28, 8, 18]),
  };
}

// --- 3. GHOST ENTITY (`ghost`: unprovisioned / missing / logical boundary) ---
export function renderGhost(e) {
  const half = (e.s || 6) / 2;
  const h = e.h ?? 90;
  const x0 = e.x - half;
  const x1 = e.x + half;
  const y0 = e.y - half;
  const y1 = e.y + half;
  const seg = (a, b, faint) =>
    `<path d="M${a[0]},${a[1]} L${b[0]},${b[1]}" stroke="${INK}" stroke-opacity="${faint ? 0.22 : 0.55}" stroke-width="1.4" stroke-dasharray="5 4" fill="none"/>`;
  const top = [isoProject(x0, y0, h), isoProject(x0, y1, h), isoProject(x1, y1, h), isoProject(x1, y0, h)];
  const bot = [isoProject(x0, y0, 0), isoProject(x0, y1, 0), isoProject(x1, y1, 0), isoProject(x1, y0, 0)];
  const wire = [
    seg(top[0], top[1]),
    seg(top[1], top[2]),
    seg(top[2], top[3]),
    seg(top[3], top[0]),
    seg(bot[0], bot[3]),
    seg(bot[3], bot[2]),
    seg(top[0], bot[0]),
    seg(top[2], bot[2]),
    seg(top[3], bot[3]),
    seg(bot[0], bot[1], true),
    seg(bot[1], bot[2], true),
    seg(top[1], bot[1], true),
  ].join('');
  const [rx, ry] = top[2];
  const wPill = e.label ? measureTextWidth(e.label, 10.5) + 33 : 0;
  return {
    body: `<g opacity="${rnd(e.opacity ?? 1)}">${wire}</g>`,
    over: e.label
      ? `<g opacity="${rnd(e.opacity ?? 1)}">${renderPill(rx + 14 + wPill / 2, ry + 18, e.label, { tone: 'gray', icon: 'alert' })}</g>`
      : '',
    poly: null,
    bounds: boundsOf([...top, ...bot, ...(e.label ? [[rx + 22 + wPill, ry]] : [])], [8, 30, 8, 8]),
  };
}

// --- 4. DEVICE ENTITY (`device`: laptop or smartphone on isometric slab) ---
function renderPhone(e, plinthGeo, hPlinth) {
  const screenBox = { x0: e.x - 0.2, x1: e.x + 0.25, y0: e.y - 1.2, y1: e.y + 1.2, z0: hPlinth + 1, z1: hPlinth + 64 };
  const sw = (screenBox.y1 - screenBox.y0) * 14;
  const sh = screenBox.z1 - screenBox.z0;
  const innerW = sw - 5;
  const screenSvg = `
    <rect x="2.5" y="2.5" width="${rnd(innerW)}" height="${rnd(sh - 5)}" rx="3.5" fill="#FBF8F4"/>
    <rect x="${rnd(sw / 2 - 4)}" y="3.6" width="8" height="2.2" rx="1.1" fill="#3D3935"/>
    <rect x="2.5" y="8" width="${rnd(innerW)}" height="7" fill="#E4D9CB"/>
    <rect x="5" y="19" width="${rnd(innerW * 0.62)}" height="7" rx="3" fill="#ECE6DC"/>
    <rect x="${rnd(2.5 + innerW * 0.32)}" y="29" width="${rnd(innerW * 0.6)}" height="7" rx="3" fill="#CBBAE6"/>
    <rect x="5" y="39" width="${rnd(innerW * 0.5)}" height="7" rx="3" fill="#ECE6DC"/>
    <rect x="5" y="${rnd(sh - 12)}" width="${rnd(innerW - 5)}" height="5" rx="2.5" fill="#E4D9CB"/>
    <rect x="2.5" y="2.5" width="${rnd(innerW)}" height="${rnd(sh - 5)}" rx="3.5" fill="url(#screen-glare)"/>`;

  const lift = e.lift || 0;
  const body = `
    <g opacity="${rnd(e.opacity ?? 1)}">
      ${renderFloorShadow(plinthGeo, hPlinth, lift, 0.2)}
      <g transform="translate(0 ${rnd(-lift)})">
        ${renderPrismFaces(plinthGeo, 'slab', { stroke: '#3b3631', sw: 1.5 })}
        <path d="${roundPoly([
          isoProject(screenBox.x0 - 0.5, screenBox.y0 - 0.3, hPlinth),
          isoProject(screenBox.x0 - 0.5, screenBox.y1 + 0.3, hPlinth),
          isoProject(screenBox.x1 + 0.9, screenBox.y1 + 0.3, hPlinth),
          isoProject(screenBox.x1 + 0.9, screenBox.y0 - 0.3, hPlinth),
        ], 5)}" fill="#6b5236" opacity=".16" filter="url(#blur-sm)"/>
        ${protectSvg(`
          ${renderMiniCube(screenBox, { top: '#8B8580', front: '#3D3935', left: '#6E6862', r: 3.5, sw: 1.5 })}
          <g transform="${matLeftWall(screenBox.x1, screenBox.y0, screenBox.z1)}">${screenSvg}</g>
        `)}
      </g>
    </g>`;

  const [nx, ny] = plinthGeo.Bd;
  const [tx, ty] = isoProject(screenBox.x0, e.y, screenBox.z1);
  let over = e.label ? `<g opacity="${rnd(e.labelFade ?? 1)}">${renderInlinePlate(nx, ny - 5, e.label)}</g>` : '';
  let py = ty - 20;
  for (const tag of e.tags || []) {
    over += `<g transform="translate(0 ${rnd(py)})" opacity="${rnd(e.tagFade ?? 1)}">${renderPill(tx, 0, tag.text, tag)}</g>`;
    py -= 26;
  }
  over = over ? `<g opacity="${rnd(e.opacity ?? 1)}" transform="translate(0 ${rnd(-lift)})">${over}</g>` : '';
  return {
    body,
    over,
    poly: plinthGeo.outline.map(([px, py2]) => [px, py2 - lift]),
    bounds: boundsOf([...plinthGeo.outline, [tx, ty]], [10, 18 + (e.tags?.length || 0) * 26, 10, 16]),
  };
}

export function renderDevice(e) {
  const w = e.w ?? 6;
  const d = e.d ?? 6;
  const x0 = e.x - d / 2;
  const x1 = e.x + d / 2;
  const y0 = e.y - w / 2;
  const y1 = e.y + w / 2;
  const plinthGeo = buildPrismGeo({ x0, x1, y0, y1, h: 16, radius: 9 });
  if (e.form === 'phone') return renderPhone(e, plinthGeo, 16);

  const screenBox = { x0: x0 + 0.7, x1: x0 + 1.05, y0: y0 + 0.9, y1: y1 - 0.9, z0: 19, z1: 66 };
  const keyBox = { x0: screenBox.x1, x1: screenBox.x1 + 2.7, y0: screenBox.y0, y1: screenBox.y1, z0: 16, z1: 19 };
  const lidW = (screenBox.y1 - screenBox.y0) * 14;
  const lidH = screenBox.z1 - screenBox.z0;
  const cols = Math.floor((lidW - 6) / 4.7);
  let keysSvg = '';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < cols; c++) {
      keysSvg += `<rect x="${rnd(3 + c * 4.7)}" y="${rnd(2.5 + r * 4.3)}" width="3.8" height="3.3" rx=".7"/>`;
    }
  }
  const scrW = lidW - 6.8;
  const scrH = lidH - 8;
  const photoMode = e.screen === 'photo';
  const screenSvg = `
    <rect x="3.4" y="3.4" width="${rnd(scrW)}" height="${rnd(scrH)}" rx="1.5" fill="#FBF8F4"/>
    <rect x="3.4" y="3.4" width="${rnd(scrW)}" height="7" rx="1.5" fill="#E4D9CB"/>
    <circle cx="6.6" cy="6.9" r="1" fill="#E5534B"/><circle cx="9.6" cy="6.9" r="1" fill="#EFB041"/><circle cx="12.6" cy="6.9" r="1" fill="#7FC278"/>
    <rect x="16" y="5" width="${rnd(scrW - 16)}" height="3.8" rx="1.9" fill="#FBF8F4"/>
    ${
      photoMode
        ? `<rect x="7" y="13.5" width="${rnd(scrW - 7.2)}" height="16" rx="1.5" fill="#C9E2BA" stroke="#46413b" stroke-width=".6"/>
           <circle cx="${rnd(7 + (scrW - 7.2) * 0.72)}" cy="18.5" r="2.6" fill="#F6CD82"/>
           <path d="M7,29.5 L16,20 L25,27 L34,18 L${rnd(7 + scrW - 7.2)},29.5 Z" fill="#7FC278"/>
           <rect x="7" y="32" width="${rnd((scrW - 7.2) * 0.75)}" height="2.6" rx="1.3" fill="#5F9F58"/>`
        : `<rect x="7" y="14.5" width="${rnd(scrW - 7.2)}" height="12" rx="1.5" fill="url(#screen)"/>
           <rect x="7" y="29.5" width="${rnd((scrW - 7.2) * 0.62)}" height="2.6" rx="1.3" fill="#D6CCBF"/>
           <rect x="7" y="34" width="${rnd((scrW - 7.2) * 0.8)}" height="2.6" rx="1.3" fill="#D6CCBF"/>`
    }
    <rect x="3.4" y="3.4" width="${rnd(scrW)}" height="${rnd(scrH)}" rx="1.5" fill="url(#screen-glare)"/>`;

  const lift = e.lift || 0;
  const body = `
    <g opacity="${rnd(e.opacity ?? 1)}">
      ${renderFloorShadow(plinthGeo, 16, lift, 0.2)}
      <g transform="translate(0 ${rnd(-lift)})">
        ${renderPrismFaces(plinthGeo, 'slab', { stroke: '#3b3631', sw: 1.5 })}
        <path d="${roundPoly([
          isoProject(screenBox.x0 - 0.3, screenBox.y0 - 0.3, 16),
          isoProject(screenBox.x0 - 0.3, screenBox.y1 + 0.3, 16),
          isoProject(keyBox.x1 + 0.3, keyBox.y1 + 0.3, 16),
          isoProject(keyBox.x1 + 0.3, keyBox.y0 - 0.3, 16),
        ], 6)}" fill="#6b5236" opacity=".14" filter="url(#blur-sm)"/>
        ${protectSvg(`
          ${renderMiniCube(keyBox, { top: '#efeae4', front: '#cfc8c0', left: '#ddd6ce', r: 2.5, sw: 1.4 })}
          <g transform="${matRightPlane(keyBox.x0 + 0.15, keyBox.y0, keyBox.z1)}" fill="#fbf8f4" stroke="#b9b1a7" stroke-width=".55">
            ${keysSvg}
            <rect x="${rnd(lidW / 2 - 10)}" y="21.5" width="20" height="9" rx="1.6"/>
          </g>
          ${renderMiniCube(screenBox, { top: '#8B8580', front: '#3D3935', left: '#6E6862', r: 3, sw: 1.5 })}
          <g transform="${matLeftWall(screenBox.x1, screenBox.y0, screenBox.z1)}">${screenSvg}</g>
        `)}
      </g>
    </g>`;

  const [nx, ny] = plinthGeo.Bd;
  const [tx, ty] = isoProject(screenBox.x0, (screenBox.y0 + screenBox.y1) / 2, screenBox.z1);
  let over = e.label ? `<g opacity="${rnd(e.labelFade ?? 1)}">${renderInlinePlate(nx, ny - 5, e.label)}</g>` : '';
  let py = ty - 22;
  for (const tag of e.tags || []) {
    over += `<g transform="translate(0 ${rnd(py)})" opacity="${rnd(e.tagFade ?? 1)}">${renderPill(tx, 0, tag.text, tag)}</g>`;
    py -= 26;
  }
  over = over ? `<g opacity="${rnd(e.opacity ?? 1)}" transform="translate(0 ${rnd(-lift)})">${over}</g>` : '';
  return {
    body,
    over,
    poly: plinthGeo.outline.map(([px, py2]) => [px, py2 - lift]),
    bounds: boundsOf([...plinthGeo.outline, [tx, ty]], [10, 18 + (e.tags?.length || 0) * 26, 10, 16]),
  };
}

// --- 5. DATABASE CYLINDER (`db`: SQL/NoSQL store, zone/cache/vault cylinders) ---
export function renderDb(e) {
  const r = e.r ?? 1.7;
  const h = e.h ?? 38;
  const rx = Math.SQRT2 * 14 * r;
  const ry = rx / 2;
  const color = resolveColorName(e.color || 'purple');
  const [cx, baseY] = isoProject(e.x, e.y, 0);
  const lift = e.lift || 0;
  const botY = baseY - lift;
  const topY = botY - h;

  const sidePath = `M${rnd(cx - rx)},${rnd(topY)} V${rnd(botY)} A${rnd(rx)},${rnd(ry)} 0 0 0 ${rnd(cx + rx)},${rnd(botY)} V${rnd(topY)} Z`;
  const rimPath = `M${rnd(cx - rx)},${rnd(topY)} V${rnd(botY)} A${rnd(rx)},${rnd(ry)} 0 0 0 ${rnd(cx + rx)},${rnd(botY)} V${rnd(topY)}`;
  const shadowFade = 1 - Math.min(1, lift / 140) * 0.85;
  const fillLevel = e.cpu >= 0 ? clamp01(e.cpu) : 0;

  let fillSvg = '';
  if (fillLevel > 0.004) {
    const levelY = botY - fillLevel * h;
    const [fillColor, lineColor] =
      e.cpu < 0.6 ? ['#cfe8c0', '#5fa95a'] : e.cpu < 0.85 ? ['#f9dca3', '#d99a2b'] : ['#f5bdb2', '#d9473d'];
    const band = `M${rnd(cx - rx)},${rnd(levelY)} A${rnd(rx)},${rnd(ry)} 0 0 0 ${rnd(cx + rx)},${rnd(levelY)} V${rnd(botY)} A${rnd(rx)},${rnd(ry)} 0 0 1 ${rnd(cx - rx)},${rnd(botY)} Z`;
    const meniscus = `M${rnd(cx - rx + 1)},${rnd(levelY)} A${rnd(rx - 1)},${rnd(ry - 0.5)} 0 0 0 ${rnd(cx + rx - 1)},${rnd(levelY)}`;
    fillSvg = `<path d="${band}" fill="${fillColor}" opacity=".92"/>${fillLevel < 0.995 ? `<path d="${meniscus}" fill="none" stroke="${lineColor}" stroke-width="1.6" stroke-linecap="round"/>` : ''}`;
  }

  const body = `
    <g opacity="${rnd(e.opacity ?? 1)}">
      <ellipse cx="${rnd(cx)}" cy="${rnd(baseY + 5)}" rx="${rnd(rx + 3)}" ry="${rnd(ry + 1)}" fill="#6b5236" opacity="${rnd(0.22 * shadowFade)}" filter="url(#blur-md)"/>
      ${e.heat > 0.01 ? `<g class="pulse"><path d="${sidePath}" fill="#f0552f" opacity="${rnd(e.heat * 0.7)}" filter="url(#glow)"/></g>` : ''}
      ${protectSvg(`
        <path d="${sidePath}" fill="url(#g-${color}-side)"/>
        ${fillSvg}
        <path d="${sidePath}" fill="url(#cyl-sheen)"/>
        <ellipse cx="${rnd(cx)}" cy="${rnd(topY)}" rx="${rnd(rx)}" ry="${rnd(ry)}" fill="url(#g-${color}-top)"/>
        <path d="M${rnd(cx - rx + 3)},${rnd(topY + 2.5)} A${rnd(rx - 3)},${rnd(ry - 2)} 0 0 0 ${rnd(cx + rx - 3)},${rnd(topY + 2.5)}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/>
        <path d="${rimPath}" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
        <ellipse cx="${rnd(cx)}" cy="${rnd(topY)}" rx="${rnd(rx)}" ry="${rnd(ry)}" fill="none" stroke="${INK}" stroke-width="1.9"/>
        ${e.glyph ? drawGlyph(e.glyph, cx, topY + ry + h * 0.32, 16, { stroke: 1.8 }) : ''}
      `)}
    </g>`;

  let over = e.label
    ? `<g opacity="${rnd(e.labelFade ?? 1)}">${renderInlinePlate(cx, botY + ry * 0.48, e.label)}</g>`
    : '';
  let py = topY - ry - 15;
  const pills = [];
  if (e.cpu >= 0) pills.push(renderCpuPill(cx, 0, e.cpu));
  for (const tag of e.tags || []) {
    pills.push(`<g opacity="${rnd(e.tagFade ?? 1)}">${renderPill(cx, 0, tag.text, tag)}</g>`);
  }
  for (const p of pills) {
    over += `<g transform="translate(0 ${rnd(py)})">${p}</g>`;
    py -= 26;
  }
  over = over ? `<g opacity="${rnd(e.opacity ?? 1)}">${over}</g>` : '';

  const poly = [];
  for (let i = 0; i <= 8; i++) poly.push([cx - rx * Math.cos((Math.PI * i) / 8), topY - ry * Math.sin((Math.PI * i) / 8)]);
  for (let i = 0; i <= 8; i++) poly.push([cx + rx * Math.cos((Math.PI * i) / 8), botY + ry * Math.sin((Math.PI * i) / 8)]);
  return {
    body,
    over,
    poly,
    bounds: widenBoundsForPills(
      [cx - rx - 8, topY - ry - 12 - pills.length * 26, cx + rx + 8, botY + ry + 14],
      cx,
      maxPillHalfWidth(e),
    ),
  };
}

// --- 6. ZONE MAT ENTITY (`zone`: dashed ground boundary e.g. HOME LAN, IXP FABRIC, TLS TUNNEL) ---
export function renderZone(e) {
  if (Array.isArray(e.screenRect)) {
    let [rx0, ry0, rx1, ry1] = e.screenRect;
    const minW = e.label ? e.label.length * 7.4 + 34 : 0;
    if (rx1 - rx0 < minW) {
      const midX = (rx0 + rx1) / 2;
      rx0 = midX - minW / 2;
      rx1 = midX + minW / 2;
    }
    const pts = [
      [rx0, ry0],
      [rx1, ry0],
      [rx1, ry1],
      [rx0, ry1],
    ];
    const labelSvg = e.label
      ? `<text x="${rnd(rx0 + 14)}" y="${rnd(ry1 - 12)}" font-size="10" font-weight="800" letter-spacing="1.2" fill="#6f6961">${escapeXml(e.label)}</text>`
      : '';
    return {
      body: `
        <g opacity="${rnd(e.opacity ?? 1)}">
          <path d="${roundPoly(pts, 14)}" fill="#fffaf2" fill-opacity=".55" stroke="${INK}" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="6 5"/>
          ${labelSvg}
        </g>`,
      over: '',
      poly: pts,
      bounds: boundsOf(pts, [6, 6, 6, 6]),
    };
  }
  const pts = [isoProject(e.x0, e.y0), isoProject(e.x0, e.y1), isoProject(e.x1, e.y1), isoProject(e.x1, e.y0)];
  const labelSvg = e.label
    ? `<text transform="${matTopPlane(e.x0 + 0.9, e.y0 + 0.55, 0)}" font-size="10.5" font-weight="800" letter-spacing="1.6" fill="#6f6961">${escapeXml(e.label)}</text>`
    : '';
  return {
    body: `
      <g opacity="${rnd(e.opacity ?? 1)}">
        <path d="${roundPoly(pts, 8)}" fill="#fffaf2" fill-opacity=".55" stroke="${INK}" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="6 5"/>
        ${labelSvg}
      </g>`,
    over: '',
    poly: pts,
    bounds: boundsOf(pts, [6, 6, 6, 6]),
  };
}

// --- 7. QUEUE BEADS ENTITY (`queue`: backlog dots waiting ahead of a bottle-neck) ---
export function renderQueue(e) {
  let body = '';
  const pts = [];
  const total = Math.ceil(e.n || 0);
  const [dx, dy] = e.dir || [0, -1];
  const gap = e.gap ?? 1;
  for (let i = total - 1; i >= 0; i--) {
    const alpha = clamp01((e.n || 0) - i);
    const [sx, sy] = isoProject(e.x + dx * gap * i, e.y + dy * gap * i, 0);
    pts.push([sx, sy]);
    body += `<g opacity="${rnd(alpha * (e.opacity ?? 1))}" transform="translate(${rnd(sx)} ${rnd(sy - (1 - alpha) * 8)}) scale(${rnd(0.5 + alpha * 0.5)})">
      <circle r="4.6" fill="${e.color || '#efb041'}" stroke="${INK}" stroke-width="1.5"/></g>`;
  }
  return {
    body: protectSvg(body),
    over: '',
    poly: null,
    bounds: pts.length ? boundsOf(pts, [8, 8, 8, 8]) : [0, 0, 0, 0],
  };
}

// --- 8. HUD INSPECTION PANEL (`panel` / `tableCard`) ---
const BAR_TONES = {
  green: '#9FD28F',
  amber: '#EFB041',
  red: '#E5534B',
  gray: '#B5AB9E',
  violet: '#CBBAE6',
  blue: '#A9C5E8',
};

function renderHockeyChart(x, y, w, h, marker = 0.5) {
  const curveY = (u) => Math.min(1, 0.06 / Math.max(0.02, 1 - u));
  const px = (u) => x + u * w;
  const py = (v) => y + h - v * h;
  let path = '';
  for (let i = 0; i <= 60; i++) {
    const u = (i / 60) * 0.985;
    path += `${i ? 'L' : 'M'}${rnd(px(u))},${rnd(py(curveY(u)))} `;
  }
  const m = Math.min(0.985, marker);
  const mx = px(m);
  const my = py(curveY(m));
  const dotColor = marker >= 0.85 ? '#e5534b' : marker >= 0.6 ? '#efb041' : '#7fc278';
  return `
    <path d="M${rnd(x)},${rnd(y)} V${rnd(y + h)} H${rnd(x + w)}" fill="none" stroke="#a59c90" stroke-width="1.2"/>
    <rect x="${rnd(px(0.8))}" y="${rnd(y)}" width="${rnd(px(1) - px(0.8))}" height="${rnd(h)}" fill="#e5534b" opacity=".08"/>
    <path d="${path}" fill="none" stroke="${INK}" stroke-width="2"/>
    <path d="M${rnd(mx)},${rnd(y + h)} V${rnd(my)}" stroke="${dotColor}" stroke-width="1.4" stroke-dasharray="3 3"/>
    <circle cx="${rnd(mx)}" cy="${rnd(my)}" r="5.2" fill="${dotColor}" stroke="${INK}" stroke-width="1.6"/>
    <text x="${rnd(x + w)}" y="${rnd(y + h + 14)}" text-anchor="end" font-size="9.5" font-weight="700" fill="#6f6961">utilization -&gt;</text>
    <text x="${rnd(x + 4)}" y="${rnd(y + 9)}" font-size="9.5" font-weight="700" fill="#6f6961">latency</text>
    <text x="${rnd(Math.min(mx, x + w - 30))}" y="${rnd(Math.max(my - 10, y + 22))}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${INK}">${Math.round(marker * 100)}%</text>`;
}

function renderWaterfallBars(x, y, w, labelColW, bars, noteColW = 46) {
  const trackX = x + labelColW;
  const trackW = Math.max(40, w - labelColW - noteColW);
  return bars
    .map((bar, i) => {
      const ry = y + i * 19;
      const bx = trackX + (bar.from || 0) * trackW;
      const bw = Math.max(3, ((bar.to ?? 1) - (bar.from || 0)) * trackW);
      return `
        <text x="${rnd(x)}" y="${rnd(ry + 12)}" font-size="10.5" font-weight="${bar.bold ? 800 : 500}" fill="#34302b">${escapeXml(bar.label)}</text>
        <rect x="${rnd(trackX)}" y="${rnd(ry + 3)}" width="${rnd(trackW)}" height="11" rx="3" fill="#f1e8db"/>
        <rect x="${rnd(bx)}" y="${rnd(ry + 3)}" width="${rnd(bw)}" height="11" rx="3" fill="${BAR_TONES[bar.tone || 'gray'] || BAR_TONES.gray}" stroke="${INK}" stroke-opacity=".55" stroke-width="1"/>
        <text x="${rnd(bx + bw + 6)}" y="${rnd(ry + 12)}" font-size="10" font-weight="800" fill="${INK}">${escapeXml(bar.note || '')}</text>`;
    })
    .join('');
}

// Convert legacy `rows` format into designed-to-scale formatted `lines` if `lines` omitted
function normalizePanelLines(e) {
  if (Array.isArray(e.lines) && e.lines.length) return e.lines;
  if (!Array.isArray(e.rows)) return [];
  return e.rows.map((r) => {
    if (typeof r === 'string') return r;
    const prefix = r.tone === 'green' ? '= ' : r.tone === 'red' ? '! ' : r.tone === 'muted' ? '# ' : '';
    const key = r.key || r[0] || '';
    const val = r.value ?? r.val ?? r[1] ?? '';
    return val !== '' ? `${prefix}**${key}**  ${val}` : `${prefix}${key}`;
  });
}

export function renderPanel(e) {
  const lines = normalizePanelLines(e);
  const bars = e.bars || [];
  const title = e.title || 'Details';
  const [px, py] = isoProject(e.x || 0, e.y || 0, e.z || 0);
  const titleW = measureTextWidth(title, 10) + title.length + 48;
  const lineW = lines.map((l) => measureTextWidth(l.replace(/\*\*/g, '').replace(/^[=#!] /, ''), 11.5) + 30);
  const labelColW = e.chart === 'bars' && bars.length ? Math.max(...bars.map((b) => measureTextWidth(b.label, 10.5))) + 14 : 0;
  const noteColW = e.chart === 'bars' && bars.length ? Math.max(46, ...bars.map((b) => measureTextWidth(b.note || '', 10) + 12)) : 0;

  const w = Math.max(e.w || 0, titleW, ...lineW, e.chart === 'bars' ? labelColW + 184 + noteColW : e.chart ? 220 : 0);
  const chartH = e.chart === 'hockey' ? 96 : e.chart === 'bars' ? bars.length * 19 : 0;
  const h = 34 + lines.length * 18 + (e.chart === 'hockey' ? chartH + 22 : e.chart === 'bars' ? chartH + 12 : 0) + 6;
  const x = px + (e.dx || 0);
  const y = py + (e.dy || 0) - (e.lift || 0);
  const boxW = e.boxW ?? w;
  const boxH = e.boxH ?? h;
  const fade = e.fade ?? 1;

  let linesSvg = '';
  lines.forEach((line, i) => {
    const ly = y + 34 + i * 18 + 12;
    if (line.startsWith('= ')) {
      linesSvg += `<rect x="${rnd(x + 10)}" y="${rnd(ly - 13)}" width="${rnd(w - 20)}" height="18" rx="5" fill="#dcefd2"/>`;
      linesSvg += `<text x="${rnd(x + 16)}" y="${rnd(ly)}" font-size="11.5" font-weight="800" fill="#24521c">${formatRichText(line.slice(2))}</text>`;
    } else if (line.startsWith('! ')) {
      linesSvg += `<rect x="${rnd(x + 10)}" y="${rnd(ly - 13)}" width="${rnd(w - 20)}" height="18" rx="5" fill="#f8d5cf"/>`;
      linesSvg += `<text x="${rnd(x + 16)}" y="${rnd(ly)}" font-size="11.5" font-weight="800" fill="#8f2a22">${formatRichText(line.slice(2))}</text>`;
    } else if (line.startsWith('# ')) {
      linesSvg += `<text x="${rnd(x + 16)}" y="${rnd(ly)}" font-size="10.5" font-weight="500" fill="#8b847a">${formatRichText(line.slice(2))}</text>`;
    } else {
      linesSvg += `<text x="${rnd(x + 16)}" y="${rnd(ly)}" font-size="11.5" font-weight="500" fill="#34302b">${formatRichText(line)}</text>`;
    }
  });

  const chartY = y + 34 + lines.length * 18 + 10;
  const chartSvg =
    e.chart === 'hockey'
      ? renderHockeyChart(x + 18, chartY, w - 36, chartH - 14, e.marker ?? 0.5)
      : e.chart === 'bars'
        ? renderWaterfallBars(x + 16, chartY - 2, w - 32, labelColW, bars, noteColW)
        : '';

  return {
    body: '',
    over: `
    <g opacity="${rnd(e.opacity ?? 1)}">
      <rect x="${rnd(x)}" y="${rnd(y + 2.5)}" width="${rnd(boxW)}" height="${rnd(boxH)}" rx="10" fill="${DROP_DARK}"/>
      <rect x="${rnd(x)}" y="${rnd(y)}" width="${rnd(boxW)}" height="${rnd(boxH)}" rx="10" fill="#fbf7f1" stroke="${isDarkTheme() ? CARD_DARK_STROKE : INK}" stroke-width="1.4"/>
      <path d="M${rnd(x + 12)},${rnd(y + 30)} H${rnd(x + boxW - 12)}" stroke="#e6ddd0" stroke-width="1"/>
      <g opacity="${rnd(fade)}">
        ${drawGlyph(e.icon || 'sparkles', x + 20, y + 18, 13, { stroke: 2.1, color: '#6f6961' })}
        <text x="${rnd(x + 33)}" y="${rnd(y + 21.5)}" font-size="10" font-weight="800" letter-spacing="1" fill="#6f6961">${escapeXml(title.toUpperCase())}</text>
        ${linesSvg}
        ${chartSvg}
      </g>
    </g>`,
    poly: null,
    size: { w, h },
    bounds: [x - 6, y - 6, x + boxW + 6, y + boxH + 10],
  };
}

// --- 9. HASH RING (`ring`) ---
function ownerForAngle(angle, sortedNodes) {
  let owner = sortedNodes[sortedNodes.length - 1];
  for (const node of sortedNodes) {
    if (node.a <= angle) owner = node;
  }
  return owner;
}

export function renderRing(e) {
  const ramps = getRamps();
  const r = e.r ?? 10;
  const pt = (deg, rad = r) => {
    const a = (deg * Math.PI) / 180;
    return isoProject((e.x || 0) + rad * Math.cos(a), (e.y || 0) + rad * Math.sin(a), 0);
  };
  const arc = (a0, a1, rad = r) => {
    const steps = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 3));
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const [sx, sy] = pt(a0 + ((a1 - a0) * i) / steps, rad);
      d += `${i ? 'L' : 'M'}${rnd(sx)},${rnd(sy)} `;
    }
    return d;
  };

  const nodes = [...(e.nodes || [])].sort((a, b) => a.a - b.a);
  let arcsSvg = '';
  nodes.forEach((node, idx) => {
    const next = nodes[(idx + 1) % nodes.length];
    const end = next.a > node.a ? next.a : next.a + 360;
    const col = resolveColorName(node.color);
    arcsSvg += `<path d="${arc(node.a, end)}" fill="none" stroke="${ramps[col].side[1]}" stroke-width="10" stroke-opacity=".55"/>`;
  });

  let arrowsSvg = '';
  for (let a = 22; a < 360; a += 60) {
    const [p1x, p1y] = pt(a + 2.5, r + 1.4);
    const [p0x, p0y] = pt(a, r + 1.4);
    const deg = (Math.atan2(p0y - p1y, p0x - p1x) * 180) / Math.PI;
    arrowsSvg += `<path d="M-4,-3.5 L1,0 L-4,3.5" transform="translate(${rnd(p0x)} ${rnd(p0y)}) rotate(${rnd(deg)})" fill="none" stroke="#a59c90" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  const marksSvg = nodes
    .filter((n) => n.mark)
    .map((n) => {
      const [nx, ny] = pt(n.a);
      const col = resolveColorName(n.color);
      return `<path d="M${rnd(nx)},${rnd(ny - 6)} L${rnd(nx + 9)},${rnd(ny)} L${rnd(nx)},${rnd(ny + 6)} L${rnd(nx - 9)},${rnd(ny)} Z" fill="${ramps[col].top[1]}" stroke="${INK}" stroke-width="1.4"/>`;
    })
    .join('');

  const movedSet = new Set(e.moved || []);
  const keysSvg = (e.keys || [])
    .map((deg) => {
      const [kx, ky] = pt(deg);
      const owner = nodes.length ? ownerForAngle(deg, nodes) : null;
      const fill = owner ? ramps[resolveColorName(owner.color)].side[0] : '#fbf6ef';
      return `${movedSet.has(deg) ? `<circle class="moved" cx="${rnd(kx)}" cy="${rnd(ky)}" r="9" fill="none" stroke="#e5534b" stroke-width="2"/>` : ''}
        <circle cx="${rnd(kx)}" cy="${rnd(ky)}" r="4.6" fill="${fill}" stroke="${INK}" stroke-width="1.4"/>`;
    })
    .join('');

  const [lx, ly] = pt(135, r + 2.2);
  const samplePts = [];
  for (let a = 0; a < 360; a += 15) samplePts.push(pt(a, r + 1.6));
  return {
    body: `
      <g opacity="${rnd(e.opacity ?? 1)}">
        <path d="${arc(0, 360, r + 0.9)}" fill="none" stroke="#e8ddcf" stroke-width="1"/>
        <path d="${arc(0, 360)}" fill="#fffaf2" fill-opacity=".35" stroke="${INK}" stroke-opacity=".55" stroke-width="1.5"/>
        ${arcsSvg}
        ${arrowsSvg}
        ${protectSvg(`${marksSvg}${keysSvg}`)}
      </g>`,
    over: e.label ? `<g opacity="${rnd(e.opacity ?? 1)}">${renderPill(lx, ly - 12, e.label, { tone: 'gray', icon: 'replay' })}</g>` : '',
    poly: null,
    bounds: boundsOf(samplePts, [10, 34, 10, 10]),
  };
}

// --- 10. DOMAIN 2.5D SHAPES FOR PHYSICAL ANALOGIES & PROTOCOL STACKS (Step 1, Step 4, Step 5, etc.) ---

// Isometric House / Building with clean 2.5D overhanging roof + front door + warm window (`house`)
export function renderHouse(e) {
  const s = e.s ?? 4.8;
  const h = e.h ?? 30;
  const half = s / 2;
  const color = resolveColorName(e.color || 'amber');
  const lift = e.lift || 0;
  const geo = buildPrismGeo({ x0: e.x - half, x1: e.x + half, y0: e.y - half, y1: e.y + half, h, radius: 5 });

  // Clean stepped overhanging flat-gable 2.5D roof slab + ridge prism
  const roofEave = buildPrismGeo({
    x0: e.x - half - 0.35,
    x1: e.x + half + 0.35,
    y0: e.y - half - 0.35,
    y1: e.y + half + 0.35,
    h: 9,
    radius: 4,
  });
  const roofPeak = buildPrismGeo({
    x0: e.x - half * 0.65,
    x1: e.x + half * 0.65,
    y0: e.y - half * 0.65,
    y1: e.y + half * 0.65,
    h: 10,
    radius: 4,
  });

  const doorBox = { x0: e.x + half - 0.1, x1: e.x + half + 0.08, y0: e.y - 0.5, y1: e.y + 0.5, z0: 0, z1: 16 };
  const [wx, wy] = isoProject(e.x, e.y + half, h * 0.52);
  const [tx, ty] = isoProject(e.x, e.y, h + 20);
  const [nx, ny] = geo.Bd;

  const roofTint = color === 'green' ? 'green' : color === 'blue' ? 'blue' : 'orange';
  const body = `
    <g opacity="${rnd(e.opacity ?? 1)}">
      ${renderFloorShadow(geo, h + 14, lift, 0.24)}
      <g transform="translate(0 ${rnd(-lift)})">
        ${renderPrismFaces(geo, 'slab', { sw: 1.7 })}
        ${protectSvg(renderMiniCube(doorBox, { top: '#7a5a3a', front: '#5a412c', left: '#6d4e35', r: 1.2, sw: 1.3 }))}
        <g transform="translate(0 ${rnd(-h)})">${renderPrismFaces(roofEave, roofTint, { sw: 1.6 })}</g>
        <g transform="translate(0 ${rnd(-(h + 8))})">${renderPrismFaces(roofPeak, roofTint, { sw: 1.7 })}</g>
        ${protectSvg(`<rect x="${rnd(wx - 7)}" y="${rnd(wy - 4)}" width="11" height="9" rx="1.8" transform="skewY(26)" fill="#FFE599" stroke="${INK}" stroke-width="1.3"/>`)}
      </g>
    </g>`;

  let over = e.label ? `<g opacity="${rnd(e.labelFade ?? 1)}">${renderInlinePlate(nx, ny - 4, e.label)}</g>` : '';
  let py = ty - 18;
  for (const tag of e.tags || []) {
    over += `<g transform="translate(0 ${rnd(py)})" opacity="${rnd(e.tagFade ?? 1)}">${renderPill(tx, 0, tag.text, tag)}</g>`;
    py -= 26;
  }
  over = over ? `<g opacity="${rnd(e.opacity ?? 1)}" transform="translate(0 ${rnd(-lift)})">${over}</g>` : '';

  const poly = geo.outline.map(([px, py2]) => [px, py2 - lift]);
  return {
    body,
    over,
    poly,
    bounds: widenBoundsForPills(boundsOf(geo.outline, [10, 38 + (e.tags?.length || 0) * 26, 10, 18]), tx, maxPillHalfWidth(e)),
  };
}

// Isometric Stacked Protocol Layers (`layerStack`: 4 TCP/IP or 7 OSI glowing 2.5D slabs)
export function renderLayerStack(e) {
  const s = e.s ?? 6.8;
  const half = s / 2;
  const layers = e.layers || [
    { name: 'Application', sub: 'HTTP / DNS', color: 'purple' },
    { name: 'Transport', sub: 'TCP / UDP', color: 'blue' },
    { name: 'Network (IP)', sub: 'IP Addresses', color: 'green' },
    { name: 'Link / Physical', sub: 'MAC + Fiber', color: 'amber' },
  ];
  const sliceH = 15;
  const gap = 14;
  const active = e.activeLayer ?? -1;
  const lift = e.lift || 0;

  // Render bottom-to-top (last item in array at bottom y, first item on top)
  const ordered = [...layers].reverse();
  let body = '';
  let over = '';
  let topOutline = null;
  const allPts = [];

  const [rightVertexX] = isoProject(e.x + half + 0.5, e.y + half, 0);
  const labelEntries = ordered.map((layer) => {
    const labelText = layer.sub ? `${layer.name} · ${layer.sub}` : layer.name;
    const pillHalf = Math.max(46, Math.round(labelText.length * 3.1 + 14));
    return { labelText, pillHalf };
  });
  const maxLayerHalf = labelEntries.reduce((m, x) => Math.max(m, x.pillHalf), 46);
  const pillCenterX = rightVertexX + 26 + maxLayerHalf;

  ordered.forEach((layer, idx) => {
    const zBase = idx * (sliceH + gap);
    const isHit = active >= 0 && layers.length - 1 - idx === active;
    const xOff = isHit ? 0.5 : 0;
    const geo = buildPrismGeo({
      x0: e.x - half + xOff,
      x1: e.x + half + xOff,
      y0: e.y - half,
      y1: e.y + half,
      h: sliceH,
      radius: 6,
    });
    const [tipX, tipY] = isoProject(e.x + half + xOff, e.y + half, sliceH / 2 + zBase);
    const pillY = tipY;
    allPts.push(...geo.outline.map(([px, py2]) => [px, py2 - zBase - lift]));
    if (idx === ordered.length - 1) topOutline = geo.outline.map(([px, py2]) => [px, py2 - zBase - lift]);

    body += `
      ${idx === 0 ? renderFloorShadow(geo, sliceH, lift, 0.22) : ''}
      <g transform="translate(0 ${rnd(-zBase - lift)})">
        ${isHit ? `<path d="${geo.sil}" fill="#5fae57" opacity=".4" filter="url(#glow)"/>` : ''}
        ${renderPrismFaces(geo, layer.color || 'blue', { sw: isHit ? 2.2 : 1.7 })}
        ${idx === ordered.length - 1 ? protectSvg(renderCenteredText(geo.T[0], geo.ty + 4, layer.topTitle || '4-Layer Stack', 11.5, 800)) : ''}
      </g>`;

    const { labelText, pillHalf } = labelEntries[idx];
    over += `
      <g transform="translate(0 ${rnd(-lift)})">
        <line x1="${rnd(tipX + 4)}" y1="${rnd(tipY)}" x2="${rnd(pillCenterX - pillHalf)}" y2="${rnd(pillY)}" stroke="#7a6d5e" stroke-width="1.2" stroke-dasharray="2.5 2"/>
        ${renderPill(pillCenterX, pillY, labelText, {
          tone: isHit ? 'green' : 'paper',
          size: 9.5,
          icon: layer.icon || (idx === 0 ? 'cable' : idx === ordered.length - 1 ? 'globe' : 'layers'),
        })}
      </g>`;
    allPts.push([pillCenterX + pillHalf + 8, pillY - 12], [pillCenterX + pillHalf + 8, pillY + 12]);
  });

  const [headX, headY] = isoProject(e.x, e.y, ordered.length * (sliceH + gap) + 12);
  if (e.label) {
    over += `<g opacity="${rnd(e.labelFade ?? 1)}" transform="translate(0 ${rnd(-lift)})">${renderPill(headX, headY - 14, e.label, { icon: 'layers' })}</g>`;
  }
  return {
    body: `<g opacity="${rnd(e.opacity ?? 1)}">${body}</g>`,
    over: over ? `<g opacity="${rnd(e.opacity ?? 1)}">${over}</g>` : '',
    poly: topOutline,
    bounds: boundsOf(allPts, [12, 40, 16, 16]),
  };
}

// Isometric Stepped Onion-Wrapped Encapsulation Packet (`encapsulation`: Step 9 framing shells)
export function renderEncapsulation(e) {
  const s = e.s ?? 9.0;
  const shells = e.shells || [
    { name: 'Frame Header (MAC)', color: 'amber' },
    { name: 'IP Header (Src/Dst)', color: 'green' },
    { name: 'TCP Segment (Port)', color: 'blue' },
    { name: 'GET /photo', color: 'purple' },
  ];
  const lift = e.lift || 0;
  const tierStep = 9;
  const baseH = 12;
  const shrinkStep = Math.min(0.8, (s * 0.25) / Math.max(1, shells.length - 1));
  const baseHalf = s / 2;

  let body = '';
  let over = '';
  let outerOutline = [];
  const allPts = [];

  // Render outer-to-inner with rising heights so inner wrappers visibly nest on top
  shells.forEach((sh, i) => {
    const shrink = i * shrinkStep;
    const h = baseH + i * tierStep;
    const geo = buildPrismGeo({
      x0: e.x - baseHalf + shrink,
      x1: e.x + baseHalf - shrink,
      y0: e.y - baseHalf + shrink,
      y1: e.y + baseHalf - shrink,
      h,
      radius: Math.max(4, 8 - i),
    });
    if (i === 0) {
      outerOutline = geo.outline.map(([px, py2]) => [px, py2 - lift]);
      body += renderFloorShadow(geo, h, lift, 0.22);
      allPts.push(...outerOutline);
    }
    const isCore = i === shells.length - 1;
    body += `
      <g transform="translate(0 ${rnd(-lift)})">
        ${isCore ? `<path d="${geo.sil}" fill="#8f72c7" opacity=".24" filter="url(#glow)"/>` : ''}
        ${renderPrismFaces(geo, sh.color || 'blue', { sw: isCore ? 2.0 : 1.7 })}
        ${isCore ? protectSvg(renderCenteredText(geo.T[0], geo.ty + 4, sh.name, 9.5, 800)) : ''}
      </g>`;
  });

  // Right-side stacked callout pills ONLY for wrapper layers (core payload text sits on top face)
  const [rightVertexX] = isoProject(e.x + baseHalf, e.y + baseHalf, 0);
  const outerShells = shells.slice(0, -1);
  const wrapperMeta = outerShells.map((sh) => ({
    sh,
    pillHalf: Math.max(46, Math.round(sh.name.length * 3.1 + 14)),
  }));
  const maxShellHalf = wrapperMeta.reduce((m, x) => Math.max(m, x.pillHalf), 46);
  const pillX = rightVertexX + 28 + maxShellHalf;
  const rowGap = 30;
  const [, midY] = isoProject(e.x, e.y, baseH + ((Math.max(1, outerShells.length) - 1) * tierStep) * 0.5);
  const startPillY = midY - ((outerShells.length - 1) * rowGap) / 2;

  wrapperMeta.forEach(({ sh, pillHalf }, i) => {
    const shrink = i * shrinkStep;
    const h = baseH + i * tierStep;
    const [tipX, tipY] = isoProject(e.x + baseHalf - shrink, e.y + baseHalf - shrink, h * 0.65);
    const pillY = startPillY + i * rowGap;
    const pillTone = sh.color === 'purple' ? 'violet' : sh.color === 'green' ? 'green' : sh.color === 'amber' ? 'amber' : 'paper';

    over += `
      <g transform="translate(0 ${rnd(-lift)})">
        <line x1="${rnd(tipX + 4)}" y1="${rnd(tipY)}" x2="${rnd(pillX - pillHalf)}" y2="${rnd(pillY)}" stroke="#7a6d5e" stroke-width="1.2" stroke-dasharray="2.5 2"/>
        ${renderPill(pillX, pillY, sh.name, {
          tone: pillTone,
          size: 9.5,
          icon: i === 0 && shells.length >= 3 ? 'cable' : 'package',
        })}
      </g>`;
    allPts.push([pillX + pillHalf + 10, pillY - 14], [pillX + pillHalf + 10, pillY + 14]);
  });

  const topH = baseH + (shells.length - 1) * tierStep;
  const [bx, by] = isoProject(e.x + baseHalf, e.y - baseHalf, 0);
  const [tx, ty] = isoProject(e.x, e.y, topH + 10);
  if (e.label) {
    over += `<g opacity="${rnd(e.labelFade ?? 1)}" transform="translate(0 ${rnd(-lift)})">${renderPill(bx, by + 26, e.label, { icon: 'package' })}</g>`;
    allPts.push([bx, by + 40]);
  }
  let py = ty - 42;
  for (const tag of e.tags || []) {
    over += `<g transform="translate(0 ${rnd(py - lift)})" opacity="${rnd(e.tagFade ?? 1)}">${renderPill(tx, 0, tag.text, tag)}</g>`;
    allPts.push([tx - maxPillHalfWidth(e), py - 14], [tx + maxPillHalfWidth(e), py + 14]);
    py -= 28;
  }

  return {
    body: `<g opacity="${rnd(e.opacity ?? 1)}">${body}</g>`,
    over: over ? `<g opacity="${rnd(e.opacity ?? 1)}">${over}</g>` : '',
    poly: outerOutline,
    bounds: boundsOf(allPts, [16, 20, 16, 18]),
  };
}

export const RENDERERS = {
  block: renderBlock,
  crowd: renderCrowd,
  ghost: renderGhost,
  device: renderDevice,
  db: renderDb,
  zone: renderZone,
  queue: renderQueue,
  panel: renderPanel,
  ring: renderRing,
  house: renderHouse,
  layerStack: renderLayerStack,
  encapsulation: renderEncapsulation,
};

export const DEFAULTS = {
  block: { s: 4, h: 46, color: 'blue', glyph: 'server', label: [], sub: '', heat: 0, dead: 0, dim: 0, opacity: 1, lift: 0, cpu: -1, tags: [], pills: 'above' },
  crowd: { count: 0, label: '', opacity: 1, lift: 0 },
  ghost: { s: 6, h: 90, opacity: 1, label: '' },
  device: { w: 6, d: 6, form: 'laptop', label: '', tags: [], opacity: 1, lift: 0 },
  db: { r: 1.7, h: 38, color: 'purple', glyph: 'database', label: '', tags: [], opacity: 1, lift: 0, heat: 0, cpu: -1 },
  zone: { label: '', opacity: 1 },
  queue: { n: 0, gap: 1, dir: [0, -1], opacity: 1, color: '#efb041' },
  panel: { z: 0, dx: 0, dy: 0, w: 0, title: '', icon: 'sparkles', lines: [], rows: null, chart: null, bars: [], marker: 0, opacity: 1, lift: 0 },
  ring: { r: 10, nodes: [], keys: [], moved: [], opacity: 1, label: '' },
  house: { s: 4.8, h: 36, color: 'amber', label: '', tags: [], opacity: 1, lift: 0 },
  layerStack: { s: 6.8, layers: null, activeLayer: -1, label: '', opacity: 1, lift: 0 },
  encapsulation: { s: 8.2, shells: null, label: '', tags: [], opacity: 1, lift: 0 },
};

// Normalize legacy or modern entity spec cleanly into a renderable entity with defaults (`pp`)
export function normalizeEntity(raw) {
  const type = raw.type || 'block';
  const base = DEFAULTS[type] || DEFAULTS.block;
  return { ...base, ...raw, type };
}

export function gridBoundsOf(e) {
  if (e.type === 'crowd' || e.type === 'zone') return [e.x0, e.x1, e.y0, e.y1];
  if (e.type === 'device') return [e.x - (e.d || 6) / 2, e.x + (e.d || 6) / 2, e.y - (e.w || 6) / 2, e.y + (e.w || 6) / 2];
  if (e.type === 'db' || e.type === 'ring') return [e.x - (e.r || 1.7), e.x + (e.r || 1.7), e.y - (e.r || 1.7), e.y + (e.r || 1.7)];
  const half = (e.s || 4) / 2;
  return [e.x - half, e.x + half, e.y - half, e.y + half];
}

export function anchorOf(e) {
  if (e.type === 'crowd' || e.type === 'zone') return [(e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2];
  return [e.x ?? 0, e.y ?? 0];
}

export function depthKey(e) {
  if (e.type === 'zone' || e.type === 'ring') return -1e4;
  if (e.type === 'queue') return -1e3;
  if (e.type === 'panel') return 1e4;
  const [x, y] = anchorOf(e);
  return x - y - (e.type === 'ghost' ? 0.5 : 0);
}
