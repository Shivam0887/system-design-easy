// 2.5D Isometric palette, 3D face gradient ramps, pill tones, and automatic dark-mode SVG recolorer
// Matches designed-to-scale.vercel.app's exact surface colors, shadow tones, and marker styles.

export const INK = '#1d1b18';
export const INK_2 = '#34302b';
export const DROP_DARK = '#1c1a17';
export const SLAB_DARK_STROKE = '#737887';
export const CARD_DARK_STROKE = '#5A5E69';

export const TONES = {
  blue: {
    top: '#dfebf9',
    left: '#bcd3ef',
    right: '#a9c5e8',
    stroke: '#1d1b18',
    ink: '#1d1b18',
    muted: '#6f6961',
  },
  amber: {
    top: '#fee6cc',
    left: '#f9c697',
    right: '#f3b47f',
    stroke: '#1d1b18',
    ink: '#1d1b18',
    muted: '#6f6961',
  },
  mint: {
    top: '#e2f2d7',
    left: '#c3e1b2',
    right: '#b3d79f',
    stroke: '#1d1b18',
    ink: '#1d1b18',
    muted: '#6f6961',
  },
  violet: {
    top: '#f2eaf9',
    left: '#d9cbef',
    right: '#cbbae6',
    stroke: '#1d1b18',
    ink: '#1d1b18',
    muted: '#6f6961',
  },
  coral: {
    top: '#fde2dd',
    left: '#f4bbb0',
    right: '#e79889',
    stroke: '#1d1b18',
    ink: '#1d1b18',
    muted: '#6f6961',
  },
  stone: {
    top: '#f7f0e7',
    left: '#ece2d5',
    right: '#e3d7c8',
    stroke: '#1d1b18',
    ink: '#1d1b18',
    muted: '#6f6961',
  },
};

export function toneVars(tone = 'blue') {
  const t = TONES[tone] || TONES.blue;
  return `--face-top:${t.top};--face-left:${t.left};--face-right:${t.right};--face-stroke:${t.stroke};--ink:${t.ink};--muted:${t.muted};`;
}

export const LIGHT_RAMPS = {
  orange: { top: ['#fee6cc', '#fcd4ad'], side: ['#f9c697', '#f3b47f'] },
  green: { top: ['#e2f2d7', '#d1e9c2'], side: ['#c3e1b2', '#b3d79f'] },
  blue: { top: ['#dfebf9', '#cde0f5'], side: ['#bcd3ef', '#a9c5e8'] },
  yellow: { top: ['#fff3d6', '#fee7b8'], side: ['#fcdb9c', '#f6cd82'] },
  purple: { top: ['#f2eaf9', '#e6dbf4'], side: ['#d9cbef', '#cbbae6'] },
  slab: { top: ['#f7f0e7', '#f0e7dc'], side: ['#ece2d5', '#e3d7c8'] },
  store: { top: ['#f6f1fa', '#ece4f4'], side: ['#e2d8ee', '#d6c9e6'] },
  coral: { top: ['#fce1dc', '#f7cbc3'], side: ['#f1b0a4', '#e69486'] },
};

export const DARK_RAMPS = {
  orange: { top: ['#FFD2AA', '#FBBF8C'], side: ['#EBA672', '#DB915B'] },
  green: { top: ['#C0E8B1', '#ABDC9A'], side: ['#8EC67D', '#79B468'] },
  blue: { top: ['#BCDCF9', '#A5CDF3'], side: ['#8CB6E1', '#769FCD'] },
  yellow: { top: ['#FFE2A3', '#FBD384'], side: ['#EEBF69', '#DEAC55'] },
  purple: { top: ['#D5C9F0', '#C2B3E5'], side: ['#AB9DD5', '#9486C1'] },
  slab: { top: ['#4D515D', '#434752'], side: ['#363943', '#2B2E37'] },
  store: { top: ['#DCD3F2', '#CBBFE9'], side: ['#B5A8DB', '#A093CA'] },
  coral: { top: ['#F8B8AE', '#F09D91'], side: ['#DC7D70', '#C66357'] },
};

