/*============================================================================
  SCREEN RECORDER - Audio capture & mix
  Captures tab/system audio from the display stream plus an optional
  microphone, mixes both through Web Audio, and exposes level metering.
============================================================================*/

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export async function listAudioInputs() {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((device) => device.kind === 'audioinput')
      .map((device, index) => ({
        deviceId: device.deviceId,
        label: device.label || `Microphone ${index + 1}`,
      }));
  } catch {
    return [];
  }
}

export class AudioMixer {
  constructor() {
    this.ctx = null;
    this.destination = null;
    this.system = null;
    this.mic = null;
    this.systemGain = 1;
    this.micGain = 1;
    this.systemMuted = false;
    this.micMuted = false;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) throw new Error('Web Audio is not available in this browser.');
      this.ctx = new AudioCtor({ latencyHint: 'interactive' });
      this.destination = this.ctx.createMediaStreamDestination();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _buildSource(track) {
    const ctx = this._ensureContext();
    const stream = new MediaStream([track]);
    const source = ctx.createMediaStreamSource(stream);
    const gain = ctx.createGain();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.72;
    source.connect(gain);
    gain.connect(this.destination);
    source.connect(analyser);
    return {
      source,
      gain,
      analyser,
      stream,
      track,
      meterData: new Uint8Array(analyser.fftSize),
    };
  }

  _detach(kind) {
    const item = this[kind];
    if (!item) return;
    try {
      item.source.disconnect();
    } catch {
      // Ignore already-disconnected nodes.
    }
    try {
      item.gain.disconnect();
    } catch {
      // Ignore already-disconnected nodes.
    }
    try {
      item.analyser.disconnect();
    } catch {
      // Ignore already-disconnected nodes.
    }
    if (kind === 'mic' && item.stream) {
      item.stream.getTracks().forEach((track) => track.stop());
    }
    this[kind] = null;
  }

  setSystemTrack(track) {
    this._detach('system');
    if (!track) return;
    try {
      this.system = this._buildSource(track);
      this.system.gain.gain.value = this.systemMuted ? 0 : this.systemGain;
    } catch {
      this.system = null;
    }
  }

  async enableMic({ deviceId = '', gain = 1, voiceCleanup = true } = {}) {
    this._detach('mic');
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: deviceId && deviceId !== 'default' ? { exact: deviceId } : undefined,
          echoCancellation: Boolean(voiceCleanup),
          noiseSuppression: Boolean(voiceCleanup),
          autoGainControl: Boolean(voiceCleanup),
          channelCount: 1,
        },
      });
      const track = stream.getAudioTracks()[0];
      if (!track) throw new Error('No microphone track was received.');
      this._ensureContext();
      this.mic = this._buildSource(track);
      this.mic.stream = stream;
      this.micGain = clamp(Number(gain) || 0, 0, 2);
      this.mic.gain.gain.value = this.micMuted ? 0 : this.micGain;
      return { track, label: track.label || 'Microphone' };
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      this._detach('mic');
      throw error;
    }
  }

  disableMic() {
    this._detach('mic');
  }

  setMicGain(value) {
    this.micGain = clamp(Number(value) || 0, 0, 2);
    if (this.mic) {
      this.mic.gain.gain.value = this.micMuted ? 0 : this.micGain;
    }
  }

  setMicMuted(muted) {
    this.micMuted = Boolean(muted);
    if (this.mic) {
      this.mic.gain.gain.value = this.micMuted ? 0 : this.micGain;
    }
  }

  setSystemMuted(muted) {
    this.systemMuted = Boolean(muted);
    if (this.system) {
      this.system.gain.gain.value = this.systemMuted ? 0 : this.systemGain;
    }
  }

  getOutputStream() {
    return this.destination?.stream ?? null;
  }

  getDirectSystemTrack() {
    if (!this.system || this.mic || this.systemMuted) return null;
    const track = this.system.track;
    return track && track.readyState === 'live' ? track : null;
  }

  getStatus() {
    return {
      mic: Boolean(this.mic),
      system: Boolean(this.system),
      micMuted: this.micMuted,
      systemMuted: this.systemMuted,
      hasAudio: Boolean(this.mic || this.system),
    };
  }

  getLevels() {
    const levelOf = (item) => {
      if (!item) return 0;
      item.analyser.getByteTimeDomainData(item.meterData);
      let sum = 0;
      for (let i = 0; i < item.meterData.length; i += 1) {
        const value = (item.meterData[i] - 128) / 128;
        sum += value * value;
      }
      return clamp(Math.sqrt(sum / item.meterData.length) * 3.4, 0, 1);
    };
    return { mic: levelOf(this.mic), system: levelOf(this.system) };
  }

  stop() {
    this._detach('system');
    this.disableMic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.destination = null;
    this.systemMuted = false;
    this.micMuted = false;
  }
}
