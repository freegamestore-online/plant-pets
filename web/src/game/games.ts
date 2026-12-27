/** The little games. Each one runs on the same windowsill and knows nothing about buttons. */
import type { Audio } from "./audio";
import { type Ctx, clamp, dot, lerp, line, type P, TAU } from "./pen";
import { type Look, plain } from "./plants";
import { paintBee, paintDrop, paintLadybird, paintPest } from "./props";
import { KINDS, type Kind, type Pest, SPECIES } from "./species";

export type MiniId = "rain" | "bugs" | "bee" | "doctor";
export const MINIS: { id: MiniId; name: string; text: string; how: string }[] = [
  { id: "rain", name: "Catch the rain", text: "Fill the bucket", how: "Slide the bucket. Catch the drops and let the leaves fall past." },
  { id: "bugs", name: "Bug squad", text: "Tap the pests", how: "Tap the pests. Leave the ladybirds alone, because they're helping." },
  { id: "bee", name: "Busy bee", text: "Fly to the flowers", how: "Hold to fly up and let go to drop. Visit the flowers and miss the webs." },
  { id: "doctor", name: "Plant doctor", text: "Find what's wrong", how: "" },
];
export interface World {
  w: number;
  h: number;
  floor: number; // where the pots stand
  leaves: P[]; // on the screen
  kind: Kind;
  audio: Audio;
}
export interface Mini {
  id: MiniId;
  got: number;
  left: number; // seconds, or rounds
  over: boolean;
  tap(x: number, y: number): void;
  move(x: number, y: number): void;
  hold(down: boolean): void;
  step(dt: number, w: World): void;
  paint(c: Ctx, w: World, t: number): void;
}

class Base {
  got = 0;
  left = 30;
  over = false;
  protected t = 0;
  tap(_x: number, _y: number) {}
  move(_x: number, _y: number) {}
  hold(_down: boolean) {}
  protected clock(dt: number) {
    this.t += dt;
    this.left = Math.max(0, this.left - dt);
    if (this.left === 0) this.over = true;
  }
}

const LEAF = ["#c98a3a", "#a9662e", "#d9a94a"];
export class Rain extends Base implements Mini {
  id = "rain" as const;
  private x = -1;
  private to = -1;
  private wait = 0;
  private falling: { x: number; y: number; v: number; leaf: boolean; a: number }[] = [];
  private splash: { x: number; y: number; t: number }[] = [];
  move(x: number) {
    this.to = x;
  }
  tap(x: number) {
    this.to = x;
  }
  step(dt: number, w: World) {
    if (this.over) return;
    this.clock(dt);
    if (this.x < 0) this.x = this.to < 0 ? w.w / 2 : this.to;
    if (this.to >= 0) this.x = lerp(this.x, clamp(this.to, 30, w.w - 30), 1 - Math.exp(-dt * 16));
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = lerp(0.75, 0.34, clamp(this.t / 26));
      this.falling.push({ x: 24 + Math.random() * (w.w - 48), y: -20, v: w.h * (0.42 + Math.random() * 0.2 + this.t * 0.008), leaf: Math.random() < 0.27, a: Math.random() * TAU });
    }
    const rim = w.floor - 40;
    for (const f of this.falling) {
      const was = f.y;
      f.y += f.v * dt;
      if (f.leaf) f.x += Math.sin(this.t * 3 + f.a) * 40 * dt;
      if (was < rim && f.y >= rim && Math.abs(f.x - this.x) < 34) {
        f.y = 1e4;
        if (f.leaf) {
          this.got = Math.max(0, this.got - 2);
          w.audio.bad();
        } else {
          this.got += 1;
          w.audio.drip();
          this.splash.push({ x: f.x, y: rim, t: 0 });
        }
      }
    }
    this.falling = this.falling.filter((f) => f.y < w.h + 20);
    for (const s of this.splash) s.t += dt;
    this.splash = this.splash.filter((s) => s.t < 0.4);
  }
  paint(c: Ctx, w: World, t: number) {
    for (const f of this.falling)
      if (f.leaf) dot(c, f.x, f.y, 11, LEAF[Math.floor(f.a) % 3]!, 5.5, Math.sin(t * 3 + f.a) * 0.9);
      else paintDrop(c, f.x, f.y, 8);
    for (const s of this.splash) for (const k of [-1, 0, 1]) dot(c, s.x + k * 40 * s.t, s.y - 18 * Math.sin(s.t * 7), 3 * (1 - s.t * 2), "#5fb2e2");
    const [x, y] = [this.x < 0 ? w.w / 2 : this.x, w.floor];
    c.fillStyle = "#8d99a0";
    c.beginPath();
    c.moveTo(x - 32, y - 40);
    c.lineTo(x + 32, y - 40);
    c.lineTo(x + 25, y);
    c.lineTo(x - 25, y);
    c.closePath();
    c.fill();
    line(c, [[x - 29, y - 26], [x + 29, y - 26]], 2.5, "#aeb9bf");
    line(c, [[x - 27, y - 12], [x + 27, y - 12]], 2.5, "#74818a");
    dot(c, x, y - 40, 32, "#b9c4ca", 8);
    dot(c, x, y - 40, 28, "#5f6c74", 6.4);
    dot(c, x, y - 40 + (1 - clamp(this.got / 24)) * 3, 27, "#5fb2e2", 6 * clamp(0.2 + this.got / 20));
  }
}

