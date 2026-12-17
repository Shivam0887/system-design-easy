/*============================================================================
  SYSTEM DESIGN EASY - App Shell & Multi-Format Visual Studio
  Automated 2.5D isometric explainer engine with collapsible sidebar,
  multi-aspect stage framing (Full / 16:9 / 9:16 / 1:1), classroom lecture
  notes drawer, and distraction-free screen recording mode.
============================================================================*/

import { mountDiagram } from './diagram/engine.js';
import { createIllustrationLayer } from './diagram/short-illustrations.js';
import { mountConcept } from './diagram/concept-motion.js';
import { captionProgress } from './diagram/word-timing.js';
import { findLesson, lessons } from './lessons/index.js';
import { mountRecorder } from './recorder/recorder-ui.js';

const Z = (s, el = document) => el.querySelector(s);

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const ASPECT_RATIOS = {
  '16:9': 16 / 9,
  auto: null,
  '4:3': 4 / 3,
  '9:16': 9 / 16,
  '4:5': 4 / 5,
  '1:1': 1,
};
const VALID_SURROUND = new Set(['matte', 'theater', 'flat']);
const VALID_SCALES = [0.85, 0.9, 1, 1.15, 1.3];
const VALID_OFFSETS = [-45, 0, 40];
const VALID_CAPTION_POS = new Set(['bottom', 'top', 'none']);
const VALID_CAPTION_STYLES = new Set(['card', 'minimal', 'contrast']);

const themeNow = () =>
  document.documentElement.dataset.theme === 'dark' || document.documentElement.classList.contains('dark')
    ? 'dark'
    : 'light';

const DEFAULT_STUDIO = {
  explanationVersion: 4,
  aspect: '16:9',
  surround: 'matte',
  borderless: false,
  scaleMult: 1,
  offsetY: 0,
  showHeader: false,
  showBuildsOn: false,
  showPlainEnglish: false,
  showMetrics: true,
  showLegend: true,
  captionPos: 'none',
  captionStyle: 'card',
  showProgress: true,
  showSafeZones: false,
  watermark: '',
  countdownOnPlay: false,
};

function loadStudio(aspect) {
  const defaults = aspect ? { ...DEFAULT_STUDIO, aspect, captionPos: 'bottom' } : DEFAULT_STUDIO;
  const key = aspect ? 'sde:shorts-studio' : 'sde:studio';
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw);
    if (parsed.explanationVersion !== defaults.explanationVersion) {
      Object.assign(parsed, {
        explanationVersion: defaults.explanationVersion,
        aspect: defaults.aspect,
        showHeader: false,
        showBuildsOn: false,
        showPlainEnglish: false,
        showMetrics: true,
        showLegend: true,
        captionPos: defaults.captionPos,
      });
      localStorage.setItem(key, JSON.stringify(parsed));
    }
    const captionPos = VALID_CAPTION_POS.has(parsed.captionPos)
      ? parsed.captionPos
      : parsed.showCaption === false
        ? 'none'
        : defaults.captionPos;
    const rawScale = Number(parsed.scaleMult);
    const rawOffset = Number(parsed.offsetY);
    return {
      explanationVersion: defaults.explanationVersion,
      aspect: Object.hasOwn(ASPECT_RATIOS, parsed.aspect) ? parsed.aspect : defaults.aspect,
      surround: VALID_SURROUND.has(parsed.surround) ? parsed.surround : defaults.surround,
      borderless: typeof parsed.borderless === 'boolean' ? parsed.borderless : defaults.borderless,
      scaleMult: VALID_SCALES.includes(rawScale) ? rawScale : defaults.scaleMult,
      offsetY: VALID_OFFSETS.includes(rawOffset) ? rawOffset : defaults.offsetY,
      showHeader: typeof parsed.showHeader === 'boolean' ? parsed.showHeader : defaults.showHeader,
      showBuildsOn: typeof parsed.showBuildsOn === 'boolean' ? parsed.showBuildsOn : defaults.showBuildsOn,
      showPlainEnglish:
        typeof parsed.showPlainEnglish === 'boolean'
          ? parsed.showPlainEnglish
          : defaults.showPlainEnglish,
      showMetrics: typeof parsed.showMetrics === 'boolean' ? parsed.showMetrics : defaults.showMetrics,
      showLegend: typeof parsed.showLegend === 'boolean' ? parsed.showLegend : defaults.showLegend,
      captionPos,
      captionStyle: VALID_CAPTION_STYLES.has(parsed.captionStyle)
        ? parsed.captionStyle
        : defaults.captionStyle,
      showProgress: typeof parsed.showProgress === 'boolean' ? parsed.showProgress : defaults.showProgress,
      showSafeZones: typeof parsed.showSafeZones === 'boolean' ? parsed.showSafeZones : defaults.showSafeZones,
      watermark: typeof parsed.watermark === 'string' ? parsed.watermark.slice(0, 32) : defaults.watermark,
      countdownOnPlay:
        typeof parsed.countdownOnPlay === 'boolean' ? parsed.countdownOnPlay : defaults.countdownOnPlay,
    };
  } catch {
    return { ...defaults };
  }
}

