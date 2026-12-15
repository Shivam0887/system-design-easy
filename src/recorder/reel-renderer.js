/*============================================================================
  HIGH-RESOLUTION LESSON RENDERER
  Composes the live lesson into a fixed video frame (1080 x 1920 for 9:16)
  with broadcast-sized typography. The stage artwork stays vector-sharp and
  captions are drawn directly into the canvas, so the recording never depends
  on the browser window size, the screen-share source resolution, or the crop
  tool.
============================================================================*/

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

function parseScaleX(transform) {
  if (!transform || transform === 'none') return 0;
  const matrix = transform.match(/matrix\(([^)]+)\)/);
  if (matrix) return clamp(Number.parseFloat(matrix[1].split(',')[0]) || 0, 0, 1);
  const matrix3d = transform.match(/matrix3d\(([^)]+)\)/);
  if (matrix3d) return clamp(Number.parseFloat(matrix3d[1].split(',')[0]) || 0, 0, 1);
  const scaleX = transform.match(/scaleX\(([^)]+)\)/i);
  if (scaleX) return clamp(Number.parseFloat(scaleX[1]) || 0, 0, 1);
  const scale = transform.match(/scale\(([^)]+)\)/i);
  if (scale) return clamp(Number.parseFloat(scale[1].split(',')[0]) || 0, 0, 1);
  return 0;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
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
  constructor({ width = 1080, height = 1920, fps = 30, category = '' } = {}) {
    this.width = Math.max(2, Math.round(width / 2) * 2);
    this.height = Math.max(2, Math.round(height / 2) * 2);
    this.fps = clamp(Number(fps) || 30, 12, 60);
    this.previewFps = 12;
    this.category = String(category || '');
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
    this.cssCache = { key: null, text: '' };
    this.captionCache = null;
    this.titleCache = null;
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
    this.titleCache = null;
    this.captionCache = null;
  }

  setCategory(category) {
    this.category = String(category || '');
  }

  ensureStream(fps) {
    const rate = clamp(Number(fps) || this.fps, 12, 60);
    if (this.videoReady && this.videoRate === rate) return this.videoTrack;
    if (this.stream) this.stream.getTracks().forEach((track) => track.stop());
    // Use `rate` as the capture ceiling so the encoded timeline stays at the
    // target cadence. Ask for headroom above the target so Chrome can deliver
    // as many frames as the machine produces. The setTimeout pump keeps the
    // canvas redrawn as fast as render allows, so there is always a fresh
    // frame for captureStream() to sample.
    this.stream = this.canvas.captureStream(Math.max(rate * 2, 60));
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

  stop() {
    this.running = false;
    this.captureMode = false;
    this.cancelSchedule();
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
        // If rendering fell behind, start the next frame right away instead of
        // adding another full frame of delay on top of the overrun.
        const after = performance.now();
        if (this.nextFrameAt < after - frameMs) this.nextFrameAt = after;
        this.queueFrame();
      });
  }

  updatePalette() {
    const root = document.documentElement;
    const key = `${root.dataset.theme || ''}|${root.classList.contains('dark') ? 'dark' : 'light'}`;
    if (key === this.paletteKey && this.palette) return this.palette;

    const rootStyle = getComputedStyle(root);
    const stage = document.getElementById('stage-viewport');
    const caption = document.getElementById('stage-caption');
    const progress = document.getElementById('stage-progress');
    const fill = document.getElementById('progress-fill');
    const watermark = document.getElementById('stage-watermark');
    const stageStyle = stage ? getComputedStyle(stage) : null;
    const captionStyle = caption ? getComputedStyle(caption) : null;
    const fillStyle = fill ? getComputedStyle(fill) : null;
    const progressStyle = progress ? getComputedStyle(progress) : null;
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
      ink: rootStyle.getPropertyValue('--ink').trim() || (dark ? '#f2f3f5' : '#1d1b18'),
      muted: rootStyle.getPropertyValue('--muted-foreground').trim() || (dark ? '#9ba0ae' : '#6f6961'),
      accent: fillStyle?.backgroundColor || rootStyle.getPropertyValue('--chart-1').trim() || '#d94b3d',
      track: progressStyle?.backgroundColor || (dark ? '#2a2d35' : '#e6ddcf'),
      card: captionStyle?.backgroundColor || (dark ? 'rgba(22,24,30,0.96)' : 'rgba(250,246,238,0.96)'),
      cardBorder: dark ? 'rgba(255,255,255,0.14)' : 'rgba(60,45,30,0.16)',
      watermarkBg: watermarkStyle?.backgroundColor || (dark ? 'rgba(22,24,30,0.86)' : 'rgba(250,246,238,0.86)'),
      watermarkBorder: dark ? 'rgba(255,255,255,0.16)' : 'rgba(60,45,30,0.16)',
      watermarkInk: watermarkStyle?.color || (dark ? '#9ba0ae' : '#7a7065'),
    };
    this.paletteKey = key;
    return this.palette;
  }

  readTitle() {
    return (document.getElementById('stage-title')?.textContent || '').trim() || 'Lesson';
  }

  readCategory() {
    const fromStage = (document.getElementById('stage-layer-pill')?.textContent || '').trim();
    return fromStage || this.category.trim();
  }

  computeLayout(palette) {
    const { width: W, height: H } = this;
    const base = Math.min(W, H);
    const portrait = H >= W;
    const margin = Math.round(base * 0.078);
    const eyebrowSize = Math.max(14, Math.round(base * 0.026));
    const eyebrowBaseline = margin + Math.round(base * 0.048);
    const titleText = this.readTitle();
    const titleMax = W - margin * 2;
    const titleKey = `${titleText}|${titleMax}|${palette.fontFamily}`;
    let titleSize = Math.max(22, Math.round(base * 0.059));
    let titleLines = [];
    let titleLineHeight = titleSize * 1.08;

    if (this.titleCache?.key === titleKey) {
      titleSize = this.titleCache.size;
      titleLines = this.titleCache.lines;
      titleLineHeight = titleSize * 1.08;
    } else {
      const minTitle = Math.round(base * 0.045);
      while (titleSize > minTitle) {
        titleLines = this.wrapText(titleText, titleMax, `800 ${titleSize}px ${palette.fontFamily}`);
        if (titleLines.length <= 3) break;
        titleSize -= 2;
      }
      if (!titleLines.length) {
        titleLines = this.wrapText(titleText, titleMax, `800 ${titleSize}px ${palette.fontFamily}`);
      }
      titleLineHeight = titleSize * 1.08;
      this.titleCache = { key: titleKey, lines: titleLines, size: titleSize };
    }

    const titleTop = eyebrowBaseline + Math.round(titleSize * 1.15);
    const headerBottom = titleTop + titleLines.length * titleLineHeight + Math.round(base * 0.02);

    const phaseText = document.getElementById('phase-text');
    const captionText = (phaseText?.textContent || '').trim();
    const words = this.readCaptionWords(phaseText);
    const cardWidth = W - margin * 2;
    const padX = Math.round(base * 0.041);
    const padTop = Math.round(base * 0.045);
    const padBottom = Math.round(base * 0.052);
    const maxCaptionLines = portrait ? 3 : 2;
    let captionSize = Math.max(24, Math.round(base * 0.05));
    let captionLines = [];
    const captionKey = `${captionText}|${cardWidth}|${maxCaptionLines}|${palette.fontFamily}`;

    if (captionText) {
      if (this.captionCache?.key === captionKey && this.captionCache.lines) {
        captionLines = this.captionCache.lines;
        captionSize = this.captionCache.size;
      } else {
        const minSize = Math.max(20, Math.round(base * 0.034));
        while (captionSize > minSize) {
          const built = this.buildCaptionLines(words, cardWidth - padX * 2, captionSize, palette.fontFamily);
          if (built.length <= maxCaptionLines) {
            captionLines = built;
            break;
          }
          captionSize -= 2;
        }
        if (!captionLines.length) {
          captionLines = this.buildCaptionLines(words, cardWidth - padX * 2, captionSize, palette.fontFamily);
        }
        this.captionCache = { key: captionKey, lines: captionLines, size: captionSize };
      }
    }

    const captionVisible = Boolean(captionText && captionLines.length);
    const captionLineHeight = captionSize * 1.28;
    const captionHeight = captionVisible
      ? padTop + captionLines.length * captionLineHeight + padBottom
      : 0;
    const bottomMargin = portrait ? Math.round(H * 0.135) : Math.round(H * 0.1);
    const cardY = H - bottomMargin - captionHeight;
    const artTop = headerBottom + Math.round(base * 0.03);
    const artBottom = Math.max(artTop + 40, cardY - Math.round(base * 0.04));

    const current = new Set();
    if (phaseText) {
      [...phaseText.querySelectorAll('.caption-word')].forEach((span, index) => {
        if (span.classList.contains('is-current')) current.add(index);
      });
    }

    this.layout = {
      margin,
      eyebrowSize,
      eyebrowBaseline,
      titleSize,
      titleLineHeight,
      titleTop,
      titleLines,
      headerBottom,
      captionVisible,
      captionSize,
      captionLineHeight,
      captionLines,
      current,
      card: {
        x: margin,
        y: cardY,
        w: cardWidth,
        h: captionHeight,
        padX,
        padTop,
        padBottom,
        radius: Math.round(base * 0.028),
      },
      art: {
        x: margin,
        y: artTop,
        w: W - margin * 2,
        h: artBottom - artTop,
      },
      bottomMargin,
    };
    return this.layout;
  }

  readCaptionWords(phaseText) {
    if (!phaseText) return [];
    const spans = [...phaseText.querySelectorAll('.caption-word')];
    if (spans.length) {
      return spans.map((span, index) => ({
        text: span.textContent || '',
        index,
      }));
    }
    const text = (phaseText.textContent || '').trim();
    return text ? text.split(/\s+/).map((word, index) => ({ text: word, index })) : [];
  }

  measure(text, font) {
    this.ctx.font = font;
    return this.ctx.measureText(text).width;
  }

  wrapText(text, maxWidth, font) {
    const ctx = this.ctx;
    ctx.font = font;
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    let width = 0;
    const space = ctx.measureText(' ').width;
    for (const word of words) {
      const wordWidth = ctx.measureText(word).width;
      if (line && width + space + wordWidth > maxWidth) {
        lines.push(line);
        line = word;
        width = wordWidth;
      } else {
        line = line ? `${line} ${word}` : word;
        width = line ? width + space + wordWidth : wordWidth;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  buildCaptionLines(words, maxWidth, size, fontFamily) {
    const ctx = this.ctx;
    const font = `600 ${size}px ${fontFamily}`;
    ctx.font = font;
    const space = ctx.measureText(' ').width;
    const lines = [];
    let line = [];
    let width = 0;
    const pushLine = () => {
      if (line.length) {
        lines.push({ words: line, width });
        line = [];
        width = 0;
      }
    };
    for (const word of words) {
      let text = word.text;
      let wordWidth = ctx.measureText(text).width;
      if (wordWidth > maxWidth) {
        // Long unbroken tokens (URLs, IDs) are split by character so they
        // never spill outside the caption card.
        if (line.length) pushLine();
        let chunk = '';
        for (const char of text) {
          const next = chunk + char;
          if (chunk && ctx.measureText(next).width > maxWidth) {
            lines.push({
              words: [{ ...word, text: chunk, width: ctx.measureText(chunk).width, x: 0 }],
              width: ctx.measureText(chunk).width,
            });
            chunk = char;
          } else {
            chunk = next;
          }
        }
        if (chunk) {
          text = chunk;
          wordWidth = ctx.measureText(text).width;
          line = [{ ...word, text, width: wordWidth, x: 0 }];
          width = wordWidth;
        }
        continue;
      }
      if (line.length && width + space + wordWidth > maxWidth) pushLine();
      if (line.length) width += space;
      line.push({ ...word, text, width: wordWidth, x: width });
      width += wordWidth;
    }
    pushLine();
    return lines;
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
    const layout = this.computeLayout(palette);

    ctx.save();
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();

    this.drawHeader(palette, layout);
    await this.drawArt(palette, layout);
    this.drawCaption(palette, layout);
    this.drawWatermark(palette, layout);
  }

  drawHeader(palette, layout) {
    const ctx = this.ctx;
    const category = this.readCategory();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if (category) {
      ctx.save();
      ctx.fillStyle = palette.accent;
      const tickWidth = Math.round(layout.eyebrowSize * 0.9);
      const tickY = layout.eyebrowBaseline - Math.round(layout.eyebrowSize * 0.72);
      roundRect(ctx, layout.margin, tickY, tickWidth, Math.max(3, Math.round(layout.eyebrowSize * 0.14)), 2);
      ctx.fill();
      ctx.fillStyle = palette.muted;
      ctx.font = `800 ${layout.eyebrowSize}px ${palette.fontFamily}`;
      ctx.letterSpacing = `${Math.round(layout.eyebrowSize * 0.18)}px`;
      ctx.fillText(category.toUpperCase(), layout.margin + tickWidth + Math.round(layout.eyebrowSize * 0.55), layout.eyebrowBaseline);
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${layout.titleSize}px ${palette.fontFamily}`;
    ctx.textBaseline = 'alphabetic';
    let y = layout.titleTop;
    for (const line of layout.titleLines) {
      ctx.fillText(line, layout.margin, y);
      y += layout.titleLineHeight;
    }
    ctx.restore();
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

  // The diagram engine uses a camera viewBox that is often wider than the
  // artwork itself, leaving big empty bands around the drawing. Measure the
  // painted layers and fit the rendered view to them so the diagram fills the
  // reel the way a purpose-built video frame would.
  fitStageViewBox(svg, box) {
    const camera = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const now = performance.now();
    if (!this.artBounds || this.artBounds.svg !== svg || now - this.artBounds.at > 250) {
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
      this.artBounds = { svg, at: now, bounds };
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

  async drawArt(palette, layout) {
    const found = this.artworkSvg();
    if (!found) {
      if (this.stageCache) {
        this.drawStagePart('bottom', this.layout.art);
        this.drawStagePart('packets', this.layout.art);
        this.drawStagePart('top', this.layout.art);
      }
      if (this.lastSvg?.image) {
        const { image, box } = this.lastSvg;
        this.ctx.drawImage(image, box.x, box.y, box.w, box.h);
      }
      return;
    }
    const { svg, box, mono } = found;
    if (mono) {
      await this.drawStage(svg, box, palette);
      return;
    }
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
    if (text !== this.lastSvgText && !this.svgLoading) {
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
          this.svgLoading = false;
        });
    }
    if (this.lastSvg?.image) {
      this.lastSvg.box = { ...box };
      this.ctx.drawImage(this.lastSvg.image, box.x, box.y, box.w, box.h);
    }
  }

  // Rasterizing the whole stage on every frame is far too slow: the diagram
  // has dozens of entities, filters and labels. Split it into three layers:
  // the mostly-static floor/links, the moving packets, and the entity/HUD
  // layer. Only the packets need a new raster per frame.
  async drawStage(svg, box, palette) {
    const viewBox = this.fitStageViewBox(svg, box);
    if (!viewBox) return;
    const styleText =
      `:root{${this.vars}}svg{background:transparent}svg text{font-family:var(--font, monospace);white-space:pre}\n` +
      this.svgCss(svg);
    const styleKey = `${Math.round(box.w)}x${Math.round(box.h)}|${styleText}`;
    if (!this.stageCache || this.stageCache.svg !== svg || this.stageCache.styleKey !== styleKey) {
      this.stageCache = {
        svg,
        styleKey,
        viewBox,
        bottom: { text: '', image: null, loading: false, at: 0, promise: null },
        packets: { text: '', image: null, loading: false, at: 0, promise: null },
        top: { text: '', image: null, loading: false, at: 0, promise: null },
      };
    }
    const cache = this.stageCache;
    cache.viewBox = viewBox;

    const now = performance.now();
    const jobs = [];
    const build = (selectors, options) => this.buildStagePart(svg, viewBox, box, styleText, selectors, options);

    const packetsText = build(['.layer-packets'], { defs: false });
    const packetJob = this.queueStagePart(cache.packets, packetsText, box);
    if (packetJob) jobs.push(packetJob);

    if (now - cache.bottom.at > 200) {
      cache.bottom.at = now;
      const text = build(['.layer-floor', '.layer-links'], { grid: true });
      if (text !== cache.bottom.text) {
        const job = this.queueStagePart(cache.bottom, text, box);
        if (job) jobs.push(job);
      }
    }
    if (now - cache.top.at > 100) {
      cache.top.at = now;
      const text = build(['.layer-ents', '.layer-over', '.layer-hud'], {});
      if (text !== cache.top.text) {
        const job = this.queueStagePart(cache.top, text, box);
        if (job) jobs.push(job);
      }
    }

    // The first frame (and the first frame after a step change) must contain
    // the complete diagram, so wait for those images once.
    const fresh = !cache.bottom.image && !cache.top.image;
    if (fresh) await Promise.all(jobs);

    this.drawStagePart('bottom', box);
    this.drawStagePart('packets', box);
    this.drawStagePart('top', box);
  }

  buildStagePart(svg, viewBox, box, styleText, selectors, { defs = true, grid = false } = {}) {
    const root = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    root.setAttribute('viewBox', viewBox);
    root.setAttribute('width', String(Math.round(box.w)));
    root.setAttribute('height', String(Math.round(box.h)));
    root.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = styleText;
    root.append(style);

    if (defs) svg.querySelectorAll(':scope > defs').forEach((node) => root.append(node.cloneNode(true)));
    if (grid) {
      const gridNode = svg.querySelector(':scope > .stage-grid');
      if (gridNode) root.append(gridNode.cloneNode(true));
    }
    for (const selector of selectors) {
      const group = svg.querySelector(`:scope > ${selector}`);
      if (group) root.append(group.cloneNode(true));
    }
    return new XMLSerializer().serializeToString(root);
  }

  queueStagePart(part, text, box) {
    if (!text || part.text === text) return null;
    if (part.loading) return part.promise;
    part.loading = true;
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
    const promise = loadImage(url)
      .then((image) => {
        part.text = text;
        part.image = image;
      })
      .catch(() => {
        // Keep the previous part image and retry on a later frame.
      })
      .finally(() => {
        part.loading = false;
        part.promise = null;
      });
    part.promise = promise;
    return promise;
  }

  drawStagePart(name, box) {
    const image = this.stageCache?.[name]?.image;
    if (image) this.ctx.drawImage(image, box.x, box.y, box.w, box.h);
  }

  drawCaption(palette, layout) {
    if (!layout.captionVisible || !layout.card.h) return;
    const ctx = this.ctx;
    const { card, captionSize, captionLineHeight, captionLines } = layout;
    const radius = card.radius;

    ctx.save();
    ctx.shadowColor = palette.dark ? 'rgba(0,0,0,0.45)' : 'rgba(60,45,30,0.12)';
    ctx.shadowBlur = Math.round(layout.margin * 0.3);
    ctx.shadowOffsetY = Math.round(layout.margin * 0.09);
    roundRect(ctx, card.x, card.y, card.w, card.h, radius);
    ctx.fillStyle = palette.card;
    ctx.fill();
    ctx.restore();

    roundRect(ctx, card.x, card.y, card.w, card.h, radius);
    ctx.strokeStyle = palette.cardBorder;
    ctx.lineWidth = Math.max(1, Math.round(Math.min(this.width, this.height) * 0.0018));
    ctx.stroke();

    const textX = card.x + card.padX;
    const contentTop = card.y + card.padTop;
    const contentHeight = card.h - card.padTop - card.padBottom;
    const blockHeight = captionLines.length * captionLineHeight;
    let baseline = contentTop + (contentHeight - blockHeight) / 2 + captionSize * 0.8;
    const font = `600 ${captionSize}px ${palette.fontFamily}`;
    const space = this.measure(' ', font);
    ctx.font = font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    for (const line of captionLines) {
      let x = textX;
      for (const word of line.words) {
        const current = layout.current.has(word.index);
        ctx.fillStyle = current ? palette.accent : palette.ink;
        ctx.fillText(word.text, x, baseline);
        if (current) {
          ctx.save();
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = palette.accent;
          roundRect(ctx, x - 2, baseline + Math.round(captionSize * 0.16), word.width + 4, Math.max(3, Math.round(captionSize * 0.07)), 2);
          ctx.fill();
          ctx.restore();
        }
        x += word.width + space;
      }
      baseline += captionLineHeight;
    }

    this.drawProgress(palette, layout, textX, card.w - card.padX * 2);
  }

  drawProgress(palette, layout, x, width) {
    const progress = document.getElementById('stage-progress');
    if (progress?.classList.contains('is-hidden')) return;
    const fill = document.getElementById('progress-fill');
    // The inline transform keeps updating even when the stage caption (which
    // contains the progress bar) is hidden via the Studio's caption position.
    // Computed style reports "none" in that case, so prefer the inline value.
    const ratio = parseScaleX(fill ? fill.style.transform || getComputedStyle(fill).transform : 'none');
    const { card } = layout;
    const barHeight = Math.max(4, Math.round(Math.min(this.width, this.height) * 0.0055));
    const y = card.y + card.h - card.padBottom + Math.round(card.padBottom * 0.3);
    roundRect(this.ctx, x, y, width, barHeight, barHeight / 2);
    this.ctx.fillStyle = palette.track;
    this.ctx.fill();
    if (ratio > 0) {
      roundRect(this.ctx, x, y, Math.max(barHeight * 2, width * ratio), barHeight, barHeight / 2);
      this.ctx.fillStyle = palette.accent;
      this.ctx.fill();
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
