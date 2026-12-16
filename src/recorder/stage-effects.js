// The stage moves small SVG primitives every tick. Paint them in the same
// coordinate system as the cached artwork, using the live CSS animation state.
function paintShape(ctx, node) {
  const style = getComputedStyle(node);
  if (Number(style.opacity) === 0) return;
  const path = new Path2D(node.getAttribute('d') || '');
  if (node.localName === 'circle') {
    path.arc(0, 0, node.r.baseVal.value, 0, 2 * Math.PI);
  } else if (node.localName === 'rect') {
    path.roundRect(node.x.baseVal.value, node.y.baseVal.value,
      node.width.baseVal.value, node.height.baseVal.value, node.rx.baseVal.value);
  }

  ctx.save();
  ctx.globalAlpha *= Number(style.opacity);
  if (style.transform !== 'none') {
    // .spot and .fx-ring scale about the centre of their fill box.
    const bounds = node.getBBox();
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    const m = new DOMMatrix(style.transform);
    ctx.translate(x, y);
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.translate(-x, -y);
  }
  if (style.fill !== 'none') {
    ctx.fillStyle = style.fill;
    ctx.fill(path);
  }
  if (style.stroke !== 'none') {
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = parseFloat(style.strokeWidth);
    ctx.lineCap = style.strokeLinecap;
    ctx.lineJoin = style.strokeLinejoin;
    if (style.strokeDasharray !== 'none') {
      ctx.setLineDash(style.strokeDasharray.split(/[,\s]+/).map(parseFloat));
      ctx.lineDashOffset = parseFloat(style.strokeDashoffset);
    }
    ctx.stroke(path);
    if (node.hasAttribute('marker-end')) {
      drawArrow(ctx, node, false);
      drawArrow(ctx, node, true);
    }
  }
  ctx.restore();
}

// The engine uses stroke-relative, auto-start-reverse arrow markers.
function drawArrow(ctx, link, start) {
  const url = link.getAttribute(start ? 'marker-start' : 'marker-end');
  if (!url) return;
  const marker = link.ownerSVGElement.querySelector(url.slice(4, -1));
  const length = link.getTotalLength();
  if (!marker || !length) return;
  const tip = link.getPointAtLength(start ? 0 : length);
  const near = link.getPointAtLength(start ? 0.1 : length - 0.1);
  const scale = ctx.lineWidth * marker.markerWidth.baseVal.value / marker.viewBox.baseVal.width;
  ctx.save();
  ctx.setLineDash([]);
  ctx.translate(tip.x, tip.y);
  ctx.rotate(Math.atan2(tip.y - near.y, tip.x - near.x));
  ctx.scale(scale, scale);
  ctx.translate(-marker.refX.baseVal.value, -marker.refY.baseVal.value);
  paintShape(ctx, marker.firstElementChild);
  ctx.restore();
}

export function drawStageEffects(ctx, box, { svg, viewBox, links, packets }) {
  const [x, y, w, h] = viewBox.split(' ').map(Number);
  const scale = Math.min(box.w / w, box.h / h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.translate(box.x + (box.w - w * scale) / 2, box.y + (box.h - h * scale) / 2);
  ctx.scale(scale, scale);
  ctx.translate(-x, -y);
  for (const spot of svg.querySelectorAll('.layer-floor > .spot')) paintShape(ctx, spot);
  for (const link of links.children) paintShape(ctx, link);
  for (const group of packets.children) {
    const opacity = Number(getComputedStyle(group).opacity);
    if (!opacity) continue;
    ctx.save();
    ctx.globalAlpha = opacity;
    const transforms = group.transform.baseVal;
    if (transforms.numberOfItems) {
      const m = transforms.getItem(0).matrix;
      ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    }
    for (const node of group.children) paintShape(ctx, node);
    ctx.restore();
  }
  ctx.restore();
}