function saveStudio(studioState) {
  try {
    localStorage.setItem(currentLesson.aspect ? 'sde:shorts-studio' : 'sde:studio', JSON.stringify(studioState));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

function formatTimecode(ms) {
  const sec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function stepDurationMs(stepSpec) {
  const phases = stepSpec.diagram?.phases ?? [];
  const phasesMs = phases.reduce(
    (sum, p) => sum + Math.max(400, Number(p.duration) || 2400) + Math.max(0, Number(p.holdMs ?? 500)),
    0,
  );
  return phasesMs + Math.max(150, stepSpec.diagram?.endHoldMs ?? 700);
}

/*------------------------------------------------------------------------- DOM shell ------------------------------------*/
const app = Z('#app');
const initialTheme = themeNow();
app.innerHTML = `
  <div class="window">
    <header class="topbar">
      <div class="topbar-left">
        <div class="brand" aria-label="System Design Easy">
          <svg class="logo" width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 10.6V15.4M8.2 19.4V15.4H23.8V18.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
            <rect x="9" y="2.4" width="14" height="8.6" rx="2.6" fill="var(--iso-amber-body)" stroke="currentColor" stroke-width="1.5"/>
            <rect x="2" y="19.4" width="12.4" height="9" rx="2.6" fill="var(--iso-blue-body)" stroke="currentColor" stroke-width="1.5"/>
            <rect x="17.6" y="19.4" width="12.4" height="9" rx="2.6" fill="var(--iso-mint-body)" stroke="currentColor" stroke-width="1.5"/>
          </svg>
          <span class="brand__name" id="brand-name">System Design Easy</span>
        </div>

        <button class="sidebar-toggle" id="sidebar-toggle" type="button" title="Collapse sidebar" aria-label="Collapse sidebar" aria-expanded="true">‹</button>
        <span class="topic-crumb" id="topic-crumb"></span>
      </div>

      <div class="spacer"></div>
      <div class="playback" role="group" aria-label="Playback controls">
        <button class="pb-btn pb-btn--primary" id="play-toggle" type="button" title="Play or Pause (Space)"><span class="pb-ico" id="play-icon" aria-hidden="true">⏸</span><span class="pb-label" id="play-label">Pause</span></button>
        <button class="pb-btn" id="restart-btn" type="button" title="Restart step (R)" aria-label="Restart step"><span class="pb-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg></span><span class="pb-label">Restart</span></button>
        <button class="pb-btn is-on" id="autonext-toggle" type="button" aria-pressed="true" title="Automatically advance to the next step"><span class="pb-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg></span><span class="pb-label">Auto-Next: ON</span></button>
        <button class="pb-btn" id="loop-toggle" type="button" aria-pressed="false" title="Loop continuously back to Step 1"><span class="pb-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/></svg></span><span class="pb-label">Loop: OFF</span></button>
        <button class="pb-btn pb-btn--speed" id="speed-btn" type="button" title="Cycle playback speed">1x</button>
        <span class="pb-timer" id="pb-timer">00:00 / 00:00</span>
      </div>

      <div class="topbar-end" id="topbar-end">
        <div class="topbar-actions" id="topbar-actions" role="group" aria-label="More controls">
          <div class="studio-wrap" id="studio-wrap">
            <button class="pb-btn" id="studio-btn" type="button" aria-expanded="false" aria-controls="studio-popover" title="Customize recording format and framing">Format: 16:9</button>
          </div>

          <button class="pb-btn" id="notes-btn" type="button" aria-expanded="false" aria-controls="notes-drawer" title="Show or hide explanation panel (N)">Explanation</button>
          <button class="pb-btn" id="record-btn" type="button" aria-pressed="false" title="Distraction-free recording view (F)">Record View</button>
        </div>
        <button class="theme-btn" id="theme" type="button" title="Switch theme" aria-label="Switch theme">${initialTheme === 'dark' ? '☀️' : '🌙'}</button>
        <button class="mobile-more" id="mobile-more" type="button" aria-label="More controls" aria-expanded="false" aria-controls="topbar-actions">⋮</button>
      </div>

      <div class="studio-scrim" id="studio-scrim" aria-hidden="true" hidden></div>
      <div class="studio-popover" id="studio-popover" role="dialog" aria-label="Recording format and framing">
        <div class="studio-tabs" role="tablist" aria-label="Studio settings sections">
          <button class="studio-tab is-active" type="button" role="tab" aria-selected="true" data-studio-tab="format">Format</button>
          <button class="studio-tab" type="button" role="tab" aria-selected="false" data-studio-tab="record">Recording</button>
        </div>
  
        <div class="studio-pane is-active" data-studio-pane="format">
          <div>
            <span class="studio-sec__label">Horizontal Recording</span>
            <div class="studio-pills studio-pills--3">
              <button class="studio-chip" type="button" data-aspect-opt="16:9">16:9 Widescreen</button>
              <button class="studio-chip" type="button" data-aspect-opt="4:3">4:3 Classic</button>
              <button class="studio-chip" type="button" data-aspect-opt="auto">Full Stage</button>
            </div>
          </div>
  
          <div>
            <span class="studio-sec__label">Vertical &amp; Square</span>
            <div class="studio-pills studio-pills--3">
              <button class="studio-chip" type="button" data-aspect-opt="9:16">9:16 Shorts</button>
              <button class="studio-chip" type="button" data-aspect-opt="4:5">4:5 Feed</button>
              <button class="studio-chip" type="button" data-aspect-opt="1:1">1:1 Square</button>
            </div>
          </div>
  
          <div id="studio-offset-group">
            <span class="studio-sec__label">Vertical Diagram Position</span>
            <div class="studio-pills studio-pills--3">
              <button class="studio-chip" type="button" data-offset-opt="-45">High</button>
              <button class="studio-chip" type="button" data-offset-opt="0">Center</button>
              <button class="studio-chip" type="button" data-offset-opt="40">Low</button>
            </div>
          </div>
  
          <div>
            <span class="studio-sec__label">Diagram Scale</span>
            <div class="studio-pills studio-pills--4">
              <button class="studio-chip" type="button" data-scale-opt="0.85">85%</button>
              <button class="studio-chip" type="button" data-scale-opt="1">100%</button>
              <button class="studio-chip" type="button" data-scale-opt="1.15">115%</button>
              <button class="studio-chip" type="button" data-scale-opt="1.3">130%</button>
            </div>
          </div>
  
          <div>
            <span class="studio-sec__label">Surround Area (Outside Frame)</span>
            <div class="studio-pills studio-pills--3">
              <button class="studio-chip" type="button" data-surround-opt="matte">Matte</button>
              <button class="studio-chip" type="button" data-surround-opt="theater">Theater</button>
              <button class="studio-chip" type="button" data-surround-opt="flat">Flat</button>
            </div>
          </div>
  
          <div class="studio-checks">
            <label class="studio-check">
              <span>Borderless Frame (Clean Crop)</span>
              <input type="checkbox" id="opt-borderless" />
            </label>
            <label class="studio-check" id="safezone-row">
              <span id="safezone-row-label">Broadcast Safe Zone Guide</span>
              <input type="checkbox" id="opt-safezones" />
            </label>
          </div>
        </div>
  
        <div class="studio-pane" data-studio-pane="record">
          <div>
            <span class="studio-sec__label">Phase Caption Placement</span>
            <div class="studio-pills studio-pills--3">
              <button class="studio-chip" type="button" data-caption-pos-opt="bottom">Bottom</button>
              <button class="studio-chip" type="button" data-caption-pos-opt="top">Top</button>
              <button class="studio-chip" type="button" data-caption-pos-opt="none">Hidden</button>
            </div>
          </div>
  
          <div>
            <span class="studio-sec__label">Caption Bar Style</span>
            <div class="studio-pills studio-pills--3">
              <button class="studio-chip" type="button" data-caption-style-opt="card">Card</button>
              <button class="studio-chip" type="button" data-caption-style-opt="minimal">Minimal</button>
              <button class="studio-chip" type="button" data-caption-style-opt="contrast">High Contrast</button>
            </div>
          </div>
  
          <div class="studio-checks">
            <span class="studio-sec__label">On-Screen Overlays</span>
            <label class="studio-check">
              <span>Title &amp; Layer Pill</span>
              <input type="checkbox" id="opt-header" />
            </label>
            <label class="studio-check">
              <span>Live Metrics Chips</span>
              <input type="checkbox" id="opt-metrics" />
            </label>
            <label class="studio-check">
              <span>Flow Legend Bar</span>
              <input type="checkbox" id="opt-legend" />
            </label>
            <label class="studio-check">
              <span>Plain-English Summary</span>
              <input type="checkbox" id="opt-plain" />
            </label>
            <label class="studio-check">
              <span>Context Link ("Builds on...")</span>
              <input type="checkbox" id="opt-builds" />
            </label>
            <label class="studio-check">
              <span>Progress Bar</span>
              <input type="checkbox" id="opt-progress" />
            </label>
            <label class="studio-check">
              <span>3-2-1 Countdown on Record Play</span>
              <input type="checkbox" id="opt-countdown" />
            </label>
          </div>
  
          <div>
            <label class="studio-sec__label" for="opt-watermark">Watermark / Handle Badge</label>
            <input class="studio-input" id="opt-watermark" type="text" maxlength="32" placeholder="@yourhandle (optional)" />
          </div>
        </div>
      </div>
    </header>

    <div class="body">
      <aside class="sidebar" id="sidebar">
        <div class="drawer-nav">
          <div class="tree-root">Topics <span class="tree-root__meta" id="topic-meta"></span></div>
          <nav class="course" id="course-tree"></nav>
        </div>
        <div class="drawer-foot">
          <div class="progress">Progress <span id="progress"></span></div>
        </div>
      </aside>

      <main class="lesson">
        <aside class="notes-drawer" id="notes-drawer" aria-label="Explanation and notes" inert>
          <div class="notes-head">
            <span class="notes-head__title">Explanation</span>
            <button class="notes-close" id="notes-close" type="button" aria-label="Collapse explanation panel">✕</button>
          </div>
          <div class="notes-scroll" id="notes-scroll"></div>
        </aside>

        <div class="stage-column">
          <div class="stage" id="stage-outer" data-surround="matte">
            <div class="stage__viewport" id="stage-viewport" data-aspect="16:9">
              <div class="stage__top-stack" id="stage-top-stack">
                <div class="stage__metrics is-hidden" id="stage-metrics"></div>
                <div class="stage__header" id="stage-header">
                  <div class="stage__meta-row">
                    <span class="stage__step-pill" id="stage-step-pill"></span>
                    <span class="stage__layer-pill" id="stage-layer-pill"></span>
                  </div>
                  <h1 class="stage__title" id="stage-title"></h1>
                  <div class="stage__builds-on" id="stage-builds-on"></div>
                  <div class="stage__plain" id="stage-plain"></div>
                </div>
              </div>

              <div class="stage__watermark is-hidden" id="stage-watermark"></div>
              <button class="stage__fit-btn" id="stage-fit-btn" type="button" hidden title="Reset zoom (Double-click stage to zoom)">Reset Zoom</button>
              <div class="stage__canvas" id="stage"></div>
              <div class="stage__legend is-hidden" id="stage-legend"></div>

              <div class="stage__caption" id="stage-caption" data-pos="bottom" data-style="card" aria-live="polite">
                <span class="stage__phase-num" id="phase-num">1 / 1</span>
                <span class="stage__phase-text" id="phase-text"></span>
                <div class="stage__progress" id="stage-progress">
                  <div class="stage__progress-fill" id="progress-fill"></div>
                </div>
              </div>

              <div class="stage__countdown" id="stage-countdown" aria-hidden="true">
                <div class="stage__countdown-num" id="stage-countdown-num">3</div>
              </div>

              <div class="stage__safezone" id="stage-safezone" aria-hidden="true">
                <div class="safezone-right"></div>
                <div class="safezone-bottom"><span class="safezone-label" id="safezone-label">Safe Zone Guide</span></div>
              </div>
            </div>
          </div>
          <nav class="step-navigation" aria-label="Lesson steps">
            <button class="pb-btn" id="step-prev" type="button">← Previous</button>
            <button class="pb-btn pb-btn--primary" id="step-next" type="button">Next step →</button>
          </nav>
        </div>
      </main>
    </div>

    <div class="record-hud" id="record-hud" role="group" aria-label="Recording controls">
      <button class="pb-btn" id="hud-prev" type="button" title="Previous step">◀ Prev</button>
      <button class="pb-btn pb-btn--primary" id="hud-play" type="button">⏸ Pause</button>
      <button class="pb-btn" id="hud-next" type="button" title="Next step">Next ▶</button>
      <button class="pb-btn" id="hud-exit" type="button" title="Exit Record View (Esc / F)">Exit</button>
    </div>
  </div>
`;

/*------------------------------------------------------------------------- state ----------------------------------------*/
let currentLesson = lessons[0];
const isSingleTake = () => Boolean(currentLesson.seriesPart || currentLesson.singleTake);
let step = 0;
const autoNextByLesson = new Map();
let loop = false;
let speedIdx = 1;
let activeDiagram = null;
let activePhaseIndex = 0;
let outgoingCleanupTimer = 0;
let mountToken = 0;

let studio = loadStudio();
let studioPopoverOpen = false;
let studioTab = 'format';
const sidebarOverlay = window.matchMedia('(max-width: 980px)');
const mobileHeaderOverlay = window.matchMedia('(max-width: 640px)');
let sidebarCollapsed = sidebarOverlay.matches;
let notesOpen = false;
let mobileMenuOpen = false;
let recordMode = false;
let hudIdleTimer = 0;
let countdownTimer = 0;

const currentSpeed = () => SPEEDS[speedIdx];
const stageAspect = () => studio.aspect || '16:9';
const autoNextEnabled = () => autoNextByLesson.get(currentLesson.id) ?? Boolean(currentLesson.autoAdvance);

const lastStep = () => currentLesson.steps.length - 1;

const TONE_STYLE_VARS = {
  blue: '--pill-bg:var(--iso-blue-badge);--pill-stroke:var(--iso-blue-stroke);--pill-text:var(--iso-blue-text)',
  mint: '--pill-bg:var(--iso-mint-badge);--pill-stroke:var(--iso-mint-stroke);--pill-text:var(--iso-mint-text)',
  amber: '--pill-bg:var(--iso-amber-badge);--pill-stroke:var(--iso-amber-stroke);--pill-text:var(--iso-amber-text)',
  coral: '--pill-bg:var(--iso-coral-badge);--pill-stroke:var(--iso-coral-stroke);--pill-text:var(--iso-coral-text)',
  violet: '--pill-bg:var(--iso-violet-badge);--pill-stroke:var(--iso-violet-stroke);--pill-text:var(--iso-violet-text)',
  stone: '--pill-bg:var(--iso-stone-badge);--pill-stroke:var(--iso-stone-stroke);--pill-text:var(--iso-stone-text)',
};

function getLessonTimelineOffsets(lessonItem) {
  const offsets = [];
  let sum = 0;
  for (const s of lessonItem.steps) {
    offsets.push(sum);
    sum += stepDurationMs(s);
  }
  return { offsets, totalMs: sum };
}

/*------------------------------------------------------------------------- viewport & studio layout ---------------------*/
function layoutStageViewport() {
  const outer = Z('#stage-outer');
  const vp = Z('#stage-viewport');
  if (!outer || !vp) return;

  const aspect = stageAspect();
  const fullLabel = ASPECT_LABELS[aspect];
  Z('#studio-btn').textContent = fullLabel;

  const ratio = ASPECT_RATIOS[aspect];
  if (!ratio) {
    vp.style.width = '';
    vp.style.height = '';
    vp.classList.remove('is-framed');
    const isNowPortrait = outer.clientWidth > 0 && outer.clientHeight >= outer.clientWidth;
    vp.dataset.autoPortrait = isNowPortrait ? 'true' : 'false';
    return;
  }
  delete vp.dataset.autoPortrait;

  const pad = recordMode ? (studio.borderless ? 0 : 10) : window.innerWidth <= 640 ? 8 : 14;
  const availW = Math.max(1, outer.clientWidth - pad);
  const availH = Math.max(1, outer.clientHeight - pad);
  let w;
  let h;
  if (availW / availH >= ratio) {
    h = availH;
    w = h * ratio;
  } else {
    w = availW;
    h = w / ratio;
  }
  vp.style.width = `${Math.floor(w)}px`;
  vp.style.height = `${Math.floor(h)}px`;
  vp.classList.add('is-framed');
}

const stageResizeObserver = new ResizeObserver(layoutStageViewport);
stageResizeObserver.observe(Z('#stage-outer'));

const ASPECT_LABELS = {
  auto: 'Format: Full',
  '16:9': 'Format: 16:9',
  '9:16': 'Format: 9:16',
  '4:5': 'Format: 4:5',
  '4:3': 'Format: 4:3',
  '1:1': 'Format: 1:1',
};

function applyStudioUI() {
  const outer = Z('#stage-outer');
  const vp = Z('#stage-viewport');
  const activeStep = currentLesson.steps[step];

  outer.dataset.surround = studio.surround;
  const aspect = stageAspect();
  vp.dataset.aspect = aspect;
  vp.classList.toggle('is-borderless', studio.borderless);
  layoutStageViewport();

  Z('#stage-header').classList.toggle('is-hidden', !studio.showHeader);
  Z('#stage-builds-on').classList.toggle(
    'is-hidden',
    !studio.showBuildsOn || !activeStep?.buildsOn,
  );
  Z('#stage-plain').classList.toggle(
    'is-hidden',
    !studio.showPlainEnglish || !activeStep?.plainEnglish,
  );
  Z('#stage-metrics').classList.toggle('is-hidden', !studio.showMetrics || !Z('#stage-metrics').children.length);
  Z('#stage-legend').classList.toggle('is-hidden', !studio.showLegend || !Z('#stage-legend').children.length);

  const captionEl = Z('#stage-caption');
  const topStack = Z('#stage-top-stack');
  const countdownEl = Z('#stage-countdown');
  captionEl.dataset.pos = studio.captionPos === 'top' ? 'top' : 'bottom';
  captionEl.dataset.style = studio.captionStyle;
  captionEl.classList.toggle('is-hidden', studio.captionPos === 'none');
  if (studio.captionPos === 'top' && topStack && captionEl.parentElement !== topStack) {
    topStack.appendChild(captionEl);
  } else if (studio.captionPos !== 'top' && captionEl.parentElement !== vp) {
    vp.insertBefore(captionEl, countdownEl || null);
  }

  Z('#stage-progress').classList.toggle('is-hidden', !studio.showProgress);

  const offsetGroup = Z('#studio-offset-group');
  const vpEl = Z('#stage-viewport');
  const isPortrait = aspect === '9:16' || aspect === '4:5' || (aspect === 'auto' && vpEl?.dataset.autoPortrait === 'true');
  if (offsetGroup) offsetGroup.hidden = isPortrait;
  const safeEl = Z('#stage-safezone');
  safeEl.classList.toggle('is-visible', studio.showSafeZones);
  safeEl.dataset.orientation = isPortrait ? 'portrait' : 'horizontal';
  Z('#safezone-row').style.display = 'flex';
  Z('#safezone-row-label').textContent = isPortrait ? 'Portrait Safe Zone Guide' : 'Horizontal Broadcast Safe Zone';
  Z('#safezone-label').textContent = isPortrait ? 'Shorts / Reels Safe Zone' : '16:9 Broadcast Title Safe Zone';

  const watermarkText = studio.watermark.trim();
  const watermarkEl = Z('#stage-watermark');
  watermarkEl.textContent = watermarkText;
  watermarkEl.classList.toggle('is-hidden', !watermarkText);

  document.querySelectorAll('[data-studio-tab]').forEach((btn) => {
    const active = btn.dataset.studioTab === studioTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('[data-studio-pane]').forEach((pane) => {
    pane.classList.toggle('is-active', pane.dataset.studioPane === studioTab);
  });

  document.querySelectorAll('[data-aspect-opt]').forEach((btn) => {
    const selected = btn.dataset.aspectOpt === aspect;
    btn.classList.toggle('is-active', selected);
    btn.hidden = false;
  });
  document.querySelectorAll('[data-offset-opt]').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.offsetOpt) === studio.offsetY);
  });
  document.querySelectorAll('[data-scale-opt]').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.scaleOpt) === studio.scaleMult);
  });
  document.querySelectorAll('[data-surround-opt]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.surroundOpt === studio.surround);
  });
  document.querySelectorAll('[data-caption-pos-opt]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.captionPosOpt === studio.captionPos);
  });
  document.querySelectorAll('[data-caption-style-opt]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.captionStyleOpt === studio.captionStyle);
  });

  Z('#opt-borderless').checked = studio.borderless;
  Z('#opt-safezones').checked = studio.showSafeZones;
  Z('#opt-header').checked = studio.showHeader;
  Z('#opt-metrics').checked = studio.showMetrics;
  Z('#opt-legend').checked = studio.showLegend;
  Z('#opt-plain').checked = studio.showPlainEnglish;
  Z('#opt-builds').checked = studio.showBuildsOn;
  Z('#opt-progress').checked = studio.showProgress;
  Z('#opt-countdown').checked = studio.countdownOnPlay;

  const wmInput = Z('#opt-watermark');
  if (wmInput && document.activeElement !== wmInput) {
    wmInput.value = studio.watermark;
  }
}

