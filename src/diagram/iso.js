/*============================================================================
  ISO - Hairline-faithful 2:1 isometric projection and 1px rounded-hull math.
  Uses a spacious 960x540 viewBox with safe margins for labels and bottom
  phase captions, plus curved/filleted 3D pipe arc-length sampling.
============================================================================*/

const NS = 'http://www.w3.org/2000/svg';

export const VIEW_W = 960;
export const VIEW_H = 540;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothStep = (current, target, speed, dt) =>
  current + (target - current) * (1 - Math.exp(-speed * clamp(dt, 0, 0.06)));
export const rad = (deg) => (deg * Math.PI) / 180;
export const r2 = (n) => Math.round(n * 100) / 100;

export const poly = (pts) =>
  pts.length < 3
    ? ''
    : 'M' + pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L') + 'Z';

export const open = (pts) =>
  pts.length < 2
    ? ''
    : 'M' + pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L');

export const seg = (a, b) => `M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`;

/** Create a 2:1 isometric camera (45 deg azimuth, k = 0.5 elevation sine). */
export function Cam(azDeg = 45, k = 0.5, S = 2.2) {
  return { az: rad(azDeg), k, S, ox: 0, oy: 0 };
}

/** Return a world-to-viewBox projector P(x, y, z) -> [sx, sy]. */
export function proj(C) {
  const c = Math.cos(C.az);
  const s = Math.sin(C.az);
  const zf = Math.sqrt(1 - C.k * C.k);
  return (x, y, z = 0) => {
    const X = x * c - y * s;
    const Y = x * s + y * c;
    return [C.ox + C.S * X, C.oy + C.S * (Y * C.k - z * zf)];
  };
}

/**
 * Fixed isometric frame. Every scene uses the same scale and origin so shapes
 * of the same class sit at identical screen distances across the whole lesson.
 */
export function frame(
  C,
  {
    width = VIEW_W,
    height = VIEW_H,
    scale = 2.3,
    x = width / 2,
    y = height * 0.46,
  } = {},
) {
  C.S = scale;
  C.ox = x;
  C.oy = y;
  return C;
}

/**
 * Fit 3D bounding points inside 960x540 with dedicated safe zones for labels
 * and the bottom phase caption bar. Kept for diagrams that opt into content
 * fitting; the internet lesson uses `frame()` for deterministic spacing.
 */
export function fit(
  C,
  points,
  {
    width = VIEW_W,
    height = VIEW_H,
    sidePad = 92,
    topPad = 56,
    bottomPad = 108,
    minScale = 1.2,
    maxScale = 2.35,
  } = {},
) {
  if (!points.length) {
    C.ox = width / 2;
    C.oy = height / 2;
    return C;
  }

  const probe = { ...C, S: 1, ox: 0, oy: 0 };
  const P1 = proj(probe);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const pt of points) {
    const [sx, sy] = P1(pt[0], pt[1], pt[2] ?? 0);
    if (sx < minX) minX = sx;
    if (sx > maxX) maxX = sx;
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const availW = Math.max(120, width - sidePad * 2);
  const availH = Math.max(100, height - topPad - bottomPad);
  const targetScale = clamp(Math.min(availW / spanX, availH / spanY), minScale, maxScale);

  C.S = targetScale;
  const cx = width / 2;
  const cy = topPad + availH / 2;
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  C.ox = cx - midX * C.S;
  C.oy = cy - midY * C.S;
  return C;
}

/** Rounded rectangle ring of samples { u, v, nu, nv }. */
export function rrect(u0, v0, u1, v1, r, n = 6) {
  const radClamped = Math.max(0, Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2));
  const out = [];
  const corners = [
    [u1 - radClamped, v1 - radClamped, 0],
    [u0 + radClamped, v1 - radClamped, 90],
    [u0 + radClamped, v0 + radClamped, 180],
    [u1 - radClamped, v0 + radClamped, 270],
  ];
  for (const [cu, cv, a0] of corners) {
    for (let k = 0; k <= n; k++) {
      const a = rad(a0 + (90 * k) / n);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      out.push({ u: cu + radClamped * ca, v: cv + radClamped * sa, nu: ca, nv: sa });
    }
  }
  return out;
}

