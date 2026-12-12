import { mk, open, poly, prism, ringAt, rings, rrect, smoothStep } from './iso.js';
import { toneVars } from './palette.js';
import { drawShortIcon } from './short-icons.js';

function plane(parent, project) {
  const [x, y] = project(0, 0);
  const [ux, uy] = project(1, 0);
  const [vx, vy] = project(0, 1);
  return mk('g', { transform: `matrix(${ux - x} ${uy - y} ${vx - x} ${vy - y} ${x} ${y})` }, parent);
}

function browserWindow(parent, w, h, tone, hostname) {
  const color = toneVars(tone);
  mk('rect', { width: w, height: h, rx: 2.4, fill: '#f9fcff' }, parent);
  mk('path', { d: `M2 6H${w - 2}`, stroke: '#aabfd3', 'stroke-width': 0.55 }, parent);
  [3, 5, 7].forEach((cx) => mk('circle', { cx, cy: 3.3, r: 0.58, fill: '#6688a5' }, parent));
  if (hostname) {
    const field = mk('svg', { class: 'dns-mini-address', x: 9, y: 1, width: 0, height: 4, overflow: 'hidden' }, parent);
    mk('text', { y: 3, 'font-size': 2.6, 'font-family': 'monospace', fill: '#193956' }, field).textContent = hostname;
  }
  const locked = drawShortIcon(parent, 'lock', {
    transform: `translate(${w - 7} 0.8) scale(0.22)`, color: '#176b59', opacity: 0,
  });
  const placeholder = drawShortIcon(parent, 'image', {
    transform: `translate(${w / 2 - 4.8} ${h / 2 - 2.3}) scale(0.4)`, color: color.stroke,
  });

  const photo = mk('g', { class: 'short-screen__photo', opacity: 0 }, parent);
  const pw = w - 4;
  const ph = h - 10;
  const image = mk('svg', { x: 2, y: 8, width: pw, height: ph, overflow: 'hidden' }, photo);
  mk('rect', { width: pw, height: ph, rx: 1, fill: '#b9e6f7' }, image);
  mk('circle', { cx: pw * 0.73, cy: ph * 0.28, r: ph * 0.13, fill: '#ffd16b' }, image);
  mk('path', {
    d: poly([[0, ph * .68], [pw * .29, ph * .26], [pw * .55, ph * .64], [pw * .72, ph * .45], [pw, ph * .7], [pw, ph], [0, ph]]),
    fill: '#2b7690',
  }, image);
  mk('path', {
    d: poly([[0, ph * .8], [pw * .38, ph * .72], [pw * .58, ph * .87], [pw, ph * .76], [pw, ph], [0, ph]]),
    fill: '#73bca5',
  }, image);
  return (state) => {
    locked.setAttribute('opacity', state.secured ? 1 : 0);
    const progress = state.photoProgress ?? (state.showPhoto ? 1 : 0);
    image.setAttribute('height', ph * progress);
    photo.setAttribute('opacity', progress > 0 ? 1 : 0);
    placeholder.setAttribute('opacity', 1 - progress);
  };
}