export class Bugs extends Base implements Mini {
  id = "bugs" as const;
  private wait = 0.3;
  private last = -1;
  private list: { x: number; y: number; pest: Pest | null; life: number; t: number; hit: number; far: number }[] = [];
  private pressed: P[] = [];
  tap(x: number, y: number) {
    this.pressed.push([x, y]);
  }
  step(dt: number, w: World) {
    if (this.over) return;
    this.clock(dt);
    this.wait -= dt;
    if (this.wait <= 0 && w.leaves.length) {
      this.wait = lerp(0.95, 0.42, clamp(this.t / 26));
      let i = Math.floor(Math.random() * w.leaves.length);
      if (i === this.last) i = (i + 1) % w.leaves.length;
      this.last = i;
      const [x, y] = w.leaves[i]!;
      const pests = SPECIES[w.kind].pests;
      if (!this.list.some((b) => Math.hypot(b.x - x, b.y - y) < 34))
        this.list.push({ x: clamp(x + (Math.random() - 0.5) * 26, 24, w.w - 24), y: clamp(y, 70, w.floor - 20), pest: Math.random() < 0.24 ? null : pests[Math.floor(Math.random() * pests.length)]!, life: lerp(2.4, 1.35, clamp(this.t / 26)), t: 0, hit: 0, far: 0 });
    }
    for (const [x, y] of this.pressed) {
      const near = this.list.filter((b) => !b.hit).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (!near || Math.hypot(near.x - x, near.y - y) > 40) continue;
      near.hit = 0.001;
      if (near.pest) {
        this.got += 1;
        w.audio.pop();
      } else {
        this.got = Math.max(0, this.got - 2);
        w.audio.bad();
      }
    }
    this.pressed = [];
    for (const b of this.list) {
      b.t += dt;
      if (b.hit) b.hit += dt;
    }
    this.list = this.list.filter((b) => b.t < b.life && b.hit < 0.3);
  }
  paint(c: Ctx, _w: World, t: number) {
    for (const b of this.list) {
      const size = clamp(b.t * 6) * clamp((b.life - b.t) * 6) * (1 - b.hit * 3) * 2;
      if (size <= 0) continue;
      dot(c, b.x, b.y, 17 * (size / 2), "rgba(255,255,255,.6)");
      if (b.pest) paintPest(c, b.pest, b.x, b.y, size, t);
      else paintLadybird(c, b.x, b.y, size * 0.95, Math.sin(t * 3 + b.x) * 0.5);
      if (b.hit) for (let i = 0; i < 6; i++) dot(c, b.x + Math.cos(i) * b.hit * 130, b.y + Math.sin(i) * b.hit * 130, 3, b.pest ? "#57ad55" : "#d9534a");
    }
  }
}