/** Circular ring of samples { u, v, nu, nv } centered at (cx, cy). */
export function circ(R, n = 56, cx = 0, cy = 0) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    out.push({ u: cx + R * ca, v: cy + R * sa, nu: ca, nv: sa });
  }
  return out;
}

/** Pair of outer footprint ring and inset top-crease ring. */
export function rings(x0, y0, x1, y1, r, inset = 1.4, n = 6) {
  const maxInset = Math.min((x1 - x0) * 0.35, (y1 - y0) * 0.35, inset);
  return [
    rrect(x0, y0, x1, y1, r, n),
    rrect(x0 + maxInset, y0 + maxInset, x1 - maxInset, y1 - maxInset, Math.max(0.4, r - maxInset), n),
  ];
}

/** Pair of concentric circular outer ring and inset crease ring. */
export function circRings(R, inset = 1.4, n = 56, cx = 0, cy = 0) {
  const maxInset = Math.min(R * 0.35, inset);
  return [circ(R, n, cx, cy), circ(Math.max(0.6, R - maxInset), n, cx, cy)];
}

/** Rotate a ring pair around (ox, oy) along unit direction (ux, uy). */
export function orientRings([outer, inner], ox, oy, ux, uy) {
  const nx = -uy;
  const ny = ux;
  const xf = (ring) =>
    ring.map((q) => ({
      u: ox + q.u * ux + q.v * nx,
      v: oy + q.u * uy + q.v * ny,
      nu: q.nu * ux + q.nv * nx,
      nv: q.nu * uy + q.nv * ny,
    }));
  return [xf(outer), xf(inner)];
}

/** Monotone-chain 2D convex hull. */
export function hull(input) {
  if (input.length < 3) return input.slice();
  const pts = input.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  const up = [];
  for (const p of pts) {
    while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
    lo.push(p);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
    up.push(p);
  }
  lo.pop();
  up.pop();
  return lo.concat(up);
}

export const ringAt = (P, ring, z) => ring.map((q) => P(q.u, q.v, z));

export function facing(C) {
  const s = Math.sin(C.az);
  const c = Math.cos(C.az);
  return (q) => q.nu * s + q.nv * c >= -1e-6;
}

/** Extract the single continuous front-facing cyclic run of ring samples. */
export function run(ring, keep) {
  const n = ring.length;
  let start = -1;
  for (let i = 0; i < n; i++) {
    if (keep(ring[i]) && !keep(ring[(i + n - 1) % n])) {
      start = i;
      break;
    }
  }
  if (start < 0) return keep(ring[0]) ? ring.slice() : [];
  const out = [];
  for (let k = 0; k < n && keep(ring[(start + k) % n]); k++) {
    out.push(ring[(start + k) % n]);
  }
  return out;
}

/** Hairline-faithful rounded prism: 1px outer hull, stroke-free top cap, 1px inner crease. */
export function prism(P, front, ring, inner, z0, z1) {
  const topPts = ringAt(P, ring, z1);
  const botPts = ringAt(P, ring, z0);
  return {
    sil: poly(hull(topPts.concat(botPts))),
    topCap: poly(topPts),
    crease: inner ? open(ringAt(P, run(inner, front), z1)) : '',
  };
}

