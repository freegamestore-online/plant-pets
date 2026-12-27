/** Runs the windowsill: time, touch, tools, visitors and trouble. The buttons live in ui/. */
import { Audio } from "./audio";
import { begin, Doctor, type Mini, type MiniId } from "./games";
import { GUIDES, type Topic } from "./guides";
import { type Ctx, clamp, dice, dot, lerp, line, type P } from "./pen";
import { type Anchors, type Look, paintPlant, plain } from "./plants";
import { paintPot, potHeight, POTS, potScale } from "./pots";
import { paintBee, paintButterfly, paintCan, paintCat, paintDrop, paintFly, paintGauge, paintHand, paintLadybird, paintPest, paintSpot } from "./props";
import { day, paintDecor, paintDusk, paintRoom, type Room, WALLS } from "./room";
import { THINGS } from "./shop";
import * as S from "./sim";
import { type Feed, type Kind, type Soil, SPECIES, type Spot } from "./species";

export type Mode = "home" | "water" | "tidy" | "mini";
type HazardId = "cat" | "frost" | "scorch" | "flood" | "poke";
interface Target { job: S.Job; nth: number; x: number; y: number }
interface Bit { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; fill: string }
interface Guest { id: "bee" | "butterfly" | "ladybird"; t: number; from: 1 | -1; to: P; x: number; y: number; done: boolean }
export interface Snap {
  g: S.Game;
  p: S.Plant;
  mode: Mode;
  toast: string;
  plea: string;
  hazard: string;
  tip: { topic: Topic; text: string } | null;
  rain: boolean;
  soil: string;
  jobs: Record<S.Job, number>;
  mini: null | { id: MiniId; got: number; left: number; over: boolean; record: boolean; best: number; coins: number; doctor: null | { round: number; clue: string; choices: string[]; said: Doctor["said"] } };
}

/** The space each plant needs round its pot: half its width, up and down. */
const BOX: Record<Kind, [number, number, number]> = { sunflower: [184, 372, 44], tomato: [150, 276, 30], strawberry: [112, 130, 78], basil: [156, 212, 24], cactus: [114, 210, 24], orchid: [116, 190, 54], monstera: [146, 268, 60], flytrap: [104, 156, 66], spider: [132, 74, 182], bonsai: [112, 206, 24] };
const HAZARDS: Record<HazardId, { button: string; fixed: string; missed: string; hurt: (p: S.Plant) => void }> = {
  cat: { button: "Shoo the cat!", fixed: "Phew. Cats love to dig in soil and chew leaves.", missed: "The cat dug up some soil and chewed a leaf.", hurt: (p) => { p.health -= 9; p.dead = Math.min(5, p.dead + 1); } },
  frost: { button: "Move it off the icy glass!", fixed: "Good. Windowsills get very cold on winter nights.", missed: "It got too cold by the glass.", hurt: (p) => { p.chill = clamp(p.chill + 34, 0, 100); p.health -= 6; } },
  scorch: { button: "Pull the curtain!", fixed: "Good. A thin curtain stops hot sun from burning the leaves.", missed: "The midday sun burned some leaves.", hurt: (p) => { p.scorch = clamp(p.scorch + 34, 0, 100); } },
  flood: { button: "Stop, that's enough water!", fixed: "Good save. More houseplants drown than dry out.", missed: "Someone else watered it too. Let the soil dry now.", hurt: (p) => { p.water = clamp(p.water + 38, 0, 100); } },
  poke: { button: "Don't poke the traps!", fixed: "Right. Each trap only shuts a few times in its life.", missed: "Two traps shut on nothing. That wastes its energy.", hurt: (p) => { p.health -= 7; p.food = Math.max(0, p.food - 8); } },
};
const GLYPH: Record<S.Job, "cut" | "wipe" | "pick" | "brush" | "none"> = { dead: "cut", shoot: "cut", spent: "cut", dust: "wipe", bug: "none", pick: "pick", brush: "brush" };
const FACTS: Record<Guest["id"], string> = {
  bee: "A bee! It carries pollen from flower to flower.",
  butterfly: "A butterfly came to look. They drink nectar through a long, thin tongue.",
  ladybird: "A ladybird! One can eat dozens of greenfly in a day.",
};
const sheet = (w: number, h: number) => {
  const el = document.createElement("canvas");
  el.width = Math.max(1, Math.ceil(w));
  el.height = Math.max(1, Math.ceil(h));
  return el;
};
interface Kept { key: string; el: HTMLCanvasElement; at: Anchors | null }

export class Stage {
  readonly audio = new Audio();
  private g: S.Game;
  private mode: Mode = "home";
  private toast = "";
  private toastEnd = 0;
  private tip: Snap["tip"] = null;
  private tipEnd = 0;
  private later: Topic | null = null;
  private hazard: { id: HazardId; t: number } | null = null;
  private danger = 95;
  private guest: Guest | null = null;
  private visit = 26;
  private mini: Mini | null = null;
  private paid: { record: boolean; coins: number } | null = null;
  private pouring = false;
  private rain = false;
  private before = 0;
  private done = 0; // seconds until the can is put away
  private spray = 0;
  private t = 0;
  private bank = 0; // time not yet lived
  private due = 0;
  private saved = 0;
  private hop = 0;
  private fly = 0;
  private dark = 0;
  private zoom = 0;
  private bits: Bit[] = [];
  private hears = new Set<() => void>();
  private snap: Snap;
  private kept = new Map<string, Kept>();
  private ctx: CanvasRenderingContext2D | null = null;
  private w = 390;
  private h = 460;
  private dpr = 1;
  private down = false;
  private hidden = false;

