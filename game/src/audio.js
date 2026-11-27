// Every sound is synthesized with the Web Audio API, so the game ships no audio files: a gobble, a
// jump and flap, corn chimes, a knife whoosh, oven roars, the hit thud, a jaunty fiddle-and-banjo
// style chase tune, and the caught and escaped stings. Audio starts on the first key or click.

const TUNE = [
  // A barn-dance melody in G major pentatonic: [semitones above G4, beats]
  [0, 1], [4, 0.5], [7, 0.5], [9, 1], [7, 0.5], [4, 0.5], [2, 1], [0, 1],
  [4, 0.5], [7, 0.5], [12, 1], [9, 0.5], [7, 0.5], [4, 1], [2, 0.5], [4, 0.5], [0, 2],
  [7, 0.5], [9, 0.5], [12, 1], [14, 0.5], [12, 0.5], [9, 1], [7, 1],
  [4, 0.5], [7, 0.5], [9, 0.5], [7, 0.5], [4, 1], [2, 1], [0, 2],
];
const BASS = [0, 7, 5, 7];

export class Sound {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicOn = false;
    this.nextNoteTime = 0;
    this.noteIndex = 0;
    this.beatIndex = 0;
    this.tempo = 150;
  }

  /** Creates the audio context on the first gesture (browsers allow no sound before one). */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.context.destination);
    this.musicBus = this.context.createGain();
    this.musicBus.gain.value = 0.32;
    this.musicBus.connect(this.master);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  tone(freq, duration, { type = 'square', volume = 0.2, slideTo = 0, delay = 0, bus = null } = {}) {
    const c = this.context;
    if (!c) return;
    const start = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(bus || this.master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  noise(duration, { volume = 0.25, from = 3000, to = 400, delay = 0, type = 'bandpass' } = {}) {
    const c = this.context;
    if (!c) return;
    const start = c.currentTime + delay;
    const length = Math.floor(c.sampleRate * duration);
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = c.createBufferSource();
    source.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + duration);
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(start);
  }

  /** The turkey's gobble: a fast warbling squawk. */
  gobble(delay = 0) {
    for (let i = 0; i < 5; i += 1) this.tone(520 - i * 30, 0.07, { type: 'sawtooth', volume: 0.12, slideTo: 300, delay: delay + i * 0.06 });
  }

  jump() { this.tone(330, 0.16, { type: 'square', volume: 0.12, slideTo: 660 }); }
  flap() { this.noise(0.12, { volume: 0.2, from: 1200, to: 500 }); this.tone(500, 0.1, { type: 'triangle', volume: 0.1, slideTo: 800 }); }
  land() { this.noise(0.06, { volume: 0.12, from: 500, to: 200, type: 'lowpass' }); }
  corn() { this.tone(988, 0.08, { type: 'triangle', volume: 0.14 }); this.tone(1319, 0.12, { type: 'triangle', volume: 0.12, delay: 0.06 }); }
  goldenCorn() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', volume: 0.14, delay: i * 0.06 })); }
  warn() { this.tone(880, 0.09, { type: 'square', volume: 0.08 }); this.tone(880, 0.09, { type: 'square', volume: 0.08, delay: 0.16 }); }
  knifeThrow() { this.noise(0.35, { volume: 0.22, from: 4000, to: 900 }); }
  hit() { this.tone(160, 0.3, { type: 'sawtooth', volume: 0.22, slideTo: 60 }); this.noise(0.2, { volume: 0.3, from: 800, to: 120, type: 'lowpass' }); this.gobble(0.12); }
  nearMiss() { this.tone(1200, 0.06, { type: 'sine', volume: 0.1 }); this.tone(1600, 0.08, { type: 'sine', volume: 0.1, delay: 0.05 }); }
  slip() { this.tone(400, 0.25, { type: 'sine', volume: 0.12, slideTo: 150 }); }
  dash() { this.noise(0.4, { volume: 0.2, from: 600, to: 3000 }); this.gobble(0.05); }
  hide() { this.noise(0.25, { volume: 0.2, from: 900, to: 300 }); }
  unhide() { this.tone(523, 0.1, { type: 'triangle', volume: 0.12 }); this.tone(784, 0.15, { type: 'triangle', volume: 0.12, delay: 0.08 }); }
  ovenRoar() { this.noise(0.5, { volume: 0.12, from: 300, to: 900, type: 'lowpass' }); }
  stage() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, { type: 'square', volume: 0.08, delay: i * 0.09 })); }
  caught() { [392, 370, 349, 262].forEach((f, i) => this.tone(f, i === 3 ? 0.9 : 0.32, { type: 'sawtooth', volume: 0.14, delay: i * 0.34, slideTo: i === 3 ? 180 : 0 })); }
  escaped() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.2, { type: 'square', volume: 0.1, delay: i * 0.11 })); this.gobble(0.9); }

  startMusic() {
    if (!this.context) return;
    this.musicOn = true;
    this.nextNoteTime = this.context.currentTime + 0.05;
  }

  stopMusic() {
    this.musicOn = false;
  }

  /** Schedules the chase tune a little ahead of time; call every frame. Faster tempo in later stages. */
  update(stageIndex) {
    if (!this.context || !this.musicOn) return;
    this.tempo = 150 + stageIndex * 18;
    const beat = 60 / this.tempo;
    while (this.nextNoteTime < this.context.currentTime + 0.2) {
      const [step, beats] = TUNE[this.noteIndex];
      const freq = 392 * Math.pow(2, step / 12);
      const when = this.nextNoteTime - this.context.currentTime;
      this.tone(freq, beats * beat * 0.9, { type: 'square', volume: 0.07, delay: when, bus: this.musicBus });
      // Banjo-like bass pluck on each beat.
      const bassStep = BASS[this.beatIndex % BASS.length];
      this.tone(98 * Math.pow(2, bassStep / 12), beat * 0.5, { type: 'triangle', volume: 0.16, delay: when, bus: this.musicBus });
      this.beatIndex += 1;
      this.nextNoteTime += beats * beat;
      this.noteIndex = (this.noteIndex + 1) % TUNE.length;
    }
  }
}
