/** Paints the plants. (0, 0) is the middle of the soil and up is negative. A pot is about 100 wide. */
import { type Ctx, clamp, curve, dice, dot, ease, fade, type Leaf, leaf, lerp, line, lit, mix, type P, petals, stem, TAU } from "./pen";
import type { Kind } from "./species";

/** Everything about a plant that can be seen. All parts run from 0 to 1. */
export interface Look {
  kind: Kind;
  v: number;
  seed: number;
  g: number; // grown
  wilt: number;
  yellow: number;
  pale: number; // hungry
  crisp: number; // brown tips
  scorch: number;
  thin: number; // stretched for want of light
  lean: number; // -1 to 1
  dead: number; // dead leaves, a count
  shoots: number; // side shoots, runners or babies, a count
  bloom: number;
  spent: number; // flowers going over
  fruits: number[]; // ripeness of each, 0 to 1
  dust: number;
  stake: boolean;
  shut: number; // traps closed on lunch
  wild: number; // how far from trimmed
}
export interface Anchors {
  leaves: P[];
  dead: P[];
  shoots: P[];
  flowers: P[];
  fruits: P[];
  top: number;
}
export const plain = (kind: Kind, v = 0, g = 0.7): Look => ({ kind, v, seed: 7, g, wilt: 0, yellow: 0, pale: 0, crisp: 0, scorch: 0, thin: 0, lean: 0, dead: 0, shoots: 0, bloom: 0, spent: 0, fruits: [], dust: 0, stake: false, shut: 0, wild: 0 });

/** Turns a leaf's direction towards the ground as the plant wilts. */
const sag = (a: number, w: number) => (Math.cos(a) >= 0 ? Math.min(1.35, a + w) : Math.max(-Math.PI - 1.35, a - w));

class Brush {
  out: Anchors = { leaves: [], dead: [], shoots: [], flowers: [], fruits: [], top: 0 };
  r: () => number;
  private n = 0;
  constructor(readonly c: Ctx, readonly k: Look) {
    this.r = dice(k.seed * 977 + 13);
  }
  /** The colour a green part has today. */
  green(col: string, i = 0) {
    const { yellow, pale, wilt, dust } = this.k;
    let q = mix(col, "#dcc75a", clamp(yellow * 1.25 - (i % 3) * 0.12) * 0.75);
    q = mix(q, "#c4d38a", pale * 0.55);
    q = mix(q, "#8b8f5a", wilt * 0.3);
    return mix(q, "#b9b4a4", dust * 0.42);
  }
  /** A leaf in today's state. The first `dead` of them are the dead ones. */
  leaf(o: Leaf, soft = 1) {
    const { k } = this;
    const i = this.n++;
    const dead = i < k.dead * (k.kind === "tomato" ? 4 : k.kind === "basil" ? 3 : k.kind === "bonsai" || k.kind === "spider" ? 2 : 1);
    const w = k.wilt * soft;
    const l: Leaf = { ...o, a: sag(o.a, w * 1.05), bend: (o.bend ?? 0) + w * 0.4, tilt: (o.tilt ?? 1) * (1 - w * 0.35), gloss: (o.gloss ?? 0) * (1 - k.dust) * (1 - k.wilt), tip: Math.max(o.tip ?? 0, k.crisp * (0.6 + ((i * 7) % 5) * 0.12)) };
    if (dead) Object.assign(l, { a: sag(o.a, 0.95), len: o.len * 0.82, tilt: 0.55, bend: 0.4, light: "#b08a4a", dark: "#8c6733", vein: "#6f4f26", tip: 0, gloss: 0, paint: undefined });
    else {
      l.light = this.green(o.light, i);
      l.dark = this.green(o.dark, i);
      if (k.scorch > 0.1) {
        const old = o.paint;
        const rr = dice(i * 31 + k.seed);
        const spots = Array.from({ length: 3 }, () => [0.25 + rr() * 0.6, (rr() - 0.5) * 1.3, rr()] as const);
        l.paint = (c, at) => {
          old?.(c, at);
          for (const [t, s, q] of spots) dot(c, ...at(t, s), o.w * 0.24 * k.scorch * (0.6 + q), "#d9c08a", o.w * 0.17 * k.scorch * (0.6 + q), o.a);
          for (const [t, s, q] of spots) dot(c, ...at(t, s), o.w * 0.13 * k.scorch * (0.6 + q), "#9b6b39", o.w * 0.09 * k.scorch, o.a);
        };
      }
    }
    const at = leaf(this.c, l);
    (dead ? this.out.dead : this.out.leaves).push(at.mid);
    this.high(at.tip[1]);
    return at;
  }
  high(y: number) {
    this.out.top = Math.min(this.out.top, y);
  }
  /** A main stem, leaning and stretched as the plant is. */
  trunk(h: number, wander = 10, foot = 0): P[] {
    const { k } = this;
    const s = this.r() > 0.5 ? 1 : -1;
    const x = k.lean * h * 0.42 + Math.sin(k.wilt * 1.5) * h * 0.12 * (k.lean >= 0 ? 1 : -1);
    return curve([foot, 2], [foot + wander * s, -h * 0.35], [x * 0.35 - wander * s, -h * 0.7], [foot + x, -h * (1 - k.wilt * 0.08)], 26);
  }
}
const along = (pts: P[], t: number): P => {
  const f = clamp(t) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  return [lerp(pts[i]![0], pts[i + 1]![0], f - i), lerp(pts[i]![1], pts[i + 1]![1], f - i)];
};
const cane = (c: Ctx, x: number, h: number) => {
  line(c, [[x, 6], [x + 3, -h]], 4.4, "#8d6a3a");
  line(c, [[x - 1, 6], [x + 2, -h]], 1.8, "#c9a566");
  for (let y = -h * 0.2; y > -h; y -= h * 0.24) line(c, [[x + 0.6, y], [x + 4, y - 0.4]], 1.4, "#6f5128");
};
const tie = (c: Ctx, x: number, y: number) => {
  c.strokeStyle = "#e7dcc0";
  c.lineWidth = 1.7;
  c.beginPath();
  c.ellipse(x, y, 5.5, 2.6, -0.2, 0, TAU);
  c.stroke();
};

/** The first days are much alike: a bump, a bent neck, two seed leaves. */
function sprout(b: Brush, g: number, light: string, dark: string, seeds = 1, stemC = "#a9c56d") {
  const { c, r } = b;
  if (g < 0.02) {
    for (let i = 0; i < seeds; i++) dot(c, (i - (seeds - 1) / 2) * 13, 1, 6, "rgba(60,38,22,.55)", 2.6);
    return b.high(-8);
  }
  for (let i = 0; i < seeds; i++) {
    const x = (i - (seeds - 1) / 2) * 13 + (r() - 0.5) * 5;
    const up = ease(g, 0.015, 0.085) * (0.8 + r() * 0.4) * (seeds > 1 ? 0.62 : 1);
    const h = 6 + up * 30 * (1 + b.k.thin * 0.6);
    const tip: P = [x + b.k.lean * 16 * up, -h];
    stem(c, curve([x, 2], [x, -h * 0.5], [x + (up < 0.5 ? 6 : 0), -h * 0.8], tip, 10), 3.2, 2.4, b.green(stemC));
    const open = ease(up, 0.35, 1);
    for (const s of [-1, 1]) b.leaf({ x: tip[0], y: tip[1], a: -Math.PI / 2 + s * (0.25 + open * 1.05), len: 8 + up * 11, w: 5 + up * 6, shape: "round", light: lit(light, 0.12), dark: lit(dark, 0.1), vein: fade("#ffffff", 0.25), shadow: 0 });
    b.high(tip[1] - 14);
  }
}

