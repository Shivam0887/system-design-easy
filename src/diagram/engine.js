// 2.5D Isometric Stage Engine, Collision-Free Link Labels, Staged Choreography & Continuous Flow Animator
// Mirrors designed-to-scale.vercel.app's Stage engine (`gp`) while supporting multi-beat timelines,
// aspect presets (16:9 horizontal, full stage, 9:16 vertical, etc.), and legacy spec adaptation.

import {
  EASING,
  boxIntersectArea,
  boxesOverlap,
  clipPolyEnd,
  clipPolyStart,
  filletPath,
  isoProject,
  measureLabelLines,
  polyIntersectsBox,
  rnd,
  roundPoly,
  samplePolyline,
  subdividePolyline,
} from './iso.js';
import { buildThemeDefs, recolorSvgForTheme } from './palette.js';
import {
  RENDERERS,
  anchorOf,
  depthKey,
  gridBoundsOf,
  normalizeEntity,
  renderPill,
} from './shapes.js';
import { createTimeline } from './timeline.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export const ASPECT_PRESETS = {
  auto: { id: 'auto', label: 'Full Stage', ratio: null, targetHeight: 540 },
  '16:9': { id: '16:9', label: '16:9 Horizontal', ratio: 16 / 9, targetHeight: 540 },
  '4:3': { id: '4:3', label: '4:3 Horizontal', ratio: 4 / 3, targetHeight: 600 },
  '9:16': { id: '9:16', label: '9:16 Vertical', ratio: 9 / 16, targetHeight: 860 },
  '4:5': { id: '4:5', label: '4:5 Portrait', ratio: 4 / 5, targetHeight: 720 },
  '1:1': { id: '1:1', label: '1:1 Square', ratio: 1, targetHeight: 680 },
};

const TIMINGS = { exit: 200, move: 380, enter: 300, stagger: 45, draw: 220 };
const MAX_ZOOM = 2.4;
const MIN_ZOOM = 0.25;
const STAGE_PAD = 12;
const HUD_BASE_SCALE = 1.0;
const HUD_MIN_HOST_W = 99999;
const HUD_INSET = { x: 10, top: 10, bottom: 10 };
const HUD_GAP = 8;
const CORNERS_WIDE = ['tr', 'br', 'tl', 'bl'];
const CORNERS_TALL = ['br', 'bl', 'tr', 'tl'];
const CARD_ENTITY_ID = '__card';
const ARROW_OFFSET = 18;
const LINK_CLIP_START = 7;
const LINK_CLIP_END = 9;
const LABEL_FONT = 9.5;
const LABEL_LINE_H = 21;
const LABEL_CLEAR = 7;

const BASE_PKT_SPEED = 155;
const KIND_SPEED_MULT = { heavy: 0.7, ping: 0.85, slow: 0.32 };
const FLOOR_TYPES = new Set(['zone', 'ring']);
const LIFT_TYPES = new Set(['block', 'device', 'db', 'house']);

const ENTER_FROM = {
  crowd: { count: 0, lift: 26 },
  device: { lift: 40 },
  ghost: {},
  zone: {},
  ring: {},
  queue: { n: 0, opacity: 1 },
  panel: { lift: -14 },
  layerStack: { lift: 70 },
  encapsulation: { lift: 70 },
  house: { lift: 80 },
};

const EXIT_TO = {
  crowd: { count: 0 },
  queue: { n: 0, opacity: 1 },
  ghost: {},
  zone: {},
  ring: {},
  panel: { lift: -10 },
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sameJson = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

const hudBoxSize = (size, hudScale) => ({
  w: size.w * hudScale,
  h: (size.h + 4) * hudScale,
});

function measureLinkLabel(text) {
  const { tw, h } = measureLabelLines(text, LABEL_FONT);
  return { w: tw + 18, h };
}

function tryTwoLineWrap(text) {
  if (!text || text.includes('\n')) return null;
  const chars = [...text];
  let best = null;
  for (let i = 1; i < chars.length - 1; i++) {
    if (chars[i] !== ' ') continue;
    const a = chars.slice(0, i).join('').trimEnd();
    const b = chars.slice(i + 1).join('').trimStart();
    if (!a || !b || /^[·→←:;,.!?)\]]/.test(b) || /[(\[]$/.test(a)) continue;
    const maxW = Math.max(measureLabelLines(a, LABEL_FONT).tw, measureLabelLines(b, LABEL_FONT).tw);
    if (!best || maxW < best.w) best = { w: maxW, text: `${a}\n${b}` };
  }
  return best?.text || null;
}

function resolveEndpoint(pt, anchorLookup) {
  const parseRef = (val, axis) => {
    const m = /^([\w-]+?)([+-][\d.]+)?$/.exec(val);
    if (!m) return 0;
    const base = anchorLookup(m[1])[axis];
    return base + (m[2] ? parseFloat(m[2]) : 0);
  };
  if (typeof pt === 'string') return [parseRef(pt, 0), parseRef(pt, 1)];
  return [
    typeof pt[0] === 'string' ? parseRef(pt[0], 0) : pt[0],
    typeof pt[1] === 'string' ? parseRef(pt[1], 1) : pt[1],
  ];
}

function addEntityObstacle(ent, poly, bounds, obstacles) {
  if (!bounds || ent.type === 'zone' || ent.type === 'panel') return;
  if (!poly || poly.length < 3) {
    obstacles.boxes.push(bounds);
    return;
  }
  obstacles.polys.push(poly);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of poly) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const hasTopPills = (ent.cpu >= 0 ? 1 : 0) + (ent.tags ? ent.tags.length : 0);
  const below = ent.pills === 'below';
  if (hasTopPills && !below) obstacles.boxes.push([bounds[0], bounds[1], bounds[2], minY + 4]);
  if ((hasTopPills && below) || ((ent.type === 'crowd' || ent.type === 'device' || ent.type === 'house') && ent.label)) {
    obstacles.boxes.push([bounds[0], maxY - 4, bounds[2], bounds[3]]);
  }
  if (ent.type === 'db' && ent.label) obstacles.boxes.push([maxX - 4, minY, bounds[2], maxY]);
}

function scoreLabelRect(rect, obstacles, wirePts, placedLabels = []) {
  let cost = 0;
  for (const p of obstacles.polys) {
    if (polyIntersectsBox(p, rect)) cost += 170;
  }
  for (const box of obstacles.boxes) {
    const area = boxIntersectArea(rect, box);
    if (area) cost += 90 + area / 6;
  }
  const padded = [rect[0] - 4, rect[1] - 4, rect[2] + 4, rect[3] + 4];
  for (const placed of placedLabels) {
    const area = boxIntersectArea(padded, placed);
    if (area) cost += 90 + area / 3;
  }
  const wpBox = [rect[0] - 5, rect[1] - 5, rect[2] + 5, rect[3] + 5];
  for (const [wx, wy] of wirePts) {
    if (wx > wpBox[0] && wx < wpBox[2] && wy > wpBox[1] && wy < wpBox[3]) cost += 18;
  }
  return cost;
}

function pickLinkLabelPlacement(pts, t, w, h, costFn, forcedSide = -1) {
  const gap = LABEL_CLEAR;
  const candidates = [];
  const tOffsets = [0, -0.1, 0.1, -0.2, 0.2, -0.3, 0.3, -0.4, 0.4];

  for (const [idx, dt] of tOffsets.entries()) {
    const u = t + dt;
    if (idx && (u < 0.12 || u > 0.88)) continue;
    const { x, y, dx, dy } = samplePolyline(pts, u);
    let pairs;
    if (Math.abs(dy) < 0.12) {
      pairs = [[0, -(h / 2 + gap + 3)], [0, h / 2 + gap + 3]];
    } else if (Math.abs(dx) < 0.12) {
      pairs = [[w / 2 + gap + 3, 0], [-(w / 2 + gap + 3), 0]];
    } else if (dx * dy > 0) {
      pairs = [[w / 2 + gap, -(h / 2 + gap)], [-(w / 2 + gap), h / 2 + gap]];
    } else {
      pairs = [[-(w / 2 + gap), -(h / 2 + gap)], [w / 2 + gap, h / 2 + gap]];
    }
    const farPairs = pairs.map(([ox, oy]) =>
      oy ? [ox, oy + Math.sign(oy) * (h + 9)] : [ox + Math.sign(ox) * 26, oy],
    );
    [...pairs, ...farPairs].forEach(([ox, oy], sideIdx) => {
      const id = idx * 4 + sideIdx;
      const rect = [x + ox - w / 2, y + oy - h / 2, x + ox + w / 2, y + oy + h / 2];
      if (forcedSide < 0 || forcedSide === id) {
        candidates.push({
          id,
          rect,
          cost: forcedSide < 0 ? costFn(rect) + Math.abs(dt) * 90 + (sideIdx % 2) * 2 + (sideIdx > 1 ? 22 : 0) : 0,
        });
      }
    });
  }
  if (!candidates.length) return pickLinkLabelPlacement(pts, t, w, h, costFn, -1);
  const best = candidates.reduce((a, b) => (b.cost < a.cost ? b : a));
  return {
    side: best.id,
    rect: best.rect,
    cx: (best.rect[0] + best.rect[2]) / 2,
    cy: (best.rect[1] + best.rect[3]) / 2,
    cost: best.cost,
  };
}

