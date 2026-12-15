import { buildPrismGeo, renderFloorShadow, renderPrismFaces } from './shapes.js';
import { amber, blue, cream, ink, shade, box, dot, group, label, path, repeat } from './illustration-kit.js';

export const mira = { name: 'Mira', color: blue, jacket: '#8cb5e0' };
export const dev = { name: 'Dev', color: amber, jacket: '#efae6c' };

export function avatar(person, x, y, scale = 1) {
  const isMira = person === mira;
  const skin = isMira ? '#c98662' : '#e5ab7c';
  const hair = '#3e302d';
  const portrait = dot(0, 0, 36, person.color) +
    (isMira ? path('M-22 14Q-32-35 0-31Q31-31 24 17Z', hair) : '') +
    path('M-24 26Q-21 10 0 10Q21 10 24 26Q0 46-24 26Z', person.jacket) +
    path('M-7 5V15Q0 23 7 15V5Z', skin) +
    path('M-16-12Q-25-15-20-4L-16-1Q-15 10 0 12Q15 10 16-1L20-4Q25-15 16-12Q15-30 0-28Q-15-30-16-12Z', skin) +
    (isMira ? path('M-17-5Q-23-27-3-29Q19-31 17-7Q8-14 5-23Q-4-11-15-12Z', hair)
      : path('M-17-7Q-25-12-19-20Q-23-33-11-31Q-6-41 5-34Q17-39 16-30Q27-28 18-10L14-6L11-20Q-2-15-12-20Z', hair)) +
    dot(-7, -6, 1.1, hair) + dot(7, -6, 1.1, hair) + path('M-4 3Q0 6 4 3');
  return group(x, y, `<g stroke="#312725">${portrait}</g>`, scale);
}

// All furniture uses the studio projection. Build back-to-front, including
// the two separate arm rests and the seam between the seat and back.
function cushion(x0, x1, y0, y1, base, h, color, radius = 8) {
  const geometry = buildPrismGeo({ x0, x1, y0, y1, h, radius });
  return group(0, -base, renderPrismFaces(geometry, color));
}

export function chair(x, y, scale = 1, seat = 'B7') {
  const platform = buildPrismGeo({ x0:-3.6, x1:3.6, y0:-3.6, y1:3.6, h:13, radius:10 });
  const parts = renderFloorShadow(platform, 13) + renderPrismFaces(platform, 'slab') +
    cushion(-2, 2, -1.7, 1.7, 13, 22, 'purple') +
    cushion(-2.4, 2.4, 1.75, 2.7, 33, 40, 'orange') +
    cushion(-3, -1.65, -2.3, 2.3, 32, 94, 'coral', 14) +
    cushion(-1.7, -1.25, -2.09, 2.09, 53, 68, 'coral', 9) +
    cushion(-1.25, 2.7, -2.15, 2.15, 34, 21, 'coral', 9) +
    cushion(-2.4, 2.4, -2.7, -1.75, 33, 40, 'orange') +
    `<g transform="matrix(1 -.5 0 1 -18 -101)" stroke="#352920">
       ${box(-18,-12,36,24,'#fff3d6',5,'#352920')}
       <text y="6" fill="#352920" stroke="none" font-weight="800" text-anchor="middle" font-size="17">${seat}</text>
     </g>`;
  return group(x, y, `<g stroke="none">${parts}</g>`, scale);
}

function popcorn() {
  const kernels = repeat(22, i => {
    const x = (i % 6) * 11 - 26 + Math.sin(i * 4) * 4;
    const y = -43 - Math.floor(i / 6) * 8 + Math.sin(i) * 4;
    return dot(x, y, 8, i % 3 ? '#ffefba' : '#ffdb83', '#64503a');
  });
  return kernels + path('M-34-43Q0-34 34-43L24 16Q0 24-24 16Z', '#fff6df') +
    path('M-26-41L-18 17L-10 18L-16-39ZM-5-38L-4 20H4L5-38ZM16-39L10 18L18 17L26-41Z','#dc765f','none') +
    path('M-35-47Q0-38 35-47V-40Q0-31-35-40Z','#fff6df');
}

export function auditorium() {
  const rows = repeat(2, row => repeat(5, col => {
    if (row === 1 && col === 2) return '';
    const seat = (row ? 'B' : 'A') + (col + 5);
    return group(47 + 96 * col, 132 + row * 93, chair(0, 0, .46, seat), 1, .22);
  }));
  return rows + chair(240, 247, 1.23) +
    group(366, 266, `<g stroke="#352920">${popcorn()}</g>`, .9);
}

export function ticket(person, x, y, tilt = 0) {
  const outline = 'M16 0H372Q388 0 388 16V49A12 12 0 0 0 388 73V106Q388 122 372 122H16Q0 122 0 106V73A12 12 0 0 0 0 49V16Q0 0 16 0Z';
  const barcode = repeat(22, i => {
    const width = [2, 4, 1, 3, 2][i % 5];
    return box(113 + i * 6, 86, width, 16, ink, 0, 'none');
  });
  return group(x, y, `<g transform="rotate(${tilt} 194 61)">
    ${group(3, 6, path(outline, shade, 'none'))}
    ${path(outline, person.color)}
    <path d="M276 5V117" stroke-dasharray="4 6"/>
    ${avatar(person, 56, 60, .97)}
    ${label(111, 38, person.name, 25, 'start', 800)}
    ${label(111, 68, 'ORBIT  ·  7 PM', 18, 'start')}
    ${barcode}
    ${label(331, 37, 'SEAT', 16)}
    ${label(331, 88, 'B7', 44, 'middle', 850)}
  </g>`);
}

export function phone(person, center) {
  const grid = repeat(3, row => repeat(4, col => {
    const selected = row === 1 && col === 2;
    const seat = box(-14, -14, 28, 24, selected ? '#c6e8c0' : shade, 6) +
      box(-14, 6, 28, 7, selected ? '#9bcb94' : cream, 3) +
      (selected ? '<text y="2" fill="#233223" stroke="none" font-size="13" font-weight="800" text-anchor="middle">B7</text>' : '');
    return group(37 + col * 37, 105 + row * 37, seat);
  }));
  return group(center - 92, 208,
    box(4, 6, 184, 292, shade, 26) + box(0, 0, 184, 292, cream, 26) +
    path('M76 13H108', 'none', ink, 4) + label(92, 46, '7 PM', 19) +
    path('M21 72Q92 54 163 72', 'none', shade, 5) + grid +
    box(17, 219, 150, 52, person.color, 15) + label(92, 253, 'Book B7', 22));
}
