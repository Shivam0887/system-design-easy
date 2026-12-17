/*============================================================================
  TIMELINE - Deterministic sequential phase clock for diagram flows.
  Provides eased phase progress and clamped delta time for 60fps smooth
  exponential interpolation across phase transitions.
============================================================================*/

import { clamp } from './iso.js';

export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeInOutCubic = (t) => {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};

/**
 * Create a deterministic phase timeline clock.
 * @param {Array} phases - [{ id, duration, holdMs, caption }]
 */
export function createTimeline(
  phases,
  {
    autoplay = true,
    speed = 1,
    endHoldMs = 700,
    onFrame,
    onPhaseChange,
    onComplete,
    onStateChange,
  } = {},
) {
  const safePhases = phases.length
    ? phases
    : [{ id: 'idle', duration: 2000, holdMs: 400, caption: '' }];

  const windows = [];
  let cursor = 0;
  for (let i = 0; i < safePhases.length; i++) {
    const p = safePhases[i];
    const activeMs = Math.max(400, Number(p.duration) || 2400);
    const holdMs = Math.max(0, Number(p.holdMs ?? 500));
    const totalMs = activeMs + holdMs;
    windows.push({
      index: i,
      phase: p,
      startMs: cursor,
      activeEndMs: cursor + activeMs,
      endMs: cursor + totalMs,
      activeMs,
      totalMs,
    });
    cursor += totalMs;
  }

  const sequenceMs = cursor;
  const finishMs = sequenceMs + Math.max(150, endHoldMs);

  let elapsedMs = 0;
  let playing = Boolean(autoplay);
  let rate = Number(speed) > 0 ? Number(speed) : 1;
  let rafId = 0;
  let lastNow = 0;
  let lastPhaseIdx = -1;
  let completed = false;
  let disposed = false;

  const reducedQuery =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  function resolveSample(ms, dtSec = 0.016) {
    const clampedMs = clamp(ms, 0, finishMs);
    let win = windows[windows.length - 1];
    for (let i = 0; i < windows.length; i++) {
      if (clampedMs < windows[i].endMs || i === windows.length - 1) {
        win = windows[i];
        break;
      }
    }
    const phaseT = clamp((clampedMs - win.startMs) / win.activeMs, 0, 1);
    const captions = win.phase.captions;
    const captionIndex = captions?.findLastIndex(cue => phaseT >= cue.at);
    const captionCue = captions?.[captionIndex];
    // Reduced motion cuts between authored stills. A jump to the last frame
    // here would expose the outcome before the viewer sees the example.
    const localT = reducedQuery?.matches ? (captionCue?.still ?? 1) : phaseT;
    const easedT = easeInOutCubic(localT);
    const totalProgress = clamp(clampedMs / Math.max(1, sequenceMs), 0, 1);
    return {
      phaseIndex: win.index,
      phaseCount: windows.length,
      phase: win.phase,
      phaseT,
      captionCue,
      captionEnd: captions?.[captionIndex + 1]?.at ?? 1,
      localT,
      easedT,
      totalProgress,
      elapsedMs: clampedMs,
      totalMs: finishMs,
      dtSec,
    };
  }

  function emit(dtSec = 0.016) {
    if (disposed) return;
    const sample = resolveSample(elapsedMs, dtSec);
    if (sample.phaseIndex !== lastPhaseIdx) {
      lastPhaseIdx = sample.phaseIndex;
      onPhaseChange?.(sample);
    }
    onFrame?.(sample);
  }

  function tick(now) {
    if (disposed || !playing) {
      rafId = 0;
      return;
    }
    const rawDtMs = lastNow ? Math.min(50, Math.max(0, now - lastNow)) : 16;
    const dtMs = rawDtMs * rate;
    lastNow = now;
    elapsedMs = Math.min(finishMs, elapsedMs + dtMs);
    emit(rawDtMs / 1000);

    if (elapsedMs >= finishMs) {
      playing = false;
      completed = true;
      rafId = 0;
      onStateChange?.({ playing: false, completed: true });
      onComplete?.();
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (disposed || rafId || !playing) return;
    lastNow = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastNow = 0;
  }

  function play() {
    if (disposed) return;
    if (completed || elapsedMs >= finishMs) {
      elapsedMs = 0;
      completed = false;
      lastPhaseIdx = -1;
    }
    playing = true;
    onStateChange?.({ playing: true, completed: false });
    emit(0.016);
    startLoop();
  }

  function pause() {
    if (disposed) return;
    playing = false;
    stopLoop();
    onStateChange?.({ playing: false, completed });
  }

  function restart() {
    if (disposed) return;
    elapsedMs = 0;
    completed = false;
    lastPhaseIdx = -1;
    playing = true;
    onStateChange?.({ playing: true, completed: false });
    emit(0.016);
    startLoop();
  }

  function seekPhase(index) {
    if (disposed) return;
    const safeIdx = clamp(index, 0, windows.length - 1);
    elapsedMs = windows[safeIdx].startMs;
    completed = false;
    lastPhaseIdx = -1;
    emit(0.25);
    if (playing) startLoop();
  }

  function setSpeed(nextRate) {
    if (Number.isFinite(nextRate) && nextRate > 0) {
      rate = nextRate;
    }
  }

  function destroy() {
    disposed = true;
    stopLoop();
  }

  // Initial synchronous frame (use dt=0.5 on frame 0 so initial states start settled)
  emit(0.5);
  if (playing) startLoop();

  return {
    play,
    pause,
    toggle: () => (playing ? pause() : play()),
    restart,
    seekPhase,
    setSpeed,
    isPlaying: () => playing,
    isCompleted: () => completed,
    totalDurationMs: finishMs,
    destroy,
  };
}