function diffEntityProps(from, to) {
  const meta = {};
  if (!sameJson(from.tags, to.tags)) meta.tagSwap = true;
  if (!sameJson(from.label, to.label) || (from.sub || '') !== (to.sub || '')) meta.labelSwap = true;
  if (from.type === 'panel') {
    const keyFields = (p) => [p.title, p.icon, p.chart, p.lines, p.rows, p.bars, p.w];
    const s0 = RENDERERS.panel({ ...from, boxW: undefined, boxH: undefined }).size;
    const s1 = RENDERERS.panel({ ...to, boxW: undefined, boxH: undefined }).size;
    meta.card = {
      swap: !sameJson(keyFields(from), keyFields(to)),
      w0: s0.w,
      h0: s0.h,
      w1: s1.w,
      h1: s1.h,
      keep: from.corner && from.corner === to.corner ? to.corner : null,
    };
  }
  return meta;
}

// ============================================================================
// THE STAGE CLASS (100% designed-to-scale.vercel.app SVG Stage Implementation)
// ============================================================================
export class Stage {
  constructor(host) {
    this.host = host;
    this.svg = svgEl('svg', {
      class: 'stage-svg',
      xmlns: SVG_NS,
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
    });
    this.svg.innerHTML = `
      <defs class="defs-theme">${recolorSvgForTheme(buildThemeDefs())}</defs>
      <defs>
        <radialGradient id="grid-fade" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#fff"/>
          <stop offset=".42" stop-color="#fff" stop-opacity=".92"/>
          <stop offset=".78" stop-color="#fff" stop-opacity=".35"/>
          <stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
        <mask id="grid-mask" maskUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000">
          <rect x="-5000" y="-5000" width="10000" height="10000" fill="url(#grid-fade)"/>
        </mask>
      </defs>
      <rect class="stage-grid" x="-5000" y="-5000" width="10000" height="10000" fill="url(#iso-grid)" mask="url(#grid-mask)"/>
      <g class="layer-floor"></g>
      <g class="layer-links"></g>
      <g class="layer-packets"></g>
      <g class="layer-ents"></g>
      <g class="layer-over"></g>
      <g class="layer-hud"></g>`;

    host.appendChild(this.svg);

    this.L = {
      floor: this.svg.querySelector('.layer-floor'),
      links: this.svg.querySelector('.layer-links'),
      packets: this.svg.querySelector('.layer-packets'),
      ents: this.svg.querySelector('.layer-ents'),
      over: this.svg.querySelector('.layer-over'),
      hud: this.svg.querySelector('.layer-hud'),
    };
    this.fade = this.svg.querySelector('#grid-fade');
    this.defs = this.svg.querySelector('.defs-theme');

    this.ents = new Map();
    this.links = new Map();
    this.plans = new Map();
    this.hudScale = HUD_BASE_SCALE;
    this.showCards = false;
    this.onCards = null;
    this.view = null;
    this.blend = null;
    this.onView = null;
    this.onSwipe = null;
    this.onSettle = null;
    this.scene = null;
    this.scenes = [];
    this.flows = [];
    this.packets = [];
    this.anim = null;
    this.paused = false;
    this.speed = 1;
    this.scaleMult = 1;
    this.offsetY = 0;
    this.last = performance.now();
    this.sizeKey = '';
    this.destroyed = false;

    this.setupGestures();

    this.ro = new ResizeObserver(() => {
      if (this.destroyed || !host.clientWidth || !host.clientHeight) return;
      const key = `${host.clientWidth}x${host.clientHeight}`;
      if (key !== this.sizeKey) {
        this.sizeKey = key;
        this.refit();
      }
    });
    this.ro.observe(host);

    const loop = (now) => {
      if (this.destroyed) return;
      this.tick(now);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.ro?.disconnect();
    for (const ac of this._ac || []) ac.abort();
    this.clear();
    this.svg.remove();
  }

  projectPortraitScene(scene, hostW, hostH) {
    const ents = scene.entities || {};
    const spatial = [];
    for (const [id, raw] of Object.entries(ents)) {
      if (!raw || raw.type === 'panel' || FLOOR_TYPES.has(raw.type)) continue;
      const cx = raw.type === 'crowd' ? ((raw.x0 ?? 0) + (raw.x1 ?? 0)) / 2 : (raw.x ?? 0);
      const cy = raw.type === 'crowd' ? ((raw.y0 ?? 0) + (raw.y1 ?? 0)) / 2 : (raw.y ?? 0);
      spatial.push({ id, raw, cx, cy });
    }
    if (spatial.length < 2) return scene;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const item of spatial) {
      if (item.cx < minX) minX = item.cx;
      if (item.cx > maxX) maxX = item.cx;
      if (item.cy < minY) minY = item.cy;
      if (item.cy > maxY) maxY = item.cy;
    }
    const spanX = Math.max(1, maxX - minX);
    const spanY = maxY - minY;
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    // Target portrait screen aspect inside safe frame (below metrics strip, above legend)
    const usableH = Math.max(240, hostH - 92);
    const usableW = Math.max(180, hostW - 28);
    const targetVSpan = Math.min(560, Math.max(410, usableH * 0.78));
    const pyGain = Math.min(26, Math.max(12, targetVSpan / spanX));
    const maxBranchH = Math.min(145, usableW * 0.36);
    const pxGain = spanY > 1 ? Math.min(16, (maxBranchH * 2) / spanY) : 13;

    // Subtle S-offset for straight 1D chains so vertical arrows remain crisp between stacked blocks
    const isFlatChain = spanY < 2.2;
    const sortedX = [...spatial].sort((a, b) => a.cx - b.cx);
    const flatShift = new Map();
    if (isFlatChain) {
      sortedX.forEach((item, idx) => {
        flatShift.set(item.id, sortedX.length > 2 && idx % 2 === 1 ? 34 : sortedX.length > 2 ? -28 : 0);
      });
    }

    const invertIso = (px, py) => {
      const s = px / 14;
      const d = py / 7;
      return [(s + d) / 2, (s - d) / 2];
    };

    const mapPoint = (gx, gy, id = null) => {
      const targetPy = (gx - midX) * pyGain;
      const branchPx = isFlatChain && id && flatShift.has(id) ? flatShift.get(id) : -(gy - midY) * pxGain;
      return invertIso(branchPx, targetPy);
    };

    const mappedPos = new Map();
    const nextEnts = {};
    for (const item of spatial) {
      const [nx, ny] = mapPoint(item.cx, item.cy, item.id);
      mappedPos.set(item.id, [nx, ny, item.cx, item.cy]);
      if (item.raw.type === 'crowd') {
        nextEnts[item.id] = {
          ...item.raw,
          x0: nx - 3.2,
          x1: nx + 3.2,
          y0: ny - 2.6,
          y1: ny + 2.6,
        };
      } else {
        nextEnts[item.id] = {
          ...item.raw,
          x: nx,
          y: ny,
        };
      }
    }

    for (const [id, raw] of Object.entries(ents)) {
      if (nextEnts[id]) continue;
      if (raw?.type === 'zone') {
        const inside = spatial.filter(
          (s) => s.cx >= (raw.x0 ?? 0) - 2.5 && s.cx <= (raw.x1 ?? 0) + 2.5 && s.cy >= (raw.y0 ?? 0) - 2.5 && s.cy <= (raw.y1 ?? 0) + 2.5,
        );
        if (inside.length) {
          let zx0 = Infinity;
          let zx1 = -Infinity;
          let zy0 = Infinity;
          let zy1 = -Infinity;
          let minSPx = Infinity;
          let maxSPx = -Infinity;
          let minSPy = Infinity;
          let maxSPy = -Infinity;
          for (const m of inside) {
            const [mx, my] = mappedPos.get(m.id);
            if (mx < zx0) zx0 = mx;
            if (mx > zx1) zx1 = mx;
            if (my < zy0) zy0 = my;
            if (my > zy1) zy1 = my;
            const [spx, spy] = isoProject(mx, my, 0);
            if (spx < minSPx) minSPx = spx;
            if (spx > maxSPx) maxSPx = spx;
            if (spy < minSPy) minSPy = spy;
            if (spy > maxSPy) maxSPy = spy;
          }
          const isoScreenW = 14 * ((zx1 - zx0 + 7.5) + (zy1 - zy0 + 7.5));
          const tightW = maxSPx - minSPx + 128;
          if (isoScreenW > tightW * 1.25) {
            nextEnts[id] = {
              ...raw,
              x0: zx0 - 3,
              x1: zx1 + 3,
              y0: zy0 - 3,
              y1: zy1 + 3,
              screenRect: [minSPx - 66, minSPy - 52, maxSPx + 66, maxSPy + 68],
            };
          } else {
            nextEnts[id] = { ...raw, x0: zx0 - 3.6, x1: zx1 + 3.6, y0: zy0 - 3.6, y1: zy1 + 3.6 };
          }
        } else {
          const [zcx, zcy] = mapPoint(((raw.x0 ?? 0) + (raw.x1 ?? 0)) / 2, ((raw.y0 ?? 0) + (raw.y1 ?? 0)) / 2);
          nextEnts[id] = { ...raw, x0: zcx - 5, x1: zcx + 5, y0: zcy - 5, y1: zcy + 5 };
        }
      } else {
        nextEnts[id] = raw;
      }
    }

    const nextLinks = {};
    for (const [id, link] of Object.entries(scene.links || {})) {
      if (!link) continue;
      nextLinks[id] = {
        ...link,
        pts: (link.pts || []).map((pt) => (Array.isArray(pt) ? mapPoint(pt[0], pt[1]) : pt)),
      };
    }

    return {
      ...scene,
      entities: nextEnts,
      links: nextLinks,
    };
  }