// ---------------------------------------------------------------- sunflower
const SUN = [
  { petal: ["#fbc723", "#f0a412"], disc: ["#7a4a1c", "#3a2210"], h: 1.12, head: 1 },
  { petal: ["#fbcb35", "#eda31c"], disc: ["#d79a22", "#a86a14"], h: 0.55, head: 0.92 },
  { petal: ["#a23a1c", "#701f14"], disc: ["#4a2616", "#21100a"], h: 0.92, head: 0.86 },
  { petal: ["#fbf3cf", "#ecd98e"], disc: ["#5a3820", "#2c190f"], h: 0.84, head: 0.8 },
];
function sunHead(b: Brush, x: number, y: number, R: number, open: number, spent: number, v: number) {
  const { c, r } = b;
  const s = SUN[v]!;
  const wither = (q: string) => mix(q, "#a4783a", spent * 0.85);
  const [p1, p2] = s.petal.map(wither) as [string, string];
  const jag = dice(b.k.seed + 5);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    leaf(c, { x: x + Math.cos(a) * R * 0.3, y: y + Math.sin(a) * R * 0.28, a, len: R * (0.42 + 0.12 * open), w: R * 0.24, shape: "ovate", light: b.green("#6d9c3c"), dark: b.green("#4f7f2c"), shadow: 0 });
  }
  if (open < 0.16) {
    dot(c, x, y, R * 0.42, b.green("#7aa744"), R * 0.4);
    for (let i = 0; i < 7; i++) leaf(c, { x, y: y + R * 0.2, a: -Math.PI / 2 + (i - 3) * 0.34, len: R * 0.62, w: R * 0.26, shape: "ovate", light: b.green("#86b34c"), dark: b.green("#5f9136"), vein: fade("#e8f3c0", 0.5), shadow: 0 });
    return;
  }
  const L = R * lerp(0.5, 1.02, ease(open, 0.16, 0.6)) * (1 - spent * 0.32);
  const teddy = v === 1;
  petals(c, x, y, 21, L, R * 0.25 * (1 - spent * 0.4), lit(p2, -0.05), lit(p2, -0.16), { squash: 0.95, jag, vein: fade(p2, 0.6), bend: spent * 0.3 });
  petals(c, x, y, 19, L * 0.92, R * 0.24 * (1 - spent * 0.4), p1, p2, { squash: 0.95, turn: 0.17, jag, vein: fade(lit(p2, -0.2), 0.55), bend: spent * 0.3 });
  if (teddy) {
    for (let ring = 0; ring < 6; ring++) petals(c, x, y, 26 - ring * 3, L * (0.82 - ring * 0.12), R * 0.12, lit(p1, 0.06 * ring), lit(p2, 0.03 * ring), { squash: 0.95, turn: ring * 0.4, jag });
    dot(c, x, y, R * 0.13, mix(p2, "#9bb04a", 0.4));
    return;
  }
  const D = R * 0.48;
  const [d1, d2] = s.disc as [string, string];
  dot(c, x + 1, y + 2, D * 1.06, "rgba(40,20,5,.35)", D * 1.02);
  dot(c, x, y, D, d2, D * 0.96);
  // The seeds sit in spirals, each turned by the golden angle from the last.
  const n = Math.round(D * 7);
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt((i + 0.5) / n);
    const a = i * 2.39996;
    const col = q > 0.8 ? mix(d1, p1, 0.55 * (1 - spent)) : q < 0.34 ? mix(d1, "#9aa04a", 0.45 * (1 - spent)) : lit(d1, (r() - 0.5) * 0.2);
    dot(c, x + Math.cos(a) * q * D * 0.97, y + Math.sin(a) * q * D * 0.93, D * 0.05 + 0.5, spent > 0.6 && q > 0.3 ? mix(col, "#d8cfc0", (i % 3) * 0.3) : col);
  }
  dot(c, x - D * 0.3, y - D * 0.34, D * 0.4, "rgba(255,240,200,.10)", D * 0.3);
}
function sunflower(b: Brush) {
  const { c, k } = b;
  const s = SUN[k.v]!;
  if (k.g < 0.1) return sprout(b, k.g, "#77b04a", "#5b9438");
  const e = ease(k.g, 0.02, 0.95);
  const h = lerp(34, 232, e) * lerp(1, s.h, e) * (1 + k.thin * 0.16);
  if (k.stake) cane(c, 11, h * 0.96);
  const pts = b.trunk(h, 5);
  const w = lerp(3.5, 11, e) * (1 - k.thin * 0.45);
  const n = Math.round(lerp(4, k.v === 1 ? 8 : 10, e));
  const set: (() => void)[] = [];
  for (let i = 0; i < n; i++) {
    const t = 0.1 + (i / n) * 0.8;
    const [x, y] = along(pts, t);
    const side = i % 2 ? 1 : -1;
    const size = lerp(24, 62, e) * Math.sin(Math.PI * (0.24 + t * 0.62)) * (0.85 + b.r() * 0.25) * (k.v === 1 ? 0.8 : 1) * (1 - k.thin * 0.25);
    const a = -Math.PI / 2 + side * (1.18 - t * 0.3 + (b.r() - 0.5) * 0.3);
    set.push(() => {
      const px = x + Math.cos(a) * size * 0.42;
      const py = y + Math.sin(a) * size * 0.42 + k.wilt * size * 0.2;
      stem(c, curve([x, y], [x + (px - x) * 0.5, y - 5], [px, py - 3], [px, py], 8), 3.4, 2.2, b.green("#8fb356"));
      b.leaf({ x: px, y: py, a: a + side * 0.34, len: size, w: size * 0.86, shape: "heart", light: "#6fae43", dark: "#4d8a31", vein: "rgba(214,233,160,.75)", veins: 5, teeth: 9, bite: 0.13, bend: 0.2, tilt: 0.82, gloss: 0.1 });
    });
  }
  set.filter((_, i) => i % 3 === 0).forEach((f) => f());
  stem(c, pts, w, w * 0.62, b.green("#86ad4c"));
  c.save();
  c.globalAlpha = 0.5;
  for (let i = 0; i < h / 7; i++) {
    const [x, y] = along(pts, (i * 7) / h);
    line(c, [[x + w * 0.4, y], [x + w * 0.4 + 2.4, y - 1]], 0.5, "#dbe8b4");
  }
  c.restore();
  set.filter((_, i) => i % 3 !== 0).forEach((f) => f());
  if (k.stake) for (const t of [0.35, 0.68]) tie(c, along(pts, t)[0] + 6, along(pts, t)[1]);
  if (k.g > 0.6) {
    const [x, y] = pts[pts.length - 1]!;
    const nod = k.spent * 16 + k.wilt * 14;
    const R = lerp(12, 47, Math.max(ease(k.g, 0.6, 0.85) * 0.42, ease(k.bloom, 0, 0.5))) * s.head;
    sunHead(b, x + 2, y - R * 0.25 + nod, R, k.bloom, k.spent, k.v);
    b.out[k.spent > 0.6 ? "fruits" : "flowers"].push([x + 2, y - R * 0.25 + nod]);
    b.high(y - R * 1.3);
  }
}