/** Round corners of an open 2D polyline using quadratic Bezier arcs. */
export function filletOpen(pts, radius = 12, steps = 6) {
  if (pts.length <= 2) return pts.slice();
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const p = pts[i];
    const b = pts[i + 1];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]);
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (la < 1e-4 || lb < 1e-4) {
      out.push(p);
      continue;
    }
    const t = Math.min(radius, la * 0.42, lb * 0.42);
    const p1 = [p[0] + ((a[0] - p[0]) / la) * t, p[1] + ((a[1] - p[1]) / la) * t];
    const p2 = [p[0] + ((b[0] - p[0]) / lb) * t, p[1] + ((b[1] - p[1]) / lb) * t];
    for (let k = 0; k <= steps; k++) {
      const s = k / steps;
      const w = 1 - s;
      out.push([
        w * w * p1[0] + 2 * w * s * p[0] + s * s * p2[0],
        w * w * p1[1] + 2 * w * s * p[1] + s * s * p2[1],
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Extract an arc-length parameterised pipe from a screen-space polyline. */
export function pathPipe(points) {
  const cumLen = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    cumLen.push(total);
  }

  function ptAtDist(dist) {
    if (!points.length) return [0, 0];
    if (points.length === 1 || total <= 1e-6) return [points[0][0], points[0][1]];
    for (let i = 1; i < cumLen.length; i++) {
      if (dist <= cumLen[i] || i === cumLen.length - 1) {
        const segLen = Math.max(1e-6, cumLen[i] - cumLen[i - 1]);
        const local = clamp((dist - cumLen[i - 1]) / segLen, 0, 1);
        const a = points[i - 1];
        const b = points[i];
        return [lerp(a[0], b[0], local), lerp(a[1], b[1], local)];
      }
    }
    const last = points[points.length - 1];
    return [last[0], last[1]];
  }

  function sample(t) {
    const u = clamp(t, 0, 1);
    if (!points.length) return { x: 0, y: 0, dx: 1, dy: 0 };
    if (points.length === 1 || total <= 1e-6) return { x: points[0][0], y: points[0][1], dx: 1, dy: 0 };
    const dist = u * total;
    for (let i = 1; i < cumLen.length; i++) {
      if (dist <= cumLen[i] || i === cumLen.length - 1) {
        const segLen = Math.max(1e-6, cumLen[i] - cumLen[i - 1]);
        const local = clamp((dist - cumLen[i - 1]) / segLen, 0, 1);
        const a = points[i - 1];
        const b = points[i];
        return {
          x: lerp(a[0], b[0], local),
          y: lerp(a[1], b[1], local),
          dx: (b[0] - a[0]) / segLen,
          dy: (b[1] - a[1]) / segLen,
        };
      }
    }
    const last = points[points.length - 1];
    return { x: last[0], y: last[1], dx: 1, dy: 0 };
  }

  /**
   * Slice a sub-polyline between normalized fractions u0 and u1.
   * Supports u0 > u1 for reverse-direction drawing so SVG marker-end
   * always orients along the true flow direction.
   */
  function slice(u0, u1) {
    if (points.length < 2 || total <= 1e-6) return '';
    const a = clamp(u0, 0, 1);
    const b = clamp(u1, 0, 1);
    if (Math.abs(b - a) <= 1e-4) return '';

    const forward = b > a;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const d0 = lo * total;
    const d1 = hi * total;

    const out = [ptAtDist(d0)];
    for (let i = 1; i < cumLen.length - 1; i++) {
      if (cumLen[i] > d0 + 0.25 && cumLen[i] < d1 - 0.25) {
        out.push(points[i]);
      }
    }
    const endPt = ptAtDist(d1);
    const prev = out[out.length - 1];
    if (Math.hypot(endPt[0] - prev[0], endPt[1] - prev[1]) > 0.2) {
      out.push(endPt);
    }
    if (out.length < 2) return '';
    return open(forward ? out : out.slice().reverse());
  }

  return { d: open(points), points, totalLength: total, sample, slice };
}

/**
 * Project a 3D polyline (with optional lateral curveOffset in screen px)
 * into a smooth path with constant-speed arc-length sampling.
 */
export function isoPipe(P, worldPoints, filletRadius = 14, curveOffset = 0) {
  const projected = worldPoints.map((pt) => P(pt[0], pt[1], pt[2] ?? 0));
  let points;
  if (projected.length === 2 && Math.abs(curveOffset) > 0.5) {
    const [a, b] = projected;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const ctrl = [(a[0] + b[0]) / 2 + nx * curveOffset, (a[1] + b[1]) / 2 + ny * curveOffset];
    points = [];
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const w = 1 - t;
      points.push([
        w * w * a[0] + 2 * w * t * ctrl[0] + t * t * b[0],
        w * w * a[1] + 2 * w * t * ctrl[1] + t * t * b[1],
      ]);
    }
  } else {
    points = filletOpen(projected, filletRadius, 6);
  }
  return pathPipe(points);
}

/**
 * Deterministic connector between two shape ports.
 * A cubic Bezier leaves and enters each port perpendicular to the shape face,
 * so arrows always dock cleanly regardless of node placement. `curveOffset`
 * bows the whole route sideways (positive = toward the screen's lower side).
 */
export function connectorPipe(a, b, { normalA = [0, 0], normalB = [0, 0], curveOffset = 0, steps = 28 } = {}) {
  const [ax, ay] = a;
  const [bx, by] = b;
  const dist = Math.max(1, Math.hypot(bx - ax, by - ay));
  const handle = Math.min(dist * 0.34, 86);
  let c1 = [ax + normalA[0] * handle, ay + normalA[1] * handle];
  let c2 = [bx + normalB[0] * handle, by + normalB[1] * handle];

  const bend = clamp(curveOffset, -dist * 0.5, dist * 0.5);
  if (Math.abs(bend) > 0.5) {
    const nx = -(by - ay) / dist;
    const ny = (bx - ax) / dist;
    c1 = [c1[0] + nx * bend, c1[1] + ny * bend];
    c2 = [c2[0] + nx * bend, c2[1] + ny * bend];
  }

  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w = 1 - t;
    points.push([
      w * w * w * ax + 3 * w * w * t * c1[0] + 3 * w * t * t * c2[0] + t * t * t * bx,
      w * w * w * ay + 3 * w * w * t * c1[1] + 3 * w * t * t * c2[1] + t * t * t * by,
    ]);
  }
  return pathPipe(points);
}

