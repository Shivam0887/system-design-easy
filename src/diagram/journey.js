import { createTimeline } from './timeline.js';

const icons = {
  home: '<path class="journey-icon__fill" d="M12 33 36 13l24 20v27H12z"/><path d="M7 37 36 13l29 24M31 60V45h10v15M19 37h8v8h-8zM45 37h8v8h-8z"/>',
  library: '<path class="journey-icon__fill" d="m9 29 27-16 27 16zM13 29h46v29H13z"/><path d="M9 59h54M22 35v17m9-17v17m10-17v17m9-17v17M36 20v3"/>',
  browser: '<rect class="journey-icon__fill" x="10" y="13" width="52" height="43" rx="5"/><path d="M10 25h52M17 19h2m4 0h2m4 0h2M21 36h29m-29 8h18M23 61h26"/>',
  page: '<rect class="journey-icon__fill" x="9" y="12" width="54" height="48" rx="5"/><path d="M9 23h54M16 18h3m4 0h2m4 0h2"/><rect x="17" y="30" width="38" height="22" rx="2"/><path d="m17 49 10-9 8 6 9-10 11 12"/><circle cx="33" cy="36" r="2"/>',
  wifi: '<rect class="journey-icon__fill" x="10" y="41" width="52" height="15" rx="5"/><path d="M17 40V30m38 10V30M22 23a22 22 0 0 1 28 0M28 29a13 13 0 0 1 16 0m-9 6h2m-16 13h2m6 0h2m6 0h2"/>',
  server: '<rect class="journey-icon__fill" x="19" y="9" width="34" height="54" rx="6"/><path d="M19 27h34M19 45h34M27 19h2m-2 17h2m-2 17h2m9-34h8m-8 17h8m-8 17h8"/>',
  book: '<path class="journey-icon__fill" d="M36 19c-8-6-18-6-27-3v38c9-3 19-3 27 3 8-6 18-6 27-3V16c-9-3-19-3-27 3z"/><path d="M36 19v38M16 26c5-1 10 0 14 2m-14 7c5-1 10 0 14 2m12-9c4-2 9-3 14-2m-14 11c4-2 9-3 14-2"/>',
  network: '<path d="m16 24 20-9 20 11v22L36 59 16 48zM16 24l20 13 20-11M36 37v22"/><g class="journey-icon__fill"><circle cx="16" cy="24" r="5"/><circle cx="36" cy="15" r="5"/><circle cx="56" cy="26" r="5"/><circle cx="16" cy="48" r="5"/><circle cx="36" cy="37" r="5"/><circle cx="56" cy="48" r="5"/><circle cx="36" cy="59" r="5"/></g>',
  routes: '<path d="M29 28h15m-8 0v22"/><g class="journey-icon__fill"><rect x="8" y="21" width="21" height="15" rx="3"/><rect x="44" y="21" width="21" height="15" rx="3"/><rect x="25" y="49" width="22" height="13" rx="3"/></g><path d="M15 28h7m29 0h7m-25 27h6"/>',
  exchange: '<path d="M13 13v12h46V13M13 59V47h46v12"/><rect class="journey-icon__fill" x="8" y="25" width="56" height="22" rx="4"/><path d="M18 32h7v8h-7zM32 32h8v8h-8zM47 32h7v8h-7z"/>',
  shore: '<path d="M8 54h19l11-9h26M38 54q5-4 10 0t10 0m-26 7q5-4 10 0t10 0"/><path class="journey-icon__fill" d="m11 29 15-11 15 11v17H11z"/><path d="M21 46V34h10v12M7 32l19-14 19 14m-4 9h13v4"/>',
  fibre: '<path class="journey-icon__fill" d="M26 19 57 7a17 17 0 0 1 11 26L36 51z"/><ellipse class="journey-icon__fill" cx="25" cy="39" rx="17" ry="21" transform="rotate(-22 25 39)"/><circle cx="24" cy="39" r="4"/><circle cx="20" cy="30" r="2"/><circle cx="28" cy="48" r="2"/>',
  files: '<path class="journey-icon__fill" d="M15 10h28l11 11v37H15z"/><path d="M43 10v12h11M21 62h38V26M23 30h22m-22 8h19m-19 8h11"/>',
  lock: '<rect class="journey-icon__fill" x="17" y="32" width="38" height="27" rx="5"/><path d="M25 32V22a11 11 0 0 1 22 0v10m-11 13v5"/><circle cx="36" cy="43" r="2"/>',
  letter: '<rect class="journey-icon__fill" x="6" y="16" width="60" height="40" rx="6"/><path d="m8 20 28 20 28-20M9 51l17-18m37 18L46 33"/>',
  photo: '<rect class="journey-icon__fill" x="8" y="13" width="56" height="46" rx="5"/><path d="m9 52 15-16 12 10 12-15 15 19"/><circle cx="30" cy="27" r="4"/>',
  certificate: '<rect class="journey-icon__fill" x="8" y="16" width="56" height="40" rx="5"/><circle cx="25" cy="31" r="5"/><path d="M17 46a8 8 0 0 1 16 0m9-18h14m-14 8h14m-14 8h10"/>',
  packet: '<rect class="journey-icon__fill" x="8" y="18" width="56" height="36" rx="5"/><path d="M30 18v36M16 30h7m-7 10h7m16-10h16m-16 10h12"/>',
};