// Normalize legacy lesson tone names (`amber`, `mint`, `violet`, `stone`) to gradient IDs
export const COLOR_ALIAS = {
  amber: 'orange',
  mint: 'green',
  violet: 'purple',
  stone: 'slab',
  red: 'coral',
  gray: 'slab',
};

export function resolveColorName(color = 'blue') {
  return COLOR_ALIAS[color] || (LIGHT_RAMPS[color] ? color : 'blue');
}

export function isDarkTheme() {
  return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
}

export function getRamps(dark = isDarkTheme()) {
  return dark ? DARK_RAMPS : LIGHT_RAMPS;
}

export const PILL_LIGHT = {
  paper: { bg: '#fbf6ef', fg: INK },
  red: { bg: '#f8d5cf', fg: '#8f2a22' },
  green: { bg: '#dcefd2', fg: '#24521c' },
  amber: { bg: '#fbe5bd', fg: '#6d4a0c' },
  violet: { bg: '#e7ddf5', fg: '#47306f' },
  blue: { bg: '#dfebf9', fg: '#1c4470' },
  gray: { bg: '#ebe5dc', fg: '#5f5850' },
};

export const PILL_DARK = {
  paper: { bg: '#0E1015', fg: '#F2F3F5', line: '#C5C8D0' },
  red: { bg: '#2B1517', fg: '#FFD9D5', line: '#EF6A61', icon: '#FF8D84' },
  green: { bg: '#11261A', fg: '#DDF6DB', line: '#5CC86B', icon: '#7EE08A' },
  amber: { bg: '#2A2112', fg: '#FFE7B8', line: '#E3AE3C', icon: '#F6C656' },
  violet: { bg: '#211C36', fg: '#E6DDFF', line: '#9D88E2', icon: '#B9A7F6' },
  blue: { bg: '#142338', fg: '#D8ECFF', line: '#67A8E8', icon: '#8FC4F7' },
  gray: { bg: '#16181E', fg: '#B4B8C3', line: '#5B5F6A', icon: '#9498A4' },
};

export function getPillTone(tone = 'paper', dark = isDarkTheme()) {
  const table = dark ? PILL_DARK : PILL_LIGHT;
  return table[tone] || table.paper;
}

// Wrap SVG markup inside <!--s-->...<!--/s--> so dark-mode recolorer preserves solid block inks
export const protectSvg = (svg) => `<!--s-->${svg}<!--/s-->`;

const DARK_HEX_MAP = {
  '#1d1b18': '#f2f3f5',
  '#1d1b19': '#eceef2',
  '#211e1b': '#eceef2',
  '#34302b': '#d3d6dc',
  '#1c1a17': '#000000',
  '#6b5236': '#000000',
  '#5a4123': '#000000',
  '#3a2a14': '#000000',
};

const SVG_SPECIAL_DARK = {
  '#ffffff': '#ffffff',
  '#e6ddd0': '#2c2f37',
};

const recolorCache = new Map();

function normalizeHex(hex) {
  const clean = hex.replace('#', '').toLowerCase();
  if (clean.length === 3) return `#${[...clean].map((c) => c + c).join('')}`;
  return `#${clean}`;
}

function hexToHsl(hex) {
  const v = parseInt(hex.slice(1), 16);
  const r = ((v >> 16) & 255) / 255;
  const g = ((v >> 8) & 255) / 255;
  const b = (v & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const c = max - min;
  const l = (max + min) / 2;
  let h = 0;
  if (c) {
    if (max === r) h = ((g - b) / c) % 6;
    else if (max === g) h = (b - r) / c + 2;
    else h = (r - g) / c + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = c ? c / (1 - Math.abs(2 * l - 1)) : 0;
  return { h, s, l, c };
}

function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] :
    h < 120 ? [x, c, 0] :
    h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] :
    h < 300 ? [x, 0, c] :
    [c, 0, x];
  const byte = (u) => Math.round(Math.max(0, Math.min(1, u + m)) * 255).toString(16).padStart(2, '0');
  return `#${byte(r)}${byte(g)}${byte(b)}`;
}

