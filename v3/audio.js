// Bulletproof Procedural Web Audio Engine (Chrome, Safari, Firefox, iOS & Android)
// Immediate AudioContext.resume() + DynamicsCompressor for rich, loud, punchy sound

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.noiseBuffer = null;

    this.master = null;
    this.compressor = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.jetWhine = null;
    this.jetSub = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.jetWhineGain = null;
    this.jetSubGain = null;
    this.afterburnerFilter = null;
    this.afterburnerGain = null;
    this.windFilter = null;
    this.windGain = null;
    this.seaFilter = null;
    this.seaGain = null;
  }

  init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.started) {
      try {
        this.ctx = new AudioCtx();
        this.noiseBuffer = this._createNoiseBuffer(3.2);

        // Dynamics compressor lets everything sound loud, rich & cinema-grade without clipping!
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.2;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.95;
        this.master.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        // 1. Prop / Heavy engine rumble (warm sawtooth + triangle)
        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.value = 420;
        this.engineFilter.Q.value = 2.4;

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0.0001;

        this.engineOsc1 = this.ctx.createOscillator();
        this.engineOsc1.type = 'sawtooth';
        this.engineOsc1.frequency.value = 78;

        this.engineOsc2 = this.ctx.createOscillator();
        this.engineOsc2.type = 'triangle';
        this.engineOsc2.frequency.value = 156;

        const osc2Gain = this.ctx.createGain();
        osc2Gain.gain.value = 0.55;

        this.engineOsc1.connect(this.engineFilter);
        this.engineOsc2.connect(osc2Gain);
        osc2Gain.connect(this.engineFilter);
        this.engineFilter.connect(this.engineGain);
        this.engineGain.connect(this.master);
        this.engineOsc1.start();
        this.engineOsc2.start();

        // 2. Jet turbine whine + deep jet bass core
        this.jetWhine = this.ctx.createOscillator();
        this.jetWhine.type = 'sawtooth';
        this.jetWhine.frequency.value = 620;

        const jetWhineFilter = this.ctx.createBiquadFilter();
        jetWhineFilter.type = 'bandpass';
        jetWhineFilter.frequency.value = 950;
        jetWhineFilter.Q.value = 2.2;

        this.jetWhineGain = this.ctx.createGain();
        this.jetWhineGain.gain.value = 0.0001;
        this.jetWhine.connect(jetWhineFilter);
        jetWhineFilter.connect(this.jetWhineGain);
        this.jetWhineGain.connect(this.master);
        this.jetWhine.start();

        this.jetSub = this.ctx.createOscillator();
        this.jetSub.type = 'triangle';
        this.jetSub.frequency.value = 110;
        this.jetSubGain = this.ctx.createGain();
        this.jetSubGain.gain.value = 0.0001;
        this.jetSub.connect(this.jetSubGain);
        this.jetSubGain.connect(this.master);
        this.jetSub.start();

        // 3. Broadband jet afterburner roar
        const abSrc = this.ctx.createBufferSource();
        abSrc.buffer = this.noiseBuffer;
        abSrc.loop = true;
        this.afterburnerFilter = this.ctx.createBiquadFilter();
        this.afterburnerFilter.type = 'lowpass';
        this.afterburnerFilter.frequency.value = 950;
        this.afterburnerFilter.Q.value = 1.0;
        this.afterburnerGain = this.ctx.createGain();
        this.afterburnerGain.gain.value = 0.0001;
        abSrc.connect(this.afterburnerFilter);
        this.afterburnerFilter.connect(this.afterburnerGain);
        this.afterburnerGain.connect(this.master);
        abSrc.start();

        // 4. Airframe wind rush
        const windSrc = this.ctx.createBufferSource();
        windSrc.buffer = this.noiseBuffer;
        windSrc.loop = true;
        this.windFilter = this.ctx.createBiquadFilter();
        this.windFilter.type = 'bandpass';
        this.windFilter.frequency.value = 720;
        this.windFilter.Q.value = 0.8;
        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0.0001;
        windSrc.connect(this.windFilter);
        this.windFilter.connect(this.windGain);
        this.windGain.connect(this.master);
        windSrc.start();

        // 5. Baltic Sea coastal wave wash
        const seaSrc = this.ctx.createBufferSource();
        seaSrc.buffer = this.noiseBuffer;
        seaSrc.loop = true;
        this.seaFilter = this.ctx.createBiquadFilter();
        this.seaFilter.type = 'lowpass';
        this.seaFilter.frequency.value = 440;
        this.seaGain = this.ctx.createGain();
        this.seaGain.gain.value = 0.06;
        seaSrc.connect(this.seaFilter);
        this.seaFilter.connect(this.seaGain);
        this.seaGain.connect(this.master);
        seaSrc.start();

        this.started = true;
      } catch {
        return;
      }
    }

    // CRITICAL: Always resume immediately inside user gesture (required by Safari/iOS & Chrome!)
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
      // Silent 1-sample kick for iOS WebKit unlock
      try {
        const b = this.ctx.createBuffer(1, 1, 22050);
        const s = this.ctx.createBufferSource();
        s.buffer = b;
        s.connect(this.ctx.destination);
        s.start(0);
      } catch {}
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
      data[i] = Math.max(-1, Math.min(1, white * 0.6 + last * 1.4));
    }
    return buffer;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.95, this.ctx.currentTime, 0.03);
    }
  }

  updateFlight(speedNorm, boosting, active, aircraftType = 'jet', altitude = 90) {
    if (!this.started || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const seaAmt = active ? Math.max(0.015, (1 - Math.min(1, altitude / 90)) * 0.11) : 0.05;
    this.seaGain.gain.setTargetAtTime(seaAmt, now, 0.12);

    if (!active) {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.jetWhineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.jetSubGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.afterburnerGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.windGain.gain.setTargetAtTime(0.0001, now, 0.1);
      return;
    }

    if (aircraftType === 'jet') {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.jetWhine.frequency.setTargetAtTime(520 + speedNorm * 480 + (boosting ? 260 : 0), now, 0.06);
      this.jetWhineGain.gain.setTargetAtTime(boosting ? 0.16 : 0.1, now, 0.06);
      this.jetSub.frequency.setTargetAtTime(92 + speedNorm * 55 + (boosting ? 35 : 0), now, 0.06);
      this.jetSubGain.gain.setTargetAtTime(boosting ? 0.24 : 0.14, now, 0.06);
      this.afterburnerFilter.frequency.setTargetAtTime(boosting ? 1650 : 720, now, 0.06);
      this.afterburnerGain.gain.setTargetAtTime(boosting ? 0.42 : 0.18, now, 0.06);
    } else if (aircraftType === 'heavy') {
      const f = 54 + speedNorm * 34 + (boosting ? 18 : 0);
      this.engineOsc1.frequency.setTargetAtTime(f, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(f * 1.5, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(260 + speedNorm * 300 + (boosting ? 220 : 0), now, 0.06);
      this.engineGain.gain.setTargetAtTime(boosting ? 0.34 : 0.24, now, 0.06);
      this.jetWhineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.jetSubGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.afterburnerGain.gain.setTargetAtTime(0.0001, now, 0.06);
    } else {
      const f = 78 + speedNorm * 52 + (boosting ? 26 : 0);
      this.engineOsc1.frequency.setTargetAtTime(f, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(f * 2.01, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(360 + speedNorm * 440 + (boosting ? 320 : 0), now, 0.06);
      this.engineGain.gain.setTargetAtTime(boosting ? 0.3 : 0.21, now, 0.06);
      this.jetWhineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.jetSubGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.afterburnerGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }

    this.windFilter.frequency.setTargetAtTime(520 + speedNorm * 900, now, 0.08);
    this.windGain.gain.setTargetAtTime(0.06 + speedNorm * 0.14, now, 0.08);
  }

  playExplosion(intensity = 1.0, secondary = false) {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const scale = Math.min(1.7, Math.max(0.65, intensity)) * (secondary ? 0.68 : 1.0);

    // 1. Sub-bass chest punch
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145 * scale, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.85);
    subGain.gain.setValueAtTime(1.1 * scale, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(now);
    sub.stop(now + 1.4);

    // 2. Sharp detonation crack
    if (!secondary) {
      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1200;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.85 * scale, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      crack.connect(hp);
      hp.connect(cg);
      cg.connect(this.master);
      crack.start(now);
      crack.stop(now + 0.25);
    }

    // 3. Roaring main blast wave
    const boomSrc = this.ctx.createBufferSource();
    boomSrc.buffer = this.noiseBuffer;
    const boomFilter = this.ctx.createBiquadFilter();
    boomFilter.type = 'lowpass';
    boomFilter.frequency.setValueAtTime(2400, now);
    boomFilter.frequency.exponentialRampToValueAtTime(110, now + 2.4);
    const boomGain = this.ctx.createGain();
    boomGain.gain.setValueAtTime(1.05 * scale, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
    boomSrc.connect(boomFilter);
    boomFilter.connect(boomGain);
    boomGain.connect(this.master);
    boomSrc.start(now);
    boomSrc.stop(now + 2.7);

    // 4. Granite castle masonry avalanche
    const stones = secondary ? 4 : 8;
    for (let i = 0; i < stones; i++) {
      const delay = 0.08 + i * 0.16 + Math.random() * 0.1;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 220 + Math.random() * 780;
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.45 * scale * (1 - i * 0.08), now + delay + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.58);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(now + delay, Math.random() * 1.4, 0.68);
    }
  }

  playSplash() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 1.3);
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 1.45);
  }

  playMissileLaunch() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2100, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.55);
    bp.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.65, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.62);
  }

  playSonicBoom() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(175, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.48);
    g.gain.setValueAtTime(1.0, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    sub.connect(g);
    g.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.58);

    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1000;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.75, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    crack.connect(hp);
    hp.connect(cg);
    cg.connect(this.master);
    crack.start(now);
    crack.stop(now + 0.22);
  }

  playStuntChime() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.linearRampToValueAtTime(0.24, now + idx * 0.06 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.3);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.32);
    });
  }
}