/** Create an SVG element and append to optional parent. */
export function mk(tag, attrs = {}, parent = null) {
  const el = document.createElementNS(NS, tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val !== undefined && val !== null) el.setAttribute(key, String(val));
  }
  if (parent) parent.appendChild(el);
  return el;
}

/** Create an isometric flat ellipse dot lying on the horizontal plane. */
export function flatDot(parent, C, r, attrs = {}) {
  return mk(
    'ellipse',
    {
      rx: r2(r * C.S),
      ry: r2(r * C.S * C.k),
      ...attrs,
    },
    parent,
  );
}

export function place(el, pt) {
  el.setAttribute('cx', String(r2(pt[0])));
  el.setAttribute('cy', String(r2(pt[1])));
}

/** Collect tear-down callbacks in LIFO order. */
export function disposer() {
  let fns = [];
  return {
    add(fn) {
      if (typeof fn === 'function') fns.push(fn);
    },
    on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      fns.push(() => target.removeEventListener(type, fn, opts));
    },
    dispose() {
      const pending = fns;
      fns = [];
      for (let i = pending.length - 1; i >= 0; i--) pending[i]();
    },
  };
}

// --- 2:1 Grid-Aligned Isometric System (matching designed-to-scale.vercel.app) ---

/** Round number to 2 decimal places (fast, concise SVG coordinates). */
export const rnd = (n) => Math.round(n * 100) / 100;

/**
 * Project grid coordinates (x, y, z) to screen space on the 2:1 isometric grid:
 * unit grid = 28x14 diamond (`iso(1,0) = [14,7]`, `iso(0,1) = [14,-7]`).
 */
export const isoProject = (x, y, z = 0) => [rnd(14 * (x + y)), rnd(7 * (x - y) - z)];

/** Screen-aligned left/front wall affine transform (vertical screen face). */
export const matLeftWall = (x, y, z = 0) => {
  const [sx, sy] = isoProject(x, y, z);
  return `matrix(1 -0.5 0 1 ${sx} ${sy})`;
};

/** Isometric top-ground affine transform (flat horizontal plane aligned to X/Y). */
export const matTopPlane = (x, y, z = 0) => {
  const [sx, sy] = isoProject(x, y, z);
  return `matrix(1 0.5 -1 0.5 ${sx} ${sy})`;
};

