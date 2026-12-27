/** Every sound is made here, so there are no files to load. */
export class Audio {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private muted = true;
  private noise: AudioBuffer | null = null;

  setMuted(m: boolean) {
    this.muted = m;
    if (!m) this.wake();
  }

  wake() {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.out = this.ctx.createGain();
        this.out.gain.value = 0.5;
        this.out.connect(this.ctx.destination);
        const b = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noise = b;
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  private tone(from: number, to: number, at: number, len: number, vol: number, type: OscillatorType = "sine") {
    const c = this.ctx;
    if (this.muted || !c || !this.out) return;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, len / 3));
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  private hiss(freq: number, at: number, len: number, vol: number, q = 1) {
    const c = this.ctx;
    if (this.muted || !c || !this.out || !this.noise) return;
    const t = c.currentTime + at;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + len + 0.02);
  }

  pour() {
    this.hiss(1300, 0, 0.16, 0.16, 0.8);
    this.tone(500 + Math.random() * 400, 900 + Math.random() * 500, 0, 0.05, 0.05);
  }
  snip() {
    this.hiss(5200, 0, 0.02, 0.6, 3);
    this.hiss(3400, 0.07, 0.03, 0.45, 3);
  }
  wipe() {
    this.hiss(4200, 0, 0.12, 0.12, 1.4);
  }
  pop() {
    this.tone(480, 1250, 0, 0.06, 0.14);
  }
  drip() {
    this.tone(1500, 900, 0, 0.05, 0.12);
    this.tone(1000, 1700, 0.05, 0.05, 0.08);
  }
  soil() {
    for (let i = 0; i < 5; i++) this.hiss(700 + Math.random() * 500, i * 0.07, 0.08, 0.3, 0.8);
  }
  snap() {
    this.hiss(2400, 0, 0.03, 0.6, 2);
    this.tone(260, 120, 0.02, 0.09, 0.2, "triangle");
  }
  buzz() {
    for (let i = 0; i < 4; i++) this.tone(210 + (i % 2) * 24, 190 + (i % 2) * 30, i * 0.12, 0.13, 0.05, "sawtooth");
  }
  grow() {
    [523, 587, 659, 784, 880].forEach((f, i) => this.tone(f, f * 1.01, i * 0.06, 0.16, 0.08, "triangle"));
  }
  good() {
    [784, 988, 1319].forEach((f, i) => this.tone(f, f, i * 0.09, 0.22, 0.12, "triangle"));
  }
  bad() {
    this.tone(300, 210, 0, 0.25, 0.14, "triangle");
  }
  tap() {
    this.tone(620, 820, 0, 0.05, 0.08, "triangle");
  }
  alarm() {
    this.tone(660, 640, 0, 0.14, 0.14, "triangle");
    this.tone(660, 640, 0.22, 0.14, 0.14, "triangle");
  }
  bell() {
    for (const [f, v] of [[1568, 0.14], [3136, 0.05]] as const) this.tone(f, f * 0.998, 0, 0.9, v);
  }
  farewell() {
    [659, 587, 494, 392].forEach((f, i) => this.tone(f, f, i * 0.42, 0.9, 0.12, "triangle"));
  }
}
