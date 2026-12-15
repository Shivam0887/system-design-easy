/*============================================================================
  SCREEN RECORDER - Capture engine
  getDisplayMedia + MediaRecorder pipeline with optional CropTarget stage
  cropping, microphone/system audio mixing, pause/resume, and clean teardown.
============================================================================*/

import { AudioMixer } from './audio.js';
import { CanvasCropper } from './regions.js';

const FORMAT_CANDIDATES = [
  {
    container: 'mp4',
    label: 'MP4',
    extension: 'mp4',
    mimeTypes: [
      // Prefer Main profile H.264. High profile is noticeably slower on
      // software encoders and falls behind real-time 1080p canvas capture,
      // which silently truncates the end of long recordings. Main keeps the
      // full timeline while staying visually sharp for diagrams and text.
      // Try the large levels first so 4K/1440p captures remain valid.
      'video/mp4;codecs=avc1.4d0033,mp4a.40.2',
      'video/mp4;codecs=avc1.4d002a,mp4a.40.2',
      'video/mp4;codecs=avc1.4d0028,mp4a.40.2',
      'video/mp4;codecs=avc1.640033,mp4a.40.2',
      'video/mp4;codecs=avc1.64002a,mp4a.40.2',
      'video/mp4;codecs=avc1.640028,mp4a.40.2',
      'video/mp4;codecs=avc1.4d4028,mp4a.40.2',
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
    ],
  },
  {
    container: 'webm',
    label: 'WebM',
    extension: 'webm',
    mimeTypes: [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ],
  },
];

// Vector artwork and flat UI compress well, so these targets are already
// visually lossless for lessons. Keeping the ceiling moderate also lets
// software H.264 encoders hold real-time capture instead of falling behind.
const QUALITY_FACTORS = { compact: 0.07, balanced: 0.12, high: 0.18 };

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const canUseMediaRecorder = () => typeof window.MediaRecorder === 'function';

// MediaRecorder.start() returns before the encoder is actually running. On a
// 1080x1920 canvas Chrome can take ~2s to spin up H.264, and the media
// timeline only begins at the `start` event. Resolving early made the UI say
// REC while the first seconds were not being recorded (and the reported
// duration overstate the file). Wait for the real start event, with a safety
// timeout for browsers that never fire it.
function waitForMediaStart(recorder, onStart, timeoutMs = 5000) {
  return new Promise((resolve) => {
    let timer = 0;
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      if (timer) window.clearTimeout(timer);
      recorder.removeEventListener('start', onEvent);
      resolve();
    };
    const onEvent = () => {
      if (settled) return;
      onStart?.();
      done();
    };
    recorder.addEventListener('start', onEvent);
    timer = window.setTimeout(() => {
      if (settled) return;
      onStart?.();
      done();
    }, timeoutMs);
  });
}

function isTypeSupported(mimeType) {
  try {
    return Boolean(window.MediaRecorder?.isTypeSupported?.(mimeType));
  } catch {
    return false;
  }
}

export function getFormatOptions() {
  if (!canUseMediaRecorder()) return [];
  return FORMAT_CANDIDATES.map((format) => {
    const mimeType = format.mimeTypes.find((type) => isTypeSupported(type)) || null;
    return {
      container: format.container,
      label: format.label,
      extension: format.extension,
      mimeType,
      supported: Boolean(mimeType),
    };
  });
}

export function resolveFormat(preference = 'auto') {
  const supported = getFormatOptions().filter((format) => format.supported);
  if (!supported.length) return null;
  if (preference && preference !== 'auto') {
    return supported.find((format) => format.container === preference) || null;
  }
  return supported[0];
}

export function getRecorderSupport() {
  const devices = navigator.mediaDevices;
  return {
    secure: Boolean(window.isSecureContext),
    display: typeof devices?.getDisplayMedia === 'function',
    mic: typeof devices?.getUserMedia === 'function',
    mediaRecorder: canUseMediaRecorder(),
    cropTarget: typeof window.CropTarget === 'function',
    canvasStream: typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function',
    fileSave: typeof window.showSaveFilePicker === 'function',
    formats: getFormatOptions(),
  };
}