  constructor() {
    const { g, away } = S.load();
    this.g = g;
    this.greet(away);
    this.snap = this.make();
  }
  private get p() {
    return S.now(this.g);
  }

  // ------------------------------------------------------------ for React
  subscribe = (f: () => void) => {
    this.hears.add(f);
    return () => void this.hears.delete(f);
  };
  read = () => this.snap;
  private make(): Snap {
    const { g, p, mini: m } = this;
    const v = p.water;
    return {
      g, p, mode: this.mode, toast: this.toast, plea: g.adopted ? S.plea(g, p) : "", hazard: this.hazard ? HAZARDS[this.hazard.id].button : "", tip: this.tip, rain: this.rain,
      soil: v < 8 ? "bone dry" : v < 25 ? "dry" : v < 45 ? "just damp" : v < 68 ? "damp" : v < 85 ? "wet" : "soaking",
      jobs: S.jobs(g, p),
      mini: m && { id: m.id, got: m.got, left: Math.ceil(m.left), over: m.over, record: !!this.paid?.record, coins: this.paid?.coins ?? 0, best: g.best[m.id] ?? 0, doctor: m instanceof Doctor ? { round: m.round, clue: m.now.clue, choices: m.choices.map((c) => c.cure), said: m.said } : null },
    };
  }
  private tell() {
    this.snap = this.make();
    for (const f of this.hears) f();
  }
  say(text: string, secs = 4.2) {
    this.toast = text;
    this.toastEnd = this.t + secs;
    this.tip = null;
    this.tell();
  }
  private answer(r: S.Said, topic?: Topic) {
    if (r.ok) this.audio.good();
    else this.audio.bad();
    this.say(r.text, clamp(r.text.length / 15, 3.4, 7));
    if (topic) this.later = topic;
    this.keep();
  }
  hideTip() {
    this.tip = null;
    this.later = null;
    this.tell();
  }
  private keep() {
    if (this.g.adopted) S.save(this.g);
    this.saved = this.t;
  }

  // ------------------------------------------------------------ starting
  /** Tries on a plant, a variety or a pot before it is chosen. */
  dress(kind: Kind, o: { v?: number; pot?: string } = {}) {
    if (this.g.adopted) return;
    if (kind !== this.g.kind) this.g = S.fresh(kind, this.g);
    const p = this.p;
    if (o.v !== undefined) p.v = o.v;
    if (o.pot) p.pot = o.pot;
    this.audio.wake();
    this.audio.tap();
    this.zoom = 0;
    this.tell();
  }
  adopt(name: string) {
    const { g, p } = this;
    const sp = SPECIES[g.kind];
    p.name = name.trim() || sp.names[0]!;
    g.adopted = true;
    if (!g.owned.includes(p.pot)) g.owned.push(p.pot);
    this.zoom = 0;
    this.audio.soil();
    this.audio.grow();
    this.puff(12);
    this.say(sp.start ? `${p.name} is home! It's ${sp.startAs}, so there's lots of growing to do.` : `You sowed ${sp.startAs}. Keep the soil damp and ${p.name} will come up in a day or two.`, 6);
    this.later = "water";
    this.keep();
  }
  /** Reads the save again, after a rest or a change in another window. */
  reload() {
    const { g, away } = S.load();
    this.g = g;
    this.mode = "home";
    this.mini = null;
    this.hazard = null;
    this.guest = null;
    this.zoom = 0;
    this.greet(away);
    this.tell();
  }
  private greet(away: number) {
    const { g, p } = this;
    if (!g.adopted || away < 0.25 || !p.alive) return;
    const n = Math.round(away);
    const plea = S.plea(g, p);
    this.toast = plea ? `While you were away: ${plea[0]!.toLowerCase()}${plea.slice(1)}.` : n > 1 ? `${n} days went by, and ${p.name} is doing well.` : `${p.name} is glad of the company.`;
    this.toastEnd = this.t + 6;
  }
  select(i: number) {
    if (!this.g.plants[i] || i === this.g.at) return;
    this.g.at = i;
    this.zoom = 0;
    this.audio.tap();
    this.say(`${this.p.name}, a ${this.variety()}.`, 2.4);
    this.keep();
  }
  private variety(p = this.p) {
    return SPECIES[this.g.kind].varieties[p.v]!.name;
  }

