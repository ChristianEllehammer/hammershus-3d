// Bulletproof Procedural Web Audio Engine (Chrome, Safari, Firefox, iOS & Android)
// Includes iOS Silent-Mode bypass (audioSession + silent WAV <audio>),
// immediate AudioContext.resume() on touchend/click, DynamicsCompressor, and ignition feedback

// Tiny 44-byte valid silent WAV (base64) used to switch iOS AVAudioSession to Playback category
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.iosUnlocked = false;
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
    this.silentAudioEl = null;
  }

  _unlockIOSAudioSession() {
    if (this.iosUnlocked) return;
    this.iosUnlocked = true;

    // 1. iOS 17+ Safari AudioSession API — plays even when hardware Silent switch is ON!
    try {
      if (navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch {}

    // 2. Classic HTML5 <audio> silent WAV kick for iOS 14-16 & in-app browsers (Messenger/IG/Safari)
    try {
      const el = document.createElement('audio');
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.src = SILENT_WAV_DATA_URI;
      el.volume = 0.01;
      const p = el.play();
      if (p && p.catch) p.catch(() => {});
      this.silentAudioEl = el;
    } catch {}
  }

  init() {
    this._unlockIOSAudioSession();

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.started) {
      try {
        this.ctx = new AudioCtx();
        this.noiseBuffer = this._createNoiseBuffer(3.2);

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -16;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.18;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 1.0;
        this.master.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        // 1. Prop / Heavy engine rumble
        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.value = 460;
        this.engineFilter.Q.value = 2.4;

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0.0001;

        this.engineOsc1 = this.ctx.createOscillator();
        this.engineOsc1.type = 'sawtooth';
        this.engineOsc1.frequency.value = 82;

        this.engineOsc2 = this.ctx.createOscillator();
        this.engineOsc2.type = 'triangle';
        this.engineOsc2.frequency.value = 164;

        const osc2Gain = this.ctx.createGain();
        osc2Gain.gain.value = 0.6;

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
        jetWhineFilter.Q.value = 1.8;

        this.jetWhineGain = this.ctx.createGain();
        this.jetWhineGain.gain.value = 0.0001;
        this.jetWhine.connect(jetWhineFilter);
        jetWhineFilter.connect(this.jetWhineGain);
        this.jetWhineGain.connect(this.master);
        this.jetWhine.start();

        this.jetSub = this.ctx.createOscillator();
        this.jetSub.type = 'sawtooth';
        this.jetSub.frequency.value = 110;
        const jetSubFilter = this.ctx.createBiquadFilter();
        jetSubFilter.type = 'lowpass';
        jetSubFilter.frequency.value = 280;
        this.jetSubGain = this.ctx.createGain();
        this.jetSubGain.gain.value = 0.0001;
        this.jetSub.connect(jetSubFilter);
        jetSubFilter.connect(this.jetSubGain);
        this.jetSubGain.connect(this.master);
        this.jetSub.start();

        // 3. Broadband jet afterburner roar
        const abSrc = this.ctx.createBufferSource();
        abSrc.buffer = this.noiseBuffer;
        abSrc.loop = true;
        this.afterburnerFilter = this.ctx.createBiquadFilter();
        this.afterburnerFilter.type = 'lowpass';
        this.afterburnerFilter.frequency.value = 1200;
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
        this.windFilter.frequency.value = 740;
        this.windFilter.Q.value = 0.75;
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
        this.seaFilter.frequency.value = 460;
        this.seaGain = this.ctx.createGain();
        this.seaGain.gain.value = 0.07;
        seaSrc.connect(this.seaFilter);
        this.seaFilter.connect(this.seaGain);
        this.seaGain.connect(this.master);
        seaSrc.start();

        this.started = true;
      } catch {
        return false;
      }
    }

    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
      try {
        const b = this.ctx.createBuffer(1, 1, 22050);
        const s = this.ctx.createBufferSource();
        s.buffer = b;
        s.connect(this.ctx.destination);
        s.start(0);
      } catch {}
    }
    return this.ctx && this.ctx.state === 'running';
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
      this.master.gain.setTargetAtTime(muted ? 0 : 1.0, this.ctx.currentTime, 0.03);
    }
  }

  setStyleMode(mode) {
    this.styleMode = mode || 'modern';
  }

  // Crisp Call of Duty hitmarker "thwip" tick sound (higher harmonic double-ping for 2x CRIT!)
  playHitmarker(isCrit = false) {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = isCrit ? [1980, 2640] : [1680];
    notes.forEach((f, idx) => {
      const t0 = now + idx * 0.048;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      osc.frequency.exponentialRampToValueAtTime(f * 0.34, t0 + 0.055);
      g.gain.setValueAtTime(isCrit ? 0.5 : 0.38, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.065);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.07);
    });
  }

  // Magnesium decoy flare burst pop-crackle SFX!
  playFlarePop() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t0 = now + i * 0.055;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400 + i * 320, t0);
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.45, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(t0, Math.random() * 0.8, 0.16);
    }
  }

  // Subtle radar target-lock chirp
  playLockTone() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.setValueAtTime(1480, now + 0.045);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // Metallic ratchet wrench clank for Lidl Pre-Flight wheel chock unbolt!
  playWrenchClank() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [420, 630, 510].forEach((freq, i) => {
      const t0 = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t0 + 0.09);
      g.gain.setValueAtTime(0.24, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.11);
    });
  }

  // Deep tectonic Krøllebølle Troll Boss Roar (Phase 2 Enrage!)
  playBossRoar() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 1.15);
    osc2.frequency.setValueAtTime(97, now);
    osc2.frequency.exponentialRampToValueAtTime(43, now + 1.15);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(640, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 1.15);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.68, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    osc.connect(lp); osc2.connect(lp);
    lp.connect(g); g.connect(this.master);
    osc.start(now); osc2.start(now);
    osc.stop(now + 1.3); osc2.stop(now + 1.3);
  }

  // Victory Fanfare chord on Level Clear / Boss Defeat!
  playVictoryFanfare() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const t0 = now + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.32, t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.7);
    });
  }

  // Crisp Hangar Upgrade / Level-Up chime!
  playUpgradeChime() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const t0 = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.28, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    });
  }

  // Crisp turbine spool-up ignition burst on Launch Flight so audio is unmistakably alive!
  playLaunchRoar() {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.45);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.6);

    const whoosh = this.ctx.createBufferSource();
    whoosh.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(400, now);
    lp.frequency.exponentialRampToValueAtTime(1800, now + 0.4);
    const wg = this.ctx.createGain();
    wg.gain.setValueAtTime(0.01, now);
    wg.gain.linearRampToValueAtTime(0.42, now + 0.12);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    whoosh.connect(lp);
    lp.connect(wg);
    wg.connect(this.master);
    whoosh.start(now);
    whoosh.stop(now + 0.65);
  }

  updateFlight(speedNorm, boosting, active, aircraftType = 'jet', altitude = 90) {
    if (!this.started || !this.ctx) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const seaAmt = active ? Math.max(0.02, (1 - Math.min(1, altitude / 90)) * 0.14) : 0.06;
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
      this.jetWhine.frequency.setTargetAtTime(520 + speedNorm * 480 + (boosting ? 280 : 0), now, 0.06);
      this.jetWhineGain.gain.setTargetAtTime(boosting ? 0.24 : 0.15, now, 0.06);
      this.jetSub.frequency.setTargetAtTime(95 + speedNorm * 58 + (boosting ? 40 : 0), now, 0.06);
      this.jetSubGain.gain.setTargetAtTime(boosting ? 0.34 : 0.22, now, 0.06);
      this.afterburnerFilter.frequency.setTargetAtTime(boosting ? 1900 : 880, now, 0.06);
      this.afterburnerGain.gain.setTargetAtTime(boosting ? 0.55 : 0.26, now, 0.06);
    } else if (aircraftType === 'heavy') {
      const f = 56 + speedNorm * 36 + (boosting ? 18 : 0);
      this.engineOsc1.frequency.setTargetAtTime(f, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(f * 1.5, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(280 + speedNorm * 320 + (boosting ? 240 : 0), now, 0.06);
      this.engineGain.gain.setTargetAtTime(boosting ? 0.42 : 0.3, now, 0.06);
      this.jetWhineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.jetSubGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.afterburnerGain.gain.setTargetAtTime(0.0001, now, 0.06);
    } else {
      const f = 80 + speedNorm * 54 + (boosting ? 28 : 0);
      this.engineOsc1.frequency.setTargetAtTime(f, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(f * 2.01, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(380 + speedNorm * 460 + (boosting ? 340 : 0), now, 0.06);
      this.engineGain.gain.setTargetAtTime(boosting ? 0.38 : 0.28, now, 0.06);
      this.jetWhineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.jetSubGain.gain.setTargetAtTime(0.0001, now, 0.06);
      this.afterburnerGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }

    this.windFilter.frequency.setTargetAtTime(540 + speedNorm * 950, now, 0.08);
    this.windGain.gain.setTargetAtTime(0.09 + speedNorm * 0.18, now, 0.08);
  }

  playExplosion(intensity = 1.0, secondary = false) {
    this.init();
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const scale = Math.min(1.75, Math.max(0.7, intensity)) * (secondary ? 0.72 : 1.0);

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(150 * scale, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.85);
    subGain.gain.setValueAtTime(1.15 * scale, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(now);
    sub.stop(now + 1.4);

    if (!secondary) {
      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1100;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.95 * scale, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      crack.connect(hp);
      hp.connect(cg);
      cg.connect(this.master);
      crack.start(now);
      crack.stop(now + 0.28);
    }

    const boomSrc = this.ctx.createBufferSource();
    boomSrc.buffer = this.noiseBuffer;
    const boomFilter = this.ctx.createBiquadFilter();
    boomFilter.type = 'lowpass';
    boomFilter.frequency.setValueAtTime(2600, now);
    boomFilter.frequency.exponentialRampToValueAtTime(115, now + 2.4);
    const boomGain = this.ctx.createGain();
    boomGain.gain.setValueAtTime(1.15 * scale, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 2.65);
    boomSrc.connect(boomFilter);
    boomFilter.connect(boomGain);
    boomGain.connect(this.master);
    boomSrc.start(now);
    boomSrc.stop(now + 2.75);

    const stones = secondary ? 4 : 8;
    for (let i = 0; i < stones; i++) {
      const delay = 0.08 + i * 0.16 + Math.random() * 0.1;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 220 + Math.random() * 800;
      bp.Q.value = 1.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.55 * scale * (1 - i * 0.08), now + delay + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.6);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(now + delay, Math.random() * 1.4, 0.7);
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
    filter.frequency.setValueAtTime(1500, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 1.3);
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.95, now);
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
    bp.frequency.setValueAtTime(2200, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.55);
    bp.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.75, now + 0.03);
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
    sub.frequency.setValueAtTime(185, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.48);
    g.gain.setValueAtTime(1.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    sub.connect(g);
    g.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.58);

    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 950;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.85, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    crack.connect(hp);
    hp.connect(cg);
    cg.connect(this.master);
    crack.start(now);
    crack.stop(now + 0.24);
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
      g.gain.linearRampToValueAtTime(0.28, now + idx * 0.06 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.3);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.32);
    });
  }
}