  effectiveScene(scene) {
    if (!scene) return scene;
    const w = this.host.clientWidth || 960;
    const h = this.host.clientHeight || 540;
    if (h > w * 1.05) {
      if (scene.portrait) {
        return {
          ...scene,
          entities: { ...(scene.entities || {}), ...(scene.portrait.entities || {}) },
          links: scene.portrait.links ?? scene.links,
          flows: scene.portrait.flows ?? scene.flows,
        };
      }
      return this.projectPortraitScene(scene, w, h);
    }
    return scene;
  }

  layoutOf(rawScene) {
    const scene = this.effectiveScene(rawScene);
    const ents = Object.fromEntries(
      Object.entries(scene.entities || {}).map(([id, raw]) => [id, normalizeEntity(raw)]),
    );
    const lookup = (id) => (ents[id] ? anchorOf(ents[id]) : [0, 0]);
    const boxes = [];
    const obstacles = { polys: [], boxes: [] };
    const zonePolys = [];
    let panelSize = null;
    const polys = {};
    let bounds = [Infinity, Infinity, -Infinity, -Infinity];
    const grow = (b) => {
      bounds = [Math.min(bounds[0], b[0]), Math.min(bounds[1], b[1]), Math.max(bounds[2], b[2]), Math.max(bounds[3], b[3])];
    };

    for (const [id, ent] of Object.entries(ents)) {
      if (ent.type === 'panel') {
        if (!this.showCards) continue;
        const { size } = RENDERERS.panel({ ...ent, x: 0, y: 0, z: 0, dx: 0, dy: 0, lift: 0 });
        panelSize = hudBoxSize(size, this.hudScale);
        continue;
      }
      const renderer = RENDERERS[ent.type] || RENDERERS.block;
      const rendered = renderer(ent);
      polys[id] = rendered.poly;
      if (rendered.bounds) grow(rendered.bounds);
      if (ent.type === 'zone') zonePolys.push(rendered.poly);
      else if (rendered.bounds) boxes.push(rendered.bounds);
      addEntityObstacle(ent, rendered.poly, rendered.bounds, obstacles);
    }

    const wirePts = [];
    const labelTargets = [];
    for (const [id, link] of Object.entries(scene.links || {})) {
      let pts = (link.pts || []).map((p) => isoProject(...resolveEndpoint(p, lookup), 0));
      if (!pts.length) continue;
      pts = clipPolyStart(pts, polys[link.from], link.heads === 'both' ? LINK_CLIP_END : LINK_CLIP_START);
      if (link.to) pts = clipPolyEnd(pts, polys[link.to], link.heads === 'none' ? LINK_CLIP_START : LINK_CLIP_END);
      wirePts.push(...subdividePolyline(pts));
      if (link.label) labelTargets.push({ id, pts, t: link.labelAt ?? 0.5, label: link.label });
    }

    for (const [wx, wy] of wirePts) {
      const b = [wx - 3, wy - 3, wx + 3, wy + 3];
      boxes.push(b);
      grow(b);
    }

    const placedLabels = [];
    const picks = {};
    for (const item of labelTargets) {
      const candidates = [{ text: item.label, extra: 0 }];
      const wrapped = measureLinkLabel(item.label).w > 70 && tryTwoLineWrap(item.label);
      if (wrapped) candidates.push({ text: wrapped, extra: 14 });
      let best = null;
      for (const c of candidates) {
        const { w, h } = measureLinkLabel(c.text);
        const pick = pickLinkLabelPlacement(
          item.pts,
          item.t,
          w,
          h,
          (rect) => scoreLabelRect(rect, obstacles, wirePts, placedLabels) + c.extra,
          -1,
        );
        if (!best || pick.cost < best.at.cost) best = { at: pick, text: c.text };
      }
      picks[item.id] = { side: best.at.side, label: item.label, text: best.text };
      placedLabels.push(best.at.rect);
      boxes.push(best.at.rect);
      grow([best.at.rect[0] - 2, best.at.rect[1] - 2, best.at.rect[2] + 2, best.at.rect[3] + 4]);
    }

    if (bounds[0] === Infinity) bounds = [-100, -60, 100, 60];
    return { b: bounds, boxes, polys: zonePolys, panel: panelSize, picks };
  }

  dockRect(corner, panelSize) {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    const x = corner[1] === 'l' ? HUD_INSET.x : w - HUD_INSET.x - panelSize.w;
    const y = corner[0] === 't' ? HUD_INSET.top : h - HUD_INSET.bottom - panelSize.h;
    return [x, y, x + panelSize.w, y + panelSize.h];
  }

  dockAt(corner, w, h) {
    const [x, y] = this.dockRect(corner, hudBoxSize({ w, h }, this.hudScale));
    return { sx: x, sy: y };
  }

  cardClear(layout, cam, corner) {
    const scale = Math.max(1, this.host.clientWidth) / cam.w;
    const [dx0, dy0, dx1, dy1] = this.dockRect(corner, layout.panel);
    const box = [
      cam.x + (dx0 - HUD_GAP) / scale,
      cam.y + (dy0 - HUD_GAP) / scale,
      cam.x + (dx1 + HUD_GAP) / scale,
      cam.y + (dy1 + HUD_GAP) / scale,
    ];
    return !layout.boxes.some((b) => boxesOverlap(b, box)) && !layout.polys.some((p) => polyIntersectsBox(p, box));
  }

  planFor(scene, prevPlan) {
    const layout = this.layoutOf(scene);
    const hostW = Math.max(1, this.host.clientWidth);
    const hostH = Math.max(1, this.host.clientHeight);
    const isPortrait = hostH > hostW * 1.05;
    const corners = isPortrait ? CORNERS_TALL : CORNERS_WIDE;
    const [bx0, by0, bx1, by1] = layout.b;
    const bw = Math.max(1, bx1 - bx0);
    const bh = Math.max(1, by1 - by0);

    const padH = isPortrait ? 14 : STAGE_PAD;
    const padVTop = isPortrait ? 52 : STAGE_PAD;
    const padVBot = isPortrait ? 40 : STAGE_PAD;
    const availH = Math.max(80, hostH - padVTop - padVBot);
    const makeCam = (zoom, ax, ay) => {
      const z = Math.max(0.18, zoom * (this.scaleMult || 1));
      const padL = ax === 0 ? (hostW - bw * z) / 2 : ax < 0 ? padH : hostW - padH - bw * z;
      const padT = ay === 0 ? padVTop + (availH - bh * z) / 2 : ay < 0 ? padVTop : hostH - padVBot - bh * z;
      const camH = hostH / z;
      const effectiveOffsetY = isPortrait ? 0 : (this.offsetY || 0);
      return {
        x: bx0 - padL / z,
        y: by0 - padT / z - effectiveOffsetY * camH * 0.45,
        w: hostW / z,
        h: camH,
      };
    };

    const snapZoom = (z) => Math.max(MIN_ZOOM, Math.floor(z * 20 + 1e-6) / 20);
    const maxFit = Math.min(MAX_ZOOM, (hostW - padH * 2) / bw, availH / bh);
    let picked = null;

    if (!layout.panel) {
      picked = { zoom: snapZoom(maxFit), ax: 0, ay: 0, corner: null };
    } else {
      for (const [cIdx, corner] of corners.entries()) {
        const axPref = corner[1] === 'l' ? 1 : -1;
        const ayPref = corner[0] === 't' ? 1 : -1;
        const alignments = [
          [0, 0],
          [axPref, 0],
          [0, ayPref],
          [axPref, ayPref],
        ];
        let match = null;
        for (let z = snapZoom(maxFit); z >= 0.28 && !match; z = Math.round((z - 0.05) * 100) / 100) {
          for (const [aIdx, [ax, ay]] of alignments.entries()) {
            const cam = makeCam(z, ax, ay);
            if (this.cardClear(layout, cam, corner)) {
              match = {
                zoom: z,
                ax,
                ay,
                corner,
                score: z - aIdx * 0.004 - cIdx * 0.001 + (prevPlan && prevPlan.corner === corner ? 0.045 : 0),
              };
              break;
            }
          }
        }
        if (match && (!picked || match.score > picked.score)) picked = match;
      }
      if (!picked) picked = { zoom: snapZoom(maxFit * 0.72), ax: isPortrait ? 0 : -1, ay: isPortrait ? -1 : 1, corner: isPortrait ? 'br' : 'tr' };
    }

    let cam = makeCam(picked.zoom, picked.ax, picked.ay);
    let corner = picked.corner;

    // Keep previous camera framing steady between scenes when everything fits with comfortable margin
    if (prevPlan && !this.scaleMultChanged) {
      const sameZ = Math.abs(prevPlan.zoom - picked.zoom) < 1e-6;
      const closeZ = prevPlan.zoom < picked.zoom && prevPlan.zoom >= picked.zoom * 0.9;
      if (sameZ || closeZ) {
        const pCam = prevPlan.cam;
        const margin = 12 / prevPlan.zoom;
        const fits = bx0 >= pCam.x + margin && by0 >= pCam.y + margin && bx1 <= pCam.x + pCam.w - margin && by1 <= pCam.y + pCam.h - margin;
        const dxCenter = Math.abs((bx0 + bx1) / 2 - (pCam.x + pCam.w / 2)) / pCam.w;
        const dyCenter = Math.abs((by0 + by1) / 2 - (pCam.y + pCam.h / 2)) / pCam.h;
        const threshold = sameZ ? 0.12 : 0.18;
        if (fits && dxCenter < threshold && dyCenter < threshold) {
          const validCorner = layout.panel
            ? [prevPlan.corner, ...corners].filter(Boolean).find((c) => this.cardClear(layout, pCam, c))
            : null;
          if (!layout.panel || validCorner) {
            cam = pCam;
            corner = layout.panel ? validCorner : null;
            picked = { ...picked, zoom: prevPlan.zoom };
          }
        }
      }
    }

    const dock = layout.panel ? this.dockRect(corner, layout.panel) : null;
    return {
      cam,
      zoom: picked.zoom,
      corner,
      dock: dock && { x: dock[0], y: dock[1], corner },
      picks: layout.picks,
    };
  }