  // ------------------------------------------------------------ care
  startWater() {
    this.audio.wake();
    this.mode = "water";
    this.before = this.p.water;
    this.done = 0;
    this.tip = null;
    this.toast = "";
    this.tell();
  }
  setRain(on: boolean) {
    this.rain = on;
    this.audio.tap();
    this.tell();
  }
  pour(on: boolean) {
    if (this.mode !== "water" || on === this.pouring) return;
    this.audio.wake();
    this.pouring = on;
    if (on) {
      this.before = this.p.water;
      this.done = 0;
      this.toast = "";
    } else {
      const r = S.poured(this.g, this.p, this.before, this.rain);
      this.answer(r, "water");
      if (r.ok || this.p.water > SPECIES[this.g.kind].band[1]) this.done = 1.5;
    }
    this.tell();
  }
  startTidy() {
    this.audio.wake();
    this.mode = "tidy";
    this.tip = null;
    this.toast = "";
    this.tell();
  }
  /** What there is to do, with its place on the screen. */
  private targets(): Target[] {
    const { g, p } = this;
    const a = this.anchors();
    if (!a || !g.adopted) return [];
    const n = S.jobs(g, p);
    const mid: P[] = a.leaves.length ? a.leaves : [[0, a.top * 0.5]];
    const from = (list: P[], i: number): P => (list.length ? list[i % list.length]! : mid[(i * 3 + 1) % mid.length]!);
    const pestAt = (i: number): P => mid[(i * 5 + p.id * 2 + 1) % mid.length]!;
    const list: Target[] = [];
    const add = (job: S.Job, count: number, at: (i: number) => P) => {
      for (let i = 0; i < count; i++) {
        const [x, y] = this.toScreen(at(i));
        list.push({ job, nth: i, x: clamp(x, 26, this.w - 26), y: clamp(y, 30, this.h - 24) });
      }
    };
    const ripe = p.fruits.map((f, i) => (f >= 0.92 ? i : -1)).filter((i) => i >= 0);
    add("bug", n.bug, pestAt);
    // A dead leaf is painted several times over on bushy plants, so step through them.
    const each = Math.max(1, Math.floor(a.dead.length / Math.max(1, n.dead)));
    add("dead", n.dead, (i) => from(a.dead, i * each));
    add("pick", n.pick, (i) => (g.kind === "sunflower" ? from(a.flowers, 0) : from(a.fruits, ripe[i] ?? i)));
    add("brush", n.brush, () => from(a.flowers, 0));
    add("spent", n.spent, () => from(a.flowers, 0));
    add("shoot", n.shoot, (i) => from(a.shoots.length ? a.shoots : a.flowers, i));
    if (!list.length) add("dust", p.dust > 34 ? Math.min(3, Math.ceil(p.dust / 34)) : 0, (i) => mid[(i * 4 + 2) % mid.length]!);
    return list;
  }
  private work(t: Target | undefined) {
    if (!t) return;
    const r = S.doJob(this.g, this.p, t.job, t.nth);
    const { audio: a } = this;
    if (t.job === "bug") a.pop();
    else if (t.job === "dust") a.wipe();
    else if (t.job === "pick") a.good();
    else if (t.job === "brush") a.buzz();
    else a.snip();
    const col = { bug: "#a6cf52", dead: "#b08a4a", shoot: "#7bb45a", spent: "#d9a7a0", dust: "#d8d2c2", pick: "#ffd34d", brush: "#ffe27a" }[t.job];
    for (let i = 0; i < 8; i++) this.bits.push({ x: t.x, y: t.y, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90, t: 0, life: 0.9, r: 2 + Math.random() * 3, fill: col });
    this.say(r.text, 3.4);
    this.later = t.job === "bug" || t.job === "dead" ? "help" : "grow";
    this.keep();
  }
  /** Does the next bit of tidying, for anyone not using a finger. */
  tidyNext() {
    this.work(this.targets()[0]);
  }
  ladybirds() {
    const { g, p } = this;
    if (!g.ladybirds || !p.bugs) return;
    g.ladybirds -= 1;
    p.bugs = 0;
    const a = this.anchors();
    this.guest = { id: "ladybird", t: 0, from: 1, to: a?.leaves[0] ?? [0, -40], x: this.w, y: 60, done: true };
    this.answer({ ok: true, text: "The ladybirds got to work, and the pests are gone. Gardeners really do this." }, "help");
  }
  feed(f: Feed) {
    const { g, p } = this;
    if (f === "fly" && g.kind === "flytrap" && p.food <= 72) {
      this.fly = 1.1;
      this.audio.snap();
    } else {
      const [x, y] = this.toScreen([0, 0]);
      for (let i = 0; i < 16; i++) this.bits.push({ x: x + (Math.random() - 0.5) * 46, y: y - 70 - Math.random() * 40, vx: 0, vy: 60, t: 0, life: 0.55, r: 2.4, fill: { general: "#6fb0d8", tomato: "#e0694e", cactus: "#8fc27a", orchid: "#c78bd0", bonsai: "#caa25a", fly: "#3b4048", compost: "#6b4a30", fizzy: "#c98a3a", burger: "#b9733c" }[f] });
    }
    this.answer(S.feed(g, p, f), "food");
  }
  place(to: Spot) {
    this.answer(S.place(this.g, this.p, to), "light");
  }
  turn() {
    this.hop = 0.6;
    this.answer(S.turn(this.p), "light");
  }
  repot(soil: Soil, bigger: boolean) {
    this.hop = 1;
    this.audio.soil();
    this.puff(18);
    this.answer(S.repot(this.g, this.p, soil, bigger), "pot");
  }
  support() {
    this.answer(S.support(this.g, this.p), "pot");
  }
  private puff(n: number) {
    const [x, y] = this.toScreen([0, 0]);
    for (let i = 0; i < n; i++) this.bits.push({ x: x + (Math.random() - 0.5) * 70, y, vx: (Math.random() - 0.5) * 150, vy: -60 - Math.random() * 130, t: 0, life: 0.9, r: 2 + Math.random() * 3, fill: i % 3 ? "#5b3f2b" : "#8a6547" });
  }

  // ------------------------------------------------------------ new plants
  propagate(name: string) {
    const kid = S.make(this.g, this.p, name.trim() || "Sprout");
    if (!kid) return;
    this.g.at = this.g.plants.indexOf(kid);
    this.zoom = 0;
    this.audio.grow();
    this.say(`${kid.name} is a new plant that you made yourself!`, 5);
    this.keep();
  }
  buyPlant(v: number, name: string, cost: number) {
    if (this.g.coins < cost) return this.answer({ ok: false, text: "Not enough coins yet. Care and games earn them." });
    const kid = S.add(this.g, v, name.trim() || "Sprout");
    if (!kid) return;
    this.g.coins -= cost;
    this.g.at = this.g.plants.indexOf(kid);
    this.zoom = 0;
    this.answer({ ok: true, text: `${kid.name} has joined the windowsill. Tap a pot to swap between them.` });
  }
  again(v: number, name: string, seed: boolean) {
    const kid = S.again(this.g, this.p, v, name.trim() || SPECIES[this.g.kind].names[1]!, seed);
    this.zoom = 0;
    this.audio.soil();
    this.audio.grow();
    this.say(seed ? `${kid.name} grows from a seed that you saved. That's how gardens go on.` : `Welcome, ${kid.name}!`, 5);
    this.keep();
  }
  /** Clears an empty pot away when there are other plants to look after. */
  clear() {
    const { g } = this;
    if (g.plants.length < 2) return;
    g.plants.splice(g.at, 1);
    g.at = 0;
    this.zoom = 0;
    this.tell();
    this.keep();
  }
  rename(name: string) {
    const n = name.trim();
    if (n) this.p.name = n;
    this.keep();
    this.tell();
  }