export function buildShortShape(parent, ctx, { x, y, tone = 'blue', model, hostname }) {
  const { C, P, front } = ctx;
  const root = mk('g', { class: `iso-node short-object short-object--${model}` }, parent);
  const p = (u, v, z) => P(x + u, y + v, z);
  const color = toneVars(tone);

  function slab(x0, y0, x1, y1, z0, z1, options = {}) {
    const { radius = 3, body = color.body, top = color.top, ink = color.stroke } = options;
    const [outline, inset] = rings(x0, y0, x1, y1, radius, 0.8, 5);
    const solid = prism(p, front, outline, inset, z0, z1);
    mk('path', { class: 'short-object__solid', d: solid.sil, fill: body, stroke: ink }, root);
    mk('path', { d: solid.topCap, fill: top }, root);
    mk('path', { class: 'short-object__rim', d: solid.crease, stroke: ink }, root);
  }

  function inkLine(points, stroke = color.stroke, width = 1) {
    return mk('path', { d: open(points.map((point) => p(...point))), fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round' }, root);
  }

  function frontFace(v, u0, zTop) {
    return plane(root, (u, z) => p(u0 + u, v, zTop - z));
  }

  const narrow = model === 'phone';
  const plinth = narrow ? 17 : 29;
  const shadow = ringAt(p, rrect(-plinth, -20, plinth + 1, 21, 5, 5), -0.6);
  mk('path', { d: poly(shadow), class: 'short-object__shadow' }, root);
  slab(-plinth, -19, plinth, 19, 0, 3, {
    radius: 5, body: color.crease, top: color.badge,
  });

  let update = () => {};
  switch (model) {
    case 'laptop': {
      slab(-23, -15, 23, 16, 3, 6);
      const keyboard = plane(root, (u, v) => p(u - 19, v - 10, 6.1));
      [0, 4, 8].forEach((row) => mk('path', {
        d: `M0 ${row}H38`, stroke: color.stroke, 'stroke-width': 1.45, 'stroke-dasharray': '3 1.65',
      }, keyboard));
      mk('rect', { x: 12, y: 13, width: 14, height: 7, rx: 1.6, fill: color.body, stroke: color.stroke, 'stroke-width': .45 }, keyboard);
      const display = plane(root, (u, v) => p(u - 22, -16 + v * .17, 36 - v));
      mk('rect', { width: 44, height: 30, rx: 3.3, fill: '#142e51' }, display);
      const window = mk('g', { transform: 'translate(2 2)' }, display);
      update = browserWindow(window, 40, 25.5, tone, hostname);
      break;
    }
    case 'phone': {
      slab(-12, -4, 12, 3.8, 3, 42, { radius: 1.8, body: '#173858', top: '#416180', ink: '#173858' });
      const window = frontFace(4, -10.3, 40);
      update = browserWindow(window, 20.6, 34.2, tone);
      mk('path', { d: 'M8 36h5', stroke: '#acd0eb', 'stroke-width': 0.7, 'stroke-linecap': 'round' }, window);
      break;
    }
    case 'library': {
      slab(-24, -15, 24, 17, 3, 6);
      slab(-22, -14, 22, 14, 6, 28, { body: color.badge, radius: 1.4 });
      const frontPanel = frontFace(14.1, -22, 28);
      mk('path', { d: 'M0 0 22-12 44 0Z', fill: color.body, stroke: color.stroke, 'stroke-width': 0.8 }, frontPanel);
      for (const col of [4, 11, 30, 37]) {
        mk('rect', { x: col, y: 4, width: 3.5, height: 15, rx: 0.6, fill: color.crease }, frontPanel);
      }
      drawShortIcon(frontPanel, 'library', { color: color.active, transform: 'translate(15 4) scale(.59)' });
      slab(-13, 13.9, 13, 17, 6, 7.5, { radius: 0.6 });
      break;
    }
    case 'router': {
      slab(-22, -14, 22, 14, 3, 12.5);
      slab(-21, -13, 21, 13, 12.5, 14, { body: color.badge });
      const top = plane(root, (u, v) => p(u - 7, v - 7, 14.1));
      drawShortIcon(top, 'wifi', { color: color.active, transform: 'scale(.58)' });
      for (const ax of [-16, 17]) inkLine([[ax, -11, 14], [ax, -13.5, 31]], color.active, 2.4);
      const row = frontFace(14.1, -14, 11.5);
      [0, 4, 8].forEach((cx) => mk('circle', { cx, cy: 4, r: 0.82, fill: '#08776a' }, row));
      mk('path', { d: 'M16 4h11', stroke: color.stroke, 'stroke-width': 1.5 }, row);
      break;
    }
    case 'directory': {
      slab(-22, -15, 22, 15, 3, 7, { body: color.crease, radius: 2 });
      slab(-21, -14, -0.5, 14, 7, 10, { top: '#fcf9ef', radius: 1.8 });
      slab(0.5, -14, 21, 14, 7, 10, { top: '#fcf9ef', radius: 1.8 });
      const pages = plane(root, (u, v) => p(u - 22, v - 15, 10.1));
      drawShortIcon(pages, 'book', { color: '#6d4c7f', transform: 'translate(11 4) scale(.92)' });
      mk('path', { d: 'M34 1h4v11l-2-2-2 2z', fill: '#d88943' }, pages);
      break;
    }
    case 'network': {
      inkLine([[-17, 6, 3.1], [-1, -10, 3.1], [17, 7, 3.1]], color.active, 1.5);
      for (const [u, v] of [[-17, 6], [-1, -10], [17, 7]]) {
        slab(u - 7, v - 6, u + 7, v + 6, 3, 9, { radius: 2 });
        const [cx, cy] = p(u, v, 9.1);
        mk('ellipse', { cx, cy, rx: 1.1 * C.S, ry: .55 * C.S, fill: color.active }, root);
      }
      break;
    }
    case 'server': {
      slab(-16, -13, 16, 13, 3, 38, { body: '#426584', top: '#7999b4', ink: '#274761' });
      const bays = frontFace(13.1, -15, 36);
      mk('rect', { width: 30, height: 31, rx: 2.1, fill: '#1a384f' }, bays);
      for (const z of [3, 11, 19]) {
        mk('rect', { x: 3, y: z, width: 24, height: 6, rx: 1.1, fill: '#41647f' }, bays);
        mk('circle', { cx: 6, cy: z + 3, r: .85, fill: '#a3e5c6', class: 'short-object__led' }, bays);
        mk('path', { d: `M11 ${z + 3}h12`, stroke: '#91b4cc', 'stroke-width': .6, 'stroke-dasharray': '1.6 1.5' }, bays);
      }
      break;
    }
    default:
      throw new Error(`Unknown short lesson model: ${model}`);
  }

  const box = root.getBBox();
  const cx = p(0, 0, 0)[0];
  const cy = box.y + box.height * .54;
  const anchors = {
    left: [box.x, cy],
    right: [box.x + box.width, cy],
    top: [cx, box.y],
    bottom: [cx, box.y + box.height - 2],
  };
  const ports = {
    left: { point: [anchors.left[0] - 7, cy], normal: [-1, 0] },
    right: { point: [anchors.right[0] + 7, cy], normal: [1, 0] },
    top: { point: [cx, anchors.top[1] - 8], normal: [0, -1] },
    bottom: { point: [cx, anchors.bottom[1] + 8], normal: [0, 1] },
    center: { point: [cx, cy], normal: [0, 0] },
  };
  let opacity = 1;
  return {
    g: root, ports,
    leftAnchor: anchors.left, rightAnchor: anchors.right,
    topAnchor: anchors.top, bottomAnchor: anchors.bottom,
    update(state, dt) {
      opacity = smoothStep(opacity, state.dim ? .48 : 1, 12, dt);
      root.style.opacity = String(opacity);
      root.classList.toggle('is-active', Boolean(state.active));
      update(state);
    },
  };
}
