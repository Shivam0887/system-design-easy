import { createTimeline } from '../diagram/timeline.js';
import { buildDnsShot } from './dns.js';
import './dns.css';

export function mountDnsShot(slot, spec, options) {
  const picture = buildDnsShot(slot);
  const voice = new Audio(import.meta.env.BASE_URL + 'media/dns/lookup.wav');
  voice.playbackRate = options.speed;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = options.autoplay;
  let audioDenied = false;
  let pendingPlay = false;
  const clock = createTimeline(spec.phases, {
    ...options,
    endHoldMs: spec.endHoldMs,
    onFrame(sample) {
      const t = sample.elapsedMs / 1000;
      const stills = [2.6, 5.55, 11.4];
      picture.time(reduced.matches ? stills[sample.phaseIndex] : t, false);
      if (Math.abs(voice.currentTime - t) > .17) voice.currentTime = t;
      if (playing && voice.paused && !voice.ended && !audioDenied && !pendingPlay) {
        pendingPlay = true;
        voice.play().catch(error => { if (error.name !== 'AbortError') audioDenied = true; })
          .finally(() => { pendingPlay = false; });
      }
      options.onProgress(sample);
    },
    onStateChange(state) {
      playing = state.playing;
      if (playing) audioDenied = false;
      else voice.pause();
      options.onStateChange(state);
    },
  });
  function setLayout({ scaleMult, offsetY }) {
    const graphic = slot.querySelector('.dns-shot');
    graphic.style.transform = `translateY(${offsetY}px) scale(${scaleMult})`;
  }
  setLayout(options);
  return {
    ...clock, setLayout,
    setSpeed(rate) { voice.playbackRate = rate; clock.setSpeed(rate); },
    deactivate() {
      clock.destroy();
      playing = false;
      voice.pause();
      picture.kill();
    },
  };
}
