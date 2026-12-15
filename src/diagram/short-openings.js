// Standalone SVGs share the lesson clock with the captions. A paused or sought
// frame is fully described by its progress, including the final reduced-motion view.
const clamp = value => Math.min(1, Math.max(0, value));

function scoreboard(t) {
  const offline = t >= .32;
  const goal = t >= .58;
  const clock = Math.min(60, 54 + Math.floor(t * 10));
  return `
    <rect width="480" height="640" fill="#102e24"/>
    <g stroke="#46705b" fill="none" stroke-width="2" opacity=".65">
      <path d="M32 68h416v504H32z M32 320h416 M160 68v58h160V68 M160 572v-58h160v58"/>
      <circle cx="240" cy="320" r="66"/>
    </g>
    <rect x="24" y="172" width="432" height="272" rx="4" fill="#11241d" stroke="#9cc98c"/>
    <text x="48" y="216" fill="#cff68a" font-size="19" letter-spacing="2">●  MATCH LIVE</text>
    <text x="430" y="216" text-anchor="end" fill="#fff" font-size="23" font-family="monospace">${clock === 60 ? '90:00' : '89:' + clock}</text>
    <g fill="#f3f8e8" text-anchor="middle" font-size="22" font-weight="700">
      <text x="134" y="270">NORTH</text><text x="346" y="270">SOUTH</text>
      <text x="134" y="383" font-size="120" fill="${goal ? '#d8ff79' : '#fff'}">${goal ? 2 : 1}</text>
      <text x="240" y="345" font-size="44">–</text><text x="346" y="383" font-size="120">1</text>
    </g>
    <text x="240" y="422" text-anchor="middle" font-size="17" fill="#cff68a">${goal ? 'GOAL  /  LIVE SCORE UPDATED' : 'SECOND HALF'}</text>
    <rect x="42" y="467" width="396" height="45" rx="5" fill="${offline ? '#f9bf9d' : '#cbddbe'}"/>
    <text x="240" y="496" text-anchor="middle" font-family="monospace" font-size="18" fill="#152a20">Server B · ${offline ? 'offline' : 'online'}</text>`;
}

function fieldGuide(t) {
  const reveal = clamp((t - .28) / .14);
  const highlight = clamp((t - .44) / .20);
  return `
    <rect width="480" height="640" fill="#e1d6bf"/>
    <g transform="rotate(-3 240 320)">
      <rect x="57" y="77" width="365" height="479" fill="#bbad97"/>
      <rect x="49" y="71" width="365" height="479" fill="#fdf7e8" stroke="#a99c85"/>
      <g font-family="Georgia,serif" fill="#243f42">
        <text x="76" y="137" font-size="17" letter-spacing="2">FIELD TRIP  /  ITINERARY</text>
        <text x="76" y="218" font-size="43">Departure</text>
        <rect x="73" y="265" width="${296*highlight}" height="34" fill="#f4d364"/>
        <text x="80" y="290" font-size="22">8:15 AM · Bus departs</text>
        <text x="80" y="348" font-size="21">9:00 AM · Museum doors</text>
        <text x="80" y="406" font-size="21">12:30 PM · Courtyard lunch</text>
        <text x="380" y="519" text-anchor="end" font-size="19">7 / 12</text>
      </g>
      <g opacity="${1-reveal}" transform="translate(${-70*reveal} 0)">
        <rect x="49" y="71" width="365" height="479" fill="#295a59"/>
        <text x="80" y="149" font-size="18" letter-spacing="2" fill="#deeee3">CLASS FIELD GUIDE</text>
        <g fill="#fff3d5" font-family="Georgia,serif" font-size="60"><text x="78" y="239">Museum</text><text x="78" y="307">day trip</text></g>
        <g fill="none" stroke="#d9c793" stroke-width="5"><path d="m101 383 124-45 124 45z M105 452h241 M99 463h252 M120 393v48m26-48v48m26-48v48m26-48v48m26-48v48m26-48v48m26-48v48m26-48v48m26-48v48"/></g>
        <text x="80" y="519" font-size="18" fill="#e6efde">12 pages</text>
      </g>
    </g>
    <rect x="43" y="552" width="394" height="55" rx="14" fill="#fffdf7" stroke="#a6a08f"/>
    <text x="240" y="587" text-anchor="middle" font-size="22" fill="#243f42">When does the bus leave?</text>`;
}

const drawings = { scoreboard, 'field-guide': fieldGuide };

export function openingSvg(art, progress) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 640" width="100%" height="100%" font-family="Segoe UI, sans-serif" aria-hidden="true">${drawings[art](progress)}</svg>`;
}

export function createOpeningLayer(slot) {
  const layer = document.createElement('div');
  layer.className = 'short-opening';
  slot.appendChild(layer);
  let previousFrame = -1;
  return (sample) => {
    layer.hidden = !sample.phase.art;
    if (layer.hidden) {
      previousFrame = -1;
      return;
    }
    const frame = Math.floor(sample.localT * sample.phase.duration * .012);
    if (frame === previousFrame) return;
    previousFrame = frame;
    layer.dataset.art = sample.phase.art;
    layer.innerHTML = openingSvg(sample.phase.art, sample.localT);
  };
}
