/*============================================================================
  HIGH-RESOLUTION DIAGRAM RENDERER
  Renders the live lesson diagram into a fixed video frame (1080 x 1920 for
  9:16) with no title, captions, or browser chrome. The stage artwork stays
  vector-sharp, so the recording never depends on the browser window size, the
  screen-share source resolution, or the crop tool.
============================================================================*/

import { drawStageEffects } from './stage-effects.js';
import { appendSprites, drawSprites, packSprites, reuseSprites, stageSprites } from './stage-sprites.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const OUTPUT_SIZES = {
  '9:16': { width: 1080, height: 1920 },
  '4:5': { width: 1080, height: 1350 },
  '1:1': { width: 1080, height: 1080 },
  '16:9': { width: 1920, height: 1080 },
  '4:3': { width: 1440, height: 1080 },
};

export function reelOutputSize(aspect = '16:9') {
  return OUTPUT_SIZES[aspect] || OUTPUT_SIZES['16:9'];
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      // Resolve only after the raster is decoded, so drawImage() never blocks
      // the render loop on an SVG that has loaded but is not paint-ready.
      if (typeof image.decode !== 'function') {
        resolve(image);
        return;
      }
      image.decode().then(() => resolve(image), () => resolve(image));
    };
    image.onerror = () => reject(new Error('The lesson artwork could not be rasterized.'));
    image.src = url;
  });
}

function roundRect(ctx, x, y, w, h, radius) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

function activeSvg(selector) {
  const slots = [...document.querySelectorAll('#stage .stage__slot.is-active')];
  for (let i = slots.length - 1; i >= 0; i -= 1) {
    const found = slots[i].querySelector(selector);
    if (found) return found;
  }
  return null;
}

export class ReelRenderer {
  constructor({ width = 1080, height = 1920, fps = 30 } = {}) {
    this.width = Math.max(2, Math.round(width / 2) * 2);
    this.height = Math.max(2, Math.round(height / 2) * 2);
    this.fps = clamp(Number(fps) || 30, 12, 60);
    this.previewFps = 24;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'recorder-reel-canvas';
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext('2d', { alpha: false, desynchronized: true });
    this.running = false;
    this.captureMode = false;
    this.timer = 0;
    this.raf = 0;
    this.nextFrameAt = 0;
    this.rendering = false;
    this.stream = null;
    this.videoTrack = null;
    this.videoRate = 0;
    this.paletteKey = '';
    this.palette = null;
    this.vars = '';
    this.lastSvg = null;
    this.lastSvgText = '';
    this.svgLoading = false;
    this.artBounds = null;
    this.stageCache = null;
    this.illustrationCache = null;
    this.pendingIllustration = null;
    this.cssCache = { key: null, text: '' };
    this.layout = null;
    this.fontsReady = false;
  }

  get videoReady() {
    return Boolean(this.videoTrack && this.videoTrack.readyState === 'live');
  }

  setSize(width, height) {
    const nextWidth = Math.max(2, Math.round(width / 2) * 2);
    const nextHeight = Math.max(2, Math.round(height / 2) * 2);
    if (nextWidth === this.width && nextHeight === this.height) return;
    this.width = nextWidth;
    this.height = nextHeight;
    this.canvas.width = nextWidth;
    this.canvas.height = nextHeight;
  }

  ensureStream(fps) {
    const rate = clamp(Number(fps) || this.fps, 12, 60);
    if (this.videoReady && this.videoRate === rate) return this.videoTrack;
    if (this.stream) this.stream.getTracks().forEach((track) => track.stop());
    // Automatic canvas capture emits a frame on every paint, using the real
    // paint times for media timestamps. requestFrame() looked deterministic
    // but Chrome duplicated frames when the canvas had not been repainted and
    // produced long gaps around encoder start-up. Painting the canvas at a
    // steady cadence gives the encoder an even 30 fps timeline.
    this.stream = this.canvas.captureStream(rate);
    this.videoRate = rate;
    this.videoTrack = this.stream.getVideoTracks()[0] || null;
    if (this.videoTrack) this.videoTrack.contentHint = 'detail';
    return this.videoTrack;
  }