function element(tag, className, parent) {
  const node = document.createElement(tag);
  node.className = className;
  parent.append(node);
  return node;
}

function drawIcon(parent, name) {
  const node = element('span', 'journey-icon', parent);
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = `<svg viewBox="0 0 72 72">${icons[name]}</svg>`;
  return node;
}

export function mountJourney(container, diagram, options = {}) {
  container.classList.add('journey-slot');
  const board = element('figure', 'journey-board', container);
  board.setAttribute('role', 'img');
  const message = element('div', 'journey-message', board);
  const symbol = element('span', 'journey-message__symbol', message);
  const messageText = element('span', 'journey-message__text', message);
  const graph = element('div', 'journey-graph', board);
  let edges;
  let cards;
  let currentNodes;

  function drawRoute(nodes) {
    if (currentNodes === nodes) return;
    currentNodes = nodes;
    graph.replaceChildren();
    edges = [];
    cards = nodes.map(({ icon, label, tone }, index) => {
      if (index > 0) {
        const link = element('div', 'journey-link', graph);
        const rail = element('div', 'journey-link__rail', link);
        const head = element('span', 'journey-link__head', rail);
        head.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 2 10 6-10 6z"/></svg>';
        const dots = Array.from({ length: 3 }, () => element('span', 'journey-link__packet', rail));
        const edgeLabel = element('span', 'journey-link__label', link);
        edges.push({ link, dots, edgeLabel });
      }
      const card = element('div', 'journey-node', graph);
      card.dataset.tone = tone;
      drawIcon(card, icon);
      element('span', 'journey-node__label', card).textContent = label;
      return card;
    });
  }

  function setLayout({ scaleMult = 1, offsetY = 0 } = {}) {
    container.style.setProperty('--journey-offset', `${offsetY}px`);
    board.style.setProperty('--journey-scale', scaleMult);
  }
  setLayout(options);

  const resize = new ResizeObserver(() => {
    const scrollable = container.scrollHeight > container.clientHeight + 1 ||
      container.scrollWidth > container.clientWidth + 1;
    container.classList.toggle('is-scrollable', scrollable);
    container.tabIndex = scrollable ? 0 : -1;
    if (scrollable) {
      container.setAttribute('role', 'region');
      container.setAttribute('aria-label', 'Scrollable diagram');
    } else {
      container.removeAttribute('role');
      container.removeAttribute('aria-label');
    }
  });
  resize.observe(container);
  resize.observe(board);

  const timeline = createTimeline(diagram.phases, {
    ...options,
    endHoldMs: diagram.endHoldMs ?? 700,
    onPhaseChange(sample) {
      const { direction, symbol: icon, message: text, hopLabels, medium } = sample.phase;
      const nodes = sample.phase.nodes ?? diagram.nodes;
      drawRoute(nodes);
      board.dataset.direction = direction ?? 'still';
      board.dataset.medium = medium ?? 'message';
      symbol.replaceChildren();
      if (icon) drawIcon(symbol, icon);
      symbol.hidden = !icon;
      messageText.textContent = text ?? '';
      message.hidden = !text && !icon;
      const stops = nodes.map((node) => node.label);
      if (direction === 'back') stops.reverse();
      board.setAttribute('aria-label', direction
        ? `${stops.join(' to ')}. ${[text, ...(hopLabels ?? [])].filter(Boolean).join('. ')}`
        : `${stops.join(' and ')}. ${text ?? ''}`);
      cards.forEach((card, index) => {
        const sender = direction === 'back' ? cards.length - 1 : 0;
        card.classList.toggle('is-sender', Boolean(direction) && index === sender);
        card.classList.toggle('is-receiver', Boolean(direction) && index === cards.length - 1 - sender);
      });
      edges.forEach(({ edgeLabel }, index) => {
        edgeLabel.textContent = hopLabels?.[index] ?? '';
        edgeLabel.hidden = !edgeLabel.textContent;
      });
      options.onPhaseChange?.(sample);
    },
    onFrame(sample) {
      const { direction, packets = 1 } = sample.phase;
      const tail = (packets - 1) * 0.24;
      const distance = sample.localT * (edges.length + tail);
      edges.forEach(({ link, dots }, index) => {
        const hop = direction === 'back' ? edges.length - 1 - index : index;
        link.classList.toggle('is-in-use', Boolean(direction) && distance >= hop);
        dots.forEach((dot, n) => {
          const position = distance - hop - n * 0.24;
          const visible = direction && n < packets && position > 0 && position < 1;
          dot.hidden = !visible;
          if (visible) {
            const progress = direction === 'back' ? 1 - position : position;
            dot.style.setProperty('--travel', `${progress * 100}%`);
          }
        });
      });
      options.onProgress?.(sample);
    },
  });

  return {
    ...timeline,
    setLayout,
    deactivate() {
      resize.disconnect();
      timeline.destroy();
    },
  };
}
