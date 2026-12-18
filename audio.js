// Upgraded Procedural Web Audio Engine
// Distinct synth engines per aircraft (prop / jet afterburner / twin heavy),
// Baltic Sea wave ambiance, multi-stage explosions, stone cascade & water splash

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.noiseBuffer = null;

    this.master = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.jetWhine = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.jetWhineGain = null;
    this.afterburnerFilter = null;
    this.afterburnerGain = null;
    this.windFilter = null;
    this.windGain = null;
    this.seaFilter = null;
    this.seaGain = null;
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
      this.noiseBuffer = this._createNoiseBuffer(3.2);

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(this.ctx.destination);

      // 1. Prop / Heavy engine rumble
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 240;
      this.engineFilter.Q.value = 2.0;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0001;

      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc1.frequency.value = 70;

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 140;

      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = 0.45;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(osc2Gain);
      osc2Gain.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc1.start();
      this.engineOsc2.start();

      // 2. Jet turbine whine
      this.jetWhine = this.ctx.createOscillator();
      this.jetWhine.type = 'sine';
      this.jetWhine.frequency.value = 780;
      this.jetWhineGain = this.ctx.createGain();
      this.jetWhineGain.gain.value = 0.0001;
      this.jetWhine.connect(this.jetWhineGain);
      this.jetWhineGain.connect(this.master);
      this.jetWhine.start();

      // 3. Broadband jet afterburner roar
      const abSrc = this.ctx.createBufferSource();
      abSrc.buffer = this.noiseBuffer;
      abSrc.loop = true;
      this.afterburnerFilter = this.ctx.createBiquadFilter();
      this.afterburnerFilter.type = 'bandpass';
      this.afterburnerFilter.frequency.value = 420;
      this.afterburnerFilter.Q.value = 0.65;
      this.afterburnerGain = this.ctx.createGain();
      this.afterburnerGain.gain.value = 0.0001;
      abSrc.connect(this.afterburnerFilter);
      this.afterburnerFilter.connect(this.afterburnerGain);
      this.afterburnerGain.connect(this.master);
      abSrc.start();

      // 4. Wind rush
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 540;
      this.windFilter.Q.value = 0.85;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0001;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.master);
      windSrc.start();

      // 5. Gentle Baltic Sea coastal ambiance
      const seaSrc = this.ctx.createBufferSource();
      seaSrc.buffer = this.noiseBuffer;
      seaSrc.loop = true;
      this.seaFilter = this.ctx.createBiquadFilter();
      this.seaFilter.type = 'lowpass';
      this.seaFilter.frequency.value = 340;
      this.seaGain = this.ctx.createGain();
      this.seaGain.gain.value = 0.025;
      seaSrc.connect(this.seaFilter);
      this.seaFilter.connect(this.seaGain);
      this.seaGain.connect(this.master);
      seaSrc.start();

      this.started = true;
    } catch {
      // Web Audio unavailable
    }
  }

  _createNoiseBuffer(durationSec) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const buffer = this.ctx.createBuffer(1, len, sr);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.07 * white) / 1.07;
      data[i] = white * 0.58 + last * 1.45;
    }
    return buffer;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.8, this.ctx.currentTime, 0.04);
    }
  }

  updateFlight(speedNorm, boosting, active, aircraftType = 'prop', altitude = 90) {
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Gentle coastal sea hum louder near the waves or on menu
    const seaAmt = active ? Math.max(0.006, (1 - Math.min(1, altitude / 90)) * 0.05) : 0.032;
    this.seaGain.gain.setTargetAtTime(seaAmt, now, 0.15);

    if (!active) {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.jetWhineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.afterburnerGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.windGain.gain.setTargetAtTime(0.0001, now, 0.12);
      return;
    }

    if (aircraftType === 'jet') {
      this.engineGain.gain.setTargetAtTime(0.02, now, 0.08);
      this.jetWhine.frequency.setTargetAtTime(680 + speedNorm * 460 + (boosting ? 260 : 0), now, 0.08);
      this.jetWhineGain.gain.setTargetAtTime(boosting ? 0.065 : 0.04, now, 0.08);
      this.afterburnerFilter.frequency.setTargetAtTime(boosting ? 620 : 320, now, 0.08);
      this.afterburnerGain.gain.setTargetAtTime(boosting ? 0.24 : 0.085, now, 0.08);
    } else if (aircraftType === 'heavy') {
      const f = 46 + speedNorm * 28 + (boosting ? 14 : 0);
      this.engineOsc1.frequency.setTargetAtTime(f, now, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(f * 1.5, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(160 + speedNorm * 190 + (boosting ? 150 : 0), now, 0.08);
      this.engineGain.gain.setTargetAtTime(boosting ? 0.18 : 0.12, now, 0.08);
      this.jetWhineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.afterburnerGain.gain.setTargetAtTime(0.0001, now, 0.08);
    } else {
      const f = 68 + speedNorm * 46 + (boosting ? 22 : 0);
      this.engineOsc1.frequency.setTargetAtTime(f, now, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(f * 2.01, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(220 + speedNorm * 320 + (boosting ? 240 : 0), now, 0.08);
      this.engineGain.gain.setTargetAtTime(boosting ? 0.15 : 0.1, now, 0.08);
      this.jetWhineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.afterburnerGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }

    this.windFilter.frequency.setTargetAtTime(380 + speedNorm * 720, now, 0.1);
    this.windGain.gain.setTargetAtTime(0.025 + speedNorm * 0.075, now, 0.1);
  }

  playExplosion(intensity = 1.0, secondary = false) {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const scale = Math.min(1.65, Math.max(0.6, intensity)) * (secondary ? 0.62 : 1.0);

    // 1. Sub-bass chest punch
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(138 * scale, now);
    sub.frequency.exponentialRampToValueAtTime(20, now + 0.85);
    subGain.gain.setValueAtTime(0.98 * scale, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(now);
    sub.stop(now + 1.35);

    // 2. Sharp supersonic crack transient
    if (!secondary) {
      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1400;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.65 * scale, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      crack.connect(hp);
      hp.connect(cg);
      cg.connect(this.master);
      crack.start(now);
      crack.stop(now + 0.22);
    }

    // 3. Roaring main blast wave
    const boomSrc = this.ctx.createBufferSource();
    boomSrc.buffer = this.noiseBuffer;
    const boomFilter = this.ctx.createBiquadFilter();
    boomFilter.type = 'lowpass';
    boomFilter.frequency.setValueAtTime(2100, now);
    boomFilter.frequency.exponentialRampToValueAtTime(95, now + 2.4);
    const boomGain = this.ctx.createGain();
    boomGain.gain.setValueAtTime(0.95 * scale, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
    boomSrc.connect(boomFilter);
    boomFilter.connect(boomGain);
    boomGain.connect(this.master);
    boomSrc.start(now);
    boomSrc.stop(now + 2.7);

    // 4. Granite castle masonry avalanche cascade
    const stones = secondary ? 4 : 8;
    for (let i = 0; i < stones; i++) {
      const delay = 0.08 + i * 0.16 + Math.random() * 0.1;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 210 + Math.random() * 720;
      bp.Q.value = 1.7;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.32 * scale * (1 - i * 0.08), now + delay + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.58);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(now + delay, Math.random() * 1.4, 0.68);
    }
  }

  playSplash() {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 1.3);
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 1.45);
  }

  playMissileLaunch() {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.55);
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.62);
  }

  playSonicBoom() {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    g.gain.setValueAtTime(0.85, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    sub.connect(g);
    g.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.55);
  }

  playStuntChime() {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.linearRampToValueAtTime(0.14, now + idx * 0.06 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.28);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.3);
    });
  }
}
