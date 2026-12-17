export function captionProgress(sample) {
  const { captionCue, captionEnd = 1 } = sample;
  const words = (captionCue?.text ?? sample.phase.caption).trim().split(/\s+/);
  const duration = sample.phase.duration;
  const elapsed = (captionCue ? sample.phaseT : sample.localT) * duration;
  const progress = Math.max(0, Math.min(1, (elapsed - 300) / Math.max(1, duration - 700)));
  // The presenter follows the whole phase, but each viewer caption starts anew.
  const wordT = captionCue ? (sample.phaseT - captionCue.at) / (captionEnd - captionCue.at) : progress;
  return { index: Math.min(words.length - 1, Math.floor(wordT * words.length)), progress, words };
}