function updateStudio(patch) {
  studio = { ...studio, ...patch };
  saveStudio(studio);
  applyStudioUI();
  activeDiagram?.setLayout({ ...studio, aspect: stageAspect() });
}

/*------------------------------------------------------------------------- render helpers -------------------------------*/
function syncSidebarState() {
  document.documentElement.classList.toggle('sidebar-collapsed', sidebarCollapsed);
  const toggleBtn = Z('#sidebar-toggle');
  toggleBtn.textContent = sidebarCollapsed ? '›' : '‹';
  toggleBtn.title = sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
  toggleBtn.setAttribute('aria-label', toggleBtn.title);
  toggleBtn.setAttribute('aria-expanded', String(!sidebarCollapsed));
  if (!sidebarCollapsed) Z('#course-tree [aria-current="step"]')?.scrollIntoView({ block: 'nearest' });
  requestAnimationFrame(layoutStageViewport);
}

function syncPlayButtons(playing, completed = false) {
  const icon = playing ? '⏸' : completed ? '↻' : '▶';
  const label = playing ? 'Pause' : completed ? 'Replay' : 'Play';
  const playBtn = Z('#play-toggle');
  Z('#play-icon').textContent = icon;
  Z('#play-label').textContent = label;
  playBtn.setAttribute('aria-label', label);
  playBtn.classList.toggle('is-playing', playing);
  Z('#hud-play').textContent = `${icon} ${label}`;
}

