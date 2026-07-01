/**
 * Minimal monophonic synth built on the Web Audio API.
 * Lazily creates its AudioContext on first user-triggered call (required by
 * browser autoplay policies) so importing this module has no side effects.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.thrustOsc = null;
    this.saucerOsc = null;
    this.musicDrone = null;
  }

  _ensure() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.25;
    this.master.connect(this.ctx.destination);
  }

  resume() {
    this._ensure();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  _blip(freq, duration, type = 'square', gainPeak = 0.5) {
    this._ensure();
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playFire() {
    this._blip(880, 0.09, 'square', 0.35);
  }

  playExplosion(sizeKey) {
    const freq = sizeKey === 'LARGE' ? 70 : sizeKey === 'MEDIUM' ? 130 : 220;
    this._blip(freq, 0.35, 'sawtooth', 0.5);
  }

  playShipExplosion() {
    this._blip(55, 0.7, 'sawtooth', 0.6);
  }

  playHyperspace() {
    this._blip(1400, 0.15, 'sine', 0.3);
  }

  playExtraLife() {
    this._blip(1200, 0.2, 'triangle', 0.4);
  }

  playPowerUp() {
    this._blip(700, 0.08, 'sine', 0.35);
    setTimeout(() => this._blip(1100, 0.1, 'sine', 0.35), 60);
  }

  playShieldBreak() {
    this._blip(320, 0.25, 'triangle', 0.4);
  }

  playGraze() {
    this._blip(1600, 0.05, 'sine', 0.25);
  }

  /** Feature 19: bright ascending sting for extra-life / new-high-score milestones. */
  playMilestone() {
    this._blip(880, 0.12, 'triangle', 0.4);
    setTimeout(() => this._blip(1175, 0.12, 'triangle', 0.4), 90);
    setTimeout(() => this._blip(1568, 0.2, 'triangle', 0.45), 180);
  }

  startThrust() {
    this._ensure();
    if (this.thrustOsc) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, t0);
    gain.gain.setValueAtTime(0.15, t0);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    this.thrustOsc = { osc, gain };
  }

  stopThrust() {
    if (!this.thrustOsc) return;
    const { osc, gain } = this.thrustOsc;
    const t0 = this.ctx.currentTime;
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
    osc.stop(t0 + 0.06);
    this.thrustOsc = null;
  }

  startSaucer(sizeKey) {
    this._ensure();
    this.stopSaucer();
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    const freq = sizeKey === 'SMALL' ? 400 : sizeKey === 'BOSS' ? 130 : 220;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.08, t0);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    this.saucerOsc = { osc, gain };
  }

  stopSaucer() {
    if (!this.saucerOsc) return;
    const { osc, gain } = this.saucerOsc;
    const t0 = this.ctx.currentTime;
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
    osc.stop(t0 + 0.06);
    this.saucerOsc = null;
  }

  /** Starts a continuous low ambient drone (Feature 13: Dynamic Adaptive Music). Idempotent. */
  startMusic() {
    this._ensure();
    if (this.musicDrone) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(55, t0);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, t0);
    gain.gain.setValueAtTime(0.03, t0);
    osc.connect(filter).connect(gain).connect(this.master);
    osc.start(t0);
    this.musicDrone = { osc, filter, gain };
  }

  stopMusic() {
    if (!this.musicDrone) return;
    const { osc, gain } = this.musicDrone;
    const t0 = this.ctx.currentTime;
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
    osc.stop(t0 + 0.25);
    this.musicDrone = null;
  }

  /** Smoothly ramps the drone's loudness/brightness toward the current danger level (0..1). */
  setMusicIntensity(level) {
    if (!this.musicDrone) return;
    const clamped = Math.max(0, Math.min(1, level));
    const t0 = this.ctx.currentTime;
    const { filter, gain } = this.musicDrone;
    gain.gain.linearRampToValueAtTime(0.03 + clamped * 0.07, t0 + 0.3);
    filter.frequency.linearRampToValueAtTime(200 + clamped * 1400, t0 + 0.3);
  }

  /** Plays one adaptive-music heartbeat pulse; pitch/loudness scale with danger level (0..1). */
  playMusicPulse(level) {
    const clamped = Math.max(0, Math.min(1, level));
    const freq = 60 + clamped * 50;
    this._blip(freq, 0.18, 'sine', 0.12 + clamped * 0.18);
  }
}