  // ------------------------------------------------------------ shop
  buy(id: string) {
    const { g, p } = this;
    this.audio.wake();
    const pot = POTS.find((x) => x.id === id);
    const wall = WALLS[id];
    const thing = THINGS.find((x) => x.id === id);
    const cost = pot?.cost ?? wall?.cost ?? thing?.cost ?? 0;
    const name = pot ? `The ${pot.name.toLowerCase()} pot` : wall ? `${wall.name} wallpaper` : thing!.name;
    const own = id !== "ladybird" && (cost === 0 || g.owned.includes(id));
    if (!own) {
      if (g.coins < cost) return this.answer({ ok: false, text: "Not enough coins yet. Care and games earn them." });
      g.coins -= cost;
      if (id === "ladybird") g.ladybirds += 3;
      else g.owned.push(id);
    }
    if (pot) p.pot = id;
    else if (wall) g.wall = id;
    else if (id !== "ladybird") g.out = g.out.includes(id) ? g.out.filter((x) => x !== id) : [...g.out, id];
    this.audio.bell();
    this.say(thing ? (id === "ladybird" ? `You have ${g.ladybirds} boxes of ladybirds.` : own && !g.out.includes(id) ? `${name} put away.` : thing.about) : `${name}. Lovely.`, 3);
    this.keep();
  }

  // ------------------------------------------------------------ games
  start(id: MiniId) {
    this.audio.wake();
    this.mode = "mini";
    this.paid = null;
    this.mini = begin(id);
    this.toast = "";
    this.tip = null;
    this.guest = null;
    this.tell();
  }
  choose(i: number) {
    if (this.mini instanceof Doctor) this.mini.choose(i, this.audio);
    this.tell();
  }
  skip() {
    this.mini?.tap(0, 0);
  }
  private finish(m: Mini) {
    const { g } = this;
    const coins = Math.ceil(m.got / { rain: 3, bugs: 3, bee: 2, doctor: 0.5 }[m.id]);
    const record = m.got > (g.best[m.id] ?? 0);
    if (record) g.best[m.id] = m.got;
    g.coins += coins;
    this.paid = { record, coins };
    this.audio.bell();
    this.keep();
    this.tell();
  }
  home() {
    this.pouring = false;
    this.mode = "home";
    this.mini = null;
    this.tell();
  }

  // ------------------------------------------------------------ time
  /** Moves on to eight o'clock the next morning. */
  tomorrow() {
    const { g } = this;
    if (!g.adopted || this.dark > 0 || !this.p.alive) return;
    this.audio.wake();
    this.audio.bell();
    this.hazard = null;
    this.guest = null;
    this.dark = 1.5;
    const was = Math.round(this.p.grow);
    const wait = (4 / 3 - (g.clock % 1)) % 1;
    this.pass(wait < 0.25 ? wait + 1 : wait);
    if (this.p.alive && !this.toast) {
      const plea = S.plea(g, this.p);
      const up = Math.round(this.p.grow) - was;
      this.say(plea ? `Good morning. ${plea}.` : up > 0 ? `Good morning! ${this.p.name} grew a little overnight.` : `Good morning! ${this.p.name} looks well.`, 5);
    }
    this.keep();
  }
  private pass(days: number, away = false) {
    const { g } = this;
    const alive = g.plants.map((p) => p.alive);
    S.live(g, days, Math.random, away);
    let news = false;
    g.plants.forEach((p, i) => {
      for (const m of S.milestones(g, p)) {
        news = true;
        this.audio.grow();
        this.sparkle();
        this.say(`${m.title}${/[!?]$/.test(m.title) ? "" : "."} ${m.real}`, 6.5);
      }
      if (alive[i] && !p.alive) {
        news = true;
        if (p === this.p) {
          this.mode = "home";
          this.mini = null;
          this.pouring = false;
          this.hazard = null;
          this.toast = "";
          this.tip = null;
          if (p.ended) this.audio.bell();
          else this.audio.farewell();
        } else this.say(p.ended ? `${p.name} has finished its year and left you seeds.` : `${p.name} has died. ${p.cause}`, 7);
        this.keep();
      }
    });
    if (news) this.tell();
  }
  fixHazard() {
    if (!this.hazard) return;
    const h = HAZARDS[this.hazard.id];
    if (this.hazard.id === "frost" || this.hazard.id === "scorch") this.p.spot = "bright";
    this.hazard = null;
    this.g.coins += 2;
    this.answer({ ok: true, text: h.fixed });
  }
  /** Starts a danger by name, or a likely one. */
  threaten(id?: HazardId) {
    const { g, p } = this;
    const sp = SPECIES[g.kind];
    const s = S.season(g);
    const list: HazardId[] = ["cat", "flood"];
    if (g.kind === "flytrap") list.push("poke", "poke");
    if (s === 3 && p.spot === "sun" && sp.cold) list.push("frost", "frost");
    if (s === 1 && p.spot === "sun" && sp.burns) list.push("scorch", "scorch");
    this.hazard = { id: id ?? list[Math.floor(Math.random() * list.length)]!, t: 0 };
    this.tip = null;
    this.audio.alarm();
    this.tell();
  }
  invite(id?: Guest["id"]) {
    const a = this.anchors();
    const { g, p } = this;
    const flowers = a?.flowers.length && p.bloom > 0.6 && p.spent < 0.5;
    const s = S.season(g);
    const who = id ?? (flowers ? "bee" : p.bugs > 0 ? "ladybird" : s < 2 ? (Math.random() < 0.6 ? "butterfly" : "ladybird") : "ladybird");
    const to: P = who === "bee" && flowers ? a!.flowers[0]! : a?.leaves.length ? a.leaves[Math.floor(Math.random() * a.leaves.length)]! : [0, -20];
    this.guest = { id: who, t: 0, from: Math.random() < 0.5 ? 1 : -1, to, x: -99, y: -99, done: false };
  }
  space(on: boolean) {
    if (this.mode === "water") this.pour(on);
    this.mini?.hold(on);
  }
  nudge(d: -1 | 1) {
    this.lastX = clamp(this.lastX + d * 46, 30, this.w - 30);
    this.mini?.move(this.lastX, 0);
  }
  private lastX = 180;

