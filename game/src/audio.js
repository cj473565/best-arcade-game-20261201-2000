// Tiny synthesized sound effects: no audio files, every blip is an
// oscillator shaped in code. The context is created on the first user
// gesture, so the page never fights the browser's autoplay rules.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) this.context = new AudioContext();
    }
    if (this.context && this.context.state === 'suspended') {
      this.context.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, duration, type, volume, slideTo) {
    if (this.muted || !this.context) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // A catch blip that climbs in pitch with the combo: the higher the
  // streak, the brighter the reward sounds.
  catch(combo) {
    const base = 520 + Math.min(combo, 8) * 60;
    this.tone(base, 0.09, 'sine', 0.16, base * 1.5);
  }

  nova() {
    this.tone(880, 0.12, 'triangle', 0.2, 1320);
    setTimeout(() => this.tone(1174, 0.16, 'triangle', 0.18, 1760), 70);
    setTimeout(() => this.tone(1568, 0.22, 'sine', 0.16, 2093), 140);
  }

  hurt() {
    this.tone(160, 0.28, 'sawtooth', 0.22, 70);
  }

  wave() {
    this.tone(392, 0.12, 'square', 0.1, 392);
    setTimeout(() => this.tone(523, 0.18, 'square', 0.1, 523), 110);
  }

  over() {
    this.tone(330, 0.25, 'triangle', 0.16, 220);
    setTimeout(() => this.tone(220, 0.4, 'triangle', 0.16, 131), 220);
  }
}
