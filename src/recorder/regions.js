/*============================================================================
  SCREEN RECORDER - Custom region crop
  Normalized crop geometry plus a high-performance canvas cropper driven by
  requestVideoFrameCallback (fallback: requestAnimationFrame).
============================================================================*/

export const CROP_ASPECTS = {
  free: null,
  '16:9': 16 / 9,
  '4:3': 4 / 3,
  '9:16': 9 / 16,
  '4:5': 4 / 5,
  '1:1': 1,
};

export const MIN_REGION = 0.05;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function clampRegion(region) {
  const w = clamp(region.w, MIN_REGION, 1);
  const h = clamp(region.h, MIN_REGION, 1);
  return {
    x: clamp(region.x, 0, 1 - w),
    y: clamp(region.y, 0, 1 - h),
    w,
    h,
  };
}

export function fitRegionToAspect(region, aspect, videoWidth, videoHeight) {
  if (!aspect || !videoWidth || !videoHeight) return clampRegion(region);
  const centerX = region.x + region.w / 2;
  const centerY = region.y + region.h / 2;
  let w = clamp(region.w, MIN_REGION, 1);
  let h = (w * videoWidth) / (aspect * videoHeight);
  if (h > 1) {
    h = 1;
    w = (h * aspect * videoHeight) / videoWidth;
  }
  if (w > 1) {
    w = 1;
    h = (w * videoWidth) / (aspect * videoHeight);
  }
  w = clamp(w, MIN_REGION, 1);
  h = clamp(h, MIN_REGION, 1);
  return clampRegion({ x: centerX - w / 2, y: centerY - h / 2, w, h });
}

export function computeCropOutput(region, videoWidth, videoHeight, maxHeight = 0) {
  const sourceW = Math.max(1, Number(videoWidth) || 1);
  const sourceH = Math.max(1, Number(videoHeight) || 1);
  const sx = clamp(Math.round(region.x * sourceW), 0, sourceW - 2);
  const sy = clamp(Math.round(region.y * sourceH), 0, sourceH - 2);
  const sw = clamp(Math.round(region.w * sourceW), 2, sourceW - sx);
  const sh = clamp(Math.round(region.h * sourceH), 2, sourceH - sy);

  let width = sw;
  let height = sh;
  const cap = Number(maxHeight) || 0;
  if (cap && height > cap) {
    width = Math.round((sw * cap) / sh);
    height = cap;
  }
  width = Math.max(2, Math.floor(width / 2) * 2);
  height = Math.max(2, Math.floor(height / 2) * 2);
  return { sx, sy, sw, sh, width, height };
}

export class CanvasCropper {
  constructor({ video, region, maxHeight = 0, fps = 30 }) {
    if (!video || !video.videoWidth || !video.videoHeight) {
      throw new Error('The capture preview is not ready yet.');
    }
    this.video = video;
    this.region = clampRegion(region);
    this.fps = fps;
    this.maxHeight = maxHeight;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { alpha: false, desynchronized: true });
    if (!this.ctx) throw new Error('Canvas 2D is not available in this browser.');
    this.output = computeCropOutput(this.region, video.videoWidth, video.videoHeight, maxHeight);
    this.canvas.width = this.output.width;
    this.canvas.height = this.output.height;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.stream = this.canvas.captureStream(fps);
    this.track = this.stream.getVideoTracks()[0];
    if (this.track && 'contentHint' in this.track) this.track.contentHint = 'detail';
    this.running = false;
    this.lastDraw = 0;
    this.lastFrameAt = 0;
    this.handle = 0;
    this.raf = 0;
    this.timer = 0;
    this._loop = this._loop.bind(this);
    this._tick = this._tick.bind(this);
  }

  get videoTrack() {
    return this.track;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.draw();
    this.lastDraw = performance.now();
    this.schedule();
    // Safety net: requestVideoFrameCallback can stall while the source preview
    // is not being composited, so keep drawing at the target cadence too.
    this.timer = window.setInterval(this._tick, Math.max(8, Math.round(1000 / this.fps)));
  }

  _tick() {
    if (!this.running) return;
    const now = performance.now();
    // Only draw from the timer when frame callbacks have gone quiet.
    if (this.lastFrameAt && now - this.lastFrameAt < 2000 / this.fps) return;
    if (now - this.lastDraw >= 1000 / this.fps - 2) {
      this.lastDraw = now;
      this.draw();
    }
  }

  schedule() {
    if (!this.running) return;
    if (typeof this.video.requestVideoFrameCallback === 'function') {
      this.handle = this.video.requestVideoFrameCallback(this._loop);
    } else {
      this.raf = requestAnimationFrame(this._loop);
    }
  }

  _loop(now) {
    if (!this.running) return;
    this.lastFrameAt = now;
    const interval = 1000 / this.fps;
    if (!this.lastDraw || now - this.lastDraw >= interval - 1.5) {
      this.lastDraw = now;
      this.draw();
    }
    this.schedule();
  }

  draw() {
    if (!this.video.videoWidth || !this.video.videoHeight) return;
    const { sx, sy, sw, sh } = this.output;
    try {
      this.ctx.drawImage(this.video, sx, sy, sw, sh, 0, 0, this.canvas.width, this.canvas.height);
    } catch {
      // The video frame may briefly be unavailable while the source resizes.
    }
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = 0;
    }
    if (this.handle && typeof this.video.cancelVideoFrameCallback === 'function') {
      this.video.cancelVideoFrameCallback(this.handle);
    }
    this.handle = 0;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.track = null;
  }
}