function syncPlaybackToggles() {
  const autoNext = autoNextEnabled();
  const autoBtn = Z('#autonext-toggle');
  autoBtn.querySelector('.pb-label').textContent = `Auto-Next: ${autoNext ? 'ON' : 'OFF'}`;
  autoBtn.setAttribute('aria-label', `Auto-Next: ${autoNext ? 'On' : 'Off'}`);
  autoBtn.classList.toggle('is-on', autoNext);
  autoBtn.setAttribute('aria-pressed', String(autoNext));

  const loopBtn = Z('#loop-toggle');
  loopBtn.querySelector('.pb-label').textContent = `Loop: ${loop ? 'ON' : 'OFF'}`;
  loopBtn.setAttribute('aria-label', `Loop: ${loop ? 'On' : 'Off'}`);
  loopBtn.classList.toggle('is-on', loop);
  loopBtn.setAttribute('aria-pressed', String(loop));

  const speedBtn = Z('#speed-btn');
  speedBtn.textContent = `${currentSpeed()}x`;
  speedBtn.setAttribute('aria-label', `Playback speed: ${currentSpeed()}x`);
}

function updateTimerDisplay(stepElapsedMs = 0) {
  const { offsets, totalMs } = getLessonTimelineOffsets(currentLesson);
  const elapsed = (offsets[step] ?? 0) + stepElapsedMs;
  Z('#pb-timer').textContent = `${formatTimecode(elapsed)} / ${formatTimecode(totalMs)}`;
}

let captionWords = [];
let asideCaptionWords = [];
let highlightedWord = -1;

function buildWordSpans(text) {
  return String(text || '')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const span = document.createElement('span');
      span.className = 'caption-word';
      span.textContent = word;
      return span;
    });
}