  measure() {
    const w = this.host.clientWidth;
    if (!w) return false;
    this.hudScale = Math.min(HUD_BASE_SCALE, Math.max(0.76, w / 780));
    const show = w >= HUD_MIN_HOST_W;
    if (show !== this.showCards) {
      this.showCards = show;
      this.onCards?.(show);
      return true;
    }
    return false;
  }

  frame(scenes) {
    this.measure();
    this.wasPortrait = (this.host.clientHeight || 0) > (this.host.clientWidth || 1) * 1.05;
    this.scenes = scenes;
    this.plans = new Map();
    let prev = null;
    for (const sc of scenes) {
      prev = this.planFor(sc, prev);
      this.plans.set(sc, prev);
    }
    this.scene = scenes[0];
    this.setCam(this.plans.get(scenes[0]).cam);
  }

  plan(scene) {
    if (!this.plans.has(scene)) this.plans.set(scene, this.planFor(scene, null));
    return this.plans.get(scene);
  }

  displayCam(cam = this.cam) {
    if (!cam) return { x: -200, y: -150, w: 400, h: 300 };
    let out = cam;
    if (this.view) {
      const vw = cam.w / this.view.k;
      const vh = cam.h / this.view.k;
      out = { x: this.view.cx - vw / 2, y: this.view.cy - vh / 2, w: vw, h: vh };
    }
    if (!this.blend) return out;
    const t = EASING.inOut(clamp01((performance.now() - this.blend.start) / this.blend.dur));
    if (t >= 1) {
      this.blend = null;
      return out;
    }
    return {
      x: lerp(this.blend.from.x, out.x, t),
      y: lerp(this.blend.from.y, out.y, t),
      w: lerp(this.blend.from.w, out.w, t),
      h: lerp(this.blend.from.h, out.h, t),
    };
  }

  setCam(cam) {
    this.cam = cam;
    const v = this.displayCam(cam);
    const viewBox = `${rnd(v.x)} ${rnd(v.y)} ${rnd(v.w)} ${rnd(v.h)}`;
    const width = Math.max(1, this.host.clientWidth);
    if (this.svg.getAttribute('viewBox') === viewBox && this.cameraWidth === width) return;
    this.cameraWidth = width;
    this.svg.setAttribute('viewBox', viewBox);
    const scale = v.w / width;
    this.L.hud.setAttribute('transform', `translate(${rnd(v.x)} ${rnd(v.y)}) scale(${scale.toFixed(5)})`);
    const cx = v.x + v.w / 2;
    const cy = v.y + v.h / 2;
    this.fade.setAttribute('cx', String(rnd(cx)));
    this.fade.setAttribute('cy', String(rnd(cy)));
    this.fade.setAttribute('r', String(rnd(v.w * 0.56)));
    this.fade.setAttribute('gradientTransform', `translate(${rnd(cx)} ${rnd(cy)}) scale(1 0.6) translate(${rnd(-cx)} ${rnd(-cy)})`);
  }

  refit() {
    if (!this.scene || !this.host.clientWidth) return;
    this.clearView();
    const hudChanged = this.measure();
    const nowPortrait = (this.host.clientHeight || 0) > (this.host.clientWidth || 1) * 1.05;
    const orientationChanged = Boolean(this.wasPortrait) !== nowPortrait || nowPortrait;
    this.wasPortrait = nowPortrait;
    const cur = this.scene;
    const list = this.scenes.length ? this.scenes : [cur];
    this.plans = new Map();
    let prev = null;
    for (const sc of list) {
      prev = this.planFor(sc, prev);
      this.plans.set(sc, prev);
    }
    const p = this.plan(cur);
    if (hudChanged || orientationChanged) {
      this.goTo(cur, { instant: true });
    } else {
      if (this.anim) this.anim.cam.to = p.cam;
      else this.setCam(p.cam);
      for (const ent of this.ents.values()) {
        if (ent.cur.type !== 'panel' || !p.dock) continue;
        const patch = { sx: p.dock.x, sy: p.dock.y, corner: p.dock.corner };
        ent.cur = { ...ent.cur, ...patch };
        if (ent.tween && !ent.tween.remove) ent.tween.to = { ...ent.tween.to, ...patch };
        this.renderEntity(ent);
      }
    }
  }

  clampView(view) {
    if (!view || !this.cam) return null;
    const c = this.cam;
    const pxScale = this.host.clientWidth / c.w;
    const maxK = Math.max(1.5, Math.min(6, 3.2 / pxScale));
    const k = Math.max(1, Math.min(maxK, view.k));
    if (k <= 1.001) return null;
    const vw = c.w / k;
    const vh = c.h / k;
    return {
      k,
      cx: Math.max(c.x + vw / 2, Math.min(c.x + c.w - vw / 2, view.cx)),
      cy: Math.max(c.y + vh / 2, Math.min(c.y + c.h - vh / 2, view.cy)),
    };
  }

  setView(view, smooth = false) {
    const wasZoomed = Boolean(this.view);
    const from = smooth ? { ...this.displayCam() } : null;
    this.view = this.clampView(view);
    this.blend = smooth ? { from, start: performance.now(), dur: 360 } : null;
    this.setCam(this.cam);
    if (wasZoomed !== Boolean(this.view)) {
      this.host.classList.toggle('is-zoomed', Boolean(this.view));
      this.onView?.(Boolean(this.view));
    }
  }

  clearView() {
    if (!this.view && !this.blend) return;
    const had = Boolean(this.view);
    this.view = null;
    this.blend = null;
    if (had) {
      this.host.classList.remove('is-zoomed');
      this.onView?.(false);
    }
  }

  zoomAt(fx, fy, factor) {
    const v = this.displayCam();
    const px = v.x + fx * v.w;
    const py = v.y + fy * v.h;
    const k = (this.view ? this.view.k : 1) * factor;
    const nw = this.cam.w / k;
    const nh = this.cam.h / k;
    this.setView({ k, cx: px - fx * nw + nw / 2, cy: py - fy * nh + nh / 2 });
  }

  panBy(dfx, dfy) {
    if (!this.view) return;
    const v = this.displayCam();
    this.setView({ ...this.view, cx: this.view.cx - dfx * v.w, cy: this.view.cy - dfy * v.h });
  }

  toggleZoomAt(fx, fy) {
    if (this.view) {
      this.setView(null, true);
      return;
    }
    const c = this.cam;
    const hw = c.w / 2;
    const hh = c.h / 2;
    const px = c.x + fx * c.w;
    const py = c.y + fy * c.h;
    this.setView({ k: 2, cx: px - fx * hw + hw / 2, cy: py - fy * hh + hh / 2 }, true);
  }

  fit() {
    if (this.view) this.setView(null, true);
  }

