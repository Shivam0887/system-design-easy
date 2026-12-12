import './concept-motion.css';
import { mountDiagram } from './engine.js';
import { captionProgress } from './word-timing.js';

export function mountConcept(container, spec, options = {}) {
  const { cueExamples, showCanvasCues = false, onCuesChange, onPhaseChange, onProgress, ...mountOptions } = options;
  const resolvedCues =
    Array.isArray(cueExamples) && cueExamples.length
      ? cueExamples
      : (spec?.phases || []).map((p) => p.visualCues || []);

  container.replaceChildren();
  const root = document.createElement('div');
  root.className = 'concept-scene';

  const drawing = document.createElement('div');
  drawing.className = 'concept-drawing';

  const examples = document.createElement('div');
  examples.className = 'concept-examples';
  if (!showCanvasCues) examples.hidden = true;

  root.append(drawing, examples);
  container.appendChild(root);

  let lastExamplesKey = '';
  const syncExamples = (phaseIndex) => {
    const raw = resolvedCues[phaseIndex] || [];
    const key = `${phaseIndex}|${raw.map((e) => (typeof e === 'string' ? e : e.label)).join('|')}`;
    if (key === lastExamplesKey) return;
    lastExamplesKey = key;
    onCuesChange?.(raw, phaseIndex);
    if (!showCanvasCues) return;

    examples.replaceChildren();
    raw.forEach((item, i) => {
      const card = document.createElement('div');
      card.className = 'concept-example';
      card.style.setProperty('--cue-delay', `${i * 75}ms`);
      if (typeof item === 'string') {
        card.textContent = item;
      } else {
        card.textContent = item.label || '';
        if (item.sub) {
          const small = document.createElement('span');
          small.className = 'concept-example-sub';
          small.textContent = item.sub;
          card.appendChild(small);
        }
      }
      examples.appendChild(card);
    });
  };

  const controller = mountDiagram(drawing, spec, {
    ...mountOptions,
    onPhaseChange(sample) {
      const idx = typeof sample === 'number' ? sample : sample?.phaseIndex ?? 0;
      syncExamples(idx);
      onPhaseChange?.(sample);
    },
    onProgress(sample) {
      if (!sample) return;
      if (sample.phaseIndex != null) syncExamples(sample.phaseIndex);
      onProgress?.({ ...sample, caption: captionProgress(sample) });
    },
  });

  syncExamples(mountOptions.initialPhase ?? 0);
  return controller;
}