function updateAsideCues(cues = []) {
  const el = Z('#aside-cues');
  if (!el) return;
  if (!cues.length) {
    el.replaceChildren();
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.replaceChildren(
    ...cues.map((item) => {
      const chip = document.createElement('span');
      chip.className = 'aside-cue-chip';
      chip.textContent = typeof item === 'string' ? item : item.label || '';
      return chip;
    }),
  );
}

let activeCaptionCue;
function updateViewerCaption(sample) {
  activeCaptionCue = sample.captionCue;
  captionWords = buildWordSpans(activeCaptionCue?.text ?? sample.phase.caption);
  Z('#phase-text').replaceChildren(...captionWords.flatMap((span, index) => (index ? [' ', span] : [span])));
  highlightedWord = -1;
}

function updatePhaseCaption(sample) {
  const numEl = Z('#phase-num');
  const asideNumEl = Z('#aside-phase-num');
  const asideTxtEl = Z('#aside-phase-text');
  const numText = `${sample.phaseIndex + 1} / ${sample.phaseCount}`;

  numEl.textContent = numText;
  numEl.dataset.single = String(sample.phaseCount === 1);
  if (asideNumEl) asideNumEl.textContent = numText;

  updateViewerCaption(sample);

  if (asideTxtEl) {
    asideCaptionWords = buildWordSpans(sample.phase.voiceover || sample.phase.caption);
    asideTxtEl.replaceChildren(...asideCaptionWords.flatMap((span, index) => (index ? [' ', span] : [span])));
  }
  activePhaseIndex = sample.phaseIndex;
  document.querySelectorAll('.notes-phase-btn').forEach((btn, idx) => {
    btn.classList.toggle('is-active', idx === activePhaseIndex);
  });
}

const expandedLessons = new Set();
function renderSidebar() {
  const tree = Z('#course-tree');
  tree.replaceChildren();
  Z('#topic-meta').textContent = `${lessons.length} ${lessons.length === 1 ? 'topic' : 'topics'}`;

  const sections = new Map();
  lessons.forEach((lessonItem) => {
    if (!sections.has(lessonItem.category)) {
      const section = document.createElement('section');
      const heading = document.createElement('h3');
      heading.className = 'course-category';
      heading.textContent = lessonItem.category;
      section.appendChild(heading);
      tree.appendChild(section);
      sections.set(lessonItem.category, section);
    }
    const section = sections.get(lessonItem.category);
    const isCurrentLesson = lessonItem.id === currentLesson.id;
    const hasSteps = lessonItem.steps.length > 1;
    const expanded = hasSteps && expandedLessons.has(lessonItem.id);
    const mod = document.createElement('div');
    mod.className = `mod${expanded ? ' is-open' : ''}`;

    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'mod__head';
    head.textContent = lessonItem.title;
    if (lessonItem.subtitle) {
      const sub = document.createElement('span');
      sub.className = 'mod__subtitle';
      sub.textContent = lessonItem.subtitle;
      head.append(sub);
    }
    if (isCurrentLesson) head.setAttribute('aria-current', 'page');
    if (hasSteps) {
      head.insertAdjacentHTML('beforeend', '<span class="mod__chev" aria-hidden="true">▾</span>');
      head.setAttribute('aria-expanded', String(expanded));
    }
    head.addEventListener('click', () => {
      if (hasSteps) {
        if (expanded && isCurrentLesson) expandedLessons.delete(lessonItem.id);
        else expandedLessons.add(lessonItem.id);
      }
      if (lessonItem.id !== currentLesson.id) {
        selectLesson(lessonItem.id, 0);
      } else if (hasSteps) {
        renderSidebar();
        tree.querySelector('[aria-current="page"]')?.focus();
      }
      if (!hasSteps && sidebarOverlay.matches) {
        sidebarCollapsed = true;
        syncSidebarState();
      }
    });
    section.appendChild(mod);
    mod.appendChild(head);
    if (!expanded) return;
    const body = document.createElement('div');
    body.className = 'mod__body';
    const list = document.createElement('div');
    list.className = 'mod__lessons';

    lessonItem.steps.forEach((s, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const activeStep = isCurrentLesson && i === step;
      btn.className = `step-link${activeStep ? ' is-current' : ''}`;
      if (activeStep) btn.setAttribute('aria-current', 'step');
      btn.innerHTML = `<span class="step-link__no">${String(i + 1).padStart(2, '0')}</span><span>${s.short}</span>`;
      btn.addEventListener('click', () => {
        if (lessonItem.id !== currentLesson.id) {
          selectLesson(lessonItem.id, i);
        } else {
          go(i, { autoplay: true });
        }
        if (window.innerWidth <= 980) {
          sidebarCollapsed = true;
          syncSidebarState();
        }
      });
      list.appendChild(btn);
    });

    body.appendChild(list);
    mod.appendChild(body);
  });

  Z('#progress').textContent = `${step + 1} / ${currentLesson.steps.length}`;
  if (!sidebarCollapsed) tree.querySelector('[aria-current="step"]')?.scrollIntoView({ block: 'nearest' });
}

const LEGEND_INFO = {
  req: { cls: 'lg--req', label: 'request' },
  res: { cls: 'lg--res', label: 'response' },
  slow: { cls: 'lg--slow', label: 'slow' },
  heavy: { cls: 'lg--heavy', label: 'large payload' },
  write: { cls: 'lg--write', label: 'write / sync' },
  ping: { cls: 'lg--ping', label: 'heartbeat / ARP' },
  fail: { cls: 'lg--fail', label: 'dropped / blocked', sym: '×' },
  msg: { cls: 'lg--msg', label: 'message' },
};

function renderStageHeader(s) {
  const stepNo = String(step + 1).padStart(2, '0');
  const total = String(currentLesson.steps.length).padStart(2, '0');
  Z('#stage-step-pill').textContent = currentLesson.seriesPart
    ? `PART ${currentLesson.seriesPart}` : isSingleTake() ? '' : `STEP ${stepNo} / ${total}`;

  const layerEl = Z('#stage-layer-pill');
  layerEl.textContent = s.layer || '';
  layerEl.classList.toggle('is-hidden', !s.layer);
  layerEl.setAttribute('style', TONE_STYLE_VARS[s.layerTone] ?? TONE_STYLE_VARS.blue);

  const metricsEl = Z('#stage-metrics');
  if (s.metrics && typeof s.metrics === 'object') {
    const chips = Object.entries(s.metrics).map(([k, v]) => {
      const chip = document.createElement('span');
      chip.className = 'mchip mchip--flash';
      const lbl = document.createElement('span');
      lbl.className = 'mchip__l';
      lbl.textContent = k;
      const val = document.createElement('span');
      val.className = 'mchip__v mchip__v--in';
      val.textContent = String(v);
      chip.append(lbl, val);
      return chip;
    });
    metricsEl.replaceChildren(...chips);
    metricsEl.classList.toggle('is-hidden', !studio.showMetrics || !chips.length);
  } else {
    metricsEl.replaceChildren();
    metricsEl.classList.add('is-hidden');
  }

  const legendEl = Z('#stage-legend');
  const legendSpec = s.legend || currentLesson.legend || [];
  if (legendSpec.length) {
    const items = legendSpec.map((item) => {
      const [key, custom] = Array.isArray(item) ? item : [item, null];
      const info = LEGEND_INFO[key] || LEGEND_INFO.req;
      const span = document.createElement('span');
      span.className = 'legend-item';
      const dot = document.createElement('span');
      dot.className = `lg ${info.cls}`;
      if (info.sym) dot.textContent = info.sym;
      span.append(dot, document.createTextNode(custom || info.label));
      return span;
    });
    legendEl.replaceChildren(...items);
    legendEl.classList.toggle('is-hidden', !studio.showLegend);
  } else {
    legendEl.replaceChildren();
    legendEl.classList.add('is-hidden');
  }

  Z('#stage-title').textContent = currentLesson.subtitle || s.title || s.short;
  const buildsEl = Z('#stage-builds-on');
  buildsEl.textContent = s.buildsOn || '';
  buildsEl.classList.toggle('is-hidden', !studio.showBuildsOn || !s.buildsOn);

  const plainEl = Z('#stage-plain');
  plainEl.textContent = s.plainEnglish || '';
  plainEl.classList.toggle('is-hidden', !studio.showPlainEnglish || !s.plainEnglish);
}

function renderNotesDrawer(s) {
  const scroll = Z('#notes-scroll');
  const seenPanelTitles = new Set();
  const panelCards = [];
  const collectPanels = (sceneObj) => {
    for (const ent of Object.values(sceneObj?.entities || {})) {
      if (ent?.type === 'panel' && !seenPanelTitles.has(ent.title)) {
        seenPanelTitles.add(ent.title);
        panelCards.push(ent);
      }
    }
  };
  collectPanels(s.diagram?.scene);
  for (const ph of s.diagram?.phases || []) collectPanels(ph.scene);
  const diagramTables = [
    ...(s.diagram?.nodes?.filter((node) => node.type === 'tableCard' && !node.keepOnStage) ?? []),
    ...panelCards.map((p) => ({
      title: p.title,
      bars: p.chart === 'bars' ? p.bars : null,
      rows: (p.lines || []).map((l) => {
        const clean = l.replace(/^[=#!] /, '').replace(/\*\*/g, '');
        const parts = clean.split(/\s{2,}/);
        return parts.length > 1 ? { k: parts[0], v: parts.slice(1).join(' ') } : { k: '', v: clean };
      }),
    })),
  ];
  const cardTable = (card) => {
    const rowsHtml = card.rows?.length
      ? `<tbody>${card.rows.map((row) => (row.k ? `<tr><th scope="row">${row.k}</th><td>${row.v}</td></tr>` : `<tr><td colspan="2">${row.v}</td></tr>`)).join('')}</tbody>`
      : '';
    const barsHtml = card.bars?.length
      ? `<div class="aside-bars">${card.bars
          .map(
            (b) => `<div class="aside-bar-row">
              <span class="aside-bar-label">${b.label}</span>
              <span class="aside-bar-track"><span class="aside-bar-fill" style="left:${Math.round((b.from || 0) * 100)}%;width:${Math.max(4, Math.round(((b.to ?? 1) - (b.from || 0)) * 100))}%;background:${b.tone === 'green' ? '#9FD28F' : b.tone === 'blue' ? '#A9C5E8' : b.tone === 'amber' ? '#EFB041' : '#CBBAE6'}"></span></span>
              <span class="aside-bar-note">${b.note || ''}</span>
            </div>`,
          )
          .join('')}</div>`
      : '';
    return `
      <table class="notes-table">
        <caption>${card.title}</caption>
        ${rowsHtml}
      </table>
      ${barsHtml}`;
  };
  const diagramTablesHtml = diagramTables.length ? `
    <details class="notes-diagram-reference" open>
      <summary>Quick Reference</summary>
      ${diagramTables.map(cardTable).join('')}
    </details>` : '';
  const metricsHtml = s.metrics
    ? `<div class="notes-metrics">${Object.entries(s.metrics)
        .map(([k, v]) => `<span class="notes-metric"><b>${k}</b>${v}</span>`)
        .join('')}</div>`
    : '';

  const renderTerms = (terms) => terms?.length
    ? `<div>
        <h3 class="notes-section-title">Key Terms</h3>
        <div class="notes-terms">${terms
          .map((t) => `<div class="notes-term"><strong>${t.term}</strong>${t.summary}</div>`)
          .join('')}</div>
      </div>`
    : '';

  const renderTable = (table) => table
    ? `<div>
        <h3 class="notes-section-title">Reference Table</h3>
        <table class="notes-table">
          <thead><tr>${table.headers.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
          <tbody>${table.rows
            .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
            .join('')}</tbody>
        </table>
      </div>`
    : '';

  const phases = s.diagram?.phases ?? [];
  let elapsed = 0;
  const markers = phases.map((phase, i) => {
    const marker = isSingleTake() ? formatTimecode(elapsed) : `${i + 1}.`;
    elapsed += phase.duration + phase.holdMs;
    return marker;
  });
  const phasesHtml = phases.length
    ? `<div>
        <h3 class="notes-section-title">${phases[0].voiceover ? 'Presenter script' : 'Scene beats'}</h3>
        <div class="notes-phases">${phases
          .map(
            (p, idx) =>
              `<button class="notes-phase-btn${idx === activePhaseIndex ? ' is-active' : ''}" type="button" data-jump-phase="${idx}">
                <span class="notes-phase-no">${markers[idx]}</span>
                <span>${p.voiceover || p.caption}</span>
              </button>`,
          )
          .join('')}</div>
      </div>`
    : '';

  const stepNo = String(step + 1).padStart(2, '0');
  const total = String(currentLesson.steps.length).padStart(2, '0');
  const layerBadge = s.layer ? `<span class="aside-layer-badge" style="${TONE_STYLE_VARS[s.layerTone] ?? TONE_STYLE_VARS.blue}">${s.layer}</span>` : '';

  scroll.innerHTML = `
    <div class="aside-meta">
      ${isSingleTake() ? '' : `<span class="aside-step-badge">STEP ${stepNo} / ${total}</span>`}
      ${layerBadge}
    </div>
    <h2 class="notes-title">${s.title || s.short}</h2>
    ${s.plainEnglish ? `<div class="aside-analogy">${s.plainEnglish}</div>` : ''}
    ${s.buildsOn ? `<div class="notes-builds">${s.buildsOn}</div>` : ''}
    <div class="aside-live-beat">
      <div class="aside-live-head">
        <span class="aside-live-label">Current Narration</span>
        ${isSingleTake() ? '' : `<span class="aside-phase-num" id="aside-phase-num">1 / ${Math.max(1, phases.length)}</span>`}
      </div>
      <div class="aside-phase-text" id="aside-phase-text">${phases[0]?.caption || ''}</div>
      <div class="aside-cues" id="aside-cues" hidden></div>
      <div class="aside-progress"><div class="aside-progress-fill" id="aside-progress-fill"></div></div>
    </div>
    ${phasesHtml}
    <div class="notes-body">${(s.body ?? []).map((p) => `<p>${p}</p>`).join('')}</div>
    ${s.callout ? `<div class="notes-callout">${s.callout.text}</div>` : ''}
    ${renderTerms(s.terms)}
    ${renderTable(s.table)}
    ${diagramTablesHtml}
  `;

  scroll.querySelectorAll('[data-jump-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpPhase);
      activeDiagram?.seekPhase(idx);
    });
  });
}