  setupGestures() {
    const host = this.host;
    const ac = new AbortController();
    this._ac = [ac];
    const sig = ac.signal;
    const rectOf = () => host.getBoundingClientRect();
    const frac = (cx, cy) => {
      const r = rectOf();
      return [(cx - r.left) / Math.max(1, r.width), (cy - r.top) / Math.max(1, r.height)];
    };

    let drag = null;
    host.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' && ev.button === 0 && this.view) {
        drag = { x: ev.clientX, y: ev.clientY };
        host.setPointerCapture?.(ev.pointerId);
        host.classList.add('is-dragging');
      }
    }, { signal: sig });

    host.addEventListener('pointermove', (ev) => {
      if (!drag) return;
      const r = rectOf();
      this.panBy((ev.clientX - drag.x) / Math.max(1, r.width), (ev.clientY - drag.y) / Math.max(1, r.height));
      drag = { x: ev.clientX, y: ev.clientY };
    }, { signal: sig });

    const endDrag = () => {
      drag = null;
      host.classList.remove('is-dragging');
    };
    host.addEventListener('pointerup', endDrag, { signal: sig });
    host.addEventListener('pointercancel', endDrag, { signal: sig });

    host.addEventListener('dblclick', (ev) => {
      const [fx, fy] = frac(ev.clientX, ev.clientY);
      this.toggleZoomAt(fx, fy);
    }, { signal: sig });

    host.addEventListener('wheel', (ev) => {
      const mult = ev.deltaMode === 1 ? 16 : 1;
      if (ev.ctrlKey || ev.metaKey) {
        ev.preventDefault();
        const [fx, fy] = frac(ev.clientX, ev.clientY);
        this.zoomAt(fx, fy, Math.exp(-ev.deltaY * mult * 0.01));
      } else if (this.view) {
        ev.preventDefault();
        const r = rectOf();
        this.panBy((-ev.deltaX * mult) / Math.max(1, r.width), (-ev.deltaY * mult) / Math.max(1, r.height));
      }
    }, { passive: false, signal: sig });
  }

  clear() {
    this.finish(true);
    for (const ent of this.ents.values()) {
      ent.el.remove();
      ent.overEl.remove();
    }
    for (const link of this.links.values()) {
      link.el.remove();
      link.label.remove();
    }
    this.ents.clear();
    this.links.clear();
    this.clearPackets(true);
    this.flows = [];
    this.L.floor.innerHTML = '';
  }

  goTo(rawScene, { instant = false } = {}) {
    this.finish(true);
    this.clearPackets();
    this.flows = [];
    const scene = this.effectiveScene(rawScene);
    const now = performance.now();
    const p = this.plan(rawScene);

    const targetMap = Object.fromEntries(
      Object.entries(scene.entities || {})
        .filter(([, e]) => e.type !== 'panel' || this.showCards)
        .map(([id, raw]) =>
          raw.type === 'panel' && p.dock
            ? [CARD_ENTITY_ID, { ...normalizeEntity(raw), sx: p.dock.x, sy: p.dock.y, corner: p.dock.corner }]
            : [id, normalizeEntity(raw)],
        ),
    );

    const exiting = [...this.ents.keys()].filter((id) => !targetMap[id]);
    const updating = Object.keys(targetMap).filter((id) => this.ents.has(id) && !sameJson(this.ents.get(id).cur, targetMap[id]));
    const entering = Object.keys(targetMap)
      .filter((id) => !this.ents.has(id))
      .sort((a, b) => depthKey(targetMap[a]) - depthKey(targetMap[b]));

    const moveDelay = exiting.length ? TIMINGS.exit * 0.55 : 0;
    const enterBaseDelay = updating.length ? moveDelay + TIMINGS.move * 0.75 : exiting.length ? TIMINGS.exit * 0.7 : 0;
    const readyAt = {};
    let totalDur = 0;

    for (const id of exiting) {
      const ent = this.ents.get(id);
      const exitPatch = EXIT_TO[ent.cur.type] || { lift: -22 };
      ent.tween = {
        from: { ...ent.cur },
        to: { ...ent.cur, opacity: 0, ...exitPatch },
        start: now,
        delay: 0,
        dur: TIMINGS.exit,
        ease: EASING.inOut,
        remove: true,
      };
      totalDur = Math.max(totalDur, TIMINGS.exit);
    }

    for (const id of Object.keys(targetMap)) {
      const next = targetMap[id];
      if (!this.ents.has(id)) continue;
      const ent = this.ents.get(id);
      if (updating.includes(id)) {
        ent.tween = {
          from: { ...ent.cur },
          to: next,
          start: now,
          delay: moveDelay,
          dur: TIMINGS.move,
          ease: EASING.inOut,
          ...diffEntityProps(ent.cur, next),
        };
        readyAt[id] = moveDelay + TIMINGS.move;
        totalDur = Math.max(totalDur, readyAt[id]);
      } else {
        readyAt[id] = 0;
      }
    }

    entering.forEach((id, idx) => {
      const target = targetMap[id];
      const startState = {
        ...target,
        opacity: 0,
        ...(ENTER_FROM[target.type] || { lift: 120 }),
      };
      const ent = this.addEntity(id, startState);
      const delay = enterBaseDelay + idx * TIMINGS.stagger;
      ent.tween = {
        from: startState,
        to: target,
        start: now,
        delay,
        dur: TIMINGS.enter,
        ease: EASING.out,
        liftEase: EASING.back,
        countEase: EASING.inOut,
      };
      readyAt[id] = delay + TIMINGS.enter * 0.8;
      totalDur = Math.max(totalDur, delay + TIMINGS.enter);
    });

    const linkIds = Object.keys(scene.links || {});
    for (const [id, link] of this.links) {
      if (!scene.links?.[id]) {
        link.tween = { from: link.opacity, to: 0, key: 'opacity', start: now, delay: 0, dur: 300, remove: true };
      }
    }

    let linkStagger = 0;
    for (const id of linkIds) {
      const spec = scene.links[id];
      if (this.links.has(id)) {
        const link = this.links.get(id);
        link.spec = spec;
        this.styleLink(link);
        continue;
      }
      const link = this.addLink(id, spec);
      const delay =
        Math.max(readyAt[spec.from] ?? 0, readyAt[spec.to] ?? 0, moveDelay + (updating.length ? TIMINGS.move * 0.6 : 0)) +
        45 +
        linkStagger * 50;
      linkStagger += 1;
      link.draw = 0;
      link.tween = { from: 0, to: 1, key: 'draw', start: now, delay, dur: TIMINGS.draw };
      totalDur = Math.max(totalDur, delay + TIMINGS.draw);
    }

    this.scene = rawScene;
    const toCam = p.cam;
    const fromCam = { ...this.displayCam() };
    this.clearView();

    const camDelay = exiting.length ? TIMINGS.exit * 0.4 : 0;
    totalDur = Math.max(totalDur, camDelay + TIMINGS.move);

    this.anim = {
      cam: { from: fromCam, to: toCam, delay: camDelay, dur: TIMINGS.move },
      start: now,
      end: now + totalDur,
      flows: scene.flows || [],
      spot: [...entering, ...updating.filter((id) => !targetMap[id].dead || this.ents.get(id).cur.dead !== targetMap[id].dead)],
    };
    if (instant) this.finish();
  }

  finish(skipSettle = false) {
    if (!this.anim) return;
    for (const [id, ent] of [...this.ents]) {
      if (!ent.tween) continue;
      if (ent.tween.remove) this.removeEntity(id);
      else {
        ent.cur = ent.tween.to;
        ent.tween = null;
        this.renderEntity(ent);
      }
    }
    for (const [id, link] of [...this.links]) {
      if (!link.tween) continue;
      if (link.tween.remove) {
        link.el.remove();
        link.label.remove();
        this.links.delete(id);
      } else {
        link[link.tween.key] = link.tween.to;
        link.tween = null;
      }
    }
    this.setCam(this.anim.cam.to);
    this.sortDepth();
    this.updateLinks(true);
    const doneAnim = this.anim;
    this.anim = null;
    if (!skipSettle) this.settle(doneAnim);
  }

  settle(doneAnim) {
    this.flows = (doneAnim.flows || []).map((f) => ({
      ...f,
      delay: Math.max(0, f.delay || 0),
      acc: f.delay ? 0 : 0.94,
      n: 0,
      rr: 0,
      spawned: 0,
      maxCount: f.once ? 1 : (f.maxCount ?? Infinity),
    }));
    for (const id of doneAnim.spot || []) this.spotlight(id);
    this.onSettle?.();
  }

  retheme() {
    this.defs.innerHTML = recolorSvgForTheme(buildThemeDefs());
    for (const ent of this.ents.values()) this.renderEntity(ent);
    for (const link of this.links.values()) {
      link.labelKey = null;
      link.labelBorn = 0;
    }
    this.updateLinks(true);
  }

  addEntity(id, spec) {
    const el = svgEl('g', { 'data-id': id, class: `ent ent--${spec.type}` });
    const overEl = svgEl('g', { 'data-id': id });
    (FLOOR_TYPES.has(spec.type) ? this.L.floor : this.L.ents).appendChild(el);
    (spec.type === 'panel' ? this.L.hud : this.L.over).appendChild(overEl);
    const rec = { id, cur: { ...spec }, el, overEl, poly: null, bounds: null, tween: null };
    this.ents.set(id, rec);
    this.renderEntity(rec);
    return rec;
  }

  removeEntity(id) {
    const rec = this.ents.get(id);
    if (!rec) return;
    rec.el.remove();
    rec.overEl.remove();
    this.ents.delete(id);
  }

  renderEntity(rec) {
    if (rec.cur.type === 'panel') {
      const rendered = RENDERERS.panel({ ...rec.cur, x: 0, y: 0, z: 0, dx: 0, dy: 0 });
      rec.overEl.innerHTML = `<g transform="translate(${rnd(rec.cur.sx || 0)} ${rnd(rec.cur.sy || 0)}) scale(${rnd(this.hudScale)})">${recolorSvgForTheme(rendered.over)}</g>`;
      rec.poly = null;
      rec.bounds = null;
      return;
    }
    const renderer = RENDERERS[rec.cur.type] || RENDERERS.block;
    // These renderers put the ground shadow first. Keep the detailed SVG
    // mounted during a lift and move the shadow, object and labels separately.
    const lifting = LIFT_TYPES.has(rec.cur.type);
    const lift = lifting ? rec.cur.lift || 0 : 0;
    const rendered = renderer(lifting ? { ...rec.cur, lift: 0, opacity: 1 } : rec.cur);
    const body = recolorSvgForTheme(rendered.body || '');
    const over = recolorSvgForTheme(rendered.over || '');
    if (rec.body !== body) {
      rec.body = body;
      rec.el.innerHTML = body;
      if (lifting) {
        const group = rec.el.firstElementChild;
        const shadow = svgEl('g', { class: 'ent-shadow' });
        shadow.append(group.firstElementChild);
        rec.el.prepend(shadow);
      }
    }
    if (rec.over !== over) {
      rec.over = over;
      rec.overEl.innerHTML = over;
    }
    if (lifting) {
      const shadow = rec.el.firstElementChild;
      shadow.setAttribute('transform', `translate(0 ${rec.cur.type === 'db' ? 0 : rnd(lift)})`);
      shadow.setAttribute('opacity', rnd(1 - clamp01(lift / 140) * 0.85));
      const up = `translate(0 ${rnd(-lift)})`;
      rec.el.lastElementChild.setAttribute('transform', up);
      rec.overEl.setAttribute('transform', up);
      rec.el.setAttribute('opacity', rnd(rec.cur.opacity ?? 1));
      rec.overEl.setAttribute('opacity', rnd(rec.cur.opacity ?? 1));
    } else {
      rec.el.removeAttribute('opacity');
      rec.overEl.removeAttribute('opacity');
      rec.overEl.removeAttribute('transform');
    }
    rec.poly = lift ? rendered.poly.map(([x, y]) => [x, y - lift]) : rendered.poly;
    rec.bounds = rendered.bounds;
  }

  sortDepth() {
    const sorted = [...this.ents.values()]
      .filter((e) => !FLOOR_TYPES.has(e.cur.type))
      .sort((a, b) => depthKey(a.cur) - depthKey(b.cur));
    const domKids = [...this.L.ents.children];
    if (sorted.some((item, i) => domKids[i] !== item.el)) {
      for (const item of sorted) this.L.ents.appendChild(item.el);
    }
  }

  spotlight(id) {
    const ent = this.ents.get(id);
    if (!ent || ['panel', 'queue', 'zone', 'ring'].includes(ent.cur.type)) return;
    const [x0, x1, y0, y1] = gridBoundsOf(ent.cur);
    const pad = 0.6;
    const path = svgEl('path', {
      class: 'spot',
      d: roundPoly(
        [
          isoProject(x0 - pad, y0 - pad),
          isoProject(x0 - pad, y1 + pad),
          isoProject(x1 + pad, y1 + pad),
          isoProject(x1 + pad, y0 - pad),
        ],
        7,
      ),
    });
    this.L.floor.appendChild(path);
    setTimeout(() => {
      if (!this.destroyed) path.remove();
    }, 1600);
  }

  addLink(id, spec) {
    const el = svgEl('path', { class: 'link' });
    this.L.links.appendChild(el);
    const label = svgEl('g', { class: 'link-label' });
    this.L.over.appendChild(label);
    const rec = { id, spec, el, label, draw: 1, opacity: 1, tween: null, len: 0, labelKey: null, labelBorn: 0 };
    this.links.set(id, rec);
    this.styleLink(rec);
    return rec;
  }

  styleLink(link) {
    link.el.setAttribute('class', `link link--${link.spec.style || 'solid'}`);
  }

  updateLinks(instantLabel = false) {
    const anchorFn = (id) => (this.ents.has(id) ? anchorOf(this.ents.get(id).cur) : [0, 0]);
    for (const link of this.links.values()) {
      const s = link.spec;
      if (!this.ents.has(s.from) || (s.to && !this.ents.has(s.to))) continue;
      let pts = (s.pts || []).map((p) => isoProject(...resolveEndpoint(p, anchorFn), 0));
      if (!pts.length) continue;
      pts = clipPolyStart(pts, this.ents.get(s.from).poly, s.heads === 'both' ? LINK_CLIP_END : LINK_CLIP_START);
      if (s.to) pts = clipPolyEnd(pts, this.ents.get(s.to).poly, s.heads === 'none' ? LINK_CLIP_START : LINK_CLIP_END);
      link.pts = pts;
      const path = filletPath(pts, 9);
      if (path !== link.path) {
        link.path = path;
        link.el.setAttribute('d', path);
        link.len = link.el.getTotalLength();
      }

      const style = s.style || 'solid';
      const marker = style === 'off' ? 'url(#arrow-muted)' : 'url(#arrow)';
      const showHeads = link.draw > 0.97 && style !== 'beat' && style !== 'cut';
      const end = showHeads && s.heads !== 'none' ? marker : '';
      const start = showHeads && s.heads === 'both' ? marker : '';
      if (link.el.getAttribute('marker-end') !== end) link.el.setAttribute('marker-end', end);
      if (link.el.getAttribute('marker-start') !== start) link.el.setAttribute('marker-start', start);

      if (link.draw < 1 && style === 'solid') {
        link.el.style.strokeDasharray = `${rnd(link.len)} ${rnd(link.len)}`;
        link.el.style.strokeDashoffset = String(rnd(link.len * (1 - link.draw)));
        link.el.style.opacity = '1';
      } else {
        link.el.style.strokeDasharray = '';
        link.el.style.strokeDashoffset = '';
        link.el.style.opacity = String(rnd(link.opacity * (style === 'solid' ? 1 : clamp01(link.draw * 1.4))));
      }

      if (s.label) {
        const text = this.labelText(link);
        const key = `${text}|${s.labelTone || ''}`;
        if (link.labelKey !== key) {
          if (link.labelKey) link.labelBorn = performance.now();
          link.label.innerHTML = recolorSvgForTheme(
            renderPill(0, 0, text, { tone: s.labelTone || 'paper', size: LABEL_FONT }),
          );
          link.labelKey = key;
        }
        const fade = link.labelBorn ? clamp01((performance.now() - link.labelBorn) / 320) : 1;
        link.label.style.opacity = String(rnd(clamp01((link.draw - 0.6) / 0.4) * link.opacity * fade));
      } else if (link.labelKey) {
        link.label.innerHTML = '';
        link.labelKey = null;
      }
    }

    const picks = this.plans.get(this.scene)?.picks || {};
    for (const link of this.links.values()) {
      const s = link.spec;
      if (!s.label || !link.pts) continue;
      const { w, h } = measureLinkLabel(this.labelText(link));
      const placed = pickLinkLabelPlacement(link.pts, s.labelAt ?? 0.5, w, h, () => 0, picks[link.id]?.side ?? 0);
      link.lpos =
        link.lpos && this.anim && !instantLabel
          ? [lerp(link.lpos[0], placed.cx, 0.16), lerp(link.lpos[1], placed.cy, 0.16)]
          : [placed.cx, placed.cy];
      link.label.setAttribute('transform', `translate(${rnd(link.lpos[0])} ${rnd(link.lpos[1])})`);
    }
  }

  labelText(link) {
    const pick = this.plans.get(this.scene)?.picks?.[link.id];
    return pick && pick.label === link.spec.label ? pick.text : link.spec.label;
  }

  clearPackets(immediate = false) {
    for (const p of this.packets) {
      if (immediate) p.el.remove();
      else {
        p.el.classList.add('pkt--leave');
        setTimeout(() => {
          if (!this.destroyed) p.el.remove();
        }, 260);
      }
    }
    this.packets = [];
  }

  pickRoute(flow) {
    const kind = flow.pattern ? flow.pattern[flow.n % flow.pattern.length] : flow.kind || 'req';
    if (flow.routes) {
      let idx;
      if (flow.pick === 'weights') {
        const ws = flow.routes.map((r) => r.weight ?? 1);
        let r = Math.random() * ws.reduce((a, b) => a + b, 0);
        idx = ws.findIndex((w) => (r -= w) <= 0);
        if (idx < 0) idx = ws.length - 1;
      } else {
        idx = flow.rr % flow.routes.length;
        flow.rr += 1;
      }
      flow.n += 1;
      return { route: flow.routes[idx].path, kind: flow.routes[idx].kind || kind };
    }
    const route = (flow.route || []).map((step) => {
      if (typeof step === 'string') return step;
      if (flow.pick === 'weights' && Array.isArray(flow.weights)) {
        let r = Math.random() * flow.weights.reduce((a, b) => a + b, 0);
        for (let i = 0; i < step.length; i++) {
          r -= flow.weights[i];
          if (r <= 0) return step[i];
        }
        return step[step.length - 1];
      }
      const pick = step[flow.rr % step.length];
      flow.rr += 1;
      return pick;
    });
    flow.n += 1;
    return { route, kind };
  }

  spawn(flow) {
    if (flow.fanout && flow.routes) {
      flow.n += 1;
      for (const r of flow.routes) this.launch(r.path, r.kind || flow.kind || 'req', flow);
      return;
    }
    const { route, kind } = this.pickRoute(flow);
    this.launch(route, kind, flow);
  }

  launch(route, kind, flow) {
    if (!route?.length || !route.every((id) => this.links.has(id))) return;
    const rev = Boolean(flow.reverse || flow.back);
    const el = svgEl('g', { class: rev ? `pkt pkt--${kind} pkt--back` : `pkt pkt--${kind}` });
    el.innerHTML =
      kind === 'ping' || kind === 'kill'
        ? '<circle r="3.6"/>'
        : kind === 'heavy'
          ? '<rect x="-6" y="-6" width="12" height="12" rx="3.5"/>'
          : kind === 'write'
            ? '<rect x="-4.2" y="-4.2" width="8.4" height="8.4" rx="2"/>'
            : kind === 'msg' || kind === 'poison'
              ? '<rect x="-4.8" y="-4.8" width="9.6" height="9.6" rx="2.4"/>'
              : '<circle r="4.3"/>';
    this.L.packets.appendChild(el);
    this.packets.push({
      route,
      seg: rev ? route.length - 1 : 0,
      d: 0,
      kind,
      el,
      back: rev,
      bounce: rev ? false : Boolean(flow.bounce),
      dwell: 0,
      speed: flow.speed || 1,
      hold: flow.hold || 0,
      failAtEnd: Boolean(flow.fail),
    });
  }

  burst(x, y, kind) {
    const el = svgEl('g', { class: `fx fx--${kind}`, transform: `translate(${rnd(x)} ${rnd(y)})` });
    el.innerHTML =
      kind === 'fail'
        ? '<circle r="5" class="fx-ring"/><path d="M-3.6,-3.6 L3.6,3.6 M3.6,-3.6 L-3.6,3.6" class="fx-x"/>'
        : '<circle r="4.3" class="fx-ring"/>';
    this.L.packets.appendChild(el);
    setTimeout(() => {
      if (!this.destroyed) el.remove();
    }, 700);
  }

  stepPackets(dt) {
    for (const flow of this.flows) {
      if (flow.maxCount != null && flow.spawned >= flow.maxCount) continue;
      if (flow.delay > 0) {
        flow.delay = Math.max(0, flow.delay - dt);
        if (flow.delay > 0) continue;
      }
      flow.acc += dt * (flow.rate ?? 1);
      while (flow.acc >= 1) {
        flow.acc -= 1;
        this.spawn(flow);
        flow.spawned = (flow.spawned || 0) + 1;
        if (flow.maxCount != null && flow.spawned >= flow.maxCount) break;
      }
    }

    const active = [];
    for (const pkt of this.packets) {
      if (pkt.dwell > 0) {
        pkt.dwell -= dt;
        if (pkt.dwell > 0) {
          active.push(pkt);
          continue;
        }
        pkt.el.style.opacity = '1';
        if (pkt.back) {
          pkt.el.classList.remove('pkt--held');
          pkt.el.classList.add('pkt--back');
        }
      }

      const link = this.links.get(pkt.route[pkt.seg]);
      if (!link) {
        pkt.el.remove();
        continue;
      }

      const speed = BASE_PKT_SPEED * pkt.speed * (KIND_SPEED_MULT[pkt.kind] || 1);
      pkt.d += speed * dt;
      const len = link.len || link.el.getTotalLength();
      const style = link.spec.style || 'solid';
      const heads = style === 'beat' || style === 'cut' ? 'none' : link.spec.heads;
      let startOff = heads === 'both' ? ARROW_OFFSET : 0;
      let endOff = len - (heads === 'none' ? 0 : ARROW_OFFSET);
      if (endOff - startOff < 10) {
        startOff = 0;
        endOff = len;
      }
      const span = endOff - startOff;

      if (pkt.d >= span) {
        const endPt = link.el.getPointAtLength(pkt.back ? startOff : endOff);
        const isTerminalSeg = pkt.back ? pkt.seg === 0 : pkt.seg === pkt.route.length - 1;
        if (
          (!pkt.back && Math.random() < (link.spec.fail || 0)) ||
          (pkt.failAtEnd && isTerminalSeg)
        ) {
          this.burst(endPt.x, endPt.y, 'fail');
          pkt.el.remove();
          continue;
        }
        if (!pkt.back && pkt.seg < pkt.route.length - 1) {
          pkt.seg += 1;
          pkt.d = 0;
          pkt.dwell = 0.16;
          pkt.el.style.opacity = '0';
          active.push(pkt);
          continue;
        }
        if (pkt.bounce && !pkt.back) {
          pkt.back = true;
          pkt.d = 0;
          if (pkt.hold) {
            pkt.dwell = pkt.hold;
            pkt.el.classList.add('pkt--held');
          } else {
            pkt.el.classList.add('pkt--back');
          }
          active.push(pkt);
          continue;
        }
        if (pkt.back && pkt.seg > 0) {
          pkt.seg -= 1;
          pkt.d = 0;
          pkt.dwell = 0.16;
          pkt.el.style.opacity = '0';
          active.push(pkt);
          continue;
        }
        this.burst(endPt.x, endPt.y, pkt.kind === 'kill' || pkt.kind === 'poison' ? 'fail' : 'ok');
        pkt.el.remove();
        continue;
      }

      const pt = link.el.getPointAtLength(pkt.back ? endOff - pkt.d : startOff + pkt.d);
      pkt.el.setAttribute('transform', `translate(${rnd(pt.x)} ${rnd(pt.y)})`);
      active.push(pkt);
    }
    this.packets = active;
  }

  tick(now) {
    const dt = Math.min(0.05, ((now - this.last) / 1000) * (this.speed || 1));
    this.last = now;

    if (this.anim) {
      const camAnim = this.anim.cam;
      const camT = EASING.inOut(clamp01((now - this.anim.start - camAnim.delay) / camAnim.dur));
      this.setCam({
        x: lerp(camAnim.from.x, camAnim.to.x, camT),
        y: lerp(camAnim.from.y, camAnim.to.y, camT),
        w: lerp(camAnim.from.w, camAnim.to.w, camT),
        h: lerp(camAnim.from.h, camAnim.to.h, camT),
      });

      let moved = false;
      for (const [id, ent] of [...this.ents]) {
        const tw = ent.tween;
        if (!tw) continue;
        const rawT = (now - tw.start - tw.delay) / tw.dur;
        if (rawT < 0 && !tw.started) continue;
        tw.started = true;
        const t = clamp01(rawT);
        const eased = tw.ease(t);
        const cur = tw.remove || t >= 0.5 || !tw.started ? { ...tw.to } : { ...tw.from };
        if (!tw.remove && t < 0.5) cur.cpu = tw.from.cpu;

        for (const k in tw.to) {
          const a = tw.from[k];
          const b = tw.to[k];
          if (typeof a !== 'number' || typeof b !== 'number') continue;
          if (k === 'cpu' && (a < 0 || b < 0)) continue;
          const kEase =
            k === 'lift' && tw.liftEase
              ? tw.liftEase(t)
              : (k === 'count' || k === 'n') && tw.countEase
                ? tw.countEase(t)
                : eased;
          cur[k] = lerp(a, b, kEase);
        }

        const fadeOut = 1 - clamp01(t / 0.42);
        const fadeIn = clamp01((t - 0.55) / 0.4);
        if (tw.tagSwap) cur.tagFade = t < 0.5 ? fadeOut : fadeIn;
        if (tw.labelSwap) cur.labelFade = t < 0.5 ? fadeOut : fadeIn;
        if (tw.card) {
          const c = tw.card;
          let cw = c.w1;
          let ch = c.h1;
          if (c.swap) {
            const mt = EASING.inOut(clamp01((t - 0.24) / 0.48));
            cw = lerp(c.w0, c.w1, mt);
            ch = lerp(c.h0, c.h1, mt);
            cur.boxW = cw;
            cur.boxH = ch;
            cur.fade = t < 0.5 ? 1 - clamp01(t / 0.24) : clamp01((t - 0.72) / 0.28);
          }
          if (c.keep) Object.assign(cur, this.dockAt(c.keep, cw, ch));
        }

        ent.cur = cur;
        this.renderEntity(ent);
        moved = true;
        if (t >= 1) {
          if (tw.remove) this.removeEntity(id);
          else {
            ent.cur = tw.to;
            ent.tween = null;
            this.renderEntity(ent);
          }
        }
      }

      for (const [id, link] of [...this.links]) {
        const tw = link.tween;
        if (!tw) continue;
        const t = clamp01((now - tw.start - tw.delay) / tw.dur);
        link[tw.key] = lerp(tw.from, tw.to, EASING.inOut(t));
        if (t >= 1) {
          if (tw.remove) {
            link.el.remove();
            link.label.remove();
            this.links.delete(id);
          } else {
            link.tween = null;
          }
        }
      }

      if (moved) this.sortDepth();
      this.updateLinks();
      if (now >= this.anim.end) {
        const done = this.anim;
        this.anim = null;
        this.updateLinks(true);
        this.settle(done);
      }
    }

    if (this.blend && !this.anim) this.setCam(this.cam);
    if (!this.paused) this.stepPackets(dt);
  }
}