/** Isometric right-ground affine transform (laptop keyboard plane). */
export const matRightPlane = (x, y, z = 0) => {
  const [sx, sy] = isoProject(x, y, z);
  return `matrix(1 -0.5 1 0.5 ${sx} ${sy})`;
};

/** Quadratic-rounded closed polygon path (supports uniform radius or per-vertex array). */
export function roundPoly(pts, radiusOrList) {
  const n = pts.length;
  const radiusAt = (i) => (Array.isArray(radiusOrList) ? radiusOrList[i] : radiusOrList);
  const offset = (p, q, radPx) => {
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const len = Math.hypot(dx, dy) || 1;
    const t = Math.min(radPx, len / 2) / len;
    return [p[0] + dx * t, p[1] + dy * t];
  };
  let d = '';
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const a = offset(curr, prev, radiusAt(i));
    const b = offset(curr, next, radiusAt(i));
    d += `${i === 0 ? 'M' : 'L'}${rnd(a[0])},${rnd(a[1])} Q${rnd(curr[0])},${rnd(curr[1])} ${rnd(b[0])},${rnd(b[1])} `;
  }
  return `${d}Z`;
}

/** Corner-filleted open polyline SVG path (`Br`). */
export function filletPath(pts, radius = 10) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${rnd(pts[0][0])},${rnd(pts[0][1])}`;
  let d = `M${rnd(pts[0][0])},${rnd(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const d1 = Math.hypot(x1 - x0, y1 - y0);
    const d2 = Math.hypot(x2 - x1, y2 - y1);
    if (d1 < 0.01 || d2 < 0.01) continue;
    const r = Math.min(radius, d1 / 2, d2 / 2);
    const ax = x1 + ((x0 - x1) / d1) * r;
    const ay = y1 + ((y0 - y1) / d1) * r;
    const bx = x1 + ((x2 - x1) / d2) * r;
    const by = y1 + ((y2 - y1) / d2) * r;
    d += ` L${rnd(ax)},${rnd(ay)} Q${rnd(x1)},${rnd(y1)} ${rnd(bx)},${rnd(by)}`;
  }
  const tail = pts[pts.length - 1];
  return `${d} L${rnd(tail[0])},${rnd(tail[1])}`;
}

/** Winding test for point inside convex silhouette polygon (`Vr`). */
export function pointInConvexPoly([px, py], polyPts) {
  let sign = 0;
  for (let i = 0; i < polyPts.length; i++) {
    const [ax, ay] = polyPts[i];
    const [bx, by] = polyPts[(i + 1) % polyPts.length];
    const cross = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    if (Math.abs(cross) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(cross);
    else if (Math.sign(cross) !== sign) return false;
  }
  return true;
}

/** General point-in-polygon ray cast (`qf`). */
export function pointInPoly(px, py, polyPts) {
  let inside = false;
  for (let i = 0, j = polyPts.length - 1; i < polyPts.length; j = i++) {
    const [xi, yi] = polyPts[i];
    const [xj, yj] = polyPts[j];
    const hit = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

/** Clip the start of a link polyline cleanly outside its source silhouette polygon + padding (`Hr`). */
export function clipPolyStart(pts, polyPts, pad = 3) {
  if (!polyPts || !pts.length || !pointInConvexPoly(pts[0], polyPts)) return pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (pointInConvexPoly(b, polyPts)) continue;
    let lo = 0;
    let hi = 1;
    for (let step = 0; step < 30; step++) {
      const mid = (lo + hi) / 2;
      if (pointInConvexPoly([a[0] + (b[0] - a[0]) * mid, a[1] + (b[1] - a[1]) * mid], polyPts)) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = Math.min(1, hi + pad / len);
    return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...pts.slice(i + 1)];
  }
  return pts;
}

/** Clip the end of a link polyline outside its destination silhouette polygon + padding (`Ur`). */
export const clipPolyEnd = (pts, polyPts, pad = 4) =>
  clipPolyStart([...pts].reverse(), polyPts, pad).reverse();

/** Sample position & tangent direction at normalized arc-length fraction `t` along a polyline (`Xf`). */
export function samplePolyline(pts, t) {
  const segLens = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLens.push(d);
    total += d;
  }
  let target = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const u = segLens[i] ? target / segLens[i] : 0;
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      return {
        x: ax + (bx - ax) * u,
        y: ay + (by - ay) * u,
        dx: (bx - ax) / (segLens[i] || 1),
        dy: (by - ay) / (segLens[i] || 1),
      };
    }
    target -= segLens[i];
  }
  return { x: pts[0][0], y: pts[0][1], dx: 1, dy: 0 };
}