function renderStepUI() {
  const s = currentLesson.steps[step];
  document.documentElement.classList.toggle('recording-part', isSingleTake());
  Z('#restart-btn').title = currentLesson.seriesPart ? 'Restart part (R)' : isSingleTake() ? 'Restart lesson (R)' : 'Restart step (R)';
  Z('#restart-btn').setAttribute('aria-label', Z('#restart-btn').title);
  Z('#loop-toggle').title = currentLesson.seriesPart ? 'Loop this part' : isSingleTake() ? 'Loop this lesson' : 'Loop continuously back to Step 1';
  Z('#stage-viewport').dataset.lesson = currentLesson.id;
  syncPlaybackToggles();
  Z('#topic-crumb').textContent = currentLesson.title;
  document.title = `${currentLesson.title} - System Design Easy`;
  Z('#step-prev').disabled = step === 0;
  Z('#step-next').disabled = step === lastStep();
  renderSidebar();
  renderStageHeader(s);
  renderNotesDrawer(s);
}

/*------------------------------------------------------------------------- smooth crossfade stage -----------------------*/
function mountStepDiagram(idx, { autoplay = true } = {}) {
  const s = currentLesson.steps[idx];
  const stageEl = Z('#stage');
  const token = ++mountToken;

  clearTimeout(outgoingCleanupTimer);
  const oldController = activeDiagram;
  const oldSlots = [...stageEl.querySelectorAll('.stage__slot')];
  oldController?.deactivate();
  oldSlots.forEach((slot) => {
    slot.classList.remove('is-active');
    slot.setAttribute('aria-hidden', 'true');
    slot.tabIndex = -1;
  });

  const newSlot = document.createElement('div');
  newSlot.className = 'stage__slot';
  stageEl.appendChild(newSlot);

  const progressFill = Z('#progress-fill');
  progressFill.style.transform = 'scaleX(0)';

  const phases = s.diagram?.phases ?? [];
  const updateIllustration = phases.some(phase => phase.art) ? createIllustrationLayer(newSlot) : null;
  if (phases.length > 0) {
    Z('#phase-num').textContent = `1 / ${phases.length}`;
    Z('#phase-text').textContent = phases[0]?.caption || '';
  }
  const mount = s.diagram.motion === 'concept' ? mountConcept : mountDiagram;
  const fitBtn = Z('#stage-fit-btn');
  if (fitBtn) fitBtn.hidden = true;
  activeDiagram = mount(newSlot, s.diagram, {
    autoplay,
    speed: currentSpeed(),
    aspect: stageAspect(),
    scaleMult: studio.scaleMult,
    offsetY: studio.offsetY,
    showCanvasCues: false,
    onCuesChange: (cues) => {
      if (token === mountToken) updateAsideCues(cues);
    },
    onView(zoomed) {
      if (fitBtn) fitBtn.hidden = !zoomed;
    },
    onPhaseChange: (sample) => {
      if (token !== mountToken) return;
      updatePhaseCaption(sample);
    },
    onProgress: (sample) => {
      if (token !== mountToken) return;
      updateIllustration?.(sample);
      if (sample.captionCue !== activeCaptionCue) updateViewerCaption(sample);
      const { index, progress } = captionProgress(sample);
      if (index !== highlightedWord) {
        highlightedWord = index;
        captionWords.forEach((word, i) => {
          word.classList.toggle('is-current', i === index);
          word.classList.toggle('is-read', i <= index);
        });
      }
      const spokenIndex = sample.phase.voiceover
        ? Math.min(asideCaptionWords.length-1, Math.floor(progress * asideCaptionWords.length))
        : index;
      if (!asideCaptionWords[spokenIndex]?.classList.contains('is-current')) {
        asideCaptionWords.forEach((word, i) => {
          word.classList.toggle('is-current', i === spokenIndex);
          word.classList.toggle('is-read', i <= spokenIndex);
        });
      }
      progressFill.style.transform = `scaleX(${sample.totalProgress})`;
      const asideFill = Z('#aside-progress-fill');
      if (asideFill) asideFill.style.transform = `scaleX(${sample.totalProgress})`;
      updateTimerDisplay(sample.elapsedMs);
    },
    onStateChange: ({ playing, completed }) => {
      if (token !== mountToken) return;
      syncPlayButtons(playing, completed);
    },
    onComplete: () => {
      if (token !== mountToken) return;
      if (autoNextEnabled()) {
        if (step < lastStep()) {
          go(step + 1, { autoplay: true });
          return;
        }
        if (loop) {
          go(0, { autoplay: true });
          return;
        }
      } else if (loop) {
        activeDiagram?.restart();
        return;
      }
      syncPlayButtons(false, true);
    },
  });

  syncPlayButtons(autoplay, false);
  if (updateIllustration) {
    const deactivate = activeDiagram.deactivate;
    activeDiagram.deactivate = () => {
      updateIllustration.destroy();
      deactivate();
    };
  }
  newSlot.getBoundingClientRect();
  newSlot.classList.add('is-active');

  outgoingCleanupTimer = window.setTimeout(() => {
    oldController?.destroy?.();
    oldSlots.forEach((slot) => slot.remove());
  }, 400);
}