// ============================================================================
// LEGACY SPEC ADAPTER (keeps foundation / older specs working in 2.5D style!)
// ============================================================================
const SHAPE_TO_ENTITY = {
  laptop: () => ({ type: 'device', form: 'laptop', w: 5.5, d: 5.5 }),
  phone: () => ({ type: 'device', form: 'phone', w: 4.5, d: 4.5 }),
  house: (n) => ({ type: 'house', s: 4.8, h: 34, color: n.tone || 'amber' }),
  postOffice: (n) => ({ type: 'block', s: 5, h: 48, glyph: 'building', color: n.tone || 'blue' }),
  mailbox: (n) => ({ type: 'block', s: 3.4, h: 36, glyph: 'inbox', color: n.tone || 'amber' }),
  envelope: (n) => ({ type: 'block', s: 3.8, h: 28, glyph: 'mail', color: n.tone || 'amber' }),
  truck: (n) => ({ type: 'block', s: 4.4, h: 34, glyph: 'truck', color: n.tone || 'amber' }),
  router: (n) => ({ type: 'block', s: 4.2, h: 38, glyph: 'router', color: n.tone || 'amber' }),
  routerNetwork: (n) => ({ type: 'block', s: 4.8, h: 40, glyph: 'waypoints', color: n.tone || 'blue' }),
  switch: (n) => ({ type: 'block', s: 4.2, h: 32, glyph: 'network', color: n.tone || 'blue' }),
  hub: (n) => ({ type: 'block', s: 3.8, h: 30, glyph: 'radio', color: n.tone || 'stone' }),
  modem: (n) => ({ type: 'block', s: 3.8, h: 30, glyph: 'signal', color: n.tone || 'amber' }),
  firewall: (n) => ({ type: 'block', s: 4.2, h: 52, glyph: 'shield', color: n.tone || 'coral' }),
  server: (n) => ({ type: 'block', s: 4.2, h: 46, glyph: 'server', color: n.tone || 'blue' }),
  television: (n) => ({ type: 'block', s: 4.0, h: 36, glyph: 'tv', color: n.tone || 'stone' }),
  database: (n) => ({ type: 'db', r: 1.8, h: 38, glyph: 'database', color: n.tone || 'purple' }),
  cloud: (n) => ({ type: 'block', s: 5.0, h: 44, glyph: 'globe', color: n.tone || 'violet' }),
  submarineCable: (n) => ({ type: 'block', s: 5.2, h: 26, glyph: 'waves', color: n.tone || 'blue' }),
  tableCard: (n) => ({
    type: 'panel',
    title: n.label || 'Details',
    icon: n.icon || 'sparkles',
    rows: n.rows || [],
    lines: n.lines || [],
  }),
  layerStack: (n) => ({
    type: 'layerStack',
    s: 6.4,
    layers: n.layers || undefined,
    activeLayer: n.activeLayer ?? -1,
  }),
  encapsulation: (n) => ({
    type: 'encapsulation',
    s: 7.4,
    shells: n.shells || undefined,
  }),
  stageNode: (n) => ({
    type: 'block',
    s: 4.6,
    h: 44,
    glyph: n.glyph || 'globe',
    color: n.tone || 'blue',
  }),
};