// ---------------------------------------------------------------- tomato
const TOM = [
  { ripe: "#dc2f22", r: 8.4, leaf: ["#5a963f", "#40772e"] },
  { ripe: "#f78f1e", r: 7.2, leaf: ["#649f45", "#488032"] },
  { ripe: "#58222e", r: 8.2, leaf: ["#548d3f", "#3b6e30"] },
  { ripe: "#d92c1f", r: 12, leaf: ["#58923d", "#3f742d"] },
];
const ripen = (t: number, end: string, unripe = "#9cbd58") => (t < 0.45 ? mix(lit(unripe, -0.08), unripe, t * 2) : t < 0.75 ? mix(unripe, "#f0b04a", (t - 0.45) / 0.3) : mix("#f0b04a", end, (t - 0.75) / 0.25));
function tomato(b: Brush) {
  const { c, k, r } = b;
  const s = TOM[k.v]!;
  const [l1, l2] = s.leaf as [string, string];
  if (k.g < 0.1) return sprout(b, k.g, "#79b354", "#5c9440");
  const e = ease(k.g, 0.03, 0.92);
  const h = lerp(32, 224, e) * (1 + k.thin * 0.15);
  if (k.stake) cane(c, 9, h * 1.02);
  const pts = b.trunk(h, 7);
  const spray = (x: number, y: number, a: number, len: number) => {
    const end: P = [x + Math.cos(a) * len, y + Math.sin(a) * len + len * (0.24 + k.wilt * 0.5)];
    const rib = curve([x, y], [x + Math.cos(a) * len * 0.4, y + Math.sin(a) * len * 0.5], [end[0] - Math.cos(a) * len * 0.2, end[1] - len * 0.12], end, 14);
    stem(c, rib, 2.6, 1, b.green("#7fa550"));
    for (let i = 0; i < 3; i++) {
      const p = along(rib, 0.34 + i * 0.24);
      for (const q of [-1, 1]) b.leaf({ x: p[0], y: p[1], a: a + q * (1.05 - i * 0.16), len: len * (0.36 - i * 0.03), w: len * 0.2, shape: "ovate", light: lit(l1, (r() - 0.5) * 0.12), dark: l2, vein: "rgba(190,215,140,.6)", veins: 3, teeth: 4, bite: 0.32, bend: 0.12, shadow: 0.1 });
    }
    b.leaf({ x: end[0], y: end[1], a: a + 0.12 * Math.sign(Math.cos(a)), len: len * 0.42, w: len * 0.27, shape: "ovate", light: l1, dark: l2, vein: "rgba(190,215,140,.6)", veins: 3, teeth: 5, bite: 0.32, bend: 0.2 });
  };
  const n = Math.round(lerp(3, 11, e));
  const set: (() => void)[] = [];
  for (let i = 0; i < n; i++) {
    const t = 0.12 + (i / n) * 0.86;
    const p = along(pts, t);
    const side = i % 2 ? 1 : -1;
    const len = lerp(26, 58, e) * Math.sin(Math.PI * (0.3 + t * 0.52)) * (1 - k.thin * 0.2);
    const a = -Math.PI / 2 + side * (1.12 + (r() - 0.5) * 0.4 - t * 0.25);
    set.push(() => spray(p[0], p[1], a, len));
  }
  set.filter((_, i) => i % 2 === 0).forEach((f) => f());
  stem(c, pts, lerp(3, 8, e) * (1 - k.thin * 0.35), 3, b.green("#86a854"));
  if (k.stake) for (const t of [0.28, 0.55, 0.82]) tie(c, along(pts, t)[0] + 5, along(pts, t)[1]);
  set.filter((_, i) => i % 2 === 1).forEach((f) => f());
  for (let i = 0; i < Math.min(k.shoots, 4); i++) {
    const p = along(pts, 0.3 + i * 0.16);
    const side = i % 2 ? -1 : 1;
    const a = -Math.PI / 2 + side * 0.62;
    const end: P = [p[0] + Math.cos(a) * 24, p[1] + Math.sin(a) * 24];
    stem(c, [p, end], 2.6, 1.6, b.green("#9dc45e"));
    for (const q of [-0.7, 0, 0.7]) leaf(c, { x: end[0], y: end[1], a: a + q, len: 14, w: 7, shape: "ovate", light: b.green("#93c75c"), dark: b.green("#78b048"), teeth: 3, bite: 0.25, shadow: 0 });
    b.out.shoots.push(end);
  }
  // Trusses hang between the leaves: flowers first, then fruit.
  const all = k.fruits.length;
  const rows = Math.max(k.bloom > 0.05 ? 2 : 0, Math.ceil(all / 3));
  for (let j = 0; j < rows; j++) {
    const p = along(pts, 0.42 + j * 0.24);
    const side = j % 2 ? -1 : 1;
    const end: P = [p[0] + side * 27, p[1] + 17];
    const rib = curve(p, [p[0] + side * 15, p[1] - 9], [end[0], end[1] - 12], end, 12);
    stem(c, rib, 2.2, 1.3, b.green("#86a854"));
    for (let i = 0; i < 3; i++) {
      const f = k.fruits[j * 3 + i];
      const q = along(rib, 0.45 + i * 0.27);
      const x = q[0] + (i % 2 ? 5 : -3);
      const y = q[1] + 9;
      if (f !== undefined) {
        const R = s.r * (0.42 + 0.58 * Math.min(1, f * 1.5));
        const col = ripen(f, s.ripe);
        const g = c.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R * 1.05);
        g.addColorStop(0, lit(col, 0.45));
        g.addColorStop(0.4, col);
        g.addColorStop(1, lit(col, -0.32));
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, R, 0, TAU);
        c.fill();
        dot(c, x - R * 0.34, y - R * 0.38, R * 0.2, "rgba(255,255,255,.65)", R * 0.13, -0.6);
        petals(c, x, y - R * 0.86, 5, R * 0.62, R * 0.24, "#6fa142", "#55852f", { squash: 0.5, turn: 0.3 });
        b.out.fruits.push([x, y]);
      } else if (k.bloom > 0.05) {
        line(c, [q, [x, y - 4]], 1, b.green("#86a854"));
        petals(c, x, y - 3, 5, 6.5 * Math.min(1, k.bloom * 2), 3, "#fbdc3a", "#efc21c", { squash: 0.8, turn: -0.4 });
        dot(c, x, y - 2.4, 1.6, "#e09a12", 2.2);
        b.out.flowers.push([x, y - 3]);
      }
    }
  }
}

// ---------------------------------------------------------------- strawberry
const STR = [
  { ripe: "#d8262c", seed: "#f4d274", petal: "#fffdf6", r: 1 },
  { ripe: "#9c1730", seed: "#e9b458", petal: "#fffdf6", r: 0.8 },
  { ripe: "#fbece4", seed: "#d23c3a", petal: "#fffdf6", r: 0.9 },
  { ripe: "#d62a30", seed: "#f4d274", petal: "#e9488a", r: 0.92 },
];
function berry(c: Ctx, x: number, y: number, t: number, s: (typeof STR)[number]) {
  const R = 10.5 * s.r * (0.5 + 0.5 * Math.min(1, t * 1.4));
  const col = t < 0.5 ? mix("#b4cc7a", "#f0ecc4", t * 2) : mix("#f0ecc4", s.ripe, (t - 0.5) * 2);
  const g = c.createRadialGradient(x - R * 0.35, y - R * 0.25, 1, x, y + R * 0.1, R * 1.4);
  g.addColorStop(0, lit(col, 0.32));
  g.addColorStop(0.45, col);
  g.addColorStop(1, lit(col, -0.3));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x, y - R * 0.8);
  c.bezierCurveTo(x + R * 1.2, y - R * 1.05, x + R * 1.05, y + R * 0.5, x, y + R * 1.22);
  c.bezierCurveTo(x - R * 1.05, y + R * 0.5, x - R * 1.2, y - R * 1.05, x, y - R * 0.8);
  c.fill();
  for (let row = 0; row < 4; row++) for (let i = -2; i <= 2; i++) {
    const yy = y - R * 0.42 + row * R * 0.4;
    const half = R * (0.84 - row * 0.2);
    const xx = x + (i + (row % 2 ? 0.5 : 0)) * R * 0.38;
    if (Math.abs(xx - x) < half) dot(c, xx, yy, R * 0.055 + 0.3, s.seed, R * 0.1 + 0.3);
  }
  petals(c, x, y - R * 0.84, 7, R * 0.72, R * 0.32, "#6faa42", "#528930", { squash: 0.55 });
  dot(c, x - R * 0.42, y - R * 0.2, R * 0.13, "rgba(255,255,255,.6)", R * 0.26, 0.3);
}
function trio(b: Brush, x: number, y: number, a: number, s: number, l1: string, l2: string, solid = true) {
  const put = (o: Leaf) => (solid ? b.leaf(o) : leaf(b.c, { ...o, light: b.green(o.light), dark: b.green(o.dark) }));
  for (const q of [-1, 1, 0]) put({ x, y, a: a + q * 1.12, len: s * (q ? 0.92 : 1), w: s * 0.8, shape: "round", light: q === 1 ? lit(l1, -0.05) : l1, dark: l2, vein: "rgba(216,234,170,.7)", veins: 5, teeth: 6, bite: 0.17, bend: 0.12, tilt: 0.86 });
}
function strawberry(b: Brush) {
  const { c, k, r } = b;
  const s = STR[k.v]!;
  const e = ease(k.g, 0.05, 0.9);
  const n = Math.round(lerp(4, 13, e));
  const reach = lerp(26, 68, e) * (1 + k.thin * 0.35);
  const set: [number, () => void][] = [];
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0.5 : i / (n - 1);
    const a = -Math.PI / 2 + (f - 0.5) * 2.5 + (r() - 0.5) * 0.2 + k.lean * 0.4;
    const len = reach * (0.72 + r() * 0.42) * (1 - Math.abs(f - 0.5) * 0.25);
    const size = lerp(13, 24, e) * (0.85 + r() * 0.3) * (1 - k.thin * 0.25);
    const depth = r();
    set.push([depth, () => {
      const w = k.wilt;
      const end: P = [Math.cos(a) * len * (1 + w * 0.35), Math.sin(a) * len * (1 - w * 0.75) + w * 8];
      stem(c, curve([(f - 0.5) * 9, 1], [Math.cos(a) * len * 0.25, -len * 0.45], [end[0] * 0.8, end[1] - 6], end, 10), 2.6, 1.8, b.green("#9db765"));
      trio(b, end[0], end[1], sag(a * 0.5 - Math.PI / 4, w * 0.9), size, depth > 0.5 ? "#6eaa45" : "#5b973c", depth > 0.5 ? "#4c8733" : "#3f752d");
    }]);
  }
  set.sort((p, q) => p[0] - q[0]);
  set.slice(0, Math.ceil(n * 0.55)).forEach((f) => f[1]());
  // Runners hang over the edge of the pot, each with a baby at the end.
  for (let i = 0; i < Math.min(3, k.shoots); i++) {
    const side = i % 2 ? -1 : 1;
    const end: P = [side * (66 + i * 9), 34 + i * 15];
    line(c, curve([side * 6, -2], [side * 40, -34], [side * (64 + i * 9), -14], end, 16), 1.8, b.green("#b98a62"));
    for (const q of [-0.9, 0.9, 0]) leaf(c, { x: end[0], y: end[1], a: -Math.PI / 2 + q, len: 12, w: 9, shape: "round", light: b.green("#86bf52"), dark: b.green("#66a03c"), teeth: 4, bite: 0.18, vein: "rgba(230,240,190,.6)" });
    for (const q of [-3, 0, 3]) line(c, [[end[0], end[1] + 1], [end[0] + q, end[1] + 7]], 0.9, "#e3d6b4");
    b.out.shoots.push(end);
  }
  const m = Math.max(k.fruits.length, k.bloom > 0.05 ? 6 : 0);
  for (let i = 0; i < m; i++) {
    const side = i % 2 ? 1 : -1;
    const f = k.fruits[i];
    if (f !== undefined) {
      const end: P = [side * (24 + (i >> 1) * 15), 3 + (i >> 1) * 5 + 6 * f];
      line(c, curve([side * 4, -4], [side * 14, -30], [end[0], -24], [end[0], end[1] - 8], 14), 1.7, b.green("#a9bd74"));
      berry(c, end[0], end[1], f, s);
      b.out.fruits.push(end);
    } else if (k.bloom > 0.05) {
      const end: P = [side * (13 + (i >> 1) * 20), -reach * 0.72 + (i >> 1) * 15 - (side > 0 ? 7 : 0)];
      line(c, curve([side * 3, 0], [side * 6, -20], [end[0], end[1] + 18], end, 10), 1.6, b.green("#9db765"));
      const R = 9 * Math.min(1, 0.35 + k.bloom);
      petals(c, end[0], end[1], 5, R, R * 0.92, mix(s.petal, "#b99a63", k.spent * 0.8), mix(lit(s.petal, -0.07), "#a5824b", k.spent * 0.8), { shape: "round", squash: 0.9, turn: i });
      dot(c, end[0], end[1], R * 0.32, "#e9c22f", R * 0.29);
      for (let q = 0; q < 9; q++) dot(c, end[0] + Math.cos(q * 0.7) * R * 0.4, end[1] + Math.sin(q * 0.7) * R * 0.36, 0.7, "#c9951a");
      b.out.flowers.push(end);
    }
  }
  set.slice(Math.ceil(n * 0.55)).forEach((f) => f[1]());
}