function go(idx, { hash = true, autoplay = true } = {}) {
  cancelCountdown();
  step = Math.max(0, Math.min(currentLesson.steps.length - 1, idx));
  activePhaseIndex = 0;
  renderStepUI();
  applyStudioUI();
  mountStepDiagram(step, { autoplay });
  if (hash) window.history.replaceState(null, '', `#/${currentLesson.id}/${step + 1}`);
}

function selectLesson(lessonId, startStep = 0) {
  if (notesOpen && currentLesson.id !== lessonId) setNotesOpen(false);
  currentLesson = findLesson(lessonId);
  studio = loadStudio(currentLesson.aspect);
  go(startStep, { autoplay: false });
}

/*------------------------------------------------------------------------- theme & controls -----------------------------*/
Z('#theme').addEventListener('click', () => {
  const next = themeNow() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  document.documentElement.classList.toggle('dark', next === 'dark');
  try {
    localStorage.setItem('sde:theme', JSON.stringify(next));
  } catch {
    // Ignore storage restrictions.
  }
  Z('#theme').textContent = next === 'dark' ? '☀️' : '🌙';
  activeDiagram?.retheme?.();
});

Z('#stage-fit-btn')?.addEventListener('click', () => {
  activeDiagram?.fit?.();
});

sidebarOverlay.addEventListener('change', ({ matches }) => {
  sidebarCollapsed = matches;
  syncSidebarState();
});

Z('#sidebar-toggle').addEventListener('click', () => {
  sidebarCollapsed = !sidebarCollapsed;
  syncSidebarState();
});

function setStudioPopoverOpen(open) {
  studioPopoverOpen = open;
  Z('#studio-popover').classList.toggle('is-open', open);
  Z('#studio-scrim').hidden = !open;
  Z('#studio-btn').setAttribute('aria-expanded', String(open));
  if (mobileHeaderOverlay.matches) {
    requestAnimationFrame(() => {
      if (open) Z('#studio-popover .studio-tab')?.focus({ preventScroll: true });
      else Z('#mobile-more')?.focus({ preventScroll: true });
    });
  }
}

function setMobileMenuOpen(open, { restoreFocus = false } = {}) {
  mobileMenuOpen = Boolean(open && mobileHeaderOverlay.matches);
  const actions = Z('#topbar-actions');
  const moreBtn = Z('#mobile-more');
  actions.classList.toggle('is-mobile-open', mobileMenuOpen);
  moreBtn.setAttribute('aria-expanded', String(mobileMenuOpen));
  moreBtn.classList.toggle('is-open', mobileMenuOpen);
  setStudioPopoverOpen(false);
  if (mobileMenuOpen) {
    requestAnimationFrame(() => actions.querySelector('button')?.focus({ preventScroll: true }));
  } else if (restoreFocus) {
    moreBtn.focus();
  }
}

Z('#mobile-more').addEventListener('click', (e) => {
  e.stopPropagation();
  setMobileMenuOpen(!mobileMenuOpen);
});

Z('#topbar-actions').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn || btn.id === 'studio-btn' || e.target.closest('.studio-popover')) return;
  setMobileMenuOpen(false);
});

document.addEventListener('click', (e) => {
  if (!mobileMenuOpen) return;
  const end = Z('#topbar-end');
  if (end && !end.contains(e.target)) setMobileMenuOpen(false);
});

mobileHeaderOverlay.addEventListener('change', () => {
  setMobileMenuOpen(false);
});

Z('#studio-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  const open = !studioPopoverOpen;
  setMobileMenuOpen(false);
  setStudioPopoverOpen(open);
});

document.addEventListener('click', (e) => {
  if (!studioPopoverOpen) return;
  const wrap = Z('#studio-wrap');
  const popover = Z('#studio-popover');
  if (wrap && popover && !wrap.contains(e.target) && !popover.contains(e.target)) {
    setStudioPopoverOpen(false);
  }
});

document.querySelectorAll('[data-studio-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    studioTab = btn.dataset.studioTab || 'format';
    applyStudioUI();
  });
});

document.querySelectorAll('[data-aspect-opt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    updateStudio({ aspect: btn.dataset.aspectOpt });
  });
});

document.querySelectorAll('[data-offset-opt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    updateStudio({ offsetY: Number(btn.dataset.offsetOpt) });
  });
});

document.querySelectorAll('[data-scale-opt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    updateStudio({ scaleMult: Number(btn.dataset.scaleOpt) });
  });
});

document.querySelectorAll('[data-surround-opt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    updateStudio({ surround: btn.dataset.surroundOpt });
  });
});

document.querySelectorAll('[data-caption-pos-opt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    updateStudio({ captionPos: btn.dataset.captionPosOpt });
  });
});

document.querySelectorAll('[data-caption-style-opt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    updateStudio({ captionStyle: btn.dataset.captionStyleOpt });
  });
});