/** Subdivide polyline roughly every `step` px for collision avoidance (`Zf`). */
export function subdividePolyline(pts, step = 12) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k <= n; k++) {
      out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
    }
  }
  return out;
}

/** Axis-aligned bounding box [minX, minY, maxX, maxY] with optional [left, top, right, bottom] pad (`hi`). */
export function boundsOf(pts, pad = [0, 0, 0, 0]) {
  if (!pts.length) return [0, 0, 0, 0];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [minX - pad[0], minY - pad[1], maxX + pad[2], maxY + pad[3]];
}

export const boxesOverlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export const boxIntersectArea = (a, b) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

function segsIntersect(p0, p1, p2, p3) {
  const ccw = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return ccw(p0, p1, p2) !== ccw(p0, p1, p3) && ccw(p2, p3, p0) !== ccw(p2, p3, p1);
}

export function polyIntersectsBox(polyPts, box) {
  if (!polyPts || polyPts.length < 3) return false;
  if (polyPts.some(([x, y]) => x > box[0] && x < box[2] && y > box[1] && y < box[3])) return true;
  const corners = [
    [box[0], box[1]],
    [box[2], box[1]],
    [box[2], box[3]],
    [box[0], box[3]],
  ];
  if (corners.some(([x, y]) => pointInPoly(x, y, polyPts))) return true;
  for (let i = 0; i < polyPts.length; i++) {
    const a = polyPts[i];
    const b = polyPts[(i + 1) % polyPts.length];
    for (let j = 0; j < 4; j++) {
      if (segsIntersect(a, b, corners[j], corners[(j + 1) % 4])) return true;
    }
  }
  return false;
}

export const EASING = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  out: (t) => 1 - (1 - t) ** 3,
  back: (t) => 1 + 2.35 * (t - 1) ** 3 + 1.35 * (t - 1) ** 2,
};

// Cached canvas 2D text width measurement matching designed-to-scale's `ri()` / `oi()`
const ASCII_RANGE = /^[\u0000-\u058F\u1E00-\u1FFF\u2000-\u2BFF\u2E00-\u2E7F]*$/u;
const widthCache = new Map();
let measureCtx = null;
let cachedFontFamily = '';

if (typeof document !== 'undefined' && document.fonts) {
  document.fonts.addEventListener('loadingdone', () => widthCache.clear());
}

export function measureTextWidth(text, fontSize = 10.5) {
  const s = String(text ?? '');
  if (ASCII_RANGE.test(s) || typeof document === 'undefined') {
    return s.replace(/[\u200e\u200f\u2066-\u2069]/g, '').length * fontSize * 0.6;
  }
  const key = `${fontSize}|${s}`;
  let w = widthCache.get(key);
  if (w === undefined) {
    if (!measureCtx) {
      measureCtx = document.createElement('canvas').getContext('2d');
      cachedFontFamily =
        getComputedStyle(document.documentElement).getPropertyValue('--font').trim() || 'monospace';
    }
    measureCtx.font = `700 ${fontSize}px ${cachedFontFamily}`;
    w = measureCtx.measureText(s).width;
    widthCache.set(key, w);
  }
  return w;
}

export const lineHeightFor = (fontSize) => Math.round(fontSize * 1.3);

export function measureLabelLines(text, fontSize = 10.5) {
  const lines = String(text ?? '').split('\n');
  const tw = lines.length ? Math.max(...lines.map((l) => measureTextWidth(l, fontSize))) : 0;
  return {
    lines,
    tw,
    h: 21 + (lines.length - 1) * lineHeightFor(fontSize),
  };
}

