import { dot, group, path, repeat } from './illustration-kit.js';
import { navy, milk, metal, mint, line, panel, stroke, text } from './systems.js';

// All parts share a 2:1 projection. The origin is the front bottom corner.
// u moves along the long edge and v along the short edge of the top plane.
function plane(x, y, art) {
  return `<g transform="matrix(1 .5 1 -.5 ${x} ${y})">${art}</g>`;
}

function board(w, d) {
  const cpu = group(70, 49,
    repeat(11, i => stroke('M'+(i*5-25)+'-35v70', navy, 2)) +
    repeat(11, i => stroke('M-35 '+(i*5-25)+'h70', navy, 2)) +
    panel(-30,-30,60,60,navy,3) + panel(-24,-24,48,48,metal,2) +
    panel(-17,-17,34,34,milk,1) + dot(-10,-10,3,navy,navy));
  return panel(5,5,w-10,d-10,'#338c81',2) +
    repeat(5, i => stroke(`M14 ${15+i*7}h15l13 13h78l25-25h40`, '#8ec7ab', 1.7)) +
    cpu + repeat(4, i => panel(121+i*12,15,8,67,i%2 ? metal : navy,1)) +
    repeat(3, i => panel(184,15+24*i,31,18,navy,1) + stroke(`M188 ${22+24*i}h20`, mint, 2));
}

export function unit(x, y, name, color, { w = 146, d = 53, h = 49, size = 21, circuit = false } = {}) {
  const top = -w/2-h;
  const topArt = circuit ? board(w,d) :
    path(`M0 0H${w}V${d}H0Z`, '#ffffff40', 'none') +
    stroke(`M9 9V${d-9}H${w-9}`, milk, 2.5) +
    repeat(5, i => stroke(`M${w-13-i*7} 10v${d*.32}`, navy, 2));
  return group(x+(w-d)/2, y,
    path(`M0 0L-${w} -${w/2}v-${h}l${w} ${w/2}Z`, color, navy, 2.4) +
    path(`M0 0L${d} -${d/2}v-${h}l-${d} ${d/2}Z`, line, navy, 2.4) +
    plane(-w, top, panel(0,0,w,d,color,0) + topArt) +
    `<g transform="matrix(1 .5 0 1 -${w} ${top})">` +
      (circuit ? repeat(4, i => group(8+i*42,7,panel(0,0,38,h-14,navy,2) +
        repeat(5, j => stroke('M'+(6+j*6)+' 5v'+(h-24),line,2)))) +
        dot(w-26,h/2,8,mint,navy) : text(w/2,h/2+7,name,size)) + '</g>' +
    `<g transform="matrix(1 -.5 0 1 0 -${h})">` +
      repeat(3, i => stroke('M'+(d-13-i*8)+' 10v'+(h-20),metal,2.5)) +
      dot(11, h/2, 3, mint, 'none') + '</g>');
}

export const chassis = (x, y, scale = 1) =>
  group(x, y, unit(0, 0, '', metal, { w: 230, d: 99, h: 42, circuit: true }), scale);

export const deck = (y, name, color, h = 50) =>
  unit(240, y, name, color, { w: 242, d: 99, h, size: 23 });