function toDarkHex(hex) {
  const n = normalizeHex(hex);
  if (recolorCache.has(n)) return recolorCache.get(n);
  let out = SVG_SPECIAL_DARK[n] || DARK_HEX_MAP[n];
  if (!out) {
    const { h, s, l, c } = hexToHsl(n);
    if (c < 0.045 || (c < 0.13 && h >= 12 && h <= 62)) {
      const nl = l >= 0.918
        ? 0.052 + (l - 0.918) * 1.05
        : l >= 0.6
          ? 0.115 + (0.918 - l) * 0.55
          : 1 - l * 0.9;
      out = hslToHex(225, nl < 0.35 ? 0.13 : 0.07, Math.max(0.03, Math.min(0.96, nl)));
    } else {
      out = l >= 0.66
        ? hslToHex(h, Math.min(s, 0.6) * 0.45, 0.115 + (l - 0.66) * 0.16)
        : l >= 0.36
          ? n
          : hslToHex(h, Math.min(s, 0.7), 0.8);
    }
  }
  recolorCache.set(n, out);
  return out;
}

const HEX_RE = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
const PROTECTED_RE = /<!--s-->[\s\S]*?<!--\/s-->/g;

const recolorSegment = (chunk) =>
  chunk.replace(HEX_RE, (m) => {
    const body = m.slice(1);
    return body === body.toLowerCase() || !/[A-F]/.test(m) ? toDarkHex(m) : m;
  });

export function recolorSvgForTheme(svg, dark = isDarkTheme()) {
  if (!svg || !dark) return svg;
  let result = '';
  let last = 0;
  for (const match of svg.matchAll(PROTECTED_RE)) {
    result += recolorSegment(svg.slice(last, match.index)) + match[0];
    last = match.index + match[0].length;
  }
  return result + recolorSegment(svg.slice(last));
}

export function buildThemeDefs(dark = isDarkTheme()) {
  const ramps = getRamps(dark);
  let grads = '';
  for (const [name, ramp] of Object.entries(ramps)) {
    grads += `
      <linearGradient id="g-${name}-top" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stop-color="${ramp.top[0]}"/><stop offset="1" stop-color="${ramp.top[1]}"/>
      </linearGradient>
      <linearGradient id="g-${name}-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${ramp.side[0]}"/><stop offset="1" stop-color="${ramp.side[1]}"/>
      </linearGradient>`;
  }

  return `
    ${grads}
    <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E3D6F3"/><stop offset="1" stop-color="#C9B5E6"/>
    </linearGradient>
    <linearGradient id="screen-glare" x1="0" y1="0" x2="1" y2="0.6">
      <stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="cyl-sheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".3" stop-color="#fff" stop-opacity=".35"/>
      <stop offset=".55" stop-color="#fff" stop-opacity=".05"/>
      <stop offset="1" stop-color="#4B2F6B" stop-opacity=".08"/>
    </linearGradient>
    <filter id="blur-sm" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
    <filter id="blur-md" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="blur-lg" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6.5"/></filter>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
    <marker id="arrow" viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="6.8" markerHeight="6.8" orient="auto-start-reverse" markerUnits="strokeWidth">
      <path d="M0.8,1.1 L9.2,5 L0.8,8.9 Z" fill="${INK}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
    </marker>
    <marker id="arrow-muted" viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="6.4" markerHeight="6.4" orient="auto-start-reverse" markerUnits="strokeWidth">
      <path d="M0.8,1.1 L9.2,5 L0.8,8.9 Z" fill="#8f877c" stroke="#8f877c" stroke-width="1" stroke-linejoin="round"/>
    </marker>
    <pattern id="iso-grid" patternUnits="userSpaceOnUse" x="0" y="-7" width="28" height="14">
      <path d="M0 7 L14 0 L28 7 L14 14 Z" fill="none" stroke="${dark ? '#8F99B8' : '#a8916f'}" stroke-opacity="${dark ? '.13' : '.3'}" stroke-width=".8"/>
    </pattern>`;
}
