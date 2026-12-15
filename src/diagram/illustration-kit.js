// Illustrated cutaways run on the same clock as the studio diagrams. Colors
// inherit the stage tokens, including when the viewer switches to dark mode.
const ink = 'var(--iso-stone-active,#2c2721)';
const paper = 'var(--stage-paper,#faf3e9)';
const cream = 'var(--iso-stone-badge,#f7f2ea)';
const blue = 'var(--iso-blue-body,#cfe3f9)';
const violet = 'var(--iso-violet-body,#e4daf8)';
const mint = 'var(--iso-mint-body,#cee9d2)';
const amber = 'var(--iso-amber-body,#fae0c2)';
const coral = 'var(--iso-coral-body,#f6d2c4)';
const shade = 'var(--iso-stone-crease,#cbbda9)';
const green = 'var(--iso-mint-stroke,#3e7348)';
const clamp = n => Math.max(0, Math.min(1,n));
function ease(t, start, end) {
  const p = clamp((t-start)/(end-start));
  return p*p*(3-2*p);
}
function label(x,y,value,size=17,anchor='middle',weight=650) {
  return `<text x="${x}" y="${y}" fill="${ink}" stroke="none" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}">${value}</text>`;
}

export { ink, paper, cream, blue, violet, mint, amber, coral, shade, green, clamp, ease, label };
export function box(x,y,w,h,fill=cream,r=10,stroke=ink) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
}
export function dot(x,y,r,fill,stroke=ink) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
}
export function path(d,fill='none',stroke=ink,width=1.8) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}
export function group(x,y,content,scale=1,opacity=1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" opacity="${opacity}">${content}</g>`;
}
export function title(s) {
  return label(240,53,s,25,'middle',750);
}
export function repeat(n,draw) {
  return Array.from({length:n},(_,i)=>draw(i)).join('');
}

export function database(x, y, scale = 1) {
  // Three stacked disks echo the database cylinder in the shared diagram.
  const tier = repeat(3, index => group(0, -index * 27,
    path('M-60-24V0A60 23 0 0 0 60 0V-24Z', 'url(#g-purple-side)', '#302a32') +
    '<ellipse cy="-24" rx="60" ry="23" stroke="#302a32" fill="url(#g-purple-top)"/>' +
    dot(37, 4, 3.5, '#dcf1b1', '#302a32')));
  return group(x, y, tier, scale);
}
