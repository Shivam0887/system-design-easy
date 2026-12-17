import { ink, box, dot, group, label, path } from './illustration-kit.js';
import { cue } from './short-motion.js';

// Fixed colours within the illustrations. Text on the stage uses theme ink.
export const navy = '#142332', milk = '#f4f7fa', azure = '#8bc9ff', mint = '#6ed6bd';
export const gold = '#f6c969', orange = '#ff967b', line = '#3c5369', metal = '#b6c6d5';
export const center = { transformOrigin: '50% 50%' };
export const stroke = (d, color = navy, width = 3) => path(d, 'none', color, width);
export const panel = (x, y, w, h, fill, r = 5) => box(x, y, w, h, fill, r, navy);
export function text(x, y, value, size = 22, fill = navy, anchor = 'middle', font = 'Inter, sans-serif') {
  const escaped = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" stroke="none" font-size="${size}" font-weight="700" font-family="${font}" xml:space="preserve">${escaped}</text>`;
}
export const mono = (x, y, value, size = 21, fill = milk, anchor = 'start') =>
  text(x, y, value, size, fill, anchor, 'var(--font-mono)');
export const footer = (value, y = 626) => cue('answer', label(240, y, value, 21, 'middle', 760));
export const chip = (x, y, w, name, color) =>
  group(x, y, panel(-w/2, -23, w, 46, color) + text(0, 7, name, 21));

export function reveal(...beats) {
  return ({ enter }) => {
    for (const [id, at] of beats) enter(id, at);
  };
}

export function editor(y, name, rows, size = 20) {
  const h = 71 + 36 * rows.length;
  return group(240, y, panel(-219, 0, 438, h, navy, 8) +
    stroke('M-201 17l9 8-9 8m15 0h10', mint, 3) +
    mono(-152, 31, name, 18, milk) + stroke('M-218 49H218', line, 2) +
    rows.map(([value, color = milk, id], i) => {
      const row = mono(-201, 86 + 36*i, value, size, color);
      return id ? cue(id, row) : row;
    }).join(''));
}

export function typeLine({ timeline, find }, name, start, duration) {
  const el = find(name).querySelector('text');
  const value = el.textContent;
  const state = { n: 0 };
  el.textContent = '';
  timeline.to(state, { n: value.length, duration, ease: 'none', onUpdate() {
    el.textContent = value.slice(0, Math.round(state.n));
  } }, start);
}

// Trace a route and let a small token follow the same path in either direction.
export function route(id, d, fill = mint) {
  return cue(id, stroke(d, ink, 3)) + cue(id + 'Token', dot(0, 0, 10, fill, navy));
}
export const travel = (ctx, id, start, duration) => ctx.trace(id, start, duration, id + 'Token', true);