// ---------------------------------------------------------------- basil
const BAS = [
  { l: ["#74b944", "#549a31"], stem: "#9cc266", size: 1, shape: "ovate" as const, flower: "#fbfaf0", bush: 1 },
  { l: ["#6d3560", "#47203f"], stem: "#7d4a72", size: 0.95, shape: "ovate" as const, flower: "#e4a5cf", bush: 1 },
  { l: ["#86c651", "#62a638"], stem: "#a8c873", size: 0.5, shape: "ovate" as const, flower: "#fbfaf0", bush: 1.7 },
  { l: ["#5ca044", "#417f33"], stem: "#7f4676", size: 0.86, shape: "lance" as const, flower: "#b77fbd", bush: 1.1 },
];
function basil(b: Brush) {
  const { c, k, r } = b;
  const s = BAS[k.v]!;
  const [l1, l2] = s.l as [string, string];
  if (k.g < 0.1) return sprout(b, k.g, l1, l2, 5, s.stem);
  const e = ease(k.g, 0.04, 0.95);
  const H = lerp(20, 112, e) * (k.v === 2 ? 0.74 : 1) * (1 + k.thin * 0.5);
  const n = Math.round(lerp(4, 9, e) * s.bush);
  const stems = Array.from({ length: n }, (_, i) => {
    const f = (i + 0.5) / n - 0.5;
    return { x: f * 26, tip: [f * lerp(26, 96, e) * (1 - k.thin * 0.35) + k.lean * H * 0.45, -H * (1 - Math.abs(f) * (k.v === 2 ? 1.15 : 0.62)) * (0.9 + r() * 0.16)] as P, back: i % 2 === 0, i };
  }).sort((p, q) => Number(q.back) - Number(p.back));
  const tips = stems.map((q) => q.i);
  for (const q of stems) {
    const w = k.wilt;
    const tip: P = [q.tip[0] * (1 + w * 0.3) + w * 18 * Math.sign(q.tip[0] || 1), q.tip[1] * (1 - w * 0.4)];
    const pts = curve([q.x, 2], [q.x, tip[1] * 0.4], [tip[0] * 0.9, tip[1] * 0.6], tip, 14);
    stem(c, pts, lerp(2.4, 4, e), 2, b.green(s.stem));
    const pairs = Math.round(lerp(2, 5, e) * (k.v === 2 ? 1.5 : 1));
    for (let j = 0; j < pairs; j++) {
      const t = 0.3 + ((j + 1) / pairs) * 0.7;
      const p = along(pts, t);
      const size = lerp(13, 28, e) * s.size * (1.12 - t * 0.34) * (0.86 + r() * 0.28) * (1 - k.thin * 0.3);
      const flat = j % 2 === 0;
      for (const d of [-1, 1]) b.leaf({ x: p[0], y: p[1], a: -Math.PI / 2 + d * (flat ? 1.22 : 0.7) + (r() - 0.5) * 0.24, len: size * (flat ? 1 : 0.8), w: size * (s.shape === "lance" ? 0.42 : 0.68), shape: s.shape, light: lit(l1, (r() - 0.4) * 0.14 - (q.back ? 0.1 : 0)), dark: lit(l2, q.back ? -0.1 : 0), vein: fade(k.v === 1 ? "#a8739b" : "#d3ecab", 0.6), veins: 3, bend: 0.2, gloss: 0.24, tilt: 0.9 });
    }
    for (const d of [-0.5, 0.5]) b.leaf({ x: tip[0], y: tip[1], a: -Math.PI / 2 + d, len: 11 * s.size + 2, w: 7 * s.size + 1, shape: s.shape, light: lit(l1, 0.16), dark: lit(l2, 0.12), gloss: 0.2 });
    if (tips.indexOf(q.i) < k.shoots && k.bloom < 0.1) {
      for (const d of [-0.9, 0.9, -0.3, 0.3]) leaf(c, { x: tip[0], y: tip[1] - 5, a: -Math.PI / 2 + d, len: 14 * s.size + 3, w: 9 * s.size + 1, shape: s.shape, light: b.green(lit(l1, 0.22)), dark: b.green(lit(l2, 0.18)), gloss: 0.2 });
      b.out.shoots.push([tip[0], tip[1] - 8]);
    }
    if (k.bloom > 0.05 && q.i % 2 === 0) {
      const L = 34 * k.bloom;
      stem(c, [tip, [tip[0], tip[1] - L]], 2, 1.2, b.green(s.stem));
      for (let y = 5; y < L; y += 6) for (const d of [-1, 1]) dot(c, tip[0] + d * 3.4, tip[1] - y, 2.9, mix(s.flower, "#a08250", k.spent), 2.2, d * 0.5);
      b.out.flowers.push([tip[0], tip[1] - L * 0.7]);
      b.high(tip[1] - L);
    }
  }
}