export function adaptLegacySpecToScene(spec, phaseIdx = 0) {
  if (spec?.scene) return spec.scene;
  if (spec?.entities) {
    return {
      entities: spec.entities,
      links: spec.links || {},
      flows: spec.flows || [],
      portrait: spec.portrait || null,
    };
  }

  const entities = {};
  const nodeLookup = new Map();
  const nodes = spec?.nodes || [];

  // Map old [-110..+110] grid units comfortably onto crisp ~[-14..+14] isometric units
  const toIsoGrid = (v = 0) => Math.round((v / 5.2) * 10) / 10;

  for (const n of nodes) {
    nodeLookup.set(n.id, n);
    if (n.kind === 'crowd') {
      const gx = toIsoGrid(n.x || 0);
      const gy = toIsoGrid(n.y || 0);
      entities[n.id] = {
        type: 'crowd',
        x0: gx - 4,
        x1: gx + 4,
        y0: gy - 3.5,
        y1: gy + 3.5,
        count: n.count ?? 6,
        label: n.label || '',
      };
      continue;
    }
    const mapper = SHAPE_TO_ENTITY[n.kind] || SHAPE_TO_ENTITY.server;
    const base = mapper(n);
    const gx = toIsoGrid(n.x || 0);
    const gy = toIsoGrid(n.y || 0);
    const tags = [];
    if (n.topBadge) tags.push({ text: n.topBadge, tone: n.topTone || 'paper' });
    if (n.sublabel) tags.push({ text: n.sublabel, tone: 'gray' });
    if (n.kind === 'tableCard') {
      entities[CARD_ENTITY_ID] = {
        ...base,
        x: gx,
        y: gy,
        label: n.label || 'Details',
      };
    } else {
      entities[n.id] = {
        ...base,
        x: gx,
        y: gy,
        ...(base.type === 'device' || base.type === 'db' || base.type === 'house'
          ? { label: n.label || '' }
          : { label: n.label ? n.label.split('\n') : [], sub: n.sublabel || '' }),
        ...(tags.length && base.type !== 'device' ? { tags } : {}),
        ...(n.tags ? { tags: n.tags } : {}),
        ...(n.heat ? { heat: n.heat } : {}),
        ...(n.cpu >= 0 ? { cpu: n.cpu } : {}),
        ...(n.dead ? { dead: n.dead } : {}),
      };
    }
  }

  for (const z of spec?.zones || []) {
    entities[`zone_${z.id}`] = {
      type: 'zone',
      x0: toIsoGrid((z.x || 0) - (z.w || 40) / 2),
      x1: toIsoGrid((z.x || 0) + (z.w || 40) / 2),
      y0: toIsoGrid((z.y || 0) - (z.h || 40) / 2),
      y1: toIsoGrid((z.y || 0) + (z.h || 40) / 2),
      label: z.label || '',
    };
  }

  if (spec?.panel && !entities[CARD_ENTITY_ID]) {
    entities[CARD_ENTITY_ID] = { type: 'panel', ...spec.panel };
  }

  const links = {};
  const edgeIds = [];
  for (const edge of spec?.edges || []) {
    if (!entities[edge.from] || !entities[edge.to]) continue;
    const mid = (edge.via || []).map(([vx, vy]) => [toIsoGrid(vx), toIsoGrid(vy)]);
    const lid = edge.id || `${edge.from}_${edge.to}`;
    edgeIds.push(lid);
    links[lid] = {
      from: edge.from,
      to: edge.to,
      pts: [edge.from, ...mid, edge.to],
      heads: edge.bidirectional || edge.heads === 'both' ? 'both' : edge.heads || 'end',
      style: edge.dashed ? 'dashed' : edge.style || 'solid',
      label: edge.label || '',
      labelAt: edge.labelAt ?? 0.5,
      fail: edge.fail || 0,
    };
  }

  const flows = [...(spec?.flows || [])];
  if (!flows.length && edgeIds.length) {
    const packets = spec?.packets || [];
    if (packets.length) {
      const grouped = packets.filter((p) => (p.phase == null || p.phase === phaseIdx) && links[p.edge || `${p.from}_${p.to}`]);
      const targets = grouped.length ? grouped : packets;
      const routePaths = targets
        .map((p) => p.edge || `${p.from}_${p.to}`)
        .filter((id) => Boolean(links[id]));
      if (routePaths.length) {
        flows.push({
          routes: routePaths.map((p) => ({ path: [p] })),
          rate: 0.95,
          bounce: true,
        });
      }
    } else if (edgeIds.length) {
      flows.push({ route: edgeIds, rate: 0.75, bounce: true });
    }
  }

  return { entities, links, flows, portrait: spec?.portrait || null };
}

