import { shortScenes } from './short-scenes.js';

// A line for the viewer, a conversational read for the presenter. Leave a
// little space at the end of each shot for the answer to land.
export function beat(id, seconds, caption, voiceover, art) {
  const scene = art ? null : shortScenes[id]();
  // A staged caption uses [start, reduced-motion still, text] on the same
  // normalized clock as the artwork. Keep the opening line as the fallback.
  const captions = Array.isArray(caption)
    ? caption.map(([at, still, text]) => ({ at, still, text }))
    : undefined;
  return { id, caption: captions?.[0].text ?? caption, captions, voiceover, art, scene,
    duration: seconds * 1000 - 300, holdMs: 300 };
}

export function lesson(id, category, title, phases, terms) {
  // Keep the last real diagram under a cutaway so its camera and entities
  // survive the cut. The opening shot preloads the first diagram.
  let background = phases.find(phase => phase.scene).scene;
  for (const phase of phases) {
    background = phase.scene ?? background;
    phase.scene = background;
  }
  return {
    id, category, title, aspect: '9:16',
    steps: [{
      title, short: title, layer: category, terms,
      diagram: { ariaLabel: title, phases, endHoldMs: 200 },
    }],
  };
}
