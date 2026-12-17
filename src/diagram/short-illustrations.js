import { ink, cream, blue, violet, mint, amber, coral, shade, green, clamp, ease, label } from './illustration-kit.js';
import { motionShot } from './short-motion.js';
import { seatShots } from './seat-motion.js';
import { failoverShots } from './failover-motion.js';
import { networkShots } from './network-motion.js';
import { websiteShots } from './website-motion.js';
import { limitShots } from './limit-motion.js';
import { worktreeShots } from './worktree-motion.js';
import { dockerShots } from './docker-motion.js';
import { concurrencyShots } from './concurrency-motion.js';
import { everydayScenes } from './everyday-scenes.js';

function person(x,y,coat,step,scale=1,ticket=false) {
  const walk = Math.sin(step)*4;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="0" cy="27" rx="17" ry="4" fill="${shade}" opacity=".45" stroke="none"/>
    <g fill="none" stroke-width="5"><path d="M-5 4 -6 14 ${-9+walk} 25h-4 M5 4 7 15 ${9-walk} 25h4"/></g>
    <path d="M-8-18Q-15-14-13 7Q0 12 13 6L10-15 5-19Z" fill="${coat}"/>
    <path d="M-8-15-14-3l8 5 M8-13l6 8 7-3" fill="none" stroke-width="3"/>
    <path d="M-4-22v6l5 2 4-6-1-6" fill="#dbab89"/>
    <path d="M-9-32q1-12 12-10 9 1 8 12l2 4-4 1q-1 7-8 6-9-1-10-13Z" fill="#e8bb99"/>
    <path d="M-10-31q-4-15 11-15 7 0 11 8l-3 5-7-3-6 7z" fill="#63544e"/>
    ${ticket?'<g transform="translate(19 -11) rotate(-13)"><rect x="-3" y="-4" width="17" height="9" rx="2" fill="#fff0bd"/><path d="M8-3v7" stroke-dasharray="1 2"/></g>':''}
  </g>`;
}
function ticketOffice(t,closed) {
  const shut=closed?ease(t,.08,.32):0;
  const walk=ease(t,.22,.87);
  const firstLeg=ease(t,0,.22);
  const x=closed?171+49*firstLeg+139*walk:171-66*walk;
  const y=closed?378-32*firstLeg-66*walk:378-98*walk;
  const booths=[0,1,2].map((n)=>{
    const x=88+n*146, stopped=n===1&&shut>.7;
    return `<g transform="translate(${x} 0)">
      <rect x="-55" y="171" width="110" height="105" rx="3" fill="${blue}"/>
      <path d="M-45 260v-66q45-24 90 0v66z" fill="${cream}"/>
      <g transform="translate(0 251)"><path d="M-23 13q4-24 22-25 19 2 24 25" fill="${[mint,amber,violet][n]}"/><circle cy="-23" r="12" fill="#dbb091"/><path d="M-13-25q-1-18 13-17 11 0 14 13l-8 2-6-4-8 6z" fill="#63544e"/></g>
      ${n===1?`<svg x="-48" y="185" width="96" height="${Math.max(.01,78*shut)}"><rect width="96" height="78" fill="${shade}"/>${[12,24,36,48,60,72].map(v=>`<path d="M0 ${v}h96" opacity=".45"/>`).join('')}</svg>`:''}
      <path d="M-59 263h118v11H-59z" fill="${amber}"/>
      <circle cy="160" r="14" fill="${stopped?coral:cream}"/>${label(0,166,n+1,16)}
      ${stopped?label(0,235,'Closed',16):''}
    </g>`;
  }).join('');
  return `<path d="M16 296 86 263h319l64 40-67 29H64z" fill="${shade}" opacity=".32" stroke="none"/>
    <path d="M20 147h428v149H20z" fill="${amber}"/><path d="m448 147 16-12v148l-16 13z" fill="${shade}"/>
    <path d="m17 145 19-18h427l-17 18z" fill="${cream}"/><rect x="17" y="140" width="434" height="16" rx="3" fill="${violet}"/>
    <path d="M152 131v-31h165v31" fill="${mint}"/>${label(234,122,'Match tickets',19)}
    ${booths}
    <path d="M57 390q52 22 108 3m88-14q36-14 74-42" fill="none" stroke="${shade}" stroke-width="2" stroke-dasharray="4 8"/>
    ${person(95,419,blue,0,.82)}${person(128,399,violet,0,.85)}
    ${person(x,y,coral,walk*24,.94,true)}
    <g transform="translate(282 358)">${person(0,0,mint,0,.98)}<path d="m7-14 16-2 15-${closed?8:2}" stroke-width="4" fill="none"/>${label(1,52,'Usher',15)}</g>
    ${label(230,482,closed?'Same ticket. Another window.':'One queue for three windows.',20)}`;
}

function goalReply(t) {
  const goal=t>.34;
  return `<g transform="translate(0 34)">
    <path d="M25 187q216-135 430 0v86H25z" fill="${blue}"/>
    <path d="M26 208q214-103 428 0v37H26z" fill="${violet}"/>
    ${Array.from({length:22},(_,i)=>{
      const x=39+i*19,y=205-46*Math.sin(Math.PI*i/21);
      return `<circle cx="${x}" cy="${y}" r="5" fill="${i%2?amber:mint}"/>`;
    }).join('')}
    <path d="M22 255q212-94 436 0l-39 104H63z" fill="${mint}"/>
    <path d="M55 267q185-72 368 0l-22 68H79z M240 231v104" fill="none" stroke="${green}"/>
    <ellipse cx="240" cy="280" rx="27" ry="12" fill="none" stroke="${green}"/>
    <g transform="rotate(-6 217 335)">
      <rect x="134" y="194" width="203" height="246" rx="22" fill="${shade}"/>
      <rect x="130" y="189" width="203" height="246" rx="22" fill="${cream}"/>
      <rect x="143" y="215" width="177" height="177" rx="7" fill="${blue}"/>
      <path d="M208 203h45 M211 417h43" stroke-width="3"/>
      ${label(232,257,'NORTH  /  SOUTH',15)}
      ${label(232,326,goal?'2 – 1':'1 – 1',53,'middle',750)}
      ${label(232,366,goal?'Goal for North!':'Refreshing…',17)}
      <path d="m91 452 25-51 8-61q3-12 10-8l9 42 32 26 46 7q7 2 1 9l-38 5-20 31z" fill="#deb18f"/>
      <path d="m74 466 21-43 62 24-11 33z" fill="${coral}"/>
    </g></g>`;
}

const shots = {
  ...seatShots, ...failoverShots, ...networkShots, ...websiteShots, ...limitShots,
  ...worktreeShots, ...dockerShots, ...concurrencyShots,
};
const drawings = {
  ...everydayScenes,
  'ticket-line': t=>ticketOffice(t,false), 'ticket-redirect': t=>ticketOffice(t,true),
  goal: t=>goalReply(ease(t,.12,.43)), win: ()=>goalReply(1),
};

export function createIllustrationLayer(slot) {
  const layer=document.createElement('div');
  layer.className='short-illustration';
  layer.setAttribute('role','img');
  slot.appendChild(layer);
  let shot, active, lastSvg, lastCaption;
  function update({phase,localT,captionCue}) {
    if (active!==phase) {
      active=phase;
      shot?.kill();
      shot=null;
      layer.hidden=!phase.art;
      if (!phase.art) return;
      if (shots[phase.art]) shot = motionShot(layer, shots[phase.art]);
      lastSvg=null;
    }
    if (!phase.art) return;
    const caption = captionCue?.text ?? phase.caption;
    if (lastCaption !== caption) {
      layer.setAttribute('aria-label', caption);
      lastCaption = caption;
    }
    if (shot) {
      shot.progress(localT);
      return;
    }
    const svg=drawings[phase.art](clamp(localT));
    if (svg===lastSvg) return;
    lastSvg=svg;
    layer.innerHTML=`<svg viewBox="0 0 480 545" width="100%" height="100%" aria-hidden="true">
      <g stroke="${ink}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${svg}</g></svg>`;
  }
  update.destroy=()=>shot?.kill();
  return update;
}