const BLOOM: [string, string][] = [["#f2b632", "#7a4a20"], ["#e87ba8", "#f6d76a"], ["#ffffff", "#f2b632"], ["#b18ae0", "#f6d76a"]];
export class Bee extends Base implements Mini {
  id = "bee" as const;
  left = 35;
  private y = 0.5;
  private v = 0;
  private up = false;
  private wait = 0;
  private dizzy = 0;
  private things: { x: number; y: number; web: boolean; done: boolean; look: number }[] = [];
  private far = 0;
  hold(down: boolean) {
    this.up = down;
  }
  step(dt: number, w: World) {
    if (this.over) return;
    this.clock(dt);
    const speed = w.w * lerp(0.42, 0.68, clamp(this.t / 30)) * (this.dizzy > 0 ? 0.4 : 1);
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.v = clamp(this.v + (this.up ? -2.7 : 2.1) * dt, -0.75, 0.75);
    this.y += this.v * dt;
    if (this.y < 0.16 || this.y > 0.93) {
      this.y = clamp(this.y, 0.16, 0.93);
      this.v = 0;
    }
    this.far += speed * dt;
    this.wait -= speed * dt;
    if (this.wait <= 0) {
      this.wait = Math.max(112, w.w * 0.3);
      this.things.push({ x: w.w + 40, y: 0.2 + Math.random() * 0.68, web: this.things.length > 1 && Math.random() < 0.34, done: false, look: Math.floor(Math.random() * 4) });
    }
    const bx = w.w * 0.26;
    const by = this.y * w.h;
    for (const o of this.things) {
      o.x -= speed * dt;
      if (o.done || Math.hypot(o.x - bx, o.y * w.h - by) > (o.web ? 34 : 40)) continue;
      o.done = true;
      if (o.web) {
        this.dizzy = 1.1;
        this.got = Math.max(0, this.got - 1);
        w.audio.bad();
      } else {
        this.got += 1;
        w.audio.pop();
      }
    }
    this.things = this.things.filter((o) => o.x > -50);
  }
  paint(c: Ctx, w: World, t: number) {
    c.fillStyle = "#bfe4f2";
    c.fillRect(0, 0, w.w, w.h);
    for (let i = 0; i < 4; i++) {
      const x = ((((i * 190 - this.far * 0.2) % (w.w + 160)) + w.w + 160) % (w.w + 160)) - 80;
      for (const k of [-20, 0, 20]) dot(c, x + k, 40 + i * 34, 22, "rgba(255,255,255,.8)", 13);
    }
    for (let i = 0; i < 7; i++) {
      const x = ((((i * 120 - this.far * 0.45) % (w.w + 240)) + w.w + 240) % (w.w + 240)) - 120;
      dot(c, x, w.h + 14, 100, i % 2 ? "#8cc070" : "#7db263", 54 + (i % 3) * 10);
    }
    for (const o of this.things) {
      const y = o.y * w.h;
      if (o.web) {
        for (let i = 0; i < 8; i++) line(c, [[o.x, y], [o.x + Math.cos((i / 8) * TAU) * 30, y + Math.sin((i / 8) * TAU) * 30]], 1.6, "#ffffff");
        for (const r of [10, 19, 28]) line(c, Array.from({ length: 9 }, (_, i) => [o.x + Math.cos((i / 8) * TAU) * r, y + Math.sin((i / 8) * TAU) * r] as P), 1.6, "#ffffff");
        dot(c, o.x + 6, y + 4, 6, "#5a4a42", 5);
        dot(c, o.x + 4, y + 2, 1.4, "#fff");
        dot(c, o.x + 8, y + 2, 1.4, "#fff");
        continue;
      }
      const [p, q] = BLOOM[o.look]!;
      line(c, [[o.x, y], [o.x + 5, y + (w.h - y) * 0.5], [o.x, w.h]], 5, "#5c9a45");
      for (let i = 0; i < 8; i++) dot(c, o.x + Math.cos((i / 8) * TAU) * 17, y + Math.sin((i / 8) * TAU) * 17, 10, p, 6.4, (i / 8) * TAU);
      dot(c, o.x, y, 10.5, o.done ? "#fff3c4" : q);
    }
    paintBee(c, w.w * 0.26, this.y * w.h, 1.65 + (this.dizzy ? Math.sin(t * 24) * 0.12 : 0), t);
  }
}

