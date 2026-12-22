// Procedural WebAudio: engine hum that follows speed, countdown beeps,
// pickup and boost sweeps, spin whistles, a finish fanfare and a simple
// looping bass-and-arp groove. No audio files, no network.
'use strict';
const AudioSys = {
  ctx: null, engine: null, engineGain: null, musicTimer: 0, note: 0,
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engine = this.ctx.createOscillator();
      this.engine.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 900;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engine.connect(filter); filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engine.start();
    } catch (err) { this.ctx = null; }
  },
  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },
  noise(dur, vol, from, to) {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass';
    const t0 = this.ctx.currentTime;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    src.start();
  },
  blip(f, d) { this.tone(f, d || 0.08, 'square', 0.08); },
  countBeep(final) { this.tone(final ? 880 : 440, final ? 0.45 : 0.16, 'square', 0.16); },
  pickup() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.14, null, i * 0.07)); },
  rouletteTick() { this.tone(980, 0.04, 'square', 0.05); },
  boost() { this.noise(0.55, 0.22, 500, 3200); this.tone(220, 0.5, 'sawtooth', 0.08, 660); },
  fire() { this.noise(0.25, 0.16, 1800, 400); },
  spin() { this.tone(900, 0.7, 'triangle', 0.16, 140); },
  thud() { this.tone(90, 0.22, 'sine', 0.3, 45); this.noise(0.15, 0.12, 300, 90); },
  driftReady() { this.tone(1560, 0.14, 'triangle', 0.12, 2090); },
  fanfare() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      this.tone(f, 0.34, 'triangle', 0.18, null, i * 0.16));
  },
  update(dt) {
    if (!this.ctx || !this.engine) return;
    const racing = (G.state === 'race' || G.state === 'countdown') && !G.paused;
    const speedPct = G.player ? G.player.speed / G.MAX_SPEED : 0;
    const rev = G.state === 'countdown' && Input.gas() ? 0.35 : 0;
    this.engine.frequency.value = 55 + (speedPct + rev) * 190;
    this.engineGain.gain.value = racing ? 0.035 + speedPct * 0.03 : 0;
    // A light groove while racing: bass line plus sparkle arp.
    if (G.state === 'race' && !G.paused) {
      this.musicTimer -= dt;
      if (this.musicTimer <= 0) {
        this.musicTimer = 0.21;
        const bass = [110, 110, 131, 98, 110, 110, 165, 147][this.note % 8];
        const arp = [440, 554, 659, 554, 440, 659, 880, 659][this.note % 8];
        this.tone(bass, 0.2, 'triangle', 0.07);
        if (this.note % 2 === 0) this.tone(arp, 0.16, 'sine', 0.045);
        this.note++;
      }
    }
  },
};