Z('#opt-borderless').addEventListener('change', (e) => {
  updateStudio({ borderless: e.target.checked });
});
Z('#opt-safezones').addEventListener('change', (e) => {
  updateStudio({ showSafeZones: e.target.checked });
});
Z('#opt-header').addEventListener('change', (e) => {
  updateStudio({ showHeader: e.target.checked });
});
Z('#opt-metrics').addEventListener('change', (e) => {
  updateStudio({ showMetrics: e.target.checked });
});
Z('#opt-legend').addEventListener('change', (e) => {
  updateStudio({ showLegend: e.target.checked });
});
Z('#opt-plain').addEventListener('change', (e) => {
  updateStudio({ showPlainEnglish: e.target.checked });
});
Z('#opt-builds').addEventListener('change', (e) => {
  updateStudio({ showBuildsOn: e.target.checked });
});
Z('#opt-progress').addEventListener('change', (e) => {
  updateStudio({ showProgress: e.target.checked });
});
Z('#opt-countdown').addEventListener('change', (e) => {
  updateStudio({ countdownOnPlay: e.target.checked });
});
Z('#opt-watermark').addEventListener('input', (e) => {
  updateStudio({ watermark: e.target.value.slice(0, 32) });
});

function setNotesOpen(open) {
  notesOpen = open;
  Z('#notes-drawer').inert = !open;
  Z('#notes-drawer').classList.toggle('is-open', open);
  Z('#notes-btn').classList.toggle('is-on', open);
  Z('#notes-btn').setAttribute('aria-expanded', String(open));
  requestAnimationFrame(layoutStageViewport);
}

Z('#notes-btn').addEventListener('click', () => setNotesOpen(!notesOpen));
Z('#notes-close').addEventListener('click', () => setNotesOpen(false));

function bumpRecordHud() {
  if (!recordMode) return;
  document.documentElement.classList.remove('hud-idle');
  clearTimeout(hudIdleTimer);
  hudIdleTimer = window.setTimeout(() => {
    if (recordMode) document.documentElement.classList.add('hud-idle');
  }, 1800);
}

function cancelCountdown() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = 0;
  }
  Z('#stage-countdown')?.classList.remove('is-active');
}

function setRecordMode(active) {
  if (!active) cancelCountdown();
  recordMode = active;
  if (active) setStudioPopoverOpen(false);
  document.documentElement.classList.toggle('record-mode', active);
  document.documentElement.classList.remove('hud-idle');
  Z('#record-btn').setAttribute('aria-pressed', String(active));
  Z('#record-btn').classList.toggle('is-on', active);
  if (active) bumpRecordHud();
  else clearTimeout(hudIdleTimer);
  requestAnimationFrame(layoutStageViewport);
}

Z('#record-btn').addEventListener('click', () => setRecordMode(!recordMode));
Z('#hud-exit').addEventListener('click', () => setRecordMode(false));
Z('#hud-play').addEventListener('click', handlePlayToggle);
Z('#hud-prev').addEventListener('click', () => {
  if (step > 0) go(step - 1, { autoplay: true });
});
Z('#hud-next').addEventListener('click', () => {
  if (step < lastStep()) go(step + 1, { autoplay: true });
});
window.addEventListener('pointermove', bumpRecordHud);

function startPlaybackNow() {
  if (!activeDiagram) return;
  if (activeDiagram.isCompleted()) {
    if (step === lastStep() && autoNextEnabled() && loop) {
      go(0, { autoplay: true });
      return;
    }
    activeDiagram.restart();
    return;
  }
  activeDiagram.play();
}

function handlePlayToggle() {
  if (!activeDiagram) return;
  if (countdownTimer) {
    cancelCountdown();
    return;
  }
  if (activeDiagram.isPlaying() && !activeDiagram.isCompleted()) {
    activeDiagram.pause();
    return;
  }
  if (recordMode && studio.countdownOnPlay) {
    let remaining = 3;
    const overlay = Z('#stage-countdown');
    const numEl = Z('#stage-countdown-num');
    numEl.textContent = String(remaining);
    overlay.classList.add('is-active');
    countdownTimer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        cancelCountdown();
        startPlaybackNow();
      } else {
        numEl.textContent = String(remaining);
      }
    }, 700);
    return;
  }
  startPlaybackNow();
}

function handleRestart() {
  cancelCountdown();
  activeDiagram?.restart();
}

Z('#play-toggle').addEventListener('click', handlePlayToggle);
Z('#restart-btn').addEventListener('click', handleRestart);
Z('#step-prev').addEventListener('click', () => go(step - 1));
Z('#step-next').addEventListener('click', () => go(step + 1));

Z('#autonext-toggle').addEventListener('click', () => {
  autoNextByLesson.set(currentLesson.id, !autoNextEnabled());
  syncPlaybackToggles();
});

Z('#loop-toggle').addEventListener('click', () => {
  loop = !loop;
  syncPlaybackToggles();
});

Z('#speed-btn').addEventListener('click', () => {
  speedIdx = (speedIdx + 1) % SPEEDS.length;
  activeDiagram?.setSpeed(currentSpeed());
  syncPlaybackToggles();
});

/*------------------------------------------------------------------------- keyboard -------------------------------------*/
window.addEventListener('keydown', (e) => {
  const target = e.target instanceof Element ? e.target : null;
  if (target?.closest('input, textarea, select, [contenteditable]')) return;
  if (e.key.startsWith('Arrow') && target?.closest('.stage__slot.is-scrollable')) return;
  if (e.key === ' ' && target?.closest('button')) return;

  if (e.key === 'ArrowRight' && step < lastStep()) {
    go(step + 1, { autoplay: true });
  } else if (e.key === 'ArrowLeft' && step > 0) {
    go(step - 1, { autoplay: true });
  } else if (e.key === 'r' || e.key === 'R') {
    handleRestart();
  } else if (e.key === 'f' || e.key === 'F') {
    setRecordMode(!recordMode);
  } else if (e.key === 'n' || e.key === 'N') {
    if (!recordMode) setNotesOpen(!notesOpen);
  } else if (e.key === 'Escape') {
    if (recordMode) setRecordMode(false);
    else if (studioPopoverOpen) setStudioPopoverOpen(false);
    else if (mobileMenuOpen) setMobileMenuOpen(false, { restoreFocus: true });
    else if (notesOpen) setNotesOpen(false);
  } else if (e.key === ' ') {
    e.preventDefault();
    handlePlayToggle();
  }
});

function syncFromHash() {
  const hash = /^#\/([\w-]+)\/(\d+)$/.exec(location.hash);
  currentLesson = findLesson(hash?.[1], Number(hash?.[2]));
  const requestedStep = hash?.[1] === currentLesson.id ? Number(hash[2]) - 1 : 0;
  step = currentLesson.steps[requestedStep] ? requestedStep : 0;
}

function openLinkedStep() {
  const previous = currentLesson;
  syncFromHash();
  if (notesOpen && currentLesson !== previous) setNotesOpen(false);
  studio = loadStudio(currentLesson.aspect);
  go(step, { autoplay: false });
}

/*------------------------------------------------------------------------- boot -----------------------------------------*/
syncSidebarState();
setNotesOpen(notesOpen);
applyStudioUI();
syncPlaybackToggles();
window.addEventListener('hashchange', openLinkedStep);
openLinkedStep();

/*------------------------------------------------------------------------- screen recorder ------------------------------*/
mountRecorder({
  getContext: () => ({
    lessonId: currentLesson.id,
    lessonTitle: currentLesson.title,
    stepNumber: isSingleTake() ? null : step + 1,
    aspect: stageAspect(),
    isLessonPlaying: () => Boolean(activeDiagram?.isPlaying() && !activeDiagram.isCompleted()),
    pauseLesson: () => activeDiagram?.pause(),
    resumeLesson: () => {
      if (activeDiagram && !activeDiagram.isPlaying()) activeDiagram.play();
    },
  }),
});
