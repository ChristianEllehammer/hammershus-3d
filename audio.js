// Procedural Web Audio engine: prop plane hum, wind rush, massive stone explosion & water splash

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.windGain = null;
    this.windFilter = null;
    this.noiseBuffer = null;
  }

  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.noiseBuffer = this._createNoiseBuffer(3.0);

      // Master gain
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.75;
      this.master.connect(this.ctx.destination);

      // Prop plane engine (layered sawtooth + triangle through resonant lowpass)
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 240;
      this.engineFilter.Q.value = 2.2;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0001;

      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc1.frequency.value = 72;

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 144;

      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = 0.45;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(osc2Gain);
      osc2Gain.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.master);

      this.engineOsc1.start();
      this.engineOsc2.start();

      // Wind rush
      const windSource = this.ctx.createBufferSource();
      windSource.buffer = this.noiseBuffer;
      windSource.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 520;
      this.windFilter.Q.value = 0.9;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0001;

      windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.master);
      windSource.start();

      this.started = true;
    } catch {
      // Audio unavailable
    }
  }

  _createNoiseBuffer(durationSec) {
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Warm pink-ish noise blend
      last = (last + 0.08 * white) / 1.08;
      data[i] = white * 0.6 + last * 1.4;
    }
    return buffer;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.75, this.ctx.currentTime, 0.04);
    }
  }

  updateFlight(speedNorm, boosting, active) {
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.windGain.gain.setTargetAtTime(0.0001, now, 0.12);
      return;
    }

    const baseFreq = 66 + speedNorm * 48 + (boosting ? 24 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(220 + speedNorm * 320 + (boosting ? 260 : 0), now, 0.08);
    this.engineGain.gain.setTargetAtTime(boosting ? 0.15 : 0.1, now, 0.08);

    this.windFilter.frequency.setTargetAtTime(380 + speedNorm * 650, now, 0.1);
    this.windGain.gain.setTargetAtTime(0.03 + speedNorm * 0.06, now, 0.1);
  }

  playExplosion(intensity = 1.0) {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const scale = Math.min(1.5, Math.max(0.6, intensity));

    // 1. Sub-bass shockwave thump
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125 * scale, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.75);
    subGain.gain.setValueAtTime(0.95 * scale, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(now);
    sub.stop(now + 1.2);

    // 2. Main detonation roar
    const boomSrc = this.ctx.createBufferSource();
    boomSrc.buffer = this.noiseBuffer;
    const boomFilter = this.ctx.createBiquadFilter();
    boomFilter.type = 'lowpass';
    boomFilter.frequency.setValueAtTime(1800, now);
    boomFilter.frequency.exponentialRampToValueAtTime(110, now + 2.1);

    const boomGain = this.ctx.createGain();
    boomGain.gain.setValueAtTime(0.95 * scale, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);

    boomSrc.connect(boomFilter);
    boomFilter.connect(boomGain);
    boomGain.connect(this.master);
    boomSrc.start(now);
    boomSrc.stop(now + 2.4);

    // 3. Crumbling masonry stone cascade (staggered bandpass cracks)
    for (let i = 0; i < 6; i++) {
      const delay = 0.08 + i * 0.14 + Math.random() * 0.08;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 260 + Math.random() * 680;
      bp.Q.value = 1.6;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.32 * scale * (1 - i * 0.1), now + delay + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.55);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(now + delay, Math.random() * 1.2, 0.65);
    }
  }

  playSplash() {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 1.2);
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 1.35);
  }
}
