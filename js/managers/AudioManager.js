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
}
