import { gsap } from 'gsap';
import { cream, ink, mint, box, label, group } from './illustration-kit.js';

// Each shot is one persistent SVG. Animate only the parts that change, with
// normalized cue positions so the presenter can seek, pause or change speed.
export function cue(name, contents) {
  return `<g data-cue="${name}">${contents}</g>`;
}

export function heading(text, subhead) {
  return label(240, 55, text, 29, 'middle', 800) +
    (subhead ? label(240, 91, subhead, 20, 'middle', 550) : '');
}

export function strip(x, y, width, text, fill = cream, size = 20) {
  return group(x, y, box(-width/2, -24, width, 48, fill, 13) + label(0, 7, text, size));
}

export function result(text, fill = mint) {
  return cue('result', strip(240, 603, 414, text, fill, 21));
}

export function codeLine(x, y, line, size = 21) {
  return `<text x="${x}" y="${y}" font-family="var(--font-mono)" font-size="${size}" font-weight="650" fill="${ink}" stroke="none">${line}</text>`;
}

export function motionShot(layer, [draw, animate, height = 660]) {
  layer.innerHTML = `<svg viewBox="0 0 480 ${height}" width="100%" height="100%" aria-hidden="true">
    <g stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${draw()}</g>
  </svg>`;
  const timeline = gsap.timeline({paused:true});
  timeline.to({}, {duration:1}, 0);
  const find = name => layer.querySelector(`[data-cue="${name}"]`);
  function enter(name, start, from = {y:16}, duration = .085) {
    timeline.from(find(name), {opacity:0, ...from, duration, ease:'power2.out'}, start);
  }
  function pulse(name, start) {
    // The opening frame can remain paused before GSAP crosses time zero.
    find(name).setAttribute('opacity', 0);
    timeline.fromTo(find(name), {opacity:1, scale:.12, transformOrigin:'50% 50%'},
      {opacity:0, scale:1.3, duration:.15, ease:'power2.out', immediateRender:false}, start);
    timeline.set(find(name), {opacity:0}, 0);
  }
  function trace(name, start, duration, movingPart, fadeOnArrival = false) {
    const line = find(name).firstElementChild;
    const length = line.getTotalLength();
    const packet = movingPart && find(movingPart);
    const progress = {distance:0};
    line.setAttribute('stroke-dasharray', length);
    line.setAttribute('stroke-dashoffset', length);
    if (packet) {
      packet.setAttribute('opacity', 0);
      timeline.set(packet, {opacity:1}, start);
      if (fadeOnArrival) timeline.to(packet, {opacity:0, duration:.03}, start+duration);
    }
    timeline.to(progress, {distance:length, duration, ease:'none', onUpdate() {
      line.setAttribute('stroke-dashoffset', length-progress.distance);
      if (packet) {
        const point=line.getPointAtLength(progress.distance);
        packet.setAttribute('transform',`translate(${point.x} ${point.y})`);
      }
    }},start);
  }
  animate({timeline, layer, find, enter, trace, pulse});
  return timeline;
}