/** One thing that can go wrong, how it looks and what puts it right. */
export interface Case {
  id: string;
  clue: string;
  cure: string;
  why: string;
  look: Partial<Look>;
  water: number;
  bugs: boolean;
  not: Kind[]; // plants it doesn't show on
}
export const CASES: Case[] = [
  { id: "dry", clue: "Its leaves droop and the pot feels light.", cure: "A good drink", why: "Dry soil and droopy leaves mean that it's thirsty.", look: { wilt: 0.75 }, water: 0.02, bugs: false, not: ["cactus"] },
  { id: "wet", clue: "Yellow leaves, and the soil is still soaking.", cure: "Less water", why: "Roots need air as well as water. Let the soil dry first.", look: { yellow: 0.9, wilt: 0.35 }, water: 1, bugs: false, not: ["flytrap"] },
  { id: "thin", clue: "Long, pale stems, on a dark shelf.", cure: "More light", why: "It stretches because it's looking for light.", look: { thin: 1, pale: 0.35 }, water: 0.5, bugs: false, not: ["cactus", "bonsai", "orchid", "flytrap"] },
  { id: "burn", clue: "Pale, papery patches after a hot week in the window.", cure: "Some shade", why: "Hot sun through glass can burn leaves.", look: { scorch: 1 }, water: 0.5, bugs: false, not: ["cactus", "sunflower", "tomato", "flytrap"] },
  { id: "hungry", clue: "Pale all over. Its last meal was a year ago.", cure: "Plant food", why: "Old soil runs out of food. Feed it while it's growing.", look: { pale: 1 }, water: 0.5, bugs: false, not: ["cactus", "flytrap", "orchid"] },
  { id: "pests", clue: "Sticky leaves with little things moving on them.", cure: "Wash off the pests", why: "Pests suck the sap. Wipe them off and look again in a few days.", look: {}, water: 0.5, bugs: true, not: [] },
  { id: "salt", clue: "Brown tips and a white crust. It's fed every day.", cure: "Stop feeding", why: "Too much plant food burns the roots.", look: { crisp: 1 }, water: 0.5, bugs: false, not: ["cactus", "flytrap"] },
];
export class Doctor extends Base implements Mini {
  id = "doctor" as const;
  left = 5;
  round = 0;
  kind: Kind = "basil";
  look: Look = plain("basil");
  now: Case = CASES[0]!;
  choices: Case[] = [];
  said: { ok: boolean; text: string } | null = null;
  private wait = 0;
  private seen: string[] = [];
  constructor() {
    super();
    this.next();
  }
  private next() {
    this.round += 1;
    this.said = null;
    const open = CASES.filter((x) => !this.seen.includes(x.id));
    this.now = open[Math.floor(Math.random() * open.length)]!;
    this.seen.push(this.now.id);
    const kinds = KINDS.filter((k) => !this.now.not.includes(k) && k !== this.kind);
    this.kind = kinds[Math.floor(Math.random() * kinds.length)]!;
    this.look = { ...plain(this.kind, Math.floor(Math.random() * 4), 0.78), seed: 5 + this.round * 31, stake: true, ...this.now.look };
    const wrong = CASES.filter((x) => x !== this.now).sort(() => Math.random() - 0.5).slice(0, 2);
    this.choices = [this.now, ...wrong].sort(() => Math.random() - 0.5);
  }
  choose(i: number, audio: Audio) {
    const pick = this.choices[i];
    if (this.said || !pick || this.over) return;
    const ok = pick === this.now;
    if (ok) {
      this.got += 1;
      audio.good();
    } else audio.bad();
    this.said = { ok, text: ok ? this.now.why : `It needed this: ${this.now.cure.toLowerCase()}. ${this.now.why}` };
    this.left -= 1;
    this.wait = ok ? 3.4 : 5;
  }
  /** Skips the wait after an answer. */
  tap() {
    if (this.said && this.wait > 0) this.wait = Math.min(this.wait, 0.01);
  }
  step(dt: number) {
    if (!this.said || this.over) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.left <= 0) this.over = true;
    else this.next();
  }
  paint() {}
}
export const begin = (id: MiniId): Mini => (id === "rain" ? new Rain() : id === "bugs" ? new Bugs() : id === "bee" ? new Bee() : new Doctor());
