export function captionProgress(sample) {
  const words = sample.phase.caption.trim().split(/\s+/);
  const duration = sample.phase.duration;
  const elapsed = sample.localT * duration;
  const progress = Math.max(0, Math.min(1, (elapsed - 300) / Math.max(1, duration - 700)));
  return { index: Math.min(words.length - 1, Math.floor(progress * words.length)), progress, words };
}