// ---------------------------------------------------------------- cactus
function spines(c: Ctx, x: number, y: number, a: number, n: number, len: number, col: string, w = 0.9) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const q = a + (i / Math.max(1, n - 1) - 0.5) * 2.3;
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(q) * len, y + Math.sin(q) * len);
  }
  c.stroke();
}
function bloomAt(c: Ctx, x: number, y: number, R: number, l: string, d: string, spent = 0) {
  if (R < 1.2) return;
  petals(c, x, y, 13, R, R * 0.36, mix(l, "#a88858", spent), mix(d, "#8d6d40", spent), { squash: 0.72 });
  petals(c, x, y - R * 0.06, 9, R * 0.7, R * 0.3, lit(l, 0.2), l, { squash: 0.72, turn: 0.3 });
  dot(c, x, y - R * 0.04, R * 0.2, "#f6dc6a", R * 0.15);
}
function ball(b: Brush, x: number, y: number, R: number, H: number, ribs: number, col: string, tuft: (x: number, y: number, a: number, face: number) => void) {
  const { c, k } = b;
  const g = c.createRadialGradient(x - R * 0.36, y - H * 1.25, R * 0.1, x, y - H * 0.9, R * 1.5);
  const base = b.green(col);
  g.addColorStop(0, lit(base, 0.24));
  g.addColorStop(0.5, base);
  g.addColorStop(1, lit(base, -0.42));
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x, y - H * 0.88, R, H, 0, 0, TAU);
  c.fill();
  const rows: [number, () => void][] = [];
  for (let i = 0; i <= ribs; i++) {
    const u = -1 + (2 * i) / ribs;
    const px = Math.sin((u * Math.PI) / 2);
    c.strokeStyle = fade(lit(base, -0.45), 0.55);
    c.lineWidth = 1.6 + k.wilt * 2.4;
    c.beginPath();
    for (let j = 0; j <= 14; j++) {
      const a = Math.PI * (0.04 + (j / 14) * 0.84);
      const q: P = [x + px * Math.sin(a) * R, y - H * 0.88 - Math.cos(a) * H];
      if (j) c.lineTo(...q);
      else c.moveTo(...q);
    }
    c.stroke();
    if (i === ribs) break;
    const mid = Math.sin(((u + 1 / ribs) * Math.PI) / 2);
    c.strokeStyle = fade(lit(base, 0.32), 0.3);
    c.lineWidth = (R * 1.2) / ribs;
    c.beginPath();
    for (let j = 1; j <= 11; j++) {
      const a = Math.PI * (0.06 + (j / 14) * 0.84);
      const q: P = [x + mid * Math.sin(a) * R * 0.98, y - H * 0.88 - Math.cos(a) * H];
      if (j > 1) c.lineTo(...q);
      else c.moveTo(...q);
    }
    c.stroke();
    for (let j = 1; j < 8; j++) {
      const a = Math.PI * (0.1 + (j / 8) * 0.74);
      const qx = x + mid * Math.sin(a) * R * 0.99;
      const qy = y - H * 0.88 - Math.cos(a) * H * 0.99;
      rows.push([Math.abs(mid), () => tuft(qx, qy, Math.atan2(qy - (y - H * 0.88), qx - x), 1 - Math.abs(mid) * 0.7)]);
    }
  }
  rows.sort((p, q) => q[0] - p[0]).forEach((f) => f[1]());
}
function cactus(b: Brush) {
  const { c, k, r } = b;
  const e = ease(k.g, 0.1, 1);
  const thin = 1 - k.thin * 0.3 - k.wilt * 0.16;
  const tall = 1 + k.thin * 0.5 - k.wilt * 0.1;
  const flowers = (list: P[], R: number, l: string, d: string) => {
    if (k.bloom > 0.04) for (const p of list) {
      bloomAt(c, p[0], p[1], R * ease(k.bloom, 0, 0.6), l, d, k.spent);
      b.out.flowers.push(p);
      b.high(p[1] - R);
    }
  };
  const babies = k.g > 0.68 ? 2 : k.g > 0.52 ? 1 : 0;
  if (k.v === 1) {
    // Pads grow out of the tops of older pads.
    const pad = (x: number, y: number, a: number, s: number, deep: number): void => {
      const w = s * 0.66 * thin;
      const h = s * tall;
      const cx = x + Math.cos(a) * h * 0.5;
      const cy = y + Math.sin(a) * h * 0.5;
      const base = b.green(deep > 1 ? "#83bd62" : "#6aa552");
      c.save();
      c.translate(cx, cy);
      c.rotate(a + Math.PI / 2);
      const g = c.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, lit(base, 0.2));
      g.addColorStop(0.5, base);
      g.addColorStop(1, lit(base, -0.34));
      dot(c, 3, 2, w / 2, "rgba(15,30,12,.2)", h / 2);
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU);
      c.fill();
      for (let row = -3; row <= 3; row++) for (let q = -2; q <= 2; q++) {
        const px = (q + (row % 2 ? 0.5 : 0)) * w * 0.2;
        const py = row * h * 0.13;
        if ((px / (w * 0.45)) ** 2 + (py / (h * 0.46)) ** 2 > 1) continue;
        dot(c, px, py, 1.5, "#f3e3a6");
        spines(c, px, py, -Math.PI / 2, 5, 3.4, "rgba(240,214,140,.95)", 0.6);
      }
      c.restore();
      b.out.leaves.push([cx, cy]);
      b.high(cy - h * 0.55);
    };
    const s = lerp(34, 74, e);
    pad(0, 6, -Math.PI / 2 + k.lean * 0.3, s, 0);
    const top: P = [k.lean * s * 0.3, 6 - s * tall * 0.93];
    const ears = Math.floor(lerp(1, 5.9, ease(k.g, 0.3, 1)));
    const tips: P[] = [];
    ([[-14, -0.44, 0.78], [14, 0.5, 0.74], [0, 0.04, 0.68]] as const).slice(0, Math.min(3, ears)).forEach(([dx, a, q], i) => {
      const x = top[0] + dx * (s / 74);
      const y = top[1] + 7 + Math.abs(dx) * 0.24;
      pad(x, y, -Math.PI / 2 + a, s * q, 1);
      const tip: P = [x + Math.sin(a) * s * q * tall * 0.95, y - Math.cos(a) * s * q * tall * 0.95];
      if (ears > 3 + i) pad(tip[0], tip[1] + 4, -Math.PI / 2 + a * 1.5, s * 0.46, 2);
      else tips.push(tip);
    });
    return flowers(tips.length ? tips : [top], 13, "#fbe06a", "#eab42f");
  }
  const R = lerp(20, 48, e) * thin;
  const specs = {
    0: { h: 0.96, ribs: 11, col: "#4c8648" },
    2: { h: 1.12, ribs: 9, col: "#5d8f5c" },
    3: { h: 0.94, ribs: 5, col: "#8ea592" },
  }[k.v as 0 | 2 | 3];
  const x = k.lean * 7;
  const H = R * specs.h * tall;
  const tuft = (qx: number, qy: number, a: number, face: number) => {
    if (k.v === 0) {
      dot(c, qx, qy, 1.6, "#f6eac0");
      spines(c, qx, qy, a, 7, 9 * (0.7 + e * 0.5), "#e9bf4a", 1.15);
      spines(c, qx, qy, a + 0.4, 4, 7, "#fbe08a", 0.7);
    } else if (k.v === 2) {
      spines(c, qx, qy, a, 12, 8, "rgba(255,255,255,.9)", 0.75);
      spines(c, qx, qy, a + Math.PI, 9, 6, "rgba(248,248,240,.75)", 0.7);
      dot(c, qx, qy, 1, "#c97a4a");
    } else dot(c, qx, qy, 1.5 * face + 0.5, "rgba(245,242,228,.9)");
  };
  for (let i = 0; i < babies && k.v !== 3; i++) {
    const s = i ? -1 : 1;
    ball(b, x + s * R * 1.02, 5, R * (0.34 - i * 0.05), R * 0.32, 7, specs.col, (qx, qy, a) => spines(c, qx, qy, a, 6, 4, k.v === 2 ? "rgba(255,255,255,.9)" : "#edc85c", 0.7));
    b.out.shoots.push([x + s * R * 1.05, -R * 0.28]);
  }
  ball(b, x, 6, R, H, specs.ribs, specs.col, tuft);
  if (k.v === 3) {
    for (let i = 0; i < 90; i++) {
      const a = r() * TAU;
      const q = Math.sqrt(r()) * 0.93;
      dot(c, x + Math.cos(a) * q * R, 6 - H * 0.88 + Math.sin(a) * q * H, 0.8, "rgba(255,255,255,.5)");
    }
  }
  if (k.v === 0) dot(c, x, 6 - H * 1.8, R * 0.3, "#f1dc9c", R * 0.09);
  for (let i = 0; i < 6; i++) b.out.leaves.push([x + Math.cos(i * 1.1) * R * 0.5, 6 - H * 0.88 + Math.sin(i * 1.1) * H * 0.5]);
  b.high(6 - H * 1.9);
  const y = 6 - H * 1.76;
  if (k.v === 2) flowers(Array.from({ length: 9 }, (_, i) => [x + Math.cos((i / 9) * TAU + 0.2) * R * 0.52, y + R * 0.2 + Math.sin((i / 9) * TAU + 0.2) * R * 0.18] as P).sort((p, q) => p[1] - q[1]), 9.5, "#ee5fa0", "#c92f7c");
  else flowers(k.v === 0 ? [[x - R * 0.24, y + 2], [x + R * 0.26, y + 3], [x, y - 3]] : [[x, y - 2]], k.v === 0 ? 12 : 20, "#fbdf52", "#eab21f");
}