export function validateDiagramSpec(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new Error('Diagram spec must be a non-null object.');
  }
}

export function collectFitPoints() {
  return [];
}

export function buildGeometry() {
  return {};
}

// ============================================================================
// UNIFIED MOUNT API (Supports Single Scenes + Multi-Beat Timed Sequences)
// ============================================================================
export function mountDiagram(targetEl, spec, opts = {}) {
  validateDiagramSpec(spec);

  // Resolve host container cleanly whether caller passed `<svg>` or container `<div>`
  let host;
  let placeholderSvg = null;
  if (targetEl instanceof SVGElement) {
    placeholderSvg = targetEl;
    placeholderSvg.style.display = 'none';
    host = targetEl.parentElement;
  } else {
    host = targetEl;
  }

  // Clear previous mounted stage children cleanly while preserving any sibling overlays/HUD
  host.querySelectorAll(':scope > svg.stage-svg').forEach((n) => n.remove());

  const stage = new Stage(host);
  stage.scaleMult = opts.scaleMult ?? 1;
  stage.offsetY = opts.offsetY ?? 0;
  stage.onView = opts.onView || null;
  stage.onSwipe = opts.onSwipe || null;

  // Build list of step/phase scenes
  const phases = Array.isArray(spec.phases) && spec.phases.length ? spec.phases : [{ durationMs: 3200, label: 'Scene' }];
  const scenes = phases.map((phase, i) => {
    if (phase.scene) return phase.scene;
    if (spec.sceneForPhase) return spec.sceneForPhase(i, spec);
    if (spec.scene) return spec.scene;
    return adaptLegacySpecToScene(spec, i);
  });

  const pauseFlow = opts.pauseFlowWhenPaused !== false;
  stage.speed = opts.speed ?? 1;
  stage.paused = pauseFlow && opts.autoplay === false;
  stage.frame(scenes);
  let activePhase = Math.min(Math.max(0, opts.initialPhase ?? 0), scenes.length - 1);
  stage.goTo(scenes[activePhase], { instant: opts.instant ?? false });

  // Multi-beat timeline synced with caption/voiceover system
  const timeline = createTimeline(phases, {
    autoplay: opts.autoplay !== false,
    speed: opts.speed ?? 1,
    endHoldMs: spec.endHoldMs ?? 700,
    onPhaseChange(sample) {
      const idx = sample.phaseIndex ?? 0;
      if (idx !== activePhase && scenes[idx]) {
        activePhase = idx;
        stage.clearPackets?.();
        stage.goTo(scenes[idx], { instant: false });
      }
      opts.onPhaseChange?.(sample);
    },
    onFrame(sample) {
      opts.onProgress?.(sample);
    },
    onStateChange({ playing, completed }) {
      stage.paused = !playing && pauseFlow;
      opts.onStateChange?.({ playing, completed });
    },
    onComplete() {
      if (pauseFlow && !opts.keepFlowsOnComplete) stage.paused = true;
      opts.onComplete?.();
    },
  });

  if (opts.autoplay === false) timeline.pause();

  let deactivated = false;
  return {
    stage,
    timeline,
    play: () => {
      if (!deactivated) timeline.play();
    },
    pause: () => timeline.pause(),
    toggle: () => {
      if (timeline.isPlaying()) timeline.pause();
      else if (!deactivated) timeline.play();
    },
    restart: () => {
      activePhase = 0;
      stage.clearPackets?.();
      stage.goTo(scenes[0], { instant: false });
      timeline.restart();
    },
    seekPhase: (idx, instant = false) => {
      const clamped = Math.max(0, Math.min(scenes.length - 1, idx));
      activePhase = clamped;
      stage.clearPackets?.();
      stage.goTo(scenes[clamped], { instant });
      timeline.seekPhase(clamped);
    },
    setSpeed: (s) => {
      stage.speed = s;
      timeline.setSpeed(s);
    },
    isPlaying: () => timeline.isPlaying(),
    isCompleted: () => timeline.isCompleted(),
    totalDurationMs: () => timeline.totalDurationMs(),
    goToScene(nextSpecOrScene, instant = false) {
      const sc = nextSpecOrScene?.scene || adaptLegacySpecToScene(nextSpecOrScene, 0);
      stage.frame([sc]);
      stage.goTo(sc, { instant });
    },
    setLayout({ scaleMult, offsetY } = {}) {
      if (typeof scaleMult === 'number') stage.scaleMult = scaleMult;
      if (typeof offsetY === 'number') stage.offsetY = offsetY;
      stage.refit();
    },
    retheme: () => stage.retheme(),
    fit: () => stage.fit(),
    zoomIn: () => stage.zoomAt(0.5, 0.5, 1.35),
    zoomOut: () => stage.zoomAt(0.5, 0.5, 1 / 1.35),
    isZoomed: () => Boolean(stage.view),
    deactivate() {
      deactivated = true;
      timeline.pause();
    },
    destroy() {
      timeline.destroy();
      stage.destroy();
      if (placeholderSvg) placeholderSvg.style.display = '';
    },
  };
}
