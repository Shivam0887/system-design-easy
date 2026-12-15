/*============================================================================
  SCREEN RECORDER - UI
  Recorder launcher, setup dialog, live crop editor, recording HUD, countdown,
  and result/download view. All capture stays local to the browser.
============================================================================*/

import './recorder.css';
import { CROP_ASPECTS, MIN_REGION, clampRegion, computeCropOutput, fitRegionToAspect } from './regions.js';
import {
  ScreenRecorder,
  buildFilename,
  getRecorderSupport,
  resolveFormat,
} from './recorder.js';
import { listAudioInputs } from './audio.js';
import { ReelRenderer, reelOutputSize, OUTPUT_SIZES } from './reel-renderer.js';

const SETTINGS_KEY = 'sde:recorder';
const DEFAULTS = {
  version: 2,
  mode: 'reel',
  fps: 30,
  quality: 'high',
  format: 'auto',
  systemAudio: true,
  micDeviceId: '',
  micGain: 1,
  voiceCleanup: true,
  resolution: 'source',
  countdown: true,
  autoDownload: true,
  cropAspect: 'match',
};

const MODES = new Set(['reel', 'stage', 'custom', 'full']);
const MODE_LABELS = { reel: 'Lesson reel', stage: 'Diagram only', custom: 'Select area', full: 'Whole screen' };
const MODE_TITLES = {
  reel: 'Renders a composed 1080p lesson video with the title, artwork, and large captions. No screen sharing required.',
  stage: 'Records only the lesson diagram. In the browser picker, choose This Tab.',
  custom: 'Share any screen, window, or tab, then draw a frame over the diagram.',
  full: 'Records the whole screen, window, or tab you share.',
};
const FPS_VALUES = new Set([24, 30, 60]);
const QUALITY_VALUES = new Set(['compact', 'balanced', 'high']);
const FORMAT_VALUES = new Set(['auto', 'mp4', 'webm']);
const RESOLUTIONS = new Set(['source', '2160', '1440', '1080', '720']);
const ASPECT_VALUES = new Set(['free', '16:9', '4:3', '9:16', '4:5', '1:1', 'match']);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const pad2 = (value) => String(value).padStart(2, '0');

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULTS };
    const saved = JSON.parse(raw);
    const base = saved.version === DEFAULTS.version
      ? saved
      : { ...saved, mode: DEFAULTS.mode, quality: DEFAULTS.quality };
    const settings = { ...DEFAULTS };
    if (MODES.has(base.mode)) settings.mode = base.mode;
    if (FPS_VALUES.has(Number(base.fps))) settings.fps = Number(base.fps);
    if (QUALITY_VALUES.has(base.quality)) settings.quality = base.quality;
    if (FORMAT_VALUES.has(base.format)) settings.format = base.format;
    if (typeof base.systemAudio === 'boolean') settings.systemAudio = base.systemAudio;
    if (typeof base.micDeviceId === 'string') settings.micDeviceId = base.micDeviceId;
    if (Number.isFinite(Number(base.micGain))) settings.micGain = clamp(Number(base.micGain), 0, 2);
    if (typeof base.voiceCleanup === 'boolean') settings.voiceCleanup = base.voiceCleanup;
    if (RESOLUTIONS.has(String(base.resolution))) settings.resolution = String(base.resolution);
    if (typeof base.countdown === 'boolean') settings.countdown = base.countdown;
    if (typeof base.autoDownload === 'boolean') settings.autoDownload = base.autoDownload;
    if (ASPECT_VALUES.has(base.cropAspect)) settings.cropAspect = base.cropAspect;
    return settings;
  } catch {
    return { ...DEFAULTS };
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage restrictions.
  }
}

