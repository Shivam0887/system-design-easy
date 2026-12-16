// Pack the detailed pieces of a shot into one SVG. A lift or fade changes
// only the outer groups, so the same pixels can be reused until the engine
// replaces a drawing. Preserve SVG paint order, with labels above all bodies.
export function stageSprites([entities, overlays, hud]) {
  if (hud.childElementCount) return null;
  const nodes = [];
  for (const entity of entities.children) {
    if (!entity.firstElementChild?.classList.contains('ent-shadow')) return null;
    nodes.push(entity.firstElementChild, entity.lastElementChild);
  }
  for (const overlay of overlays.children) {
    if (overlay.childElementCount) nodes.push(overlay);
  }
  return nodes.length ? nodes : null;
}

// At the end of an exit the surviving pieces are already on the sheet,
// possibly in a different depth order. Only update the draw list.
export function reuseSprites(sheet, nodes) {
  if (!sheet || sheet.items.length < nodes.length) return false;
  const byNode = new Map(sheet.items.map(item => [item.node, item]));
  const items = nodes.map(node => byNode.get(node));
  if (!items.every(item => item && item.content === item.node.firstElementChild)) return false;
  sheet.items = items;
  return true;
}

export function packSprites(nodes, box, viewBox) {
  const [left, top, w, h] = viewBox.split(' ').map(Number);
  const scale = Math.min(box.w / w, box.h / h);
  const ox = (box.w - w * scale) / 2 - left * scale;
  const oy = (box.h - h * scale) / 2 - top * scale;
  let x = 0, y = 0, row = 0;
  const width = Math.max(box.w, box.h);
  const items = nodes.map(node => {
    const b = node.getBBox();
    // Allow three standard deviations for the largest ground blur.
    const pad = node.classList.contains('ent-shadow') ? 21 : 8;
    const dx = Math.floor(ox + (b.x - pad) * scale);
    const dy = Math.floor(oy + (b.y - pad) * scale);
    const sw = Math.ceil((b.width + 2 * pad) * scale) + 1;
    const sh = Math.ceil((b.height + 2 * pad) * scale) + 1;
    return { node, content: node.firstElementChild, sw, sh, dx, dy };
  });
  // Pack similar heights together without changing the SVG paint order.
  for (const item of [...items].sort((a, b) => b.sh - a.sh)) {
    const { sw, sh } = item;
    if (x + sw > width) {
      y += row;
      x = row = 0;
    }
    // Fall back to the regular layer for oversized or very dense scenes.
    if (sw > width || y + sh > 2 * Math.min(box.w, box.h)) return null;
    item.x = x;
    item.y = y;
    row = Math.max(row, sh);
    x += sw;
  }
  return { items, scale, ox, oy, width, height: y + row };
}

export function appendSprites(root, sheet) {
  const { scale, ox, oy } = sheet;
  root.setAttribute('viewBox', `0 0 ${sheet.width} ${sheet.height}`);
  for (const { node, x, y, dx, dy } of sheet.items) {
    const clone = node.cloneNode(true);
    clone.removeAttribute('opacity');
    clone.style.removeProperty('opacity');
    clone.setAttribute('transform', `translate(${x + ox - dx} ${y + oy - dy}) scale(${scale})`);
    root.append(clone);
  }
}

export function drawSprites(ctx, box, image, sheet) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  for (const { node, x, y, sw, sh, dx, dy } of sheet.items) {
    const parent = node.parentElement;
    const opacity = Number(node.style.opacity || node.getAttribute('opacity') || 1);
    ctx.globalAlpha = opacity * Number(parent?.getAttribute('opacity') || 1);
    if (!ctx.globalAlpha) continue;
    const transforms = node.transform.baseVal;
    const m = transforms.numberOfItems ? transforms.getItem(0).matrix : null;
    ctx.drawImage(image, x, y, sw, sh,
      box.x + dx + (m?.e || 0) * sheet.scale, box.y + dy + (m?.f || 0) * sheet.scale, sw, sh);
  }
  ctx.restore();
}
