import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { Cam, facing, proj } from '../diagram/iso.js';
import { buildShortShape } from '../diagram/short-shapes.js';

gsap.registerPlugin(MotionPathPlugin);

export const dnsDuration = 12;
export const dnsCues = [
  { start: 0, caption: 'You type a name. But where should your laptop connect?' },
  { start: 3.8, caption: 'It asks a DNS resolver for the address.' },
  { start: 6.85, caption: 'The answer comes back. Now your laptop can contact the photo server.' },
];

// All coordinates are relative to the same drawing, including the moving dots.
// Each sampled time therefore gives the same image in the lesson and export.
export function buildDnsShot(host) {
  host.innerHTML = `<svg class="dns-shot" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 690" role="img" aria-label="The laptop resolves trails.example to 192.0.2.8, then contacts the photo server.">
    <g class="dns-readout">
      <rect x="34" y="16" width="550" height="90" rx="18" fill="var(--paper-2)" stroke="var(--line-strong)" stroke-width="2"/>
      <circle cx="66" cy="44" r="5" fill="var(--iso-blue-stroke)"/>
      <text class="dns-small" x="82" y="50">BROWSER ADDRESS BAR</text>
      <svg x="57" y="56" width="0" height="41" overflow="hidden" class="dns-typed"><text class="dns-host" y="31">trails.example</text></svg>
      <path class="dns-caret" d="M59 62v28" stroke="var(--iso-blue-stroke)" stroke-width="3"/>
    </g>
    <path class="dns-guide" d="M198 205 C305 180 290 340 408 340"/>
    <path class="dns-guide dns-next" d="M134 299 C88 376 89 464 154 519"/>
    <g data-model="laptop" transform="translate(158 225)"></g>
    <text x="157" y="291" class="dns-name">Laptop</text>
    <g class="dns-resolver">
      <g data-model="directory" transform="translate(456 355)"></g>
      <text x="456" y="414" class="dns-name">DNS resolver</text>
    </g>
    <g class="dns-answer" transform="translate(297 193)">
      <rect width="270" height="75" rx="13" fill="var(--iso-mint-badge)" stroke="var(--iso-mint-stroke)" stroke-width="2"/>
      <text x="17" y="25" class="dns-small">A RECORD</text>
      <text x="16" y="58" class="dns-ip">192.0.2.8</text>
    </g>
    <g class="dns-server">
      <g data-model="server" transform="translate(174 563)"></g>
      <text x="174" y="628" class="dns-name">Photo server</text>
      <text x="174" y="655" class="dns-address">192.0.2.8</text>
    </g>
    <circle class="dns-request" r="8" fill="var(--iso-violet-active)"/>
    <circle class="dns-reply" r="9" fill="var(--iso-mint-active)"/>
    <circle class="dns-connect" r="8" fill="var(--iso-blue-active)"/>
  </svg>`;
  const svg = host.querySelector('svg');
  const get = (name) => svg.querySelector('.dns-' + name);
  const camera = Cam(45, .5, 1.93);
  const context = { C: camera, P: proj(camera), front: facing(camera) };
  for (const group of svg.querySelectorAll('[data-model]')) {
    const model = group.dataset.model;
    buildShortShape(group, context, {
      x: 0, y: 0, model, hostname: model === 'laptop' ? 'trails.example' : undefined,
      tone: model === 'laptop' ? 'blue' : 'violet',
    });
  }
  const link = get('guide');
  const next = get('next');
  const tl = gsap.timeline({ paused: true });
  function trace(path, start, duration) {
    const length = path.getTotalLength();
    path.style.strokeDasharray = String(length);
    tl.fromTo(path, { strokeDashoffset: length }, { strokeDashoffset: 0, duration, ease: 'sine.inOut' }, start);
  }
  function send(name, path, start, duration, reverse = false) {
    const dot = get(name);
    tl.fromTo(dot, { opacity: 0 }, { opacity: 1, duration: .12 }, start)
      .to(dot, { motionPath: { path, start: reverse ? 1 : 0, end: reverse ? 0 : 1 }, duration, ease: 'sine.inOut' }, start)
      .to(dot, { opacity: 0, duration: .13 }, start + duration);
  }
  const typeWidth = Math.ceil(svg.querySelector('.dns-host').getComputedTextLength()) + 3;
  tl.fromTo(get('typed'), { attr: { width: 0 } }, { attr: { width: typeWidth }, duration: 1.25, ease: 'steps(14)' }, .16)
    .to(get('mini-address'), { attr: { width: 23 }, duration: 1.25, ease: 'steps(14)' }, .16)
    .to(get('caret'), { x: typeWidth, duration: 1.25, ease: 'steps(14)' }, .16)
    .to(get('caret'), { opacity: 0, duration: .16 }, 1.65)
    .fromTo(get('resolver'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45 }, 3.1)
    .fromTo(get('answer'), { opacity: 0 }, { opacity: 1, duration: .35 }, 6.45)
    .fromTo(get('server'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5 }, 8.85);
  trace(link, 3.65, 1.15);
  send('request', link, 4.72, 1.48);
  send('reply', link, 6.94, 1.32, true);
  trace(next, 9.08, .95);
  send('connect', next, 9.95, 1.04);
  tl.to({}, { duration: .1 }, dnsDuration - .1);
  return tl;
}