  // ------------------------------------------------------------ the loop
  attach(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d");
    const size = () => {
      const r = canvas.getBoundingClientRect();
      this.w = r.width || 390;
      this.h = r.height || 460;
      this.dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(this.w * this.dpr);
      canvas.height = Math.round(this.h * this.dpr);
      this.zoom = 0;
      this.kept.clear();
      this.paint();
    };
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    size();
    const at = (e: PointerEvent): P => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const press = (e: PointerEvent) => {
      e.preventDefault();
      canvas.setPointerCapture?.(e.pointerId);
      this.press(...at(e));
    };
    const move = (e: PointerEvent) => this.move(...at(e));
    const up = () => this.release();
    canvas.addEventListener("pointerdown", press);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    const see = () => {
      if (document.hidden) {
        this.hidden = true;
        this.release();
        if (this.pouring) this.pour(false);
        this.keep();
      } else if (this.hidden) {
        this.hidden = false;
        if (this.g.adopted && this.mode !== "mini") this.reload();
      }
    };
    document.addEventListener("visibilitychange", see);
    const leave = () => this.keep();
    window.addEventListener("pagehide", leave);
    let id = 0;
    let last = 0;
    const frame = (now: number) => {
      id = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.06, (now - last) / 1000) : 0;
      last = now;
      if (document.hidden) return;
      this.step(dt);
      this.paint();
    };
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      document.removeEventListener("visibilitychange", see);
      window.removeEventListener("pagehide", leave);
      this.keep();
    };
  }
  press(x: number, y: number) {
    this.audio.wake();
    this.down = true;
    this.lastX = x;
    if (this.mode === "water") return this.pour(true);
    if (this.mode === "tidy") return this.reach(x, y);
    if (this.mini) {
      if (!(this.mini instanceof Doctor)) this.mini.tap(x, y);
      return this.mini.hold(true);
    }
    const v = this.guest;
    if (v && !v.done && Math.hypot(v.x - x, v.y - y) < 40) {
      v.done = true;
      this.g.coins += 1;
      this.audio.pop();
      return this.say(FACTS[v.id], 5);
    }
    if (!this.g.adopted) return;
    for (const { i, x: px } of this.sides()) if (Math.abs(px - x) < 46 && y > this.h * 0.45) return this.select(i);
    // A light touch makes the leaves nod.
    this.hop = Math.max(this.hop, 0.35);
    this.audio.wipe();
  }
  move(x: number, y: number) {
    if (this.down) this.lastX = x;
    if (this.down || this.mini?.id === "rain") this.mini?.move(x, y);
    if (this.down && this.mode === "tidy") this.reach(x, y, true);
  }
  release() {
    this.down = false;
    if (this.mode === "water") this.pour(false);
    this.mini?.hold(false);
  }
  private reach(x: number, y: number, wipe = false) {
    const near = this.targets().filter((t) => !wipe || t.job === "dust").map((t) => [Math.hypot(t.x - x, t.y - y), t] as const).sort((a, b) => a[0] - b[0])[0];
    if (near && near[0] < (wipe ? 24 : 44)) this.work(near[1]);
  }
  private sparkle() {
    for (let i = 0; i < 16; i++) this.bits.push({ x: this.w / 2 + (Math.random() - 0.5) * 150, y: this.foot - 60 - Math.random() * this.h * 0.45, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 40, t: -Math.random() * 0.5, life: 1.3, r: 2 + Math.random() * 3, fill: i % 2 ? "#ffd34d" : "#fff6cf" });
  }

  step(dt: number) {
    this.t += dt;
    const { g } = this;
    if (g.adopted && this.mode !== "mini") {
      this.bank += dt;
      if (this.bank >= 0.5) {
        this.pass((this.bank * 1000) / S.PLAY_DAY);
        this.bank = 0;
      }
    }
    if (this.toast && this.t > this.toastEnd) {
      this.toast = "";
      if (this.later && this.mode === "home" && this.p.alive) {
        const list = GUIDES[g.kind][this.later];
        this.tip = { topic: this.later, text: list[g.tip++ % list.length]! };
        this.tipEnd = this.t + 11;
      }
      if (this.mode === "home") this.later = null;
      this.tell();
    }
    if (this.tip && this.t > this.tipEnd) {
      this.tip = null;
      this.tell();
    }
    if (this.mode === "water") this.watering(dt);
    if (this.mode === "tidy" && !this.toast && !this.targets().length && g.adopted) {
      this.audio.bell();
      this.home();
      this.say("All tidy. A quick look like this each week keeps a plant well.", 4);
    }
    if (this.mini && !this.mini.over) {
      const doc = this.mini instanceof Doctor ? this.mini : null;
      const was = doc ? `${doc.round}${!!doc.said}` : `${this.mini.got} ${Math.ceil(this.mini.left)}`;
      this.mini.step(dt, { w: this.w, h: this.h, floor: this.foot, leaves: (this.anchors()?.leaves ?? []).map((q) => this.toScreen(q)), kind: g.kind, audio: this.audio });
      if (this.mini.over) this.finish(this.mini);
      else if (was !== (doc ? `${doc.round}${!!doc.said}` : `${this.mini.got} ${Math.ceil(this.mini.left)}`)) this.tell();
    }
    if (g.adopted && this.p.alive && this.mode === "home") this.events(dt);
    if (this.guest) this.fluttering(dt);
    this.hop = Math.max(0, this.hop - dt);
    this.fly = Math.max(0, this.fly - dt);
    this.dark = Math.max(0, this.dark - dt);
    for (const b of this.bits) {
      b.t += dt;
      if (b.t < 0) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 260 * dt * (b.life > 1 ? 0 : 1);
    }
    this.bits = this.bits.filter((b) => b.t < b.life);
    if (this.t > this.due) {
      this.due = this.t + (this.mode === "water" ? 0.12 : 0.6);
      this.tell();
    }
    if (this.t - this.saved > 8) this.keep();
  }
  private watering(dt: number) {
    if (this.pouring) {
      S.pour(this.g, this.p, 21 * dt, this.rain);
      this.spray -= dt;
      if (this.spray <= 0) {
        this.spray = 0.13;
        this.audio.pour();
      }
      if (this.p.water >= 100) this.pour(false);
    } else if (this.done > 0) {
      this.done -= dt;
      if (this.done <= 0) this.home();
    }
  }
  private events(dt: number) {
    if (this.hazard) {
      this.hazard.t += dt;
      if (this.hazard.t > 15) {
        const h = HAZARDS[this.hazard.id];
        h.hurt(this.p);
        this.p.health = Math.max(5, this.p.health);
        this.hazard = null;
        this.answer({ ok: false, text: h.missed });
      }
      return;
    }
    if (this.p.grow < 6) return; // seeds are left in peace
    this.danger -= dt;
    if (this.danger <= 0 && !this.toast) {
      this.danger = 110 + Math.random() * 90;
      this.threaten();
    }
    this.visit -= dt;
    if (this.visit <= 0 && !this.guest) {
      this.visit = 35 + Math.random() * 40;
      if (day(S.hour(this.g)) > 0.6 && this.p.spot !== "shade") this.invite();
    }
  }
  private fluttering(dt: number) {
    const v = this.guest!;
    v.t += dt;
    const [tx, ty] = this.toScreen(v.to);
    const come = clamp(v.t / 3);
    const go = clamp((v.t - 9) / 3);
    const sx = v.from > 0 ? this.w + 40 : -40;
    const smooth = (k: number) => k * k * (3 - 2 * k);
    v.x = lerp(lerp(sx, tx, smooth(come)), v.from > 0 ? -50 : this.w + 50, smooth(go)) + Math.sin(v.t * 2.6) * 16 * (1 - come * 0.6 + go);
    v.y = lerp(lerp(this.h * 0.2, ty - 6, smooth(come)), this.h * 0.12, smooth(go)) + Math.cos(v.t * 3.4) * 13 * (1 - come * 0.7 + go);
    if (come === 1 && v.id === "bee" && !this.p.met && this.p.bloom > 0.6) {
      this.p.met = true;
      this.audio.buzz();
      if (!this.toast) this.say(SPECIES[this.g.kind].fruit && this.g.kind !== "sunflower" ? "A bee has visited the flowers, so fruit can form." : FACTS.bee, 4.5);
    }
    if (come === 1 && v.id === "ladybird" && this.p.bugs > 0) this.p.bugs = Math.max(0, this.p.bugs - dt * 6);
    if (go === 1) this.guest = null;
  }

  // ------------------------------------------------------------ painting
  private get deep() {
    return clamp(this.h * 0.2, 46, 108);
  }
  private get sill() {
    return this.h - this.deep;
  }
  /** Where the bottom of the main pot stands. */
  private get foot() {
    return this.h - this.deep * 0.36;
  }
  private lookNow(): Look {
    const { g, p } = this;
    if (g.adopted) return S.lookOf(g, p);
    return { ...plain(g.kind, p.v, 0.86), bloom: 1, fruits: [1, 1, 0.7, 0.4, 0.2], stake: true, shoots: g.kind === "spider" || g.kind === "strawberry" ? 2 : 0 };
  }
  private toScreen([x, y]: P): P {
    const z = this.zoom || 1;
    return [this.w / 2 + x * z, this.foot - potHeight(this.g.kind, this.p.size) * z + y * z];
  }
  private anchors() {
    return this.kept.get("main")?.at ?? null;
  }
  /** The other plants on the sill. */
  private sides() {
    const { g } = this;
    if (!g.adopted) return [];
    const rest = g.plants.map((p, i) => ({ p, i })).filter(({ i }) => i !== g.at);
    const gap = clamp(this.w * 0.36, 100, 230);
    return rest.map((o, k) => ({ ...o, x: this.w / 2 + (k ? gap : -gap), z: (this.zoom || 1) * 0.58 }));
  }
  /** Keeps a painted plant until it changes, because painting one takes a while. */
  private image(id: string, kind: Kind, look: Look, res: number): Kept {
    const key = `${JSON.stringify(look)} ${res.toFixed(2)}`;
    const old = this.kept.get(id);
    if (old?.key === key) return old;
    const [side, up, low] = BOX[kind];
    const el = old?.el ?? sheet(1, 1);
    el.width = Math.ceil(side * 2 * res);
    el.height = Math.ceil((up + low) * res);
    const c = el.getContext("2d")!;
    c.setTransform(res, 0, 0, res, side * res, up * res);
    const at = paintPlant(c, look);
    const kept = { key, el, at };
    this.kept.set(id, kept);
    return kept;
  }
  private pot(id: string, o: Parameters<typeof paintPot>[1], res: number): HTMLCanvasElement {
    const key = `${JSON.stringify(o)} ${res.toFixed(2)}`;
    const old = this.kept.get(id);
    if (old?.key === key) return old.el;
    const el = old?.el ?? sheet(1, 1);
    el.width = Math.ceil(260 * res);
    el.height = Math.ceil(170 * res);
    const c = el.getContext("2d")!;
    c.setTransform(res, 0, 0, res, 130 * res, 40 * res);
    paintPot(c, o);
    this.kept.set(id, { key, el, at: null });
    return el;
  }
  private drawPlant(c: Ctx, id: string, kind: Kind, look: Look, p: Pick<S.Plant, "pot" | "size" | "soil" | "water" | "roots" | "salt">, x: number, foot: number, z: number, sway: number, lift = 0) {
    const res = Math.min(4, Math.max(0.5, Math.round(z * this.dpr * 4) / 4));
    const y = foot - potHeight(kind, p.size) * z - lift;
    const pot = this.pot(`${id} pot`, { kind, style: p.pot, size: p.size, soil: p.soil, water: Math.round(p.water / 5) / 20, roots: Math.round(p.roots / 10) / 10, crust: Math.round(clamp((p.salt - 20) / 60) * 5) / 5, saucer: kind === "flytrap" }, res);
    c.drawImage(pot, x - 130 * z, y - 40 * z, 260 * z, 170 * z);
    const { el } = this.image(id, kind, look, res);
    const [side, up, low] = BOX[kind];
    c.save();
    c.translate(x, y);
    c.transform(1, 0, -sway, 1, 0, 0);
    c.drawImage(el, -side * z, -up * z, side * 2 * z, (up + low) * z);
    c.restore();
  }

  paint() {
    const c = this.ctx;
    if (!c) return;
    const { g, p, w, h, t } = this;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.mini?.id === "bee") return this.mini.paint(c, { w, h, floor: this.foot, leaves: [], kind: g.kind, audio: this.audio }, t);
    const doc = this.mini instanceof Doctor ? this.mini : null;
    const kind = doc ? doc.kind : g.kind;
    const look = doc ? doc.look : this.lookNow();

    // The room is kept too, and painted again every quarter of an hour of its day.
    const hour = g.adopted && !doc ? Math.round(S.hour(g) * 4) / 4 : 10;
    const room: Room = { w, h, sill: this.sill, spot: doc ? (doc.now.id === "thin" ? "shade" : doc.now.id === "burn" ? "sun" : "bright") : g.adopted ? p.spot : "bright", season: g.adopted ? S.season(g) : 0, hour, wall: g.wall, out: g.out };
    const key = [w, h, room.spot, room.season, hour, g.wall, g.out.join()].join(" ");
    let back = this.kept.get("room");
    if (back?.key !== key) {
      const el = back?.el ?? sheet(1, 1);
      const res = Math.min(2, this.dpr);
      el.width = Math.ceil(w * res);
      el.height = Math.ceil(h * res);
      const rc = el.getContext("2d")!;
      rc.setTransform(res, 0, 0, res, 0, 0);
      paintRoom(rc, room);
      this.kept.set("room", (back = { key, el, at: null }));
    }
    c.drawImage(back.el, 0, 0, w, h);
    paintDecor(c, room, t);

    // How big the plant is drawn, so that a seedling and a giant both fill the view.
    const top = h < 330 ? 40 : 66;
    const most = clamp(Math.min(w / 235, h / 300), 0.8, 2.5);
    const tall = Math.max(46, -(this.kept.get("main")?.at?.top ?? -BOX[kind][1] * 0.8));
    const want = clamp((this.foot - top) / (tall + potHeight(kind, doc ? 1 : p.size) + 8), 0.42, most);
    this.zoom = this.zoom ? lerp(this.zoom, want, 0.05) : want;

    const breeze = (k: number) => Math.sin(t * 1.1 + k) * 0.007 + Math.sin(t * 2.7 + k * 2) * 0.003;
    if (!doc) for (const s of this.sides()) this.drawPlant(c, `side${s.p.id}`, kind, S.lookOf(g, s.p), s.p, s.x, this.foot - this.deep * 0.2, s.z, breeze(s.i + 2));
    if (this.hazard?.id === "cat") paintCat(c, w / 2 + 92 * clamp(this.zoom, 0.8, 1.5), this.sill + 4, clamp(this.zoom, 0.8, 1.4), t, clamp(this.hazard.t * 2.4));

    const nod = this.hop > 0 ? Math.sin(this.hop * 24) * 0.07 * Math.min(1, this.hop * 2) : 0;
    const lift = this.hop > 0.4 ? Math.sin(((this.hop - 0.4) / 0.6) * Math.PI) * 22 : 0;
    this.drawPlant(c, "main", kind, look, doc ? { pot: ["clay", "dots", "stripe", "white", "drip"][doc.round % 5]!, size: 1, soil: SPECIES[kind].soil, water: doc.now.water * 100, roots: 50, salt: doc.now.id === "salt" ? 90 : 0 } : p, w / 2, this.foot, this.zoom, breeze(0) + nod, lift);
    if (g.adopted && !doc && g.out.includes("globe") && p.alive) {
      const [x, y] = this.toScreen([-30 * potScale(p.size), -12]);
      line(c, [[x, y + 16 * this.zoom], [x, y]], 4 * this.zoom, "#b7dbe8");
      dot(c, x, y - 9 * this.zoom, 11 * this.zoom, "rgba(120,190,220,.85)");
      dot(c, x - 4 * this.zoom, y - 13 * this.zoom, 3 * this.zoom, "rgba(255,255,255,.8)");
    }

    // Pests can be seen before anything is said about them.
    const pests = doc ? (doc.now.bugs ? 7 : 0) : g.adopted && p.alive && this.mode !== "mini" ? S.jobs(g, p).bug : 0;
    const spots = this.anchors()?.leaves ?? [];
    if (pests && spots.length)
      for (let i = 0; i < pests; i++) {
        const [x, y] = this.toScreen(spots[(i * 5 + (doc ? doc.round : p.id * 2) + 1) % spots.length]!);
        paintPest(c, doc ? SPECIES[kind].pests[0]! : p.pest, clamp(x, 26, w - 26) + Math.sin(t * 0.9 + i * 2) * 2, clamp(y, 30, h - 24), clamp(this.zoom, 0.8, 1.4), t + i);
      }
    if (this.fly > 0) {
      const [x, y] = this.toScreen(spots[1] ?? [0, -40]);
      const k = 1 - this.fly / 1.1;
      paintFly(c, lerp(w * 0.9, x, Math.min(1, k * 1.5)), lerp(h * 0.15, y, Math.min(1, k * 1.5)), 1.5 * (k > 0.7 ? 1 - (k - 0.7) * 3 : 1), t);
    }
    if (this.hazard?.id === "flood") {
      const [x, y] = this.toScreen([0, 0]);
      paintCan(c, x + 74, y - 64, 0.34, 1.05);
      this.stream(c, x + 28, y - 60, y, t);
    }
    if (this.hazard?.id === "poke") {
      const [x, y] = this.toScreen(spots[0] ?? [20, -40]);
      paintHand(c, x + 14 + Math.sin(t * 5) * 7, y - 4, 1.1);
    }
    if (this.hazard?.id === "frost") {
      const r = dice(4);
      for (let i = 0; i < 26; i++) {
        const [x, y] = [r() * w, r() * this.sill * 0.92];
        for (const a of [0, 1.05, 2.1]) line(c, [[x - Math.cos(a) * 6, y - Math.sin(a) * 6], [x + Math.cos(a) * 6, y + Math.sin(a) * 6]], 1.5, "rgba(255,255,255,.85)");
      }
    }
    if (this.hazard?.id === "scorch") {
      c.fillStyle = `rgba(255,190,60,${0.26 + Math.sin(t * 5) * 0.08})`;
      c.beginPath();
      c.moveTo(w * 0.1, 0);
      c.lineTo(w * 0.55, 0);
      c.lineTo(w * 0.95, h);
      c.lineTo(w * 0.25, h);
      c.closePath();
      c.fill();
    }
    if (this.guest) this.drawGuest(c, t);
    if (this.mode === "water") this.drawWater(c, t);
    if (!doc) paintDusk(c, room);
    if (this.mode === "water") paintGauge(c, Math.max(14, w / 2 - Math.max(120, 96 * this.zoom)), Math.max(74, this.foot - 178), 158, p.water, SPECIES[kind].band);
    if (this.mode === "tidy") for (const k of this.targets()) paintSpot(c, k.x, k.y, t + k.nth, k.job === "bug" ? "#c2352b" : k.job === "pick" ? "#c77a10" : "#2f7a3d", GLYPH[k.job]);
    if (this.mini && !doc) this.mini.paint(c, { w, h, floor: this.foot, leaves: [], kind, audio: this.audio }, t);
    for (const b of this.bits) if (b.t >= 0) dot(c, b.x, b.y, b.r * (1 - b.t / b.life), b.fill);
    if (this.dark > 0) {
      c.fillStyle = `rgba(14,18,40,${clamp(this.dark > 1.1 ? (1.5 - this.dark) * 2.5 : this.dark / 1.1)})`;
      c.fillRect(0, 0, w, h);
    }
  }
  private stream(c: Ctx, x: number, y0: number, y1: number, t: number) {
    for (let i = 0; i < 12; i++) {
      const k = (t * 1.9 + i / 12) % 1;
      paintDrop(c, x - k * 12 + Math.sin(i * 5) * 5, lerp(y0, y1, k * k), 3.2);
    }
  }
  private drawWater(c: Ctx, t: number) {
    const [x, y] = this.toScreen([0, 0]);
    const k = this.pouring ? 1 : 0;
    // Held low and to the side, so the water reaches the soil and not the leaves.
    paintCan(c, Math.min(this.w - 40, x + 82), y - 58 - (1 - k) * 8, k ? 0.36 + Math.sin(t * 6) * 0.02 : 0, 1.15, this.rain);
    if (k) this.stream(c, Math.min(this.w - 40, x + 82) - 52, y - 54, y, t);
  }
  private drawGuest(c: Ctx, t: number) {
    const v = this.guest!;
    if (v.id === "bee") paintBee(c, v.x, v.y, 1.15, t, v.from > 0);
    else if (v.id === "butterfly") paintButterfly(c, v.x, v.y, 1.25, t);
    else paintLadybird(c, v.x, v.y, 1.2, v.from * -0.8 + Math.sin(t) * 0.4);
  }
}