// ---------------------------------------------------------------- orchid
const ORC = [
  { p: ["#ffffff", "#e8e8ee"], lip: "#f1c743", mark: "" },
  { p: ["#e07fbd", "#c1539c"], lip: "#98206e", mark: "#b23b8c" },
  { p: ["#f7e372", "#e3c140"], lip: "#b52d3a", mark: "#cf8f34" },
  { p: ["#fbf4f9", "#eddde9"], lip: "#7c1f63", mark: "#8a2a72" },
];
function orchidFlower(b: Brush, x: number, y: number, R: number, open: number, v: number, spent: number) {
  const { c } = b;
  const s = ORC[v]!;
  const f = (q: string) => mix(q, "#b09a6a", spent * 0.7);
  const l = f(s.p[0]!);
  const d = f(s.p[1]!);
  if (open < 0.35) {
    dot(c, x, y, R * 0.3, mix(l, "#9fbb63", 0.45), R * 0.4);
    return dot(c, x - R * 0.08, y - R * 0.1, R * 0.12, "rgba(255,255,255,.4)", R * 0.2);
  }
  const q = ease(open, 0.3, 0.8) * R;
  const paint = s.mark && ((cc: Ctx, at: (t: number, side: number) => P) => {
    if (v === 3) {
      const rr = dice(Math.round(x * 7 + b.k.seed));
      for (let i = 0; i < 5; i++) dot(cc, ...at(0.2 + rr() * 0.6, (rr() - 0.5) * 1.3), q * (0.06 + rr() * 0.11), fade(s.mark, 0.92), q * (0.05 + rr() * 0.07), rr() * 3);
    } else for (const e of [-0.5, -0.25, 0, 0.25, 0.5]) {
      cc.strokeStyle = fade(s.mark, 0.4);
      cc.lineWidth = 0.6;
      cc.beginPath();
      cc.moveTo(...at(0.06, e * 0.3));
      cc.lineTo(...at(0.85, e));
      cc.stroke();
    }
  });
  const part = (a: number, len: number, w: number, shape: Leaf["shape"]) => leaf(c, { x, y, a, len, w, shape, light: l, dark: d, vein: fade(d, 0.7), paint: paint || undefined, shadow: 0.12 });
  for (const a of [-Math.PI / 2, 0.72, Math.PI - 0.72]) part(a, q, q * 0.62, "ovate");
  part(-0.16, q * 1.06, q * 1.12, "round");
  part(Math.PI + 0.16, q * 1.06, q * 1.12, "round");
  for (const e of [-1, 1]) leaf(c, { x, y: y + q * 0.06, a: Math.PI / 2 - e * 0.85, len: q * 0.4, w: q * 0.26, shape: "round", light: f(s.lip), dark: lit(f(s.lip), -0.15), shadow: 0 });
  leaf(c, { x, y: y + q * 0.04, a: Math.PI / 2, len: q * 0.52, w: q * 0.32, shape: "ovate", light: f(s.lip), dark: lit(f(s.lip), -0.18), shadow: 0.1 });
  dot(c, x, y + q * 0.06, q * 0.11, "#f8e79a");
  dot(c, x, y - q * 0.03, q * 0.1, lit(l, 0.1), q * 0.12);
}
function orchid(b: Brush) {
  const { c, k, r } = b;
  const e = ease(k.g, 0.1, 0.9);
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1;
    line(c, curve([s * 7, -1], [s * (22 + i * 4), -13], [s * (32 + i * 5), -4], [s * (36 + i * 6), 9 + i * 3], 10), 3.2, k.wilt > 0.4 ? "#b9b39c" : "#a9bf9c");
  }
  const n = Math.round(lerp(3, 6, e));
  const len = lerp(34, 74, e);
  for (let i = n - 1; i >= 0; i--) {
    const side = i % 2 ? 1 : -1;
    const u = i / n;
    b.leaf({ x: side * 3, y: -3 - (n - i) * 1.4, a: -Math.PI / 2 + side * (1.28 - u * 0.62 - k.thin * 0.35), len: len * (0.78 + u * 0.3 + k.thin * 0.25), w: len * 0.4 * (1 - k.thin * 0.35), shape: "strap", light: lit("#569245", (r() - 0.5) * 0.08), dark: "#3d7434", vein: "rgba(28,66,26,.5)", bend: 0.3, gloss: 0.28, tilt: 0.88 }, 0.75);
  }
  const old = k.shoots > 0 && k.bloom < 0.05;
  if (k.bloom > 0.02 || old) {
    const up = old ? 1 : ease(k.bloom, 0, 0.45);
    const h = 142 * up;
    const s = k.seed % 2 ? 1 : -1;
    const pts = curve([s * 5, -5], [s * -26, -h * 0.72], [s * 16, -h * 1.36], [s * (18 + 74 * up), -h * (1 - 0.34 * up)], 30);
    if (k.stake) line(c, [[s * 1, 4], [s * -9, -h * 0.8]], 2.4, "#b98d50");
    stem(c, pts, 4, 2.2, old ? "#a58f52" : b.green("#6f8f4c"));
    if (k.stake) tie(c, along(pts, 0.5)[0], along(pts, 0.5)[1]);
    for (const t of [0.2, 0.36, 0.52]) dot(c, ...along(pts, t), 2.8, old ? "#8a7338" : "#8aa75f", 2);
    b.high(-h * 1.08 - 14);
    if (old) return void b.out.shoots.push(along(pts, 0.7));
    const m = 7;
    for (let i = m - 1; i >= 0; i--) {
      const p = along(pts, 0.5 + ((i + 0.6) / m) * 0.5);
      const o = clamp((k.bloom - 0.42 - i * 0.055) / 0.2);
      if (k.bloom < 0.36) continue;
      const q: P = [p[0] + (i % 2 ? 9 : -9), p[1] + 11];
      line(c, [p, [q[0], q[1] - 3]], 1.4, "#8aa75f");
      orchidFlower(b, q[0], q[1], 16.5 - i * 0.8, o, k.v, k.spent);
      b.out.flowers.push(q);
    }
  }
}

// ---------------------------------------------------------------- monstera
function monstera(b: Brush) {
  const { c, k, r } = b;
  const e = ease(k.g, 0.12, 0.98);
  const mask = k.v === 3;
  if (k.stake) {
    const h = lerp(90, 196, e);
    stem(c, [[0, 8], [0, -h]], 13, 13, "#7a5a36");
    const rr = dice(3);
    for (let i = 0; i < h * 1.6; i++) dot(c, (rr() - 0.5) * 14, -rr() * h, 1.6, rr() > 0.5 ? "#6b7f3a" : "#8c6b41", 1);
    b.high(-h);
  }
  const n = Math.round(lerp(3, mask ? 13 : 9, e));
  const list = Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : i / (n - 1);
    return { t, i, side: i % 2 ? 1 : -1, a: r(), s: r() };
  });
  // The oldest leaves sit lowest. New ones come out bigger, with more splits.
  for (const q of list) {
    const low = -lerp(4, k.stake ? 120 : 60, q.t) * e;
    const len = lerp(30, 76, e) * (0.72 + q.t * 0.34) * (1 + k.thin * 0.4);
    const a = -Math.PI / 2 + q.side * lerp(1.0, 0.16, q.t) + (q.a - 0.5) * 0.34 + k.lean * 0.45;
    const w = k.wilt;
    const end: P = [Math.cos(a) * len * (1 + w * 0.3), low + Math.sin(a) * len * (1 - w * 0.6)];
    const x0 = q.side * 3;
    stem(c, curve([x0, low + 3], [x0 + Math.cos(a) * len * 0.2, low - len * 0.42], [end[0] - Math.cos(a) * len * 0.2, end[1] - 4], end, 12), 4.2, 2.8, b.green("#6f9a4c"));
    const size = lerp(24, 72, e) * (0.62 + q.t * 0.42 + q.s * 0.12) * (mask ? 0.66 : 1) * (1 - k.thin * 0.35);
    const cuts = clamp((k.g - 0.34) * 2 * (0.5 + q.t)) * (1 - k.thin * 0.7);
    const rr = dice(q.i * 91 + k.seed);
    const cream = "#f2edcb";
    const flecks = Array.from({ length: 34 }, () => [rr(), (rr() - 0.5) * 1.9, rr()] as const);
    const paint = k.v === 1 ? (cc: Ctx, at: (t: number, s: number) => P) => {
      for (const [t, s, z] of flecks) dot(cc, ...at(t, s), size * (0.008 + z * z * 0.06), b.green(cream), size * (0.008 + z * z * 0.035), z * 6);
    } : k.v === 2 ? (cc: Ctx, at: (t: number, s: number) => P) => {
      const s0 = q.i % 2 ? 1 : -1;
      cc.fillStyle = b.green("#f7f6ea");
      cc.beginPath();
      cc.moveTo(...at(0, 0));
      for (let i = 0; i <= 10; i++) cc.lineTo(...at(i / 10, s0 * 1.15));
      for (let i = 10; i >= 0; i--) cc.lineTo(...at(i / 10, s0 * (i % 2 ? 0.16 : 0)));
      cc.fill();
      for (const [t, s, z] of flecks.slice(0, 14)) dot(cc, ...at(t, s), size * z * 0.045, z > 0.5 ? b.green("#f7f6ea") : b.green("#3b8048"), size * z * 0.03, z * 6);
    } : undefined;
    b.leaf({ x: end[0], y: end[1], a: sag(-Math.PI / 2 + q.side * lerp(1.75, 0.95, q.t) + (q.a - 0.5) * 0.3, 0), len: size, w: size * (mask ? 0.62 : 0.94), shape: mask ? "ovate" : "monstera", slits: mask ? 0 : cuts, holes: mask ? 5 : cuts > 0.55 ? 3 : 0, light: q.t > 0.9 && k.g < 0.96 ? "#6fb24c" : mask ? "#5ca44a" : "#3f8d4b", dark: mask ? "#427f38" : "#2b6f3a", vein: "rgba(196,224,160,.7)", veins: 5, bend: 0.22, tilt: 0.88, gloss: 0.2, paint }, 0.7);
  }
}