  start({ capture = false, fps } = {}) {
    if (Number(fps)) this.fps = clamp(Number(fps) || 30, 12, 60);
    const mode = Boolean(capture);
    const changed = mode !== this.captureMode;
    this.captureMode = mode;
    if (this.captureMode) this.ensureStream();
    if (!this.running) {
      this.running = true;
      this.nextFrameAt = 0;
      this.queueFrame();
    } else if (changed) {
      this.nextFrameAt = 0;
      this.queueFrame();
    }
  }

  setCapture(capture, fps) {
    if (Number(fps)) this.fps = clamp(Number(fps) || 30, 12, 60);
    const mode = Boolean(capture);
    const changed = mode !== this.captureMode;
    this.captureMode = mode;
    if (capture) this.ensureStream();
    if (changed && this.running) {
      this.nextFrameAt = 0;
      this.queueFrame();
    }
  }

  // MediaRecorder owns the pause/resume timeline; the renderer keeps painting
  // so the live preview and the next encoded frame stay current.
  pauseFrames() {}

  resumeFrames() {}

  stop() {
    this.running = false;
    this.captureMode = false;
    this.cancelSchedule();
    this.stageCache?.observer.disconnect();
    this.stageCache = null;
  }

  dispose() {
    this.stop();
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore already-ended tracks.
        }
      });
    }
    this.stream = null;
    this.videoTrack = null;
    this.videoRate = 0;
    this.canvas.remove();
  }

  cancelSchedule() {
    if (this.timer) {
      window.clearTimeout(this.timer);
      this.timer = 0;
    }
    if (this.raf) {
      window.cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  scheduleWake(delay) {
    this.cancelSchedule();
    // Use a timer instead of requestAnimationFrame so the capture pump isn't
    // gated by the display refresh rate (which runs at ~17 Hz at 1080x1920 on
    // this machine). Frame pacing is handled by nextFrameAt in queueFrame().
    this.timer = window.setTimeout(() => {
      this.timer = 0;
      this.queueFrame();
    }, Math.max(0, delay));
  }

  pump() {
    this.queueFrame();
  }

  queueFrame() {
    if (!this.running || this.rendering) return;
    const fps = this.captureMode ? this.fps : Math.min(this.previewFps, this.fps);
    const frameMs = 1000 / fps;
    const now = performance.now();
    if (!this.nextFrameAt) this.nextFrameAt = now;
    const remaining = this.nextFrameAt - now;
    if (remaining > 1) {
      this.scheduleWake(remaining);
      return;
    }
    this.cancelSchedule();
    this.rendering = true;
    this.nextFrameAt += frameMs;
    this.render()
      .catch(() => {
        // Keep the last good frame on transient SVG decode or layout errors.
      })
      .finally(() => {
        this.rendering = false;
        if (!this.running) return;
        // Skip missed slots. An immediate catch-up loop can starve the next
        // animation tick and send duplicate frames to the encoder.
        const after = performance.now();
        if (this.nextFrameAt <= after) {
          this.nextFrameAt = after;
          this.scheduleWake(0);
          return;
        }
        this.queueFrame();
      });
  }

  // A decoded SVG is the only thing that can advance the picture. Pull the
  // next render forward so the loop isn't idle for up to a full frame budget
  // after the image is ready.
  wakeRender() {
    if (!this.running || this.rendering || !this.timer) return;
    this.nextFrameAt = 0;
    this.queueFrame();
  }

  updatePalette() {
    const root = document.documentElement;
    const key = `${root.dataset.theme || ''}|${root.classList.contains('dark') ? 'dark' : 'light'}`;
    if (key === this.paletteKey && this.palette) return this.palette;

    const rootStyle = getComputedStyle(root);
    const stage = document.getElementById('stage-viewport');
    const watermark = document.getElementById('stage-watermark');
    const stageStyle = stage ? getComputedStyle(stage) : null;
    const watermarkStyle = watermark ? getComputedStyle(watermark) : null;
    const fontFamily = rootStyle.getPropertyValue('--font-sans').trim() || 'Inter, sans-serif';
    const dark = key.endsWith('dark');

    let vars = '';
    for (const name of rootStyle) {
      if (name.startsWith('--')) vars += `${name}:${rootStyle.getPropertyValue(name)};`;
    }

    this.vars = vars;
    this.palette = {
      key,
      dark,
      fontFamily,
      paper: stageStyle?.backgroundColor || (dark ? '#101116' : '#faf3e9'),
      watermarkBg: watermarkStyle?.backgroundColor || (dark ? 'rgba(22,24,30,0.86)' : 'rgba(250,246,238,0.86)'),
      watermarkBorder: dark ? 'rgba(255,255,255,0.16)' : 'rgba(60,45,30,0.16)',
      watermarkInk: watermarkStyle?.color || (dark ? '#9ba0ae' : '#7a7065'),
    };
    this.paletteKey = key;
    return this.palette;
  }

  // The diagram owns the whole frame: no title, caption card, or progress
  // bar. Keep a safe broadcast margin around the artwork.
  computeLayout() {
    const { width: W, height: H } = this;
    const base = Math.min(W, H);
    const margin = Math.round(base * 0.078);
    this.layout = {
      margin,
      art: {
        x: margin,
        y: margin,
        w: W - margin * 2,
        h: H - margin * 2,
      },
    };
    return this.layout;
  }

  async render() {
    const ctx = this.ctx;
    const palette = this.updatePalette();
    if (!this.fontsReady) {
      try {
        await document.fonts?.ready;
      } catch {
        // Fall back to the system stack when fonts cannot be awaited.
      }
      this.fontsReady = true;
    }
    const layout = this.computeLayout();

    ctx.save();
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();

    await this.drawArt(palette, layout);
    this.drawWatermark(palette, layout);
  }

  artworkSvg() {
    const illustration = activeSvg('.short-illustration:not([hidden]) svg');
    if (illustration && illustration.getBoundingClientRect().width > 0) {
      return { svg: illustration, box: this.layout.art, mono: false };
    }
    const stageSvg = activeSvg('svg.stage-svg');
    if (stageSvg) return { svg: stageSvg, box: this.layout.art, mono: true };
    return null;
  }

  stageSceneKey(svg) {
    return [...svg.querySelectorAll(':scope > .layer-ents > .ent')]
      .map((el) => el.getAttribute('data-id') || '')
      .sort()
      .join('|');
  }

  // The diagram engine uses a camera viewBox that is often wider than the
  // artwork itself, leaving big empty bands around the drawing. Measure the
  // painted layers and fit the rendered view to them so the diagram fills the
  // reel the way a purpose-built video frame would.
  fitStageViewBox(svg, box) {
    const camera = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const now = performance.now();
    const key = this.stageSceneKey(svg);
    const fresh = !this.artBounds || this.artBounds.svg !== svg;
    const sceneChanged = !fresh && this.artBounds.key !== key;
    // A new scene adds all of its entities up front, so the first fit already
    // covers the entrance. Ignore the key churn while those entities leave
    // again; recomputing the crop mid-transition made the whole diagram pump.
    const cooling = sceneChanged && now - this.artBounds.at < 1500;
    if (fresh || (sceneChanged && !cooling)) {
      let bounds = null;
      for (const layer of svg.querySelectorAll('g[class*="layer-"]')) {
        let part;
        try {
          part = layer.getBBox();
        } catch {
          continue;
        }
        if (!part || !(part.width > 0) || !(part.height > 0)) continue;
        bounds = bounds
          ? {
              x: Math.min(bounds.x, part.x),
              y: Math.min(bounds.y, part.y),
              right: Math.max(bounds.right, part.x + part.width),
              bottom: Math.max(bounds.bottom, part.y + part.height),
            }
          : { x: part.x, y: part.y, right: part.x + part.width, bottom: part.y + part.height };
      }
      this.artBounds = { svg, key, at: now, bounds };
    } else if (sceneChanged) {
      // Keep the current crop but remember the scene so a later transition can
      // refit once things are settled.
      this.artBounds.key = key;
    }
    const bounds = this.artBounds.bounds;
    if (!bounds) return '';
    const aspect = box.w / box.h;
    const pad = 1.08;
    let width = Math.max(bounds.right - bounds.x, (bounds.bottom - bounds.y) * aspect) * pad;
    let height = width / aspect;
    // Do not zoom in more than about 2.2x, even for a tiny diagram.
    if (camera.length === 4 && camera.every(Number.isFinite)) {
      const minWidth = camera[2] * 0.45;
      const minHeight = camera[3] * 0.45;
      const lift = Math.max(1, minWidth / width, minHeight / height);
      width *= lift;
      height *= lift;
    }
    const cx = (bounds.x + bounds.right) / 2;
    const cy = (bounds.y + bounds.bottom) / 2;
    return `${(cx - width / 2).toFixed(2)} ${(cy - height / 2).toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)}`;
  }

  // Standalone SVG images cannot read the page stylesheet, but the diagram
  // engine paints links, packets and entity parts through CSS classes. Copy
  // the class rules that the current artwork actually uses into the SVG.
  svgCss(svg) {
    const classes = new Set();
    const add = (el) => {
      const value = el.getAttribute('class');
      if (!value) return;
      value.trim().split(/\s+/).forEach((name) => name && classes.add(name));
    };
    add(svg);
    svg.querySelectorAll('[class]').forEach(add);
    const key = [...classes].sort().join(' ');
    if (this.cssCache.key === key) return this.cssCache.text;

    let text = '';
    const list = [...classes];
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue; // Cross-origin stylesheets (fonts) are not needed here.
      }
      for (const rule of rules) {
        if (rule.type !== CSSRule.STYLE_RULE || !rule.selectorText) continue;
        const selector = rule.selectorText;
        if (list.some((name) => selector.includes(`.${name}`))) text += `${rule.cssText}\n`;
      }
    }
    this.cssCache = { key, text };
    return text;
  }

  nodePath(root, el) {
    const path = [];
    for (let node = el; node && node !== root; node = node.parentElement) {
      const parent = node.parentElement;
      if (!parent) return null;
      path.unshift([...parent.children].indexOf(node));
    }
    return path;
  }

  // Illustration entrances animate cue groups (opacity plus translate/scale)
  // while the drawing inside each cue stays put. Rasterizing the whole SVG on
  // every frame to reproduce a fade saturated the renderer and starved the
  // live GSAP animation. Layerize the shot instead: one raster per cue, then
  // composite the live cue opacity and transform on the canvas every frame.
  layerPlan(svg) {
    const cues = [...svg.querySelectorAll('[data-cue]')];
    if (cues.length < 2) return null;
    let parent = cues[0].parentElement;
    while (parent && parent !== svg && !cues.every((cue) => parent.contains(cue))) {
      parent = parent.parentElement;
    }
    if (!parent || !cues.every((cue) => parent.contains(cue))) return null;
    const layers = [...parent.children].filter((el) => el.hasAttribute('data-cue'));
    if (layers.length < 2) return null;
    // Transforms and opacity above the cue roots are baked into the layer
    // rasters, so they have to be static. If they animate, use the full frame
    // path instead.
    for (let node = parent; node && node !== svg; node = node.parentElement) {
      if (
        node.getAttribute('transform') ||
        node.getAttribute('opacity') ||
        node.style?.opacity ||
        node.style?.transform
      ) {
        return null;
      }
    }
    if (svg.getAttribute('transform') || svg.getAttribute('opacity') || svg.style?.opacity || svg.style?.transform) {
      return null;
    }
    return { parent, layers };
  }

  layerStyleText(svg, palette) {
    return (
      `:root{${this.vars}}svg{background:transparent}svg text{font-family:${palette.fontFamily};white-space:pre}\n` +
      // A standalone image restarts CSS animations from zero. The layer's
      // transform and opacity are applied live, so freeze everything else.
      `*{animation:none!important;transition:none!important}\n` +
      this.svgCss(svg)
    );
  }

  buildIllustrationSvg(svg, box, styleText, { cue = null, parent = null } = {}) {
    const clone = svg.cloneNode(true);
    if (cue) {
      const path = this.nodePath(svg, cue);
      if (!path) return '';
      let node = clone;
      const keepTags = new Set(['defs', 'style', 'title', 'desc', 'metadata']);
      for (const index of path) {
        const target = [...node.children][index];
        if (!target) return '';
        for (const child of [...node.children]) {
          if (child === target || keepTags.has(child.tagName.toLowerCase())) continue;
          child.remove();
        }
        node = target;
      }
      node.removeAttribute('transform');
      node.removeAttribute('opacity');
      if (node.style) {
        node.style.removeProperty('transform');
        node.style.removeProperty('opacity');
      }
    } else if (parent) {
      // Base: everything in the root group except the cue layers.
      const path = this.nodePath(svg, parent);
      let node = clone;
      if (path) {
        for (const index of path) node = node.children[index];
        if (node) {
          for (const child of [...node.children]) {
            if (child.hasAttribute('data-cue')) child.remove();
          }
        }
      }
    }
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(Math.round(box.w)));
    clone.setAttribute('height', String(Math.round(box.h)));
    clone.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = styleText;
    clone.append(style);
    return new XMLSerializer().serializeToString(clone);
  }

  normalizedCue(el) {
    const clone = el.cloneNode(true);
    clone.removeAttribute('transform');
    clone.removeAttribute('opacity');
    if (clone.style) {
      clone.style.removeProperty('transform');
      clone.style.removeProperty('opacity');
    }
    return new XMLSerializer().serializeToString(clone);
  }

  queueIllustrationPart(part, text, box) {
    if (!text || part.loading || part.text === text) return;
    part.loading = true;
    loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`)
      .then((image) => {
        part.text = text;
        part.image = image;
      })
      .catch(() => {
        // Keep the previous raster and try again on the next refresh.
      })
      .finally(() => {
        part.loading = false;
        this.wakeRender();
      });
  }

  createIllustrationCache(svg, box, palette, plan, key) {
    const cache = {
      svg,
      key,
      plan,
      styleText: this.layerStyleText(svg, palette),
      base: { text: '', image: null, loading: false, at: 0 },
      layers: [],
      baseAt: 0,
    };
    const baseText = this.buildIllustrationSvg(svg, box, cache.styleText, { parent: plan.parent });
    this.queueIllustrationPart(cache.base, baseText, box);
    for (const el of plan.layers) {
      cache.layers.push({
        el,
        text: '',
        normalized: this.normalizedCue(el),
        image: null,
        loading: false,
        initialized: false,
        checkAt: 0,
      });
    }
    return cache;
  }

  refreshIllustrationCache(cache, box) {
    const now = performance.now();
    if (!cache.base.loading && now - cache.baseAt > 220) {
      cache.baseAt = now;
      const text = this.buildIllustrationSvg(cache.svg, box, cache.styleText, { parent: cache.plan.parent });
      if (text !== cache.base.text) this.queueIllustrationPart(cache.base, text, box);
    }
    for (const part of cache.layers) {
      if (part.loading) continue;
      if (!part.initialized) {
        // Spread the initial decodes across frames so a scene change does not
        // block the main thread with six full-resolution rasters at once.
        part.initialized = true;
        const text = this.buildIllustrationSvg(cache.svg, box, cache.styleText, { cue: part.el });
        if (text) this.queueIllustrationPart(part, text, box);
        return;
      }
      if (now - part.checkAt < 110) continue;
      part.checkAt = now;
      const normalized = this.normalizedCue(part.el);
      if (normalized === part.normalized) continue;
      part.normalized = normalized;
      const text = this.buildIllustrationSvg(cache.svg, box, cache.styleText, { cue: part.el });
      if (text && text !== part.text) this.queueIllustrationPart(part, text, box);
    }
  }

  cueState(el) {
    let opacity = 1;
    const inline = el.style?.opacity || el.getAttribute('opacity');
    if (inline) {
      const value = Number(inline);
      if (Number.isFinite(value)) opacity = value;
    } else if (el.getAttribute('class')) {
      const value = Number(getComputedStyle(el).opacity);
      if (Number.isFinite(value)) opacity = value;
    }
    const raw = el.style?.transform || el.getAttribute('transform');
    let matrix = null;
    if (raw) {
      try {
        const m = new DOMMatrix(raw);
        matrix = { a: m.a, b: m.b, c: m.c, d: m.d, e: m.e, f: m.f };
      } catch {
        matrix = null;
      }
    }
    return { opacity, matrix };
  }

  drawIllustrationCache(cache, box) {
    const ctx = this.ctx;
    if (cache.base.image) ctx.drawImage(cache.base.image, box.x, box.y, box.w, box.h);
    const camera = (cache.svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (camera.length !== 4 || !camera.every(Number.isFinite)) return;
    const scale = Math.min(box.w / camera[2], box.h / camera[3]);
    const ox = box.x + (box.w - camera[2] * scale) / 2;
    const oy = box.y + (box.h - camera[3] * scale) / 2;
    for (const part of cache.layers) {
      if (!part.image) continue;
      const state = this.cueState(part.el);
      if (!state || state.opacity <= 0.001) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.opacity);
      if (state.matrix) {
        const m = state.matrix;
        ctx.translate(ox, oy);
        ctx.scale(scale, scale);
        ctx.translate(camera[0], camera[1]);
        ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
        ctx.translate(-camera[0], -camera[1]);
        ctx.scale(1 / scale, 1 / scale);
        ctx.translate(-ox, -oy);
      }
      ctx.drawImage(part.image, box.x, box.y, box.w, box.h);
      ctx.restore();
    }
  }

  drawLastArt(box) {
    if (!this.lastSvg?.image) return;
    this.ctx.drawImage(this.lastSvg.image, box.x, box.y, box.w, box.h);
  }

  async drawArt(palette, layout) {
    const found = this.artworkSvg();
    if (!found) {
      if (this.stageCache) this.drawStageCache(this.stageCache, this.layout.art);
      if (this.lastSvg?.image) {
        const { image, box } = this.lastSvg;
        this.ctx.drawImage(image, box.x, box.y, box.w, box.h);
      }
      return;
    }
    const { svg, box, mono } = found;
    if (mono) {
      this.illustrationCache = null;
      this.pendingIllustration = null;
      await this.drawStage(svg, box, palette);
      return;
    }
    const plan = this.layerPlan(svg);
    if (plan) {
      const key = `${Math.round(box.w)}x${Math.round(box.h)}|${palette.key}`;
      let cache = this.illustrationCache;
      if (!cache || cache.svg !== svg || cache.key !== key) {
        let pending = this.pendingIllustration;
        if (!pending || pending.svg !== svg || pending.key !== key) {
          pending = this.createIllustrationCache(svg, box, palette, plan, key);
          this.pendingIllustration = pending;
        }
        if (!pending.base.image) {
          // Keep the previous scene on screen for the beat it takes to decode
          // the new base; on the very first frame, reuse the last full raster.
          if (cache) this.drawIllustrationCache(cache, box);
          else this.drawLastArt(box);
          return;
        }
        this.illustrationCache = pending;
        this.pendingIllustration = null;
        cache = pending;
      }
      this.refreshIllustrationCache(cache, box);
      this.drawIllustrationCache(cache, box);
      return;
    }
    // No cue layers (or animated ancestors): re-raster the whole frame.
    this.illustrationCache = null;
    this.pendingIllustration = null;
    // Only serialize while no snapshot is decoding. The artwork changes on
    // every animation tick, so producing and then discarding a string for
    // every render tick only steals time from the animation and the decoder.
    if (!this.svgLoading) {
      const clone = svg.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(Math.round(box.w)));
      clone.setAttribute('height', String(Math.round(box.h)));
      clone.setAttribute('preserveAspectRatio', 'xMidYMid meet');

      const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      style.textContent =
        `:root{${this.vars}}svg{background:transparent}svg text{font-family:${palette.fontFamily};white-space:pre}\n` +
        this.svgCss(svg);
      clone.insertBefore(style, clone.firstChild);

      const text = new XMLSerializer().serializeToString(clone);
      if (text !== this.lastSvgText) {
        // Decode off the critical path. Waiting on every SVG image makes the
        // render loop miss its frame budget and stalls the lesson animation.
        // Draw the latest decoded frame and let the next one arrive when ready.
        this.svgLoading = true;
        const image = loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`);
        image
          .then((loaded) => {
            this.lastSvgText = text;
            this.lastSvg = { image: loaded, box: { ...box } };
          })
          .catch(() => {
            // Keep the previous artwork frame and retry on the next tick.
          })
          .finally(() => {
            // Clear the gate before waking the loop; otherwise the immediate
            // render is skipped and the next snapshot waits a whole frame.
            this.svgLoading = false;
            this.wakeRender();
          });
      }
    }
    if (this.lastSvg?.image) {
      this.lastSvg.box = { ...box };
      this.ctx.drawImage(this.lastSvg.image, box.x, box.y, box.w, box.h);
    }
  }

  // A decoded SVG image is still a vector document. Replaying it through
  // drawImage on every frame repeats the filters, text and grid mask. Keep
  // actual pixels for each layer and only rebuild layers whose artwork changed.
  createStageCache(svg) {
    this.stageCache?.observer.disconnect();
    const floor = svg.querySelector('.layer-floor');
    const parts = [
      { nodes: [floor], grid: true },
      { nodes: ['.layer-ents', '.layer-over', '.layer-hud'].map(selector => svg.querySelector(selector)) },
    ];
    const fade = svg.querySelector('#grid-fade');
    const theme = svg.querySelector('.defs-theme');
    const cache = { svg, parts, links: svg.querySelector('.layer-links'), packets: svg.querySelector('.layer-packets') };
    const observer = new MutationObserver((records) => {
      for (const { target, type, addedNodes, removedNodes } of records) {
        if (target === floor && type === 'childList' &&
            [...addedNodes, ...removedNodes].every(node => node.classList?.contains('spot'))) continue;
        if (target === fade || floor.contains(target)) parts[0].dirty = true;
        else if (target === theme) parts.forEach(part => { part.dirty = true; });
        else parts[1].dirty = true;
      }
    });
    cache.observer = observer;
    for (const part of parts) {
      for (const node of part.nodes) {
        observer.observe(node, { childList: true, attributes: true, characterData: true, subtree: true });
      }
    }
    observer.observe(theme, { childList: true });
    observer.observe(fade, { attributes: true });
    this.stageCache = cache;
    return cache;
  }

  async drawStage(svg, box, palette) {
    const cache = this.stageCache?.svg === svg ? this.stageCache : this.createStageCache(svg);
    const sizeChanged = cache.width !== box.w || cache.height !== box.h;
    if (sizeChanged || cache.parts.some(part => part.dirty)) {
      cache.viewBox = this.fitStageViewBox(svg, box);
      cache.width = box.w;
      cache.height = box.h;
    }
    const { viewBox } = cache;
    if (!viewBox) return;
    const key = `${viewBox}|${box.w}x${box.h}|${palette.key}`;
    if (key !== cache.key) {
      cache.key = key;
      for (const part of cache.parts) part.dirty = true;
    }

    const jobs = [];
    let styleText;
    for (const part of cache.parts) {
      if (part.loading || (!part.dirty && !part.animated)) continue;
      part.dirty = false;
      part.animated = part.nodes.some(node => node.querySelector('.pulse, .moved'));
      let sheet = null;
      if (!part.grid && !part.animated) {
        const nodes = stageSprites(part.nodes);
        if (nodes && part.key === key && reuseSprites(part.sheet, nodes)) continue;
        if (nodes) sheet = packSprites(nodes, box, viewBox);
      }
      styleText ??= `:root{${this.vars}}svg{background:transparent}svg text{font-family:var(--font, monospace);white-space:pre}
        *{animation:none!important;transition:none!important}\n` + this.svgCss(svg);
      const size = sheet ? { w: sheet.width, h: sheet.height } : box;
      const text = this.buildStagePart(svg, viewBox, size, styleText, part, sheet);
      if (text === part.text) {
        part.sheet = sheet;
        part.key = key;
        continue;
      }
      jobs.push(this.queueStagePart(part, text, size, sheet, key));
    }
    if (!cache.ready) {
      await Promise.all(jobs);
      cache.ready = true;
    }
    this.drawStageCache(cache, box);
  }

  drawStageCache(cache, box) {
    const [floor, top] = cache.parts;
    if (floor.image) this.ctx.drawImage(floor.image, box.x, box.y, box.w, box.h);
    drawStageEffects(this.ctx, box, cache);
    if (top.sheet) drawSprites(this.ctx, box, top.image, top.sheet);
    else if (top.image) this.ctx.drawImage(top.image, box.x, box.y, box.w, box.h);
  }

  buildStagePart(svg, viewBox, box, styleText, { nodes, grid, animated }, sheet) {
    const root = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    root.setAttribute('viewBox', viewBox);
    root.setAttribute('width', String(Math.round(box.w)));
    root.setAttribute('height', String(Math.round(box.h)));
    root.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = styleText;
    root.append(style);

    root.append(svg.querySelector('.defs-theme').cloneNode(true));
    if (sheet) {
      appendSprites(root, sheet);
      return new XMLSerializer().serializeToString(root);
    }
    if (grid) {
      const defs = svg.querySelector('#grid-fade').parentNode.cloneNode(true);
      const backdrop = svg.querySelector(':scope > .stage-grid').cloneNode(true);
      // The interactive grid covers a 10,000-unit world. Only the visible
      // portion of its mask is needed on the fixed output canvas.
      const [x, y, width, height] = viewBox.split(' ');
      for (const node of [backdrop, defs.querySelector('mask'), defs.querySelector('mask rect')]) {
        node.setAttribute('x', x);
        node.setAttribute('y', y);
        node.setAttribute('width', width);
        node.setAttribute('height', height);
      }
      root.append(defs, backdrop);
    }
    for (const group of nodes) {
      const clone = group.cloneNode(true);
      if (grid) clone.querySelectorAll('.spot').forEach(node => node.remove());
      if (animated) this.freezeAnimatedState(group, clone);
      root.append(clone);
    }
    return new XMLSerializer().serializeToString(root);
  }

  // Snapshot the running CSS animation at its current phase. A standalone SVG
  // image restarts every CSS animation from 0s on load.
  freezeAnimatedState(liveRoot, cloneRoot) {
    for (const selector of ['.moved', '.pulse']) {
      const liveNodes = liveRoot.querySelectorAll(selector);
      const cloneNodes = cloneRoot.querySelectorAll(selector);
      const count = Math.min(liveNodes.length, cloneNodes.length);
      for (let i = 0; i < count; i += 1) {
        const style = getComputedStyle(liveNodes[i]);
        const target = cloneNodes[i].style;
        target.opacity = style.opacity;
        target.transform = style.transform === 'none' ? '' : style.transform;
        target.transformBox = style.transformBox;
        target.transformOrigin = style.transformOrigin;
      }
    }
  }

  async queueStagePart(part, text, box, sheet, key) {
    part.loading = true;
    try {
      const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`);
      const raster = part.image || document.createElement('canvas');
      if (raster.width !== box.w) raster.width = box.w;
      if (raster.height !== box.h) raster.height = box.h;
      const ctx = raster.getContext('2d');
      ctx.clearRect(0, 0, box.w, box.h);
      ctx.drawImage(image, 0, 0);
      part.image = raster;
      part.sheet = sheet;
      part.key = key;
      part.text = text;
    } catch {
      part.dirty = true;
    } finally {
      part.loading = false;
    }
  }

  drawWatermark(palette, layout) {
    const el = document.getElementById('stage-watermark');
    const text = el && !el.classList.contains('is-hidden') ? el.textContent.trim() : '';
    if (!text) return;
    const ctx = this.ctx;
    const size = Math.max(14, Math.round(Math.min(this.width, this.height) * 0.024));
    ctx.font = `700 ${size}px ${palette.fontFamily}`;
    const width = ctx.measureText(text).width + size * 1.3;
    const height = size * 1.85;
    const x = this.width - layout.margin - width;
    const y = Math.round(layout.margin * 0.55);
    roundRect(ctx, x, y, width, height, height / 2);
    ctx.fillStyle = palette.watermarkBg;
    ctx.fill();
    ctx.strokeStyle = palette.watermarkBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = palette.watermarkInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + width / 2, y + height / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}