function formatDuration(ms) {
  const total = Math.max(0, Math.round(Number(ms) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours ? `${hours}:${pad2(minutes)}:${pad2(seconds)}` : `${pad2(minutes)}:${pad2(seconds)}`;
}

function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function surfaceLabel(surface) {
  if (surface === 'browser') return 'Tab';
  if (surface === 'window') return 'Window';
  if (surface === 'monitor') return 'Screen';
  return 'Display';
}

function slug(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function normalizeMode(mode, support) {
  if (!MODES.has(mode)) return 'reel';
  if (mode === 'reel' && !support.canvasStream) return support.cropTarget ? 'stage' : 'custom';
  if (mode === 'stage' && !support.cropTarget) return 'custom';
  return mode;
}

export function mountRecorder({ getContext = () => ({}) } = {}) {
  const support = getRecorderSupport();
  const settings = loadSettings();
  settings.mode = normalizeMode(settings.mode, support);
  if (settings.format !== 'auto' && !support.formats.some((format) => format.container === settings.format && format.supported)) {
    settings.format = 'auto';
  }
  saveSettings(settings);

  const state = {
    open: false,
    busy: false,
    sourceReady: false,
    acquiredMode: '',
    displaySurface: '',
    hasSystemAudio: false,
    previewW: 0,
    previewH: 0,
    cropRegion: null,
    needsSelection: false,
    micOn: false,
    micDevices: [],
    meterTimer: 0,
    toastTimer: 0,
    drag: null,
    result: null,
    resultUrl: '',
    resultDownloaded: false,
    countdownActive: false,
    lastFocus: null,
    reel: null,
    reelActive: false,
  };

  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.id = 'recorder-launch';
  launcher.className = 'pb-btn recorder-launch';
  launcher.title = 'Open screen recorder';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.innerHTML = '<span class="recorder-dot" aria-hidden="true"></span><span>Record</span>';

  const overlay = document.createElement('div');
  overlay.className = 'recorder-overlay';
  overlay.id = 'recorder-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="recorder-dialog" id="recorder-dialog" role="dialog" aria-modal="true" aria-labelledby="recorder-title" tabindex="-1">
      <header class="recorder-head">
        <div class="recorder-head__title">
          <span class="recorder-dot" aria-hidden="true"></span>
          <h2 id="recorder-title">Screen Recorder</h2>
          <span class="recorder-support-pill" id="recorder-support"></span>
        </div>
        <button class="recorder-icon-btn" id="recorder-close" type="button" aria-label="Close recorder">✕</button>
      </header>

      <div class="recorder-scroll" id="recorder-setup">
        <section class="recorder-section">
          <div class="recorder-section__head">
            <h3>Source</h3>
            <span class="recorder-muted" id="recorder-source-state">No source selected</span>
          </div>
          <div class="recorder-pills recorder-pills--4" id="recorder-mode-pills">
            <button class="recorder-chip" type="button" data-rec-mode="reel">Lesson reel</button>
            <button class="recorder-chip" type="button" data-rec-mode="stage">Diagram only</button>
            <button class="recorder-chip" type="button" data-rec-mode="custom">Select area</button>
            <button class="recorder-chip" type="button" data-rec-mode="full">Whole screen</button>
          </div>
          <p class="recorder-hint" id="recorder-mode-hint"></p>
          <div class="recorder-source-row">
            <button class="recorder-btn recorder-btn--ghost" id="recorder-pick" type="button">Choose what to capture…</button>
            <span class="recorder-warning" id="recorder-source-warning" hidden></span>
          </div>

          <div class="recorder-preview" id="recorder-preview" data-empty="true">
            <video id="recorder-video" muted playsinline></video>
            <div class="recorder-reel-mount" id="recorder-reel-mount" hidden></div>
            <div class="recorder-preview__empty" id="recorder-preview-empty">
              <span class="recorder-preview__icon" aria-hidden="true">◎</span>
              <span>Choose a source to preview it here.</span>
            </div>
            <div class="recorder-preview__tag" id="recorder-preview-tag" hidden></div>
            <div class="recorder-crop" id="recorder-crop" hidden>
              <div class="recorder-crop__box" id="recorder-crop-box" tabindex="0" role="group" aria-label="Crop region. Drag to move; drag handles to resize.">
                <span class="recorder-crop__size" id="recorder-crop-size"></span>
                <span class="recorder-crop__handle" data-crop-handle="nw"></span>
                <span class="recorder-crop__handle" data-crop-handle="n"></span>
                <span class="recorder-crop__handle" data-crop-handle="ne"></span>
                <span class="recorder-crop__handle" data-crop-handle="e"></span>
                <span class="recorder-crop__handle" data-crop-handle="se"></span>
                <span class="recorder-crop__handle" data-crop-handle="s"></span>
                <span class="recorder-crop__handle" data-crop-handle="sw"></span>
                <span class="recorder-crop__handle" data-crop-handle="w"></span>
              </div>
            </div>
          </div>

          <div class="recorder-crop-controls" id="recorder-crop-controls" hidden>
            <div class="recorder-crop-head">
              <span class="recorder-label">Select area</span>
              <span class="recorder-crop-actions">
                <button class="recorder-btn recorder-btn--mini" id="recorder-crop-fit" type="button" title="Snap the frame to this tab's lesson stage. Use this when you shared this tab.">Fit to diagram</button>
                <button class="recorder-btn recorder-btn--mini" id="recorder-crop-reset" type="button">Reset</button>
              </span>
            </div>
            <p class="recorder-hint">Drag the frame over the diagram, or drag anywhere on the preview to draw a new one. Everything outside the frame is cropped out.</p>
            <span class="recorder-label">Crop aspect</span>
            <div class="recorder-pills recorder-pills--3" id="recorder-crop-aspects">
              <button class="recorder-chip" type="button" data-rec-aspect="free">Free</button>
              <button class="recorder-chip" type="button" data-rec-aspect="16:9">16:9</button>
              <button class="recorder-chip" type="button" data-rec-aspect="4:3">4:3</button>
              <button class="recorder-chip" type="button" data-rec-aspect="9:16">9:16</button>
              <button class="recorder-chip" type="button" data-rec-aspect="4:5">4:5</button>
              <button class="recorder-chip" type="button" data-rec-aspect="1:1">1:1</button>
              <button class="recorder-chip" type="button" data-rec-aspect="match">Match lesson</button>
            </div>
            <span class="recorder-muted" id="recorder-output-size">Output: —</span>
          </div>
        </section>

        <div class="recorder-columns">
          <section class="recorder-section">
            <h3>Video</h3>
            <span class="recorder-label">Frame rate</span>
            <div class="recorder-pills recorder-pills--3" id="recorder-fps">
              <button class="recorder-chip" type="button" data-rec-fps="24">24 fps</button>
              <button class="recorder-chip" type="button" data-rec-fps="30">30 fps</button>
              <button class="recorder-chip" type="button" data-rec-fps="60">60 fps</button>
            </div>

            <span class="recorder-label">Quality</span>
            <div class="recorder-pills recorder-pills--3" id="recorder-quality">
              <button class="recorder-chip" type="button" data-rec-quality="compact">Compact</button>
              <button class="recorder-chip" type="button" data-rec-quality="balanced">Balanced</button>
              <button class="recorder-chip" type="button" data-rec-quality="high">High</button>
            </div>

            <span class="recorder-label">Format</span>
            <div class="recorder-pills recorder-pills--3" id="recorder-format">
              <button class="recorder-chip" type="button" data-rec-format="auto">Auto</button>
              <button class="recorder-chip" type="button" data-rec-format="mp4">MP4</button>
              <button class="recorder-chip" type="button" data-rec-format="webm">WebM</button>
            </div>
            <p class="recorder-hint" id="recorder-format-note"></p>

            <label class="recorder-select-label" for="recorder-resolution">Max output height (Select area)</label>
            <select class="recorder-select" id="recorder-resolution">
              <option value="source">Source resolution</option>
              <option value="2160">2160p (4K)</option>
              <option value="1440">1440p</option>
              <option value="1080">1080p</option>
              <option value="720">720p</option>
            </select>
          </section>

          <section class="recorder-section">
            <h3>Audio</h3>
            <label class="recorder-check">
              <span>Include system / tab audio</span>
              <input type="checkbox" id="recorder-system-audio" />
            </label>
            <p class="recorder-hint" id="recorder-system-note"></p>

            <label class="recorder-check">
              <span>Microphone</span>
              <input type="checkbox" id="recorder-mic" />
            </label>
            <select class="recorder-select" id="recorder-mic-device" aria-label="Microphone device">
              <option value="">System default</option>
            </select>

            <div class="recorder-meters" aria-hidden="true">
              <div class="recorder-meter">
                <span>Mic</span>
                <span class="recorder-meter__track"><span class="recorder-meter__fill" id="recorder-meter-mic"></span></span>
              </div>
              <div class="recorder-meter">
                <span>System</span>
                <span class="recorder-meter__track"><span class="recorder-meter__fill recorder-meter__fill--system" id="recorder-meter-system"></span></span>
              </div>
            </div>

            <label class="recorder-range">
              <span>Mic gain <b id="recorder-gain-val">100%</b></span>
              <input type="range" id="recorder-mic-gain" min="0" max="200" step="5" />
            </label>
            <label class="recorder-check">
              <span>Voice cleanup (echo / noise)</span>
              <input type="checkbox" id="recorder-voice" />
            </label>
          </section>
        </div>

        <section class="recorder-section recorder-section--options">
          <label class="recorder-check">
            <span>3-2-1 countdown</span>
            <input type="checkbox" id="recorder-countdown" />
          </label>
          <label class="recorder-check">
            <span>Download automatically when finished</span>
            <input type="checkbox" id="recorder-autodownload" />
          </label>
        </section>

        <details class="recorder-help">
          <summary>Capture tips &amp; browser support</summary>
          <ul>
            <li><b>Lesson reel</b> renders the lesson at 1080×1920 with a large title, sharp vector artwork and captions added in the video itself. No screen-sharing picker. Best for Shorts and Reels.</li>
            <li><b>Diagram only</b> records just the animated lesson frame. In the browser picker choose <b>This Tab</b>. Chrome/Edge only. Sharing a screen or window switches to <b>Select area</b> and keeps Start disabled until you draw a frame.</li>
            <li><b>Select area</b> works with any screen, window, or tab. After sharing, drag a frame over the diagram — only that area is recorded. You can also drag on empty preview space to draw a new frame.</li>
            <li><b>Fit to diagram</b> snaps the frame to this tab's lesson stage when you shared this tab. Keep the page still while recording a manual area; a scroll would move the diagram out of frame.</li>
            <li>In <b>Select area</b> and <b>Whole screen</b>, the floating recording controls are part of the captured pixels if they overlap the frame. <b>Lesson reel</b> and <b>Diagram only</b> crop them out.</li>
            <li><b>System audio</b> is supported by Chrome/Edge when you share an Entire Screen and enable <b>Share system audio</b> in the picker. Tab audio works when sharing a tab. Lesson reel records narration from the microphone only.</li>
            <li>macOS browsers usually cannot capture desktop system audio directly. Use a mic, tab audio, or a virtual audio device.</li>
            <li>Screen capture needs <b>localhost or HTTPS</b>. Recordings stay on this device.</li>
          </ul>
        </details>
      </div>

      <div class="recorder-scroll recorder-result" id="recorder-result" hidden>
        <div class="recorder-result__head">
          <div>
            <h3>Recording ready</h3>
            <p id="recorder-result-meta"></p>
          </div>
          <span class="recorder-result__badge" id="recorder-result-format"></span>
        </div>
        <video class="recorder-result__video" id="recorder-result-video" controls playsinline></video>
        <div class="recorder-actions">
          <button class="recorder-btn recorder-btn--primary" id="recorder-download" type="button">Download</button>
          <button class="recorder-btn" id="recorder-again" type="button">Record another</button>
        </div>
        <p class="recorder-hint" id="recorder-result-note"></p>
      </div>

      <footer class="recorder-foot" id="recorder-foot">
        <span class="recorder-status" id="recorder-status" aria-live="polite">Ready</span>
        <div class="recorder-foot__actions">
          <button class="recorder-btn" id="recorder-cancel" type="button">Cancel</button>
          <button class="recorder-btn recorder-btn--primary" id="recorder-start" type="button">Start Recording</button>
        </div>
      </footer>
    </div>
  `;

  const hud = document.createElement('div');
  hud.className = 'recorder-hud';
  hud.id = 'recorder-hud';
  hud.hidden = true;
  hud.setAttribute('role', 'group');
  hud.setAttribute('aria-label', 'Recording controls');
  hud.innerHTML = `
    <span class="recorder-hud__dot" aria-hidden="true"></span>
    <span class="recorder-hud__state" id="recorder-hud-state">REC</span>
    <span class="recorder-hud__time" id="recorder-hud-time">00:00</span>
    <span class="recorder-hud__meta" id="recorder-hud-meta"></span>
    <button class="recorder-hud__btn" id="recorder-hud-mic" type="button" title="Mute microphone" hidden>Mic</button>
    <button class="recorder-hud__btn" id="recorder-hud-pause" type="button">Pause</button>
    <button class="recorder-hud__btn recorder-hud__btn--stop" id="recorder-hud-stop" type="button">Stop</button>
  `;

  const countdown = document.createElement('div');
  countdown.className = 'recorder-countdown';
  // Keep this distinct from the settings checkbox (#recorder-countdown);
  // duplicate ids made getElementById return the checkbox and left the
  // 3-2-1 overlay permanently hidden.
  countdown.id = 'recorder-countdown-overlay';
  countdown.hidden = true;
  countdown.innerHTML = `
    <div class="recorder-countdown__num" id="recorder-countdown-num">3</div>
    <button class="recorder-btn recorder-btn--ghost" id="recorder-countdown-cancel" type="button">Cancel</button>
  `;

  const toast = document.createElement('div');
  toast.className = 'recorder-toast';
  toast.id = 'recorder-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.hidden = true;

  const recordBtn = document.getElementById('record-btn');
  if (recordBtn) recordBtn.before(launcher);
  else document.querySelector('.playback')?.append(launcher);
  document.body.append(overlay, hud, countdown, toast);

  const $ = (id) => document.getElementById(id);
  const dialog = $('recorder-dialog');
  const video = $('recorder-video');
  const preview = $('recorder-preview');
  const cropEl = $('recorder-crop');
  const cropBox = $('recorder-crop-box');
  const startBtn = $('recorder-start');
  const pickBtn = $('recorder-pick');

  const engine = new ScreenRecorder({
    onStateChange: handleEngineState,
    onError: (error) => {
      setStatus(error.message || 'The recording encoder reported an error.', true);
      showToast(error.message || 'Recording error.', 'error');
    },
  });

  function setStatus(message, isError = false) {
    const el = $('recorder-status');
    if (!el) return;
    el.textContent = message;
    el.dataset.tone = isError ? 'error' : 'normal';
  }

  function showToast(message, tone = 'info') {
    toast.textContent = message;
    toast.dataset.tone = tone;
    toast.hidden = false;
    toast.classList.add('is-visible');
    clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      window.setTimeout(() => {
        toast.hidden = true;
      }, 260);
    }, 4200);
  }

  function showSourceWarning(message, tone = 'error') {
    const el = $('recorder-source-warning');
    if (!message) {
      hideSourceWarning();
      return;
    }
    el.hidden = false;
    el.dataset.tone = tone;
    el.textContent = message;
  }

  function hideSourceWarning() {
    const el = $('recorder-source-warning');
    el.hidden = true;
    el.textContent = '';
    delete el.dataset.tone;
  }

  function lessonAspect() {
    const ctx = getContext() || {};
    return CROP_ASPECTS[ctx.aspect] || null;
  }

  function currentCropAspect() {
    if (settings.cropAspect === 'match') return lessonAspect() || 16 / 9;
    if (settings.cropAspect === 'free') return null;
    return CROP_ASPECTS[settings.cropAspect] || null;
  }

  function resolutionHeight() {
    const value = Number(settings.resolution);
    return settings.resolution === 'source' ? 0 : value === 2160 ? 2160 : value === 1440 ? 1440 : value === 1080 ? 1080 : value === 720 ? 720 : 0;
  }

  function outputInfo() {
    if (settings.mode === 'reel' && state.reel) return { width: state.reel.width, height: state.reel.height };
    if (!state.previewW || !state.previewH) return { width: 0, height: 0 };
    if (settings.mode === 'custom' && state.cropRegion) {
      const out = computeCropOutput(state.cropRegion, state.previewW, state.previewH, resolutionHeight());
      return { width: out.width, height: out.height };
    }
    return { width: state.previewW, height: state.previewH };
  }

  function isReelMode() {
    return settings.mode === 'reel';
  }

  function reelInfo() {
    const ctx = getContext() || {};
    // The reel output follows the lesson's authored aspect (9:16 for shorts),
    // falling back to the stage viewport shape when no aspect is declared.
    let aspect = ctx.aspect;
    if (!aspect || aspect === 'auto' || !OUTPUT_SIZES[aspect]) {
      const vp = document.getElementById('stage-viewport');
      if (vp?.clientWidth && vp?.clientHeight) {
        const ratio = vp.clientWidth / vp.clientHeight;
        aspect = ratio < 0.75 ? '9:16' : ratio < 1.12 ? '1:1' : ratio < 1.5 ? '4:3' : '16:9';
      } else {
        aspect = '16:9';
      }
    }
    const size = reelOutputSize(aspect);
    return { width: size.width, height: size.height, aspect, category: ctx.category || '' };
  }

  function ensureReel() {
    if (!support.canvasStream) return null;
    const info = reelInfo();
    if (!state.reel) {
      state.reel = new ReelRenderer({
        width: info.width,
        height: info.height,
        fps: Math.min(30, settings.fps),
        category: info.category,
      });
    } else {
      state.reel.setSize(info.width, info.height);
      state.reel.setCategory(info.category);
      if (!engine.isRecording) state.reel.fps = Math.min(30, settings.fps);
    }
    const mount = $('recorder-reel-mount');
    if (mount && state.reel.canvas.parentElement !== mount) {
      state.reel.canvas.classList.remove('is-stage-preview');
      mount.append(state.reel.canvas);
    }
    if (mount) mount.hidden = false;
    preview.classList.add('recorder-preview--reel');
    return state.reel;
  }

  function activateReel() {
    if (!support.canvasStream || !support.mediaRecorder) return false;
    const reel = ensureReel();
    if (!reel) return false;
    const info = reelInfo();
    state.reelActive = true;
    state.sourceReady = true;
    state.acquiredMode = 'reel';
    state.displaySurface = 'canvas';
    state.hasSystemAudio = false;
    state.previewW = info.width;
    state.previewH = info.height;
    preview.dataset.empty = 'false';
    preview.style.aspectRatio = '16 / 9';
    $('recorder-preview-empty').hidden = true;
    $('recorder-preview-tag').hidden = false;
    $('recorder-preview-tag').textContent = `Lesson reel · ${info.width}×${info.height}`;
    if (!engine.isRecording) {
      if (!reel.running) reel.start({ capture: false });
      else reel.setCapture(false);
    }
    updateSourceReadout();
    return true;
  }

  function deactivateReel() {
    const reel = state.reel;
    if (reel) {
      reel.stop();
      reel.canvas.classList.remove('is-stage-preview');
      document.getElementById('stage-viewport')?.classList.remove('is-reel-live');
      const mount = $('recorder-reel-mount');
      if (mount) mount.append(reel.canvas);
    }
    const mount = $('recorder-reel-mount');
    if (mount) mount.hidden = true;
    preview.classList.remove('recorder-preview--reel');
    state.reelActive = false;
    if (isReelMode()) {
      state.sourceReady = false;
      state.previewW = 0;
      state.previewH = 0;
    }
  }

  function moveReelToStage() {
    const reel = state.reel;
    const stage = document.getElementById('stage-viewport');
    if (!reel || !stage) return;
    reel.canvas.classList.add('is-stage-preview');
    stage.classList.add('is-reel-live');
    stage.append(reel.canvas);
  }

  function returnReelToPreview({ resume = true } = {}) {
    const reel = state.reel;
    if (!reel) return;
    reel.canvas.classList.remove('is-stage-preview');
    document.getElementById('stage-viewport')?.classList.remove('is-reel-live');
    const mount = $('recorder-reel-mount');
    if (mount) mount.append(reel.canvas);
    if (resume && state.open && !state.result && isReelMode()) {
      state.reelActive = true;
      if (!reel.running) reel.start({ capture: false });
      else reel.setCapture(false);
    } else {
      reel.stop();
      state.reelActive = false;
    }
  }

  function syncReelState() {
    if (!state.open || state.result || state.busy || engine.isRecording) return;
    if (isReelMode()) {
      if (!state.reelActive) activateReel();
    } else if (state.reelActive) {
      deactivateReel();
    }
  }

  function filenameBase() {
    const ctx = getContext() || {};
    const topic = slug(ctx.lessonId || ctx.lessonTitle || 'lesson') || 'lesson';
    if (ctx.stepNumber === null) return `sde-${topic}`;
    const step = Math.max(1, Number(ctx.stepNumber) || 1);
    return `sde-${topic}-step-${pad2(step)}`;
  }

  function supportsMode(mode) {
    if (mode === 'reel') return support.canvasStream && support.mediaRecorder;
    if (mode === 'stage') return support.cropTarget;
    return true;
  }

  function updateSupportUI() {
    $('recorder-support').textContent = support.canvasStream ? 'HD reel' : support.cropTarget ? 'Chromium' : 'Desktop';
    $('recorder-support').title = support.canvasStream
      ? 'Renders a sharp, high-resolution lesson video directly in the browser.'
      : support.cropTarget
        ? 'Automatic diagram cropping is available.'
        : 'Automatic diagram cropping is unavailable; use Select area.';
    if (!support.secure) {
      setStatus('Screen capture requires localhost or HTTPS.', true);
    } else if (!support.mediaRecorder) {
      setStatus('This browser does not support MediaRecorder.', true);
    } else if (!support.formats.some((format) => format.supported)) {
      setStatus('No supported recording format in this browser.', true);
    } else if (!support.display && !support.canvasStream) {
      setStatus('This browser does not support video capture.', true);
    }
  }

  const MODE_HINTS = {
    reel: 'Renders the lesson at 1080×1920 with a large title, sharp vector artwork and captions added in the video itself. No picker or window-size limits. Records at up to 30 fps.',
    stage: 'Records just the lesson diagram. In the browser picker, choose This Tab. Sharing a screen or window will switch to Select area.',
    custom: 'Share any screen, window, or tab, then drag a frame over the diagram. Only the framed area is recorded.',
    full: 'Records the complete screen, window, or tab you share.',
  };

  function applySettingsUI() {
    document.querySelectorAll('[data-rec-mode]').forEach((btn) => {
      const mode = btn.dataset.recMode;
      btn.classList.toggle('is-active', mode === settings.mode);
      btn.disabled = !supportsMode(mode) || state.busy || engine.isRecording;
      btn.title = !supportsMode(mode)
        ? mode === 'reel'
          ? 'Lesson reel needs canvas recording support (Chrome, Edge, or Safari 16+).'
          : 'Diagram only needs Chrome or Edge; use Select area instead.'
        : MODE_TITLES[mode] || '';
    });
    $('recorder-mode-hint').textContent = MODE_HINTS[settings.mode] || MODE_HINTS.reel;
    pickBtn.hidden = isReelMode();

    document.querySelectorAll('[data-rec-fps]').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.recFps) === settings.fps);
      btn.disabled = state.busy;
      btn.title = isReelMode() && Number(btn.dataset.recFps) > 30 ? 'Lesson reel records at up to 30 fps.' : '';
    });
    document.querySelectorAll('[data-rec-quality]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.recQuality === settings.quality);
      btn.disabled = state.busy;
    });
    document.querySelectorAll('[data-rec-format]').forEach((btn) => {
      const format = btn.dataset.recFormat;
      const available = format === 'auto' || support.formats.some((item) => item.container === format && item.supported);
      btn.classList.toggle('is-active', format === settings.format);
      btn.disabled = state.busy || !available;
      btn.title = available ? '' : 'This format is not supported by the current browser.';
    });
    document.querySelectorAll('[data-rec-aspect]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.recAspect === settings.cropAspect);
      btn.disabled = state.busy || settings.mode !== 'custom';
    });

    const resolutionSelect = $('recorder-resolution');
    resolutionSelect.value = settings.resolution;
    resolutionSelect.disabled = state.busy || settings.mode !== 'custom';

    $('recorder-system-audio').checked = settings.systemAudio;
    $('recorder-mic').checked = state.micOn;
    $('recorder-mic-device').value = settings.micDeviceId || '';
    $('recorder-mic-gain').value = String(Math.round(settings.micGain * 100));
    $('recorder-gain-val').textContent = `${Math.round(settings.micGain * 100)}%`;
    $('recorder-voice').checked = settings.voiceCleanup;
    $('recorder-countdown').checked = settings.countdown;
    $('recorder-autodownload').checked = settings.autoDownload;

    const micDisabled = !support.mic || state.busy;
    $('recorder-mic').disabled = micDisabled;
    $('recorder-mic-device').disabled = micDisabled || !state.micOn;
    $('recorder-mic-gain').disabled = micDisabled || !state.micOn;
    $('recorder-voice').disabled = micDisabled || !state.micOn;
    $('recorder-mic-device').value = settings.micDeviceId || '';
    if (settings.micDeviceId && !state.micDevices.some((device) => device.deviceId === settings.micDeviceId)) {
      $('recorder-mic-device').value = '';
    }
    $('recorder-system-audio').disabled = state.busy || engine.isRecording || !support.display || isReelMode();

    syncReelState();
    updateFormatNote();
    updateSystemNote();
    updateSourceReadout();
    updateCropVisibility();
    updateControls();
  }

  function updateFormatNote() {
    const note = $('recorder-format-note');
    const auto = resolveFormat('auto');
    if (!auto) {
      note.textContent = 'No supported recording format was found.';
      return;
    }
    const chosen = settings.format === 'auto' ? auto : resolveFormat(settings.format) || auto;
    const codec = chosen.container === 'mp4' ? 'H.264 Main + AAC' : 'VP9 + Opus';
    note.textContent =
      settings.format === 'auto'
        ? `Auto selects ${chosen.label} (${codec}) when the browser supports it.`
        : `${chosen.label} selected (${codec}).`;
  }

  function updateSystemNote() {
    const el = $('recorder-system-note');
    if (isReelMode()) {
      el.textContent = 'Lesson reel records narration from the microphone only. Tab and system audio need a screen-share capture mode.';
      return;
    }
    if (!support.display) {
      el.textContent = 'Screen capture is not available in this browser.';
      return;
    }
    if (state.sourceReady) {
      el.textContent = state.hasSystemAudio
        ? 'Shared audio detected and will be recorded.'
        : settings.systemAudio
          ? 'No shared audio detected. Choose the source again and enable Share audio in the browser picker.'
          : 'System/tab audio is not included in this capture.';
      return;
    }
    el.textContent = /Macintosh|Mac OS X/i.test(navigator.userAgent)
      ? 'macOS usually exposes tab audio only. Use a microphone or a virtual audio device for system sound.'
      : 'In the picker, choose Entire Screen + Share system audio for desktop sound, or This Tab + Share audio for tab sound.';
  }

  function updateSourceReadout() {
    const el = $('recorder-source-state');
    if (!state.sourceReady || !state.previewW) {
      el.textContent = 'No source selected';
      return;
    }
    if (isReelMode()) {
      el.textContent = `${state.previewW}×${state.previewH} · Lesson reel`;
      return;
    }
    const crop = engine.cropped ? ' · auto-cropped' : settings.mode === 'custom' ? ' · select area' : '';
    el.textContent = `${state.previewW}×${state.previewH} · ${surfaceLabel(state.displaySurface)}${crop}`;
    $('recorder-pick').textContent = 'Change source';
  }

  function updateCropVisibility() {
    const active = state.sourceReady && settings.mode === 'custom' && Boolean(state.previewW);
    cropEl.hidden = !active;
    $('recorder-crop-controls').hidden = !active;
    $('recorder-crop-fit').hidden = !active || state.displaySurface !== 'browser';
    if (isReelMode()) {
      $('recorder-preview-tag').hidden = !state.reelActive;
      if (state.reelActive) $('recorder-preview-tag').textContent = `Lesson reel · ${state.previewW}×${state.previewH}`;
      return;
    }
    $('recorder-preview-tag').hidden = !state.sourceReady;
    if (state.sourceReady) {
      $('recorder-preview-tag').textContent = engine.cropped
        ? 'Diagram crop'
        : active
          ? 'Select area'
          : surfaceLabel(state.displaySurface);
    }
  }

  function updateControls() {
    const needsArea = settings.mode === 'custom' && state.needsSelection && !state.cropRegion;
    const baseReady =
      support.secure &&
      support.mediaRecorder &&
      support.formats.some((format) => format.supported) &&
      !state.busy &&
      !engine.isRecording;
    const reelReady = baseReady && support.canvasStream;
    const screenReady = baseReady && support.display && state.sourceReady && state.previewW > 0 && !needsArea;
    const ready = isReelMode() ? reelReady : screenReady;
    startBtn.disabled = !ready;
    startBtn.textContent = engine.isRecording ? 'Recording…' : 'Start Recording';
    startBtn.title = needsArea && !isReelMode() ? 'Drag a frame over the diagram first.' : '';
    pickBtn.disabled = state.busy || engine.isRecording;
    pickBtn.hidden = isReelMode();
    $('recorder-close').disabled = state.busy || engine.isRecording;
    $('recorder-cancel').disabled = state.busy || engine.isRecording;
    $('recorder-crop-aspects').querySelectorAll('button').forEach((btn) => {
      btn.disabled = state.busy || settings.mode !== 'custom';
    });
    $('recorder-crop-fit').disabled = state.busy || settings.mode !== 'custom';
    $('recorder-crop-reset').disabled = state.busy || settings.mode !== 'custom';
    $('recorder-mode-pills').querySelectorAll('button').forEach((btn) => {
      btn.disabled = state.busy || engine.isRecording || !supportsMode(btn.dataset.recMode);
    });
    $('recorder-fps').querySelectorAll('button').forEach((btn) => {
      btn.disabled = state.busy;
    });
    $('recorder-quality').querySelectorAll('button').forEach((btn) => {
      btn.disabled = state.busy;
    });
    $('recorder-format').querySelectorAll('button').forEach((btn) => {
      const format = btn.dataset.recFormat;
      btn.disabled =
        state.busy || (format !== 'auto' && !support.formats.some((item) => item.container === format && item.supported));
    });
    $('recorder-resolution').disabled = state.busy || settings.mode !== 'custom';
    $('recorder-system-audio').disabled = state.busy || engine.isRecording || !support.display || isReelMode();
    $('recorder-countdown').disabled = state.busy;
    $('recorder-autodownload').disabled = state.busy;
  }

  function updateCropReadout() {
    if (!state.cropRegion || !state.previewW) {
      $('recorder-crop-size').textContent = '';
      $('recorder-output-size').textContent = settings.mode === 'custom' ? 'Drag to select an area' : 'Output: —';
      return;
    }
    const out = computeCropOutput(state.cropRegion, state.previewW, state.previewH, resolutionHeight());
    $('recorder-crop-size').textContent = `${out.width} × ${out.height}`;
    $('recorder-output-size').textContent = `Output: ${out.width} × ${out.height}`;
  }

  function renderCrop() {
    if (!state.cropRegion) {
      cropBox.hidden = true;
      updateCropReadout();
      return;
    }
    cropBox.hidden = false;
    const region = state.cropRegion;
    cropBox.style.left = `${region.x * 100}%`;
    cropBox.style.top = `${region.y * 100}%`;
    cropBox.style.width = `${region.w * 100}%`;
    cropBox.style.height = `${region.h * 100}%`;
    updateCropReadout();
  }

  function initCropRegion() {
    if (!state.previewW || !state.previewH) return;
    if (state.cropRegion) return;
    // After a failed diagram crop the user must draw the area explicitly.
    // Never fall back to a default box that still records most of the screen.
    if (state.needsSelection) return;
    const aspect = currentCropAspect();
    const base = { x: 0.12, y: 0.12, w: 0.76, h: 0.76 };
    state.cropRegion = aspect
      ? fitRegionToAspect(base, aspect, state.previewW, state.previewH)
      : clampRegion(base);
    renderCrop();
  }

  function resetCropRegion() {
    if (!state.previewW || !state.previewH) return;
    state.cropRegion = null;
    if (state.needsSelection) {
      renderCrop();
      updateControls();
      setStatus('Selection cleared. Drag a frame over the diagram.');
      return;
    }
    initCropRegion();
    setStatus('Selection reset. Drag a frame over the diagram.');
  }

  function stageRegion() {
    const stage = document.getElementById('stage-viewport');
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    if (!rect.width || !rect.height || !viewportWidth || !viewportHeight) return null;
    return clampRegion({
      x: rect.left / viewportWidth,
      y: rect.top / viewportHeight,
      w: rect.width / viewportWidth,
      h: rect.height / viewportHeight,
    });
  }

  function fitCropToStage() {
    if (state.busy || !state.sourceReady) return;
    if (state.displaySurface !== 'browser') {
      setStatus('Fit to diagram only works when you share this tab.', true);
      return;
    }
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const previewAspect = state.previewW / state.previewH;
    if (Math.abs(viewportWidth / viewportHeight - previewAspect) > 0.04) {
      setStatus('This share does not match this tab. Drag the frame over the diagram manually.', true);
      return;
    }
    const region = stageRegion();
    if (!region) {
      setStatus('The lesson diagram is not visible. Drag the frame manually.', true);
      return;
    }
    state.cropRegion = region;
    renderCrop();
    applySettingsUI();
    setStatus('Frame snapped to the diagram. Adjust it if needed.');
  }

  function refreshPreviewMeta() {
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) return;
    state.previewW = width;
    state.previewH = height;
    preview.style.aspectRatio = `${width} / ${height}`;
    if (settings.mode === 'custom' && !state.cropRegion) initCropRegion();
    if (settings.mode === 'custom') renderCrop();
    updateSourceReadout();
    updateCropVisibility();
    updateControls();
    updateCropReadout();
  }

  function attachPreview(stream) {
    video.srcObject = stream;
    preview.dataset.empty = 'false';
    $('recorder-preview-empty').hidden = true;
    $('recorder-preview-tag').hidden = false;
    video.play().catch(() => {});
    refreshPreviewMeta();
    window.setTimeout(refreshPreviewMeta, 120);
    window.setTimeout(refreshPreviewMeta, 450);
  }

  function clearPreview() {
    video.pause();
    video.srcObject = null;
    preview.dataset.empty = 'true';
    $('recorder-preview-empty').hidden = false;
    $('recorder-preview-tag').hidden = true;
    preview.style.aspectRatio = '16 / 9';
    state.previewW = 0;
    state.previewH = 0;
    state.cropRegion = null;
    state.needsSelection = false;
    state.drag = null;
    cropEl.hidden = true;
    $('recorder-crop-controls').hidden = true;
    $('recorder-crop-fit').hidden = true;
    $('recorder-crop-size').textContent = '';
    $('recorder-output-size').textContent = 'Output: —';
    hideSourceWarning();
    updateSourceReadout();
  }

  function resetAcquiredSource() {
    if (state.sourceReady) engine.clearSource();
    state.sourceReady = false;
    state.acquiredMode = '';
    state.displaySurface = '';
    state.hasSystemAudio = false;
    state.cropRegion = null;
    hideSourceWarning();
    clearPreview();
  }

  function stageFallbackMessage(info) {
    if (info.cropIssue === 'not-tab') {
      return 'You shared a screen or window, so Diagram only can’t isolate the lesson. Drag a frame over the diagram — only that area will be recorded.';
    }
    return 'Automatic diagram cropping wasn’t available for this share. Drag a frame over the diagram — only that area will be recorded.';
  }

  function shareMatchesPage(info) {
    if (info.displaySurface !== 'browser') return false;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const width = Number(info.width) || state.previewW;
    const height = Number(info.height) || state.previewH;
    if (!viewportWidth || !viewportHeight || !width || !height) return false;
    return Math.abs(viewportWidth / viewportHeight - width / height) <= 0.04;
  }

  async function chooseSource() {
    if (state.busy || engine.isRecording) return;
    if (isReelMode()) {
      activateReel();
      return;
    }
    if (!support.display) {
      setStatus('Screen capture is not supported in this browser.', true);
      return;
    }
    if (settings.mode === 'stage' && !support.cropTarget) {
      settings.mode = 'custom';
      saveSettings(settings);
      applySettingsUI();
    }
    state.busy = true;
    state.cropRegion = null;
    clearPreview();
    updateControls();
    setStatus('Waiting for the browser source picker…');
    try {
      const requestedMode = settings.mode;
      const info = await engine.acquire({
        mode: requestedMode,
        includeSystemAudio: settings.systemAudio,
        fps: settings.fps,
        stageElement: document.getElementById('stage-viewport'),
      });
      if (!state.open) {
        engine.releaseAll();
        return;
      }
      state.sourceReady = true;
      state.displaySurface = info.displaySurface;
      state.hasSystemAudio = info.hasSystemAudio;
      state.cropRegion = null;

      // If the auto diagram crop could not run (usually because a screen or
      // window was shared), switch to area selection instead of silently
      // recording the whole surface. A tab share that matches this page's
      // aspect can be fitted to the diagram automatically.
      const stageFallback = requestedMode === 'stage' && !info.cropped;
      if (stageFallback) {
        settings.mode = 'custom';
        saveSettings(settings);
        state.cropRegion = shareMatchesPage(info) ? stageRegion() : null;
        state.needsSelection = true;
      } else {
        state.needsSelection = false;
      }
      state.acquiredMode = settings.mode;

      attachPreview(info.stream);

      if (stageFallback) {
        if (state.cropRegion) {
          showSourceWarning(
            'Automatic diagram cropping wasn’t available, so the frame was fitted to this tab’s diagram. Adjust it if needed.',
            'info',
          );
          setStatus('Source ready — adjust the frame or start recording.');
        } else {
          showSourceWarning(stageFallbackMessage(info), 'info');
          setStatus('Source ready — drag a frame over the diagram.');
        }
      } else if (info.warning) {
        showSourceWarning(info.warning);
        setStatus('Source ready with a fallback.');
      } else {
        setStatus('Source ready.');
      }
    } catch (error) {
      if (error?.name === 'NotAllowedError' || error?.name === 'AbortError') {
        setStatus('Source selection canceled.');
      } else {
        setStatus(error?.message || 'Could not capture that source.', true);
      }
    } finally {
      state.busy = false;
      updateCropVisibility();
      updateSystemNote();
      updateSourceReadout();
      updateControls();
      applySettingsUI();
    }
  }

  function startMeters() {
    stopMeters();
    state.meterTimer = window.setInterval(() => {
      const levels = engine.getAudioLevels();
      $('recorder-meter-mic').style.transform = `scaleX(${levels.mic})`;
      $('recorder-meter-system').style.transform = `scaleX(${levels.system})`;
    }, 100);
  }

  function stopMeters() {
    if (state.meterTimer) {
      clearInterval(state.meterTimer);
      state.meterTimer = 0;
    }
    $('recorder-meter-mic').style.transform = 'scaleX(0)';
    $('recorder-meter-system').style.transform = 'scaleX(0)';
  }

  async function refreshMicDevices() {
    const devices = await listAudioInputs();
    state.micDevices = devices;
    const select = $('recorder-mic-device');
    select.replaceChildren(new Option('System default', ''));
    devices.forEach((device) => {
      select.append(new Option(device.label, device.deviceId));
    });
    if (settings.micDeviceId && !devices.some((device) => device.deviceId === settings.micDeviceId)) {
      settings.micDeviceId = '';
      saveSettings(settings);
    }
    select.value = settings.micDeviceId || '';
  }

  async function enableMicrophone() {
    if (!support.mic) {
      setStatus('Microphone capture is not available in this browser.', true);
      return;
    }
    if (state.busy) return;
    state.busy = true;
    updateControls();
    setStatus('Requesting microphone…');
    try {
      await engine.enableMic({
        deviceId: settings.micDeviceId,
        gain: settings.micGain,
        voiceCleanup: settings.voiceCleanup,
      });
      state.micOn = true;
      await refreshMicDevices();
      startMeters();
      setStatus('Microphone ready.');
    } catch (error) {
      state.micOn = false;
      setStatus(error?.name === 'NotAllowedError' ? 'Microphone permission was denied.' : error?.message || 'Could not start the microphone.', true);
    } finally {
      state.busy = false;
      applySettingsUI();
    }
  }

  function disableMicrophone() {
    engine.disableMic();
    state.micOn = false;
    stopMeters();
    applySettingsUI();
  }

  function getCropRectForResize(handle, start, dx, dy) {
    let left = start.x;
    let top = start.y;
    let right = start.x + start.w;
    let bottom = start.y + start.h;
    if (handle.includes('w')) left = start.x + dx;
    if (handle.includes('e')) right = start.x + start.w + dx;
    if (handle.includes('n')) top = start.y + dy;
    if (handle.includes('s')) bottom = start.y + start.h + dy;
    left = clamp(left, 0, right - MIN_REGION);
    right = clamp(right, left + MIN_REGION, 1);
    top = clamp(top, 0, bottom - MIN_REGION);
    bottom = clamp(bottom, top + MIN_REGION, 1);
    let width = right - left;
    let height = bottom - top;
    const aspect = currentCropAspect();

    if (aspect) {
      const pxAspect = state.previewW / state.previewH;
      if (handle.length === 2) {
        const anchorX = handle.includes('w') ? right : left;
        const anchorY = handle.includes('n') ? bottom : top;
        height = (width * pxAspect) / aspect;
        const maxHeight = handle.includes('n') ? anchorY : 1 - anchorY;
        const maxWidth = handle.includes('w') ? anchorX : 1 - anchorX;
        if (height > maxHeight) {
          height = maxHeight;
          width = (height * aspect) / pxAspect;
        }
        if (width > maxWidth) {
          width = maxWidth;
          height = (width * pxAspect) / aspect;
        }
        width = Math.max(width, MIN_REGION);
        height = Math.max(height, MIN_REGION);
        const nextLeft = handle.includes('w') ? anchorX - width : anchorX;
        const nextTop = handle.includes('n') ? anchorY - height : anchorY;
        return clampRegion({ x: nextLeft, y: nextTop, w: width, h: height });
      }
      if (handle === 'e' || handle === 'w') {
        height = (width * pxAspect) / aspect;
        if (height > 1) {
          height = 1;
          width = (height * aspect) / pxAspect;
        }
        const centerY = start.y + start.h / 2;
        return clampRegion({ x: left, y: centerY - height / 2, w: width, h: height });
      }
      width = (height * aspect) / pxAspect;
      if (width > 1) {
        width = 1;
        height = (width * pxAspect) / aspect;
      }
      const centerX = start.x + start.w / 2;
      return clampRegion({ x: centerX - width / 2, y: top, w: width, h: height });
    }
    return clampRegion({ x: left, y: top, w: width, h: height });
  }

  function pointerToPoint(event, rect) {
    return {
      x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((event.clientY - rect.top) / rect.height, 0, 1),
    };
  }

  function regionFromDrag(origin, point) {
    const aspect = currentCropAspect();
    const directionX = point.x < origin.x ? -1 : 1;
    const directionY = point.y < origin.y ? -1 : 1;
    let width = Math.abs(point.x - origin.x);
    let height = Math.abs(point.y - origin.y);

    if (aspect) {
      const pixelAspect = state.previewW / state.previewH;
      const targetAspect = aspect / pixelAspect;
      const maxWidth = directionX < 0 ? origin.x : 1 - origin.x;
      const maxHeight = directionY < 0 ? origin.y : 1 - origin.y;
      // Follow the larger cursor delta so the frame visibly tracks the drag.
      if (width / Math.max(height, 0.0001) >= targetAspect) {
        height = width / targetAspect;
      } else {
        width = height * targetAspect;
      }
      if (width > maxWidth) {
        width = maxWidth;
        height = width / targetAspect;
      }
      if (height > maxHeight) {
        height = maxHeight;
        width = height * targetAspect;
      }
      if (width < MIN_REGION) {
        width = MIN_REGION;
        height = width / targetAspect;
      }
      if (height < MIN_REGION) {
        height = MIN_REGION;
        width = height * targetAspect;
      }
    }

    return clampRegion({
      x: directionX < 0 ? origin.x - width : origin.x,
      y: directionY < 0 ? origin.y - height : origin.y,
      w: width,
      h: height,
    });
  }

  function onCropPointerDown(event) {
    if (state.busy) return;
    if (event.button !== undefined && event.button !== 0) return;
    const rect = preview.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const onBox = Boolean(state.cropRegion && event.target.closest?.('#recorder-crop-box'));
    const handle = onBox ? event.target.closest('[data-crop-handle]')?.dataset.cropHandle || '' : '';
    state.drag = onBox
      ? {
          type: 'edit',
          handle,
          startX: event.clientX,
          startY: event.clientY,
          region: { ...state.cropRegion },
          rect,
        }
      : {
          type: 'draw',
          origin: pointerToPoint(event, rect),
          startX: event.clientX,
          startY: event.clientY,
          previous: state.cropRegion ? { ...state.cropRegion } : null,
          rect,
        };
    cropEl.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    window.addEventListener('pointermove', onCropPointerMove);
    window.addEventListener('pointerup', onCropPointerUp, { once: true });
    window.addEventListener('pointercancel', onCropPointerUp, { once: true });
  }

  function onCropPointerMove(event) {
    const drag = state.drag;
    if (!drag) return;
    if (drag.type === 'draw') {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 4) return;
      state.cropRegion = regionFromDrag(drag.origin, pointerToPoint(event, drag.rect));
      renderCrop();
      return;
    }
    const dx = (event.clientX - drag.startX) / drag.rect.width;
    const dy = (event.clientY - drag.startY) / drag.rect.height;
    if (drag.handle) {
      state.cropRegion = getCropRectForResize(drag.handle, drag.region, dx, dy);
    } else {
      state.cropRegion = clampRegion({
        x: drag.region.x + dx,
        y: drag.region.y + dy,
        w: drag.region.w,
        h: drag.region.h,
      });
    }
    renderCrop();
  }

  function onCropPointerUp(event) {
    const drag = state.drag;
    if (drag?.type === 'draw') {
      const moved = Math.hypot((event?.clientX ?? drag.startX) - drag.startX, (event?.clientY ?? drag.startY) - drag.startY);
      if (moved < 5) {
        state.cropRegion = drag.previous;
        renderCrop();
      } else {
        setStatus('Area selected. Adjust the frame or start recording.');
      }
    }
    state.drag = null;
    window.removeEventListener('pointermove', onCropPointerMove);
    window.removeEventListener('pointerup', onCropPointerUp);
    window.removeEventListener('pointercancel', onCropPointerUp);
    updateControls();
  }

  function showCountdown(seconds = 3) {
    return new Promise((resolve) => {
      const el = $('recorder-countdown-overlay');
      const num = $('recorder-countdown-num');
      let remaining = seconds;
      let settled = false;
      state.countdownActive = true;
      el.hidden = false;
      num.textContent = String(remaining);
      num.classList.remove('is-tick');
      void num.offsetWidth;
      num.classList.add('is-tick');

      const finish = (canceled) => {
        if (settled) return;
        settled = true;
        clearInterval(timer);
        document.removeEventListener('keydown', onKey, true);
        el.hidden = true;
        state.countdownActive = false;
        resolve(canceled);
      };
      const onKey = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          finish(true);
        }
      };
      document.addEventListener('keydown', onKey, true);
      $('recorder-countdown-cancel').onclick = () => finish(true);
      const timer = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          finish(false);
          return;
        }
        num.textContent = String(remaining);
        num.classList.remove('is-tick');
        void num.offsetWidth;
        num.classList.add('is-tick');
      }, 1000);
    });
  }

  function minimizeOverlay() {
    overlay.classList.add('is-minimized');
    overlay.setAttribute('aria-hidden', 'true');
    dialog.inert = true;
    dialog.setAttribute('inert', '');
  }

  function restoreOverlay() {
    overlay.classList.remove('is-minimized');
    overlay.removeAttribute('aria-hidden');
    dialog.inert = false;
    dialog.removeAttribute('inert');
  }

  function showOverlay() {
    state.open = true;
    state.lastFocus = document.activeElement;
    overlay.hidden = false;
    restoreOverlay();
    launcher.setAttribute('aria-expanded', 'true');
    showSetupOrResult();
    startMeters();
    requestAnimationFrame(() => {
      (state.result ? $('recorder-download') : dialog).focus?.();
    });
  }

  function hideOverlay() {
    state.open = false;
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    launcher.setAttribute('aria-expanded', 'false');
    stopMeters();
    const focusTarget = state.lastFocus instanceof HTMLElement ? state.lastFocus : launcher;
    state.lastFocus = null;
    if (focusTarget?.isConnected) focusTarget.focus();
  }

  function showSetupOrResult() {
    const hasResult = Boolean(state.result);
    $('recorder-setup').hidden = hasResult;
    $('recorder-result').hidden = !hasResult;
    $('recorder-foot').hidden = hasResult;
    launcher.classList.toggle('has-recording', hasResult);
  }

  function showDialog() {
    if (state.open) {
      dialog.focus();
      return;
    }
    if (engine.isRecording) return;
    showOverlay();
    applySettingsUI();
    updateSupportUI();
    updateControls();
    const captureBlocked =
      !support.secure ||
      !support.mediaRecorder ||
      !support.formats.some((format) => format.supported) ||
      (isReelMode() ? !support.canvasStream : !support.display);
    if (!captureBlocked) {
      setStatus(
        isReelMode()
          ? 'Lesson reel ready — start when you are.'
          : state.sourceReady
            ? 'Source ready.'
            : 'Choose a source, then start recording.',
      );
    }
  }

  function requestClose() {
    if (state.busy) return;
    if (engine.isRecording) return;
    if (state.result && !state.resultDownloaded) {
      if (!window.confirm('Discard this recording? It has not been downloaded.')) return;
    }
    closeDialog();
  }

  function closeDialog() {
    if (engine.isRecording) return;
    stopMeters();
    engine.releaseAll();
    deactivateReel();
    state.busy = false;
    state.sourceReady = false;
    state.acquiredMode = '';
    state.hasSystemAudio = false;
    state.micOn = false;
    clearPreview();
    discardResult();
    hideOverlay();
    setStatus('Ready');
  }

  function resetToSetup() {
    stopMeters();
    engine.releaseAll();
    state.sourceReady = false;
    state.acquiredMode = '';
    state.hasSystemAudio = false;
    state.micOn = false;
    clearPreview();
    discardResult();
    restoreOverlay();
    showSetupOrResult();
    applySettingsUI();
    updateControls();
    setStatus(isReelMode() ? 'Lesson reel ready — start when you are.' : 'Choose a source, then start recording.');
    startMeters();
    dialog.focus();
  }

  function discardResult() {
    if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
    state.resultUrl = '';
    state.result = null;
    state.resultDownloaded = false;
    const resultVideo = $('recorder-result-video');
    resultVideo.pause();
    resultVideo.removeAttribute('src');
    resultVideo.load?.();
    launcher.classList.remove('has-recording');
  }

  function showResult(result) {
    state.result = result;
    if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
    state.resultUrl = URL.createObjectURL(result.blob);
    state.resultDownloaded = false;
    const resultVideo = $('recorder-result-video');
    resultVideo.src = state.resultUrl;
    $('recorder-result-meta').textContent = `${formatDuration(result.durationMs)} · ${formatBytes(result.bytes)} · ${result.width}×${result.height}${result.fps ? ` · ${result.fps} fps` : ''}`;
    $('recorder-result-format').textContent = result.container.toUpperCase();
    $('recorder-result-note').textContent = settings.autoDownload
      ? 'A download should start automatically. If it was blocked, use the Download button.'
      : 'Download the file before closing this dialog.';
    restoreOverlay();
    showSetupOrResult();
    requestAnimationFrame(() => $('recorder-download').focus());
    if (settings.autoDownload) {
      window.setTimeout(() => downloadResult(true), 120);
    }
  }

  function downloadResult(auto = false) {
    if (!state.result || !state.resultUrl) return;
    const anchor = document.createElement('a');
    anchor.href = state.resultUrl;
    anchor.download = state.result.filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    state.resultDownloaded = true;
    $('recorder-result-note').textContent = 'Download started. You can download it again if needed.';
    if (!auto) showToast('Download started.');
  }

  function buildCropOptions() {
    if (settings.mode === 'custom' && state.cropRegion) {
      return {
        video,
        region: { ...state.cropRegion },
        maxHeight: resolutionHeight(),
      };
    }
    // H.264 needs even dimensions. If a direct stage/full capture is odd,
    // route it through a full-frame canvas pass that rounds the size down.
    const format = resolveFormat(settings.format) || resolveFormat('auto');
    if (format?.container === 'mp4' && (state.previewW % 2 || state.previewH % 2)) {
      return {
        video,
        region: { x: 0, y: 0, w: 1, h: 1 },
        maxHeight: 0,
      };
    }
    return null;
  }

  function warnBeforeUnload(event) {
    event.preventDefault();
    event.returnValue = '';
    return '';
  }

  async function startRecording() {
    if (state.busy || engine.isRecording) return;
    const reelMode = isReelMode();
    if (reelMode) {
      if (!support.canvasStream || !support.mediaRecorder) {
        setStatus('Lesson reel recording is not supported in this browser.', true);
        return;
      }
      if (!state.reelActive) activateReel();
      if (!state.reelActive) {
        setStatus('The lesson reel could not start. Try closing and reopening the recorder.', true);
        return;
      }
    } else {
      if (!state.sourceReady) {
        await chooseSource();
        if (state.sourceReady) setStatus('Source ready — review the area, then start recording.');
        return;
      }
      if (!state.previewW || !state.previewH) {
        setStatus('Waiting for the source preview to become ready. Try again in a moment.', true);
        return;
      }
      if (settings.mode === 'custom' && !state.cropRegion) {
        if (state.needsSelection) {
          setStatus('Drag a frame over the diagram before recording.', true);
          return;
        }
        initCropRegion();
        if (!state.cropRegion) {
          setStatus('Set a crop area before recording.', true);
          return;
        }
      }
    }
    if (settings.format !== 'auto' && !resolveFormat(settings.format)) {
      setStatus('That format is not supported by this browser.', true);
      return;
    }

    const ctx = getContext() || {};
    let pausedLesson = false;
    const resumeLesson = () => {
      if (!pausedLesson) return;
      pausedLesson = false;
      getContext()?.resumeLesson?.();
    };
    if (reelMode && ctx.isLessonPlaying?.()) {
      // The reel encoder needs a couple of seconds to spin up. Freeze the
      // lesson while it warms up and resume the moment REC goes live, so the
      // first beats of the take are not lost.
      ctx.pauseLesson?.();
      pausedLesson = true;
    }

    stopMeters();
    state.busy = true;
    updateControls();
    setStatus('Get ready…');

    let reel = null;
    let reelFps = 0;
    if (reelMode) {
      reel = ensureReel();
      const info = reelInfo();
      reel.setSize(info.width, info.height);
      reel.setCategory(info.category);
      reelFps = Math.min(30, settings.fps);
      try {
        // Draw a complete first frame and attach the canvas track before the
        // countdown, so the encoder starts with a valid high-resolution frame.
        await reel.render();
        const track = reel.ensureStream(reelFps);
        if (!track) throw new Error('The lesson reel could not create a video track.');
        engine.attachVideoTrack(track, { width: reel.width, height: reel.height });
        state.sourceReady = true;
        state.acquiredMode = 'reel';
        state.displaySurface = 'canvas';
        state.previewW = reel.width;
        state.previewH = reel.height;
        moveReelToStage();
        reel.start({ capture: true, fps: reelFps });
      } catch (error) {
        resumeLesson();
        state.busy = false;
        restoreOverlay();
        setStatus(error?.message || 'Could not start the lesson reel.', true);
        showToast(error?.message || 'Could not start the lesson reel.', 'error');
        startMeters();
        updateControls();
        dialog.focus();
        return;
      }
    }

    minimizeOverlay();

    if (settings.countdown) {
      const canceled = await showCountdown(3);
      if (canceled) {
        resumeLesson();
        if (reelMode) {
          returnReelToPreview();
          engine.clearSource();
        }
        restoreOverlay();
        state.busy = false;
        setStatus('Recording canceled.');
        startMeters();
        updateControls();
        dialog.focus();
        return;
      }
    }

    // Reel capture takes a moment to spin up the high-resolution encoder.
    // Show that work in the HUD so the take does not appear to be live before
    // MediaRecorder has actually started its timeline.
    if (reelMode) {
      $('recorder-hud').hidden = false;
      $('recorder-hud').classList.remove('is-live');
      $('recorder-hud-state').textContent = 'STARTING';
      $('recorder-hud-time').textContent = '00:00';
      $('recorder-hud-meta').textContent = 'Preparing encoder…';
      $('recorder-hud-pause').disabled = true;
      $('recorder-hud-stop').disabled = true;
    }

    try {
      if (reelMode) {
        await engine.start({
          fps: reelFps,
          format: settings.format,
          quality: settings.quality,
          width: reel.width,
          height: reel.height,
          filenameBase: filenameBase(),
          crop: null,
        });
      } else {
        await engine.setFps(settings.fps);
        const dims = outputInfo();
        await engine.start({
          fps: settings.fps,
          format: settings.format,
          quality: settings.quality,
          width: dims.width,
          height: dims.height,
          filenameBase: filenameBase(),
          crop: buildCropOptions(),
        });
      }
      // MediaRecorder is now live; let the lesson continue from the frame the
      // take actually starts on.
      resumeLesson();
      state.busy = false;
      updateControls();
      $('recorder-hud').hidden = false;
      $('recorder-hud-pause').textContent = 'Pause';
      $('recorder-hud-stop').disabled = false;
      $('recorder-hud-mic').hidden = !engine.audio.getStatus().mic;
      $('recorder-hud').classList.add('is-live');
      window.addEventListener('beforeunload', warnBeforeUnload);
    } catch (error) {
      resumeLesson();
      if (reelMode) {
        $('recorder-hud').hidden = true;
        returnReelToPreview();
        engine.clearSource();
      }
      restoreOverlay();
      state.busy = false;
      setStatus(error?.message || 'Could not start the recording.', true);
      showToast(error?.message || 'Could not start the recording.', 'error');
      startMeters();
      updateControls();
      dialog.focus();
    }
  }

  function handleEngineState(payload) {
    if (payload.state === 'recording' || payload.state === 'paused' || payload.state === 'stopping') {
      $('recorder-hud').hidden = false;
      $('recorder-hud-time').textContent = formatDuration(payload.elapsedMs);
      $('recorder-hud-meta').textContent = `${payload.formatLabel || ''}${payload.formatLabel ? ' · ' : ''}${formatBytes(payload.bytes)}`;
      $('recorder-hud-state').textContent = payload.state === 'paused' ? 'PAUSED' : payload.state === 'stopping' ? 'SAVING' : 'REC';
      $('recorder-hud').classList.toggle('is-paused', payload.state === 'paused');
      $('recorder-hud-pause').textContent = payload.state === 'paused' ? 'Resume' : 'Pause';
      $('recorder-hud-pause').disabled = payload.state === 'stopping';
      $('recorder-hud-stop').disabled = payload.state === 'stopping';
      $('recorder-hud-mic').hidden = !payload.audio.mic;
      $('recorder-hud-mic').setAttribute('aria-pressed', String(payload.audio.micMuted));
      $('recorder-hud-mic').classList.toggle('is-muted', payload.audio.micMuted);
      $('recorder-hud-mic').textContent = payload.audio.micMuted ? 'Mic off' : 'Mic on';
      return;
    }

    if (payload.state === 'done') {
      window.removeEventListener('beforeunload', warnBeforeUnload);
      $('recorder-hud').hidden = true;
      $('recorder-hud').classList.remove('is-live');
      stopMeters();
      returnReelToPreview({ resume: false });
      state.sourceReady = false;
      state.acquiredMode = '';
      state.hasSystemAudio = false;
      state.micOn = false;
      clearPreview();
      state.busy = false;
      state.open = true;
      overlay.hidden = false;
      restoreOverlay();
      if (payload.result) {
        showResult(payload.result);
      } else {
        setStatus('The recording finished, but no file was produced.', true);
        showSetupOrResult();
      }
      launcher.setAttribute('aria-expanded', 'true');
      applySettingsUI();
      return;
    }

    if (payload.state === 'idle' && payload.reason === 'source-ended' && state.open) {
      state.sourceReady = false;
      state.acquiredMode = '';
      state.hasSystemAudio = false;
      clearPreview();
      updateSystemNote();
      updateSourceReadout();
      updateControls();
      setStatus('The shared source was closed.', true);
    }
  }

  // Event wiring -------------------------------------------------------------
  launcher.addEventListener('click', () => {
    if (engine.isRecording) {
      $('recorder-hud-stop').focus();
      return;
    }
    showDialog();
  });
  $('recorder-close').addEventListener('click', requestClose);
  $('recorder-cancel').addEventListener('click', requestClose);
  pickBtn.addEventListener('click', chooseSource);
  startBtn.addEventListener('click', startRecording);

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) requestClose();
  });

  overlay.addEventListener('keydown', (event) => {
    if (overlay.classList.contains('is-minimized')) return;
    event.stopPropagation();
  });

  $('recorder-mode-pills').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-rec-mode]');
    if (!btn || state.busy || engine.isRecording) return;
    const mode = btn.dataset.recMode;
    if (!supportsMode(mode) || mode === settings.mode) return;
    const previousMode = settings.mode;
    settings.mode = mode;
    saveSettings(settings);
    if (previousMode === 'reel') deactivateReel();
    resetAcquiredSource();
    setStatus(mode === 'reel' ? 'Lesson reel ready — start when you are.' : `${MODE_LABELS[mode]} selected. Choose a source.`);
    applySettingsUI();
  });

  $('recorder-fps').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-rec-fps]');
    if (!btn || state.busy) return;
    settings.fps = Number(btn.dataset.recFps);
    saveSettings(settings);
    if (state.sourceReady) engine.setFps(settings.fps);
    applySettingsUI();
  });

  $('recorder-quality').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-rec-quality]');
    if (!btn || state.busy) return;
    settings.quality = btn.dataset.recQuality;
    saveSettings(settings);
    applySettingsUI();
  });

  $('recorder-format').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-rec-format]');
    if (!btn || state.busy || btn.disabled) return;
    settings.format = btn.dataset.recFormat;
    saveSettings(settings);
    applySettingsUI();
  });

  $('recorder-resolution').addEventListener('change', (event) => {
    settings.resolution = RESOLUTIONS.has(event.target.value) ? event.target.value : 'source';
    saveSettings(settings);
    updateCropReadout();
    updateControls();
  });

  $('recorder-crop-aspects').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-rec-aspect]');
    if (!btn || state.busy) return;
    settings.cropAspect = btn.dataset.recAspect;
    saveSettings(settings);
    if (state.cropRegion && settings.mode === 'custom') {
      const aspect = currentCropAspect();
      state.cropRegion = aspect
        ? fitRegionToAspect(state.cropRegion, aspect, state.previewW, state.previewH)
        : clampRegion(state.cropRegion);
      renderCrop();
    }
    applySettingsUI();
  });

  $('recorder-crop-fit').addEventListener('click', fitCropToStage);
  $('recorder-crop-reset').addEventListener('click', resetCropRegion);

  cropEl.addEventListener('pointerdown', onCropPointerDown);
  cropBox.addEventListener('keydown', (event) => {
    if (!state.cropRegion || !event.key.startsWith('Arrow')) return;
    const step = event.shiftKey ? 0.05 : 0.01;
    const region = { ...state.cropRegion };
    if (event.key === 'ArrowLeft') region.x -= step;
    if (event.key === 'ArrowRight') region.x += step;
    if (event.key === 'ArrowUp') region.y -= step;
    if (event.key === 'ArrowDown') region.y += step;
    state.cropRegion = clampRegion(region);
    renderCrop();
    event.preventDefault();
  });

  $('recorder-system-audio').addEventListener('change', (event) => {
    settings.systemAudio = event.target.checked;
    saveSettings(settings);
    if (state.sourceReady && engine.audio.getStatus().system) {
      engine.setSystemMuted(!settings.systemAudio);
    }
    updateSystemNote();
  });

  $('recorder-mic').addEventListener('change', (event) => {
    if (event.target.checked) enableMicrophone();
    else disableMicrophone();
  });

  $('recorder-mic-device').addEventListener('change', async (event) => {
    settings.micDeviceId = event.target.value;
    saveSettings(settings);
    if (state.micOn) {
      disableMicrophone();
      await enableMicrophone();
    }
  });

  $('recorder-mic-gain').addEventListener('input', (event) => {
    settings.micGain = clamp(Number(event.target.value) / 100, 0, 2);
    $('recorder-gain-val').textContent = `${Math.round(settings.micGain * 100)}%`;
    engine.setMicGain(settings.micGain);
    saveSettings(settings);
  });

  $('recorder-voice').addEventListener('change', async (event) => {
    settings.voiceCleanup = event.target.checked;
    saveSettings(settings);
    if (state.micOn) {
      disableMicrophone();
      await enableMicrophone();
    }
  });

  $('recorder-countdown').addEventListener('change', (event) => {
    settings.countdown = event.target.checked;
    saveSettings(settings);
  });

  $('recorder-autodownload').addEventListener('change', (event) => {
    settings.autoDownload = event.target.checked;
    saveSettings(settings);
  });

  $('recorder-hud-pause').addEventListener('click', () => {
    if (engine.state === 'paused') engine.resume();
    else engine.pause();
  });
  $('recorder-hud-stop').addEventListener('click', async () => {
    $('recorder-hud-stop').disabled = true;
    $('recorder-hud-state').textContent = 'SAVING';
    setStatus('Finishing the recording…');
    try {
      await engine.stop();
    } catch (error) {
      showToast(error?.message || 'Could not finish the recording.', 'error');
    }
  });
  $('recorder-hud-mic').addEventListener('click', () => {
    engine.setMicMuted(!engine.audio.getStatus().micMuted);
  });

  $('recorder-download').addEventListener('click', () => downloadResult(false));
  $('recorder-again').addEventListener('click', () => resetToSetup());

  $('recorder-close').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
  });

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || !state.open || engine.isRecording || state.countdownActive) return;
      if (event.target instanceof Element && event.target.closest('#recorder-dialog')) {
        event.preventDefault();
        event.stopPropagation();
        requestClose();
      }
    },
    true,
  );

  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || overlay.hidden || overlay.classList.contains('is-minimized')) return;
    const focusables = [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]')].filter(
      (el) => el.offsetParent !== null && !el.closest('[hidden]'),
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  video.addEventListener('loadedmetadata', refreshPreviewMeta);
  video.addEventListener('resize', refreshPreviewMeta);

  refreshMicDevices();
  applySettingsUI();
  updateSupportUI();
  if (settings.mode === 'stage' && !support.cropTarget) {
    settings.mode = 'custom';
    saveSettings(settings);
  }

  return {
    open: showDialog,
    close: requestClose,
    destroy() {
      if (engine.isRecording) engine.cancel();
      else engine.releaseAll();
      if (state.reel) {
        state.reel.dispose();
        state.reel = null;
      }
      state.reelActive = false;
      window.removeEventListener('beforeunload', warnBeforeUnload);
      stopMeters();
      discardResult();
      overlay.remove();
      hud.remove();
      countdown.remove();
      toast.remove();
      launcher.remove();
    },
  };
}