// ---------------------------------------------------------------- venus flytrap
const FLY = [
  { l: ["#8ac94c", "#69ab39"], in: "#d9504c", size: 1, teeth: 12, long: 1 },
  { l: ["#93293a", "#6d1a29"], in: "#a11c30", size: 0.95, teeth: 12, long: 1 },
  { l: ["#96d054", "#74b240"], in: "#e6605a", size: 1.35, teeth: 13, long: 1 },
  { l: ["#79ba46", "#5b9a37"], in: "#c93d4b", size: 1.05, teeth: 16, long: 0.42 },
];
function trap(b: Brush, x: number, y: number, a: number, s: number, shut: number, v: number, sick: boolean) {
  const { c } = b;
  const f = FLY[v]!;
  const out = sick ? "#8d7440" : b.green(f.l[0]!);
  const inside = sick ? "#5c4426" : mix(f.in, b.green(f.l[0]!), b.k.thin * 0.8);
  c.save();
  c.translate(x, y);
  c.rotate(a + Math.PI / 2);
  const gape = lerp(1.02, 0.16, shut);
  for (const side of [-1, 1]) {
    c.save();
    c.rotate(side * gape * 0.42);
    c.scale(side, 1);
    c.lineCap = "round";
    c.strokeStyle = lit(out, 0.24);
    c.lineWidth = s * 0.05 + 0.4;
    c.beginPath();
    for (let i = 0; i < f.teeth; i++) {
      const q = -1.35 + (i / (f.teeth - 1)) * 2.5;
      const px = Math.cos(q) * s * 0.5 * lerp(1, 0.6, shut) + s * 0.02;
      const py = -s * 0.52 + Math.sin(q) * s * 0.5;
      const L = s * 0.34 * f.long;
      c.moveTo(px, py);
      c.quadraticCurveTo(px + Math.cos(q) * L * 0.6, py + Math.sin(q) * L * 0.6 - L * 0.1, px + Math.cos(q) * L * lerp(1, -0.7, shut), py + Math.sin(q) * L - L * 0.28);
    }
    c.stroke();
    const g = c.createLinearGradient(0, -s, s * 0.55, 0);
    g.addColorStop(0, shut > 0.6 ? out : lit(inside, 0.12));
    g.addColorStop(0.75, shut > 0.6 ? lit(out, -0.1) : inside);
    g.addColorStop(1, lit(out, -0.1));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(s * 0.62 * lerp(1, 0.6, shut), s * 0.02, s * 0.78 * lerp(1, 0.6, shut), -s * 0.86, 0, -s * 1.04);
    c.quadraticCurveTo(-s * 0.05, -s * 0.5, 0, 0);
    c.fill();
    c.strokeStyle = out;
    c.lineWidth = s * 0.075;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(s * 0.62 * lerp(1, 0.6, shut), s * 0.02, s * 0.78 * lerp(1, 0.6, shut), -s * 0.86, 0, -s * 1.04);
    c.stroke();
    if (shut < 0.5) for (const [hx, hy] of [[0.2, 0.34], [0.32, 0.55], [0.18, 0.72]] as const) line(c, [[hx * s, -hy * s], [hx * s + 1, -hy * s - s * 0.1]], 0.7, "#3a1518");
    c.restore();
  }
  c.restore();
}
function flytrap(b: Brush) {
  const { c, k, r } = b;
  const f = FLY[k.v]!;
  const [l1, l2] = f.l as [string, string];
  const e = ease(k.g, 0.1, 0.95);
  const n = Math.round(lerp(5, 13, e));
  const list = Array.from({ length: n }, (_, i) => ({ i, a: -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 2.9 + (r() - 0.5) * 0.22, d: r(), s: 0.8 + r() * 0.35 }));
  if (k.bloom > 0.04 || k.shoots > 0) {
    const h = 128 * Math.max(k.bloom, k.shoots ? 0.4 : 0);
    const pts = curve([0, 0], [3, -h * 0.4], [-4, -h * 0.8], [2, -h], 14);
    stem(c, pts, 3, 2.2, b.green("#8fb95a"));
    const o = ease(k.bloom, 0.5, 0.9);
    for (const [dx, dy] of [[0, -4], [-13, 5], [13, 3]] as const) {
      line(c, [[2, -h + 6], [2 + dx, -h + dy]], 1.6, b.green("#8fb95a"));
      if (o > 0.1) petals(c, 2 + dx, -h + dy - 2, 5, 9.5 * o, 8 * o, mix("#ffffff", "#9f8a5a", k.spent), mix("#ebefe4", "#8a7446", k.spent), { shape: "round", squash: 0.8 });
      dot(c, 2 + dx, -h + dy - 2, 2.4, o > 0.1 ? "#e6dc8c" : b.green("#a4c971"), 2.6);
      b.out.flowers.push([2 + dx, -h + dy]);
    }
    b.out.shoots.push(along(pts, 0.7));
    b.high(-h - 14);
  }
  for (const q of list.sort((x, y) => x.d - y.d)) {
    const dead = b.out.dead.length;
    const up = 1 - Math.abs(q.a + Math.PI / 2) * 0.12;
    const len = lerp(18, 44, e) * q.s * up * (1 + k.thin * 0.6);
    const at = b.leaf({ x: Math.cos(q.a) * 3, y: 0, a: q.a, len, w: len * 0.36 * (1 - k.thin * 0.3), shape: "spoon", light: k.v === 1 ? mix(l1, "#6c4a34", 0.15) : l1, dark: l2, vein: fade("#e3f0b0", 0.5), bend: 0.06 });
    const sick = b.out.dead.length > dead;
    const s = lerp(10, 20, e) * q.s * f.size * (1 - k.thin * 0.35);
    const lunch = q.i % 3 === 0 ? k.shut : 0;
    trap(b, at.tip[0], at.tip[1], sag(q.a * 0.75 - Math.PI / 8, k.wilt), s, Math.max(lunch, sick ? 0.9 : 0, k.wilt * 0.5), k.v, sick);
    b.high(at.tip[1] - s);
  }
}

// ---------------------------------------------------------------- spider plant
function blade(b: Brush, x: number, y: number, a: number, len: number, w: number, bend: number, v: number, own = true) {
  const g1 = "#58a34b";
  const g2 = "#3f8439";
  const cream = b.green("#f1efcb");
  const paint = v === 3 ? undefined : (c: Ctx, at: (t: number, s: number) => P) => {
    c.strokeStyle = cream;
    if (v === 1) {
      for (const s of [-0.94, 0.94]) {
        c.lineWidth = w * 0.26;
        c.beginPath();
        for (let i = 0; i <= 12; i++) c.lineTo(...at(i / 12, s));
        c.stroke();
      }
    } else {
      c.lineWidth = w * 0.36;
      c.beginPath();
      for (let i = 0; i <= 12; i++) c.lineTo(...at(i / 12, 0));
      c.stroke();
    }
  };
  const o: Leaf = { x, y, a, len, w, shape: "strap", light: g1, dark: g2, bend, paint, vein: v === 3 ? "rgba(30,80,30,.4)" : undefined, shadow: 0.1 };
  return own ? b.leaf(o, 0.8) : leaf(b.c, { ...o, light: b.green(g1), dark: b.green(g2), shadow: 0 });
}
function spider(b: Brush) {
  const { c, k, r } = b;
  const e = ease(k.g, 0.1, 0.95);
  const curl = k.v === 2 ? 1.5 : 1;
  const n = Math.round(lerp(10, 30, e));
  const L = lerp(42, 104, e) * (k.v === 2 ? 0.74 : 1);
  const list = Array.from({ length: n }, (_, i) => ({ a: -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 2.7 + (r() - 0.5) * 0.24, s: 0.68 + r() * 0.4, d: r() }));
  list.sort((p, q) => p.d - q.d);
  const put = (q: (typeof list)[number]) => blade(b, Math.cos(q.a) * 7, 1, q.a + k.lean * 0.3, L * q.s, (5.5 + e * 3.4) * (1 - k.thin * 0.35), (0.34 + Math.abs(Math.cos(q.a)) * 0.5) * curl * (1 + k.thin * 0.3), k.v);
  list.slice(0, Math.ceil(n * 0.6)).forEach(put);
  const kids = Math.min(4, k.shoots);
  const arms = Math.max(kids, k.bloom > 0.05 ? 2 : 0);
  for (let i = 0; i < arms; i++) {
    const s = i % 2 ? -1 : 1;
    const end: P = [s * (84 + (i >> 1) * 22), 10 + i * 21];
    const arm = curve([s * 4, -6], [s * 26, -74 + i * 7], [end[0], -62 + i * 8], end, 20);
    stem(c, arm, 2.4, 1.6, b.green("#dcd08a"));
    if (i < kids) {
      for (let j = 0; j < 9; j++) blade(b, end[0], end[1], -Math.PI / 2 + (j - 4) * 0.42, 24 - Math.abs(j - 4) * 1.4, 4, 0.5 * curl, k.v, false);
      for (const q of [-4, 0, 4]) line(c, [[end[0] + q * 0.4, end[1] + 2], [end[0] + q, end[1] + 9]], 2, "#efe8cf");
      b.out.shoots.push([end[0], end[1] - 6]);
    }
    if (k.bloom > 0.05) for (const t of [0.5, 0.64, 0.8]) {
      const p = along(arm, t);
      petals(c, p[0], p[1] - 3, 6, 6 * k.bloom, 2.6, mix("#ffffff", "#a38f62", k.spent), mix("#eef0e2", "#917c50", k.spent), { squash: 0.85 });
      dot(c, p[0], p[1] - 3, 1.2, "#e9c93a");
      b.out.flowers.push([p[0], p[1] - 3]);
    }
  }
  list.slice(Math.ceil(n * 0.6)).forEach(put);
}