export function suggestBitrate(width, height, fps, quality = 'high') {
  const pixels = Math.max(1, Number(width) || 1920) * Math.max(1, Number(height) || 1080);
  const factor = QUALITY_FACTORS[quality] ?? QUALITY_FACTORS.high;
  const bits = pixels * Math.max(1, Number(fps) || 30) * factor;
  return Math.round(clamp(bits, 3_000_000, 40_000_000) / 100_000) * 100_000;
}

const pad2 = (value) => String(value).padStart(2, '0');

function timestampOf(date) {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}-${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`;
}

export function buildFilename(base, extension, date = new Date()) {
  const clean = String(base || 'recording')
    .replace(/[^a-z0-9._-]+/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '')
    .slice(0, 80) || 'recording';
  return `${clean}_${timestampOf(date)}.${extension}`;
}

export class ScreenRecorder {
  constructor({ onStateChange, onError } = {}) {
    this.onStateChange = onStateChange;
    this.onError = onError;
    this.audio = new AudioMixer();
    this.state = 'idle';
    this.mode = 'full';
    this.warning = '';
    this.cropIssue = '';
    this.displayStream = null;
    this.videoTrack = null;
    this.displaySurface = null;
    this.cropped = false;
    this.stageElement = null;
    this.recordingStream = null;
    this.mediaRecorder = null;
    this.cropper = null;
    this.settings = null;
    this.chunks = [];
    this.bytes = 0;
    this.startedAt = 0;
    this.pausedAt = 0;
    this.pausedTotal = 0;
    this.timer = 0;
    this.endReason = '';
    this.lastResult = null;
    this._finalized = false;
    this._stopPromise = null;
    this._resolveStop = null;
    this._rejectStop = null;
    this.handleTrackEnded = this.handleTrackEnded.bind(this);
  }

  get isRecording() {
    return this.state === 'recording' || this.state === 'paused' || this.state === 'stopping';
  }

  getElapsedMs() {
    if (!this.startedAt) return 0;
    const now = performance.now();
    return Math.max(0, now - this.startedAt - this.pausedTotal - (this.pausedAt ? now - this.pausedAt : 0));
  }

  emit(extra = {}) {
    if (!this.onStateChange) return;
    this.onStateChange({
      state: this.state,
      elapsedMs: this.getElapsedMs(),
      bytes: this.bytes,
      mimeType: this.settings?.format?.mimeType || '',
      formatLabel: this.settings?.format?.label || '',
      width: this.settings?.width || 0,
      height: this.settings?.height || 0,
      cropped: this.cropped,
      displaySurface: this.displaySurface,
      warning: this.warning,
      audio: this.audio.getStatus(),
      ...extra,
    });
  }

  setState(state, extra = {}) {
    this.state = state;
    this.emit(extra);
  }

  async acquire({ mode = 'full', includeSystemAudio = true, fps = 30, stageElement = null } = {}) {
    if (this.isRecording) throw new Error('Stop the current recording before choosing a new source.');
    const devices = navigator.mediaDevices;
    if (!window.isSecureContext) {
      throw new Error('Screen capture requires HTTPS or localhost.');
    }
    if (typeof devices?.getDisplayMedia !== 'function') {
      throw new Error('This browser does not support screen capture.');
    }

    this.releaseDisplay();
    this.warning = '';
    this.cropIssue = '';
    this.lastResult = null;
    this.endReason = '';
    this.setState('acquiring');

    let stream = null;
    try {
      const displayOptions = {
        video: {
          frameRate: { ideal: fps, max: fps },
        },
        audio: Boolean(includeSystemAudio),
        preferCurrentTab: mode === 'stage',
        selfBrowserSurface: 'include',
        systemAudio: includeSystemAudio ? 'include' : 'exclude',
        surfaceSwitching: 'exclude',
        monitorTypeSurfaces: 'include',
      };
      try {
        stream = await devices.getDisplayMedia(displayOptions);
      } catch (error) {
        const retryable = error?.name === 'TypeError' || error?.name === 'NotSupportedError';
        if (!includeSystemAudio || !retryable) throw error;
        stream = await devices.getDisplayMedia({ video: true, audio: false });
        this.warning = 'System audio is not available in this browser. This recording will be video only.';
      }

      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack) throw new Error('No video track was shared.');
      this.displayStream = stream;
      this.videoTrack = videoTrack;
      this.mode = mode;
      this.stageElement = stageElement;
      this.displaySurface = videoTrack.getSettings?.().displaySurface || 'unknown';
      this.cropped = false;
      try {
        videoTrack.contentHint = 'detail';
      } catch {
        // contentHint is advisory.
      }
      videoTrack.addEventListener('ended', this.handleTrackEnded);

      try {
        await videoTrack.applyConstraints({ frameRate: { ideal: fps, max: fps } });
      } catch {
        // Some display tracks ignore frame-rate constraints.
      }

      const systemTrack = includeSystemAudio ? stream.getAudioTracks()[0] : null;
      this.audio.setSystemTrack(systemTrack || null);

      if (mode === 'stage') {
        if (typeof window.CropTarget !== 'function') {
          this.cropIssue = 'unsupported';
          this.warning = 'Automatic diagram cropping needs Chrome or Edge.';
        } else if (this.displaySurface !== 'browser') {
          this.cropIssue = 'not-tab';
          this.warning = 'Automatic diagram cropping needs a tab share.';
        } else if (!stageElement) {
          this.cropIssue = 'no-stage';
          this.warning = 'The lesson stage is not available.';
        } else {
          try {
            const target = await window.CropTarget.fromElement(stageElement);
            await videoTrack.cropTo(target);
            this.cropped = true;
          } catch {
            this.cropIssue = 'crop-failed';
            this.warning = 'The lesson stage could not be cropped automatically.';
          }
        }
      }

      const settings = videoTrack.getSettings?.() || {};
      this.setState('ready');
      return {
        stream,
        videoTrack,
        displaySurface: this.displaySurface,
        cropped: this.cropped,
        hasSystemAudio: Boolean(systemTrack),
        width: Number(settings.width) || 0,
        height: Number(settings.height) || 0,
        warning: this.warning,
        cropIssue: this.cropIssue,
      };
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      this.displayStream = null;
      this.videoTrack = null;
      this.audio.setSystemTrack(null);
      this.setState('idle');
      throw error;
    }
  }

  clearSource() {
    if (this.isRecording) return;
    this.releaseDisplay();
    this.setState('idle');
  }

  // Attach a locally rendered video track (for example the high-resolution
  // lesson canvas) instead of a screen-share track. The caller owns the
  // renderer; ScreenRecorder only records the track it receives.
  attachVideoTrack(track, { width = 0, height = 0 } = {}) {
    if (this.isRecording) throw new Error('Stop the current recording before changing the source.');
    if (!track || track.readyState !== 'live') throw new Error('The rendered video source is not ready.');
    this.releaseDisplay();
    this.mode = 'reel';
    this.videoTrack = track;
    this.displaySurface = 'canvas';
    this.cropped = false;
    this.warning = '';
    this.cropIssue = '';
    try {
      track.contentHint = 'detail';
    } catch {
      // contentHint is advisory.
    }
    this.setState('ready');
    return {
      videoTrack: track,
      displaySurface: 'canvas',
      cropped: false,
      hasSystemAudio: false,
      width: Number(width) || 0,
      height: Number(height) || 0,
      warning: '',
    };
  }

  handleTrackEnded() {
    if (this.state === 'recording' || this.state === 'paused') {
      this.endReason = this.endReason || 'source-ended';
      this.stop({ reason: 'source-ended' }).catch((error) => this.onError?.(error));
      return;
    }
    if (this.state === 'ready' || this.state === 'acquiring') {
      this.releaseDisplay();
      this.setState('idle', { reason: 'source-ended' });
    }
  }

  async enableMic(options = {}) {
    const result = await this.audio.enableMic(options);
    this.emit();
    return result;
  }

  disableMic() {
    this.audio.disableMic();
    this.emit();
  }

  setMicMuted(muted) {
    this.audio.setMicMuted(muted);
    this.emit();
  }

  setMicGain(gain) {
    this.audio.setMicGain(gain);
  }

  setSystemMuted(muted) {
    this.audio.setSystemMuted(muted);
    this.emit();
  }

  getAudioLevels() {
    return this.audio.getLevels();
  }

  async setFps(fps) {
    if (this.mode === 'reel') return;
    if (!this.videoTrack || this.videoTrack.readyState !== 'live') return;
    try {
      await this.videoTrack.applyConstraints({ frameRate: { ideal: fps, max: fps } });
    } catch {
      // Ignore unsupported display-track constraints.
    }
  }

  async start({
    fps = 30,
    format = 'auto',
    quality = 'balanced',
    bitrate = 0,
    width = 0,
    height = 0,
    filenameBase = 'recording',
    crop = null,
  } = {}) {
    if (this.state !== 'ready' || !this.videoTrack) {
      throw new Error('Choose a capture source first.');
    }
    if (this.videoTrack.readyState !== 'live') {
      throw new Error('The capture source has ended. Choose a source again.');
    }
    const formatInfo = resolveFormat(format);
    if (!formatInfo) throw new Error('No supported video format is available in this browser.');

    let videoTrack = this.videoTrack;
    let cropper = null;
    let outputWidth = Number(width) || Number(this.videoTrack.getSettings?.().width) || 1920;
    let outputHeight = Number(height) || Number(this.videoTrack.getSettings?.().height) || 1080;

    if (crop) {
      cropper = new CanvasCropper({
        video: crop.video,
        region: crop.region,
        maxHeight: crop.maxHeight,
        fps,
      });
      videoTrack = cropper.videoTrack;
      outputWidth = cropper.output.width;
      outputHeight = cropper.output.height;
    }

    const audioStatus = this.audio.getStatus();
    const directSystemTrack = !audioStatus.mic ? this.audio.getDirectSystemTrack() : null;
    const mixedAudio = directSystemTrack ? null : this.audio.getOutputStream();
    const tracks = [videoTrack];
    if (directSystemTrack) tracks.push(directSystemTrack);
    else if (mixedAudio) tracks.push(...mixedAudio.getAudioTracks());
    const recordingStream = new MediaStream(tracks);
    const targetBitrate = Number(bitrate) || suggestBitrate(outputWidth, outputHeight, fps, quality);
    const hasAudio = Boolean(directSystemTrack || mixedAudio);
    const options = {
      videoBitsPerSecond: targetBitrate,
      ...(hasAudio ? { audioBitsPerSecond: quality === 'compact' ? 128_000 : 192_000 } : {}),
    };

    let recorder = null;
    try {
      recorder = new MediaRecorder(recordingStream, { mimeType: formatInfo.mimeType, ...options });
    } catch {
      try {
        recorder = new MediaRecorder(recordingStream, {
          mimeType: formatInfo.mimeType.split(';')[0],
          ...options,
        });
      } catch {
        cropper?.stop();
        throw new Error(`This browser could not start a ${formatInfo.label} recording.`);
      }
    }

    this.settings = {
      fps,
      format: formatInfo,
      quality,
      bitrate: targetBitrate,
      width: outputWidth,
      height: outputHeight,
      filenameBase,
      recordedAt: new Date(),
      crop: crop ? { ...crop.region } : null,
    };
    this.recordingStream = recordingStream;
    this.mediaRecorder = recorder;
    this.cropper = cropper;
    this.chunks = [];
    this.bytes = 0;
    // Set when MediaRecorder reports its real start, so the HUD timer and
    // result duration match the media timeline instead of encoder warmup.
    this.startedAt = 0;
    this.pausedAt = 0;
    this.pausedTotal = 0;
    this.endReason = '';
    this.lastResult = null;
    this._finalized = false;
    this._stopPromise = null;
    this._resolveStop = null;
    this._rejectStop = null;

    recorder.ondataavailable = (event) => {
      if (event.data?.size) {
        this.chunks.push(event.data);
        this.bytes += event.data.size;
        this.emit();
      }
    };
    recorder.onstop = () => this.finalizeStop();
    recorder.onerror = (event) => {
      const error = event?.error || new Error('The recording encoder failed.');
      this.endReason = this.endReason || 'encoder-error';
      this.onError?.(error);
      this.finalizeStop();
    };

    try {
      cropper?.start();
      const started = waitForMediaStart(recorder, () => {
        this.startedAt = performance.now();
        if (this.settings) this.settings.recordedAt = new Date();
        this.emit();
      });
      recorder.start(1000);
      await started;
      if (this.state !== 'ready' || !this.mediaRecorder) {
        throw new Error('The capture source ended before the recording started.');
      }
    } catch (error) {
      cropper?.stop();
      this.mediaRecorder = null;
      this.recordingStream = null;
      this.cropper = null;
      this.settings = null;
      throw error;
    }

    this.timer = window.setInterval(() => this.emit(), 500);
    this.setState('recording');
    return {
      format: formatInfo,
      width: outputWidth,
      height: outputHeight,
      bitrate: targetBitrate,
    };
  }

  pause() {
    if (this.state !== 'recording' || !this.mediaRecorder) return;
    try {
      this.mediaRecorder.pause();
      this.pausedAt = performance.now();
      this.setState('paused');
    } catch (error) {
      this.onError?.(error);
    }
  }

  resume() {
    if (this.state !== 'paused' || !this.mediaRecorder) return;
    try {
      this.mediaRecorder.resume();
      if (this.pausedAt) this.pausedTotal += performance.now() - this.pausedAt;
      this.pausedAt = 0;
      this.setState('recording');
    } catch (error) {
      this.onError?.(error);
    }
  }

  async stop({ reason = '' } = {}) {
    if (this.state === 'done') return this.lastResult;
    if (this._stopPromise) return this._stopPromise;
    if (this.state !== 'recording' && this.state !== 'paused') {
      return null;
    }
    if (reason) this.endReason = reason;
    if (this.pausedAt) {
      this.pausedTotal += performance.now() - this.pausedAt;
      this.pausedAt = 0;
    }
    this.setState('stopping');
    const stopPromise = new Promise((resolve, reject) => {
      this._resolveStop = resolve;
      this._rejectStop = reject;
    });
    this._stopPromise = stopPromise;

    const recorder = this.mediaRecorder;
    try {
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      } else {
        this.finalizeStop();
      }
    } catch {
      this.finalizeStop();
    }
    window.setTimeout(() => {
      if (!this._finalized) this.finalizeStop();
    }, 2500);
    return stopPromise;
  }

  finalizeStop() {
    if (this._finalized) return;
    this._finalized = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = 0;
    }

    const settings = this.settings;
    const mimeType = this.mediaRecorder?.mimeType || settings?.format?.mimeType || 'video/webm';
    const baseType = mimeType.split(';')[0];
    const container = baseType.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(this.chunks, { type: baseType });
    const durationMs = this.getElapsedMs();
    const result = {
      blob,
      filename: buildFilename(settings?.filenameBase, container, settings?.recordedAt || new Date()),
      mimeType: baseType,
      container,
      extension: container,
      durationMs,
      width: settings?.width || 0,
      height: settings?.height || 0,
      fps: settings?.fps || 0,
      bitrate: settings?.bitrate || 0,
      bytes: blob.size,
      recordedAt: settings?.recordedAt || new Date(),
      reason: this.endReason,
    };

    this.stopEverything();
    this.mediaRecorder = null;
    this.settings = null;
    this.chunks = [];
    this.bytes = 0;
    this.startedAt = 0;
    this.pausedAt = 0;
    this.pausedTotal = 0;
    this.lastResult = result;
    this._stopPromise = null;
    this.setState('done', { result });
    this._resolveStop?.(result);
    this._resolveStop = null;
    this._rejectStop = null;
    this.endReason = '';
  }

  stopEverything() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = 0;
    }
    const recordingTracks = this.recordingStream?.getTracks() || [];
    this.recordingStream = null;
    recordingTracks.forEach((track) => {
      try {
        track.stop();
      } catch {
        // Ignore already-ended tracks.
      }
    });
    this.cropper?.stop();
    this.cropper = null;
    this.releaseDisplay();
    this.audio.stop();
  }

  releaseDisplay() {
    this.audio.setSystemTrack(null);
    if (this.videoTrack) {
      this.videoTrack.removeEventListener('ended', this.handleTrackEnded);
      this.videoTrack = null;
    }
    if (this.displayStream) {
      this.displayStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore already-ended tracks.
        }
      });
      this.displayStream = null;
    }
    this.cropped = false;
    this.displaySurface = null;
    this.cropIssue = '';
  }

  releaseAll() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = 0;
    }
    this._finalized = true;
    this.mediaRecorder = null;
    this.settings = null;
    this.recordingStream = null;
    this.chunks = [];
    this.bytes = 0;
    this.startedAt = 0;
    this.pausedAt = 0;
    this.pausedTotal = 0;
    this.cropper?.stop();
    this.cropper = null;
    this.releaseDisplay();
    this.audio.stop();
    this.warning = '';
    this.endReason = '';
    this.setState('idle');
  }

  cancel() {
    const recorder = this.mediaRecorder;
    this.mediaRecorder = null;
    this._finalized = true;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore recorder teardown errors.
      }
    }
    this.lastResult = null;
    this.releaseAll();
  }
}