// ---------------------------------------------------------------- bonsai
const BON = [
  { bark: "#8b6f54", l: ["#74b04c", "#4f8c36"], size: 5.4, shape: "ovate" as const, fat: 1, gloss: 0.12 },
  { bark: "#a5937d", l: ["#4b9550", "#2d6e38"], size: 7.4, shape: "ovate" as const, fat: 1.35, gloss: 0.34 },
  { bark: "#9a8b76", l: ["#437a42", "#29592e"], size: 5.4, shape: "ovate" as const, fat: 1, gloss: 0.3 },
  { bark: "#947253", l: ["#7cba66", "#569a4c"], size: 8, shape: "round" as const, fat: 1.25, gloss: 0.38 },
];
function bonsai(b: Brush) {
  const { c, k, r } = b;
  const s = BON[k.v]!;
  const e = ease(k.g, 0.15, 1);
  const H = lerp(66, 128, e) * (1 + k.thin * 0.12);
  const W = lerp(9, 21, e) * s.fat;
  const flip = k.seed % 2 ? 1 : -1;
  const pts = curve([-6 * flip, 4], [34 * flip, -H * 0.34], [-40 * flip, -H * 0.62], [12 * flip + k.lean * 16, -H], 30);
  // Roots grip the soil, then the trunk narrows as it climbs.
  for (const q of [-1, -0.4, 0.5, 1]) stem(c, curve([-6 * flip + q * W * 0.3, -7], [-6 * flip + q * W * 0.7, -3], [-6 * flip + q * W * 1.1, 0], [-6 * flip + q * W * 1.55, 5], 8), W * 0.36, 1.6, lit(s.bark, -0.06));
  const pads: { x: number; y: number; w: number; h: number }[] = [];
  const spec: [number, number, number, number][] = [[0.36, 1, 50, 1], [0.52, -1, 46, 0.95], [0.72, 1, 36, 0.86], [0.86, -1, 26, 0.7], [1, 0, 0, 0.98]];
  const m = Math.round(lerp(3, 5, e));
  const use = m < 5 ? [spec[0]!, spec[1]!, spec[4]!].concat(m > 3 ? [spec[2]!] : []) : spec;
  for (const [t, side, reach, size] of use) {
    const p = along(pts, t);
    const d = side * flip;
    const end: P = [p[0] + d * reach * lerp(0.7, 1, e), p[1] - (side ? 9 : 4)];
    if (side) stem(c, curve(p, [p[0] + d * reach * 0.3, p[1] - 9], [end[0] - d * 12, end[1] + 6], end, 10), W * 0.34 * (1.2 - t * 0.5), 1.8, s.bark);
    pads.push({ x: end[0], y: end[1], w: lerp(23, 35, e) * size, h: lerp(12, 17.5, e) * size });
  }
  stem(c, pts, W, W * 0.26, s.bark);
  const rr = dice(k.seed + 2);
  c.save();
  c.globalAlpha = 0.45;
  for (let i = 0; i < 46; i++) {
    const t = rr() * 0.86;
    const p = along(pts, t);
    const q = along(pts, t + 0.05);
    const o = (rr() - 0.5) * lerp(W, W * 0.3, t) * 0.8;
    line(c, [[p[0] + o, p[1]], [q[0] + o * 0.92, q[1]]], 0.9, rr() > 0.5 ? lit(s.bark, -0.4) : lit(s.bark, 0.3));
  }
  c.restore();
  const [l1, l2] = s.l as [string, string];
  pads.sort((p, q) => p.y - q.y);
  let shoots = 0;
  pads.forEach((q, pi) => {
    const loose = 1 + k.wild * 0.22 - k.thin * 0.1;
    dot(c, q.x + 1, q.y + q.h * 0.34, q.w * 0.92 * loose, fade(b.green(lit(l2, -0.35)), 0.9 - k.thin * 0.5), q.h * 0.72);
    const count = Math.round(lerp(64, 118, e) * (q.w / 32) * (k.v === 3 ? 0.55 : k.v === 1 ? 0.75 : 1) * (1 - k.thin * 0.45));
    const bits = Array.from({ length: count }, () => {
      const a = r() * TAU;
      const z = Math.sqrt(r());
      return { x: Math.cos(a) * z, y: Math.sin(a) * z, r: r() };
    }).sort((x, y) => y.y - x.y);
    bits.forEach((o, i) => {
      const x = q.x + o.x * q.w * loose;
      const y = q.y - q.h * 0.2 + o.y * q.h * (o.y > 0 ? 0.62 : 1) * loose;
      const up = clamp(0.5 - o.y * 0.5 + (o.r - 0.5) * 0.3);
      const a = Math.atan2(o.y - 0.7, o.x) + (o.r - 0.5) * 1.2;
      const size = s.size * (0.85 + o.r * 0.5) * 1.2;
      const say = i % 9 === 0;
      const col = { x, y, a, len: size, w: size * (s.shape === "round" ? 0.9 : 0.62), shape: s.shape, light: lit(mix(l2, l1, up), up * 0.12), dark: lit(l2, up * 0.1 - 0.05), gloss: up > 0.6 ? s.gloss : 0, shadow: 0, rim: k.v === 3 && up > 0.6 ? "rgba(190,80,60,.55)" : undefined };
      if (say) b.leaf(col, 0.7);
      else leaf(c, { ...col, a: sag(col.a, k.wilt * 0.9), light: b.green(col.light, i), dark: b.green(col.dark, i), tip: k.crisp * o.r });
    });
    if (k.scorch > 0.15) for (let i = 0; i < 9; i++) dot(c, q.x + (r() - 0.5) * q.w * 1.5, q.y - r() * q.h, 2.4 * k.scorch, "#b98a4d", 1.8);
    if (k.v === 2 && k.g > 0.6) for (let i = 0; i < 4; i++) petals(c, q.x + (r() - 0.5) * q.w * 1.4, q.y - r() * q.h * 0.9, 5, 3.6, 2.6, "#ffffff", "#e9ede2", { shape: "round" });
    if (shoots < k.shoots) {
      shoots++;
      const d = pi % 2 ? 1 : -1;
      const from: P = [q.x + d * q.w * 0.5, q.y - q.h * 0.7];
      const end: P = [from[0] + d * 13, from[1] - 27];
      stem(c, curve(from, [from[0] + d * 3, from[1] - 10], [end[0] - d * 3, end[1] + 8], end, 8), 1.9, 1.1, b.green("#a0a85c"));
      for (let j = 1; j < 6; j++) {
        const p: P = [lerp(from[0], end[0], j / 5), lerp(from[1], end[1], j / 5)];
        for (const w of [-1, 1]) leaf(c, { x: p[0], y: p[1], a: -Math.PI / 2 + w * 1.05 + d * 0.3, len: s.size * 1.35, w: s.size * 0.85, shape: s.shape, light: b.green(lit(l1, 0.16)), dark: b.green(lit(l2, 0.16)), shadow: 0 });
      }
      b.out.shoots.push([end[0], end[1] + 6]);
      b.high(end[1]);
    }
    b.high(q.y - q.h - 6);
  });
}

const PAINT: Record<Kind, (b: Brush) => void> = { sunflower, tomato, strawberry, basil, cactus, orchid, monstera, flytrap, spider, bonsai };
export function paintPlant(c: Ctx, k: Look): Anchors {
  const b = new Brush(c, k);
  PAINT[k.kind](b);
  return b.out;
}
