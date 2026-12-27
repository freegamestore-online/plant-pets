/** The brushes every plant is painted with: colour, stems, leaves, petals. */
export type Ctx = CanvasRenderingContext2D;
export type P = [number, number];

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 until `a`, 1 from `b`, smooth between. */
export const ease = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** The same seed always paints the same plant. */
export function dice(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const hex = (c: number[]) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, t: number) => {
  if (t <= 0) return a;
  const [x, y] = [rgb(a), rgb(b)];
  return hex(x.map((v, i) => lerp(v, y[i]!, Math.min(1, t))));
};
export const lit = (c: string, k: number) => mix(c, k > 0 ? "#fff8dc" : "#0f1c14", Math.abs(k));
export const fade = (c: string, alpha: number) => `rgba(${rgb(c).join(",")},${alpha})`;

export function dot(c: Ctx, x: number, y: number, r: number, fill: string, ry = r, turn = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, Math.max(0, r), Math.max(0, ry), turn, 0, TAU);
  c.fill();
}

export function line(c: Ctx, pts: P[], w: number, colour: string) {
  c.strokeStyle = colour;
  c.lineWidth = w;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(...pts[0]!);
  for (const p of pts.slice(1)) c.lineTo(...p);
  c.stroke();
}

/** A point on a cubic curve. */
export const on = (a: P, b: P, d: P, e: P, t: number): P => {
  const u = 1 - t;
  const f = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * d[i] + t * t * t * e[i];
  return [f(0), f(1)];
};
export const curve = (a: P, b: P, d: P, e: P, n = 20): P[] => Array.from({ length: n + 1 }, (_, i) => on(a, b, d, e, i / n));

/** A round stem that narrows from w0 to w1, lit from the left. */
export function stem(c: Ctx, pts: P[], w0: number, w1: number, colour: string) {
  const n = pts.length - 1;
  if (n < 1) return;
  const l: P[] = [];
  const r: P[] = [];
  const m: P[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(n, i + 1)]!;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / d;
    const ny = -(b[0] - a[0]) / d;
    const w = lerp(w0, w1, i / n) / 2;
    const s = nx > 0 || (nx === 0 && ny > 0) ? -1 : 1; // l is always the lit side
    l.push([p[0] + nx * w * s, p[1] + ny * w * s]);
    r.push([p[0] - nx * w * s, p[1] - ny * w * s]);
    m.push([p[0] + nx * w * s * 0.25, p[1] + ny * w * s * 0.25]);
  });
  const fill = (x: P[], y: P[], f: string) => {
    c.fillStyle = f;
    c.beginPath();
    c.moveTo(...x[0]!);
    for (const p of x) c.lineTo(...p);
    for (const p of [...y].reverse()) c.lineTo(...p);
    c.closePath();
    c.fill();
  };
  fill(l, r, lit(colour, -0.22));
  fill(l, m, lit(colour, 0.1));
  dot(c, pts[n]![0], pts[n]![1], w1 / 2, lit(colour, -0.06));
}

export type Shape = "ovate" | "lance" | "heart" | "strap" | "round" | "monstera" | "lobed" | "spoon";
const WIDE: Record<Shape, (t: number) => number> = {
  ovate: (t) => Math.sin(Math.PI * t ** 0.78) ** 0.85,
  lance: (t) => Math.sin(Math.PI * t ** 0.62) ** 1.05,
  heart: (t) => (t < 0.02 ? 0.35 : Math.sin(Math.PI * (0.14 + 0.86 * t) ** 0.72) ** 0.8),
  strap: (t) => Math.min(1, 0.55 + t * 2) * Math.sqrt(Math.max(0, 1 - t ** 3.2)),
  round: (t) => Math.sin(Math.PI * t ** 0.85) ** 0.62,
  monstera: (t) => (t < 0.01 ? 0.3 : Math.sin(Math.PI * (0.16 + 0.84 * t) ** 0.7) ** 0.72),
  lobed: (t) => Math.sin(Math.PI * t ** 0.7) ** 0.85 * (0.78 + 0.22 * Math.cos(t * TAU * 3.2)),
  spoon: (t) => 0.16 + 0.84 * Math.sin(Math.PI * clamp((t - 0.12) / 0.88) ** 0.9) ** 0.7,
};

export interface Leaf {
  x: number;
  y: number;
  a: number; // direction, 0 is right and -PI/2 is up
  len: number;
  w: number; // whole width
  shape: Shape;
  light: string;
  dark: string;
  bend?: number; // how far the tip sinks, as a part of its length
  tilt?: number; // 1 faces us, 0 is edge on
  vein?: string;
  veins?: number;
  teeth?: number; // how many teeth along each side
  bite?: number; // and how deep
  slits?: number; // how deep a cheese plant's splits run
  holes?: number;
  tip?: number; // 0 to 1, how much of the tip is brown
  shadow?: number;
  gloss?: number;
  rim?: string;
  paint?: (c: Ctx, at: (t: number, side: number) => P) => void; // extra marks, kept inside the leaf
}

/** Paints one leaf and says where its middle and tip came out. */
export function leaf(c: Ctx, o: Leaf): { mid: P; tip: P } {
  const { len, shape, bend = 0, tilt = 1, teeth = 0, bite = 0.12, slits = 0 } = o;
  const dx = Math.cos(o.a);
  const dy = Math.sin(o.a);
  const p1: P = [o.x + dx * len * 0.5, o.y + dy * len * 0.5];
  const p2: P = [o.x + dx * len, o.y + dy * len + bend * len];
  const spine = (t: number): P => {
    const u = 1 - t;
    return [u * u * o.x + 2 * u * t * p1[0] + t * t * p2[0], u * u * o.y + 2 * u * t * p1[1] + t * t * p2[1]];
  };
  const wide = WIDE[shape];
  const back = shape === "heart" || shape === "monstera" ? len * 0.13 : 0;
  const N = shape === "monstera" ? 64 : teeth ? Math.max(24, teeth * 4) : 18;
  const at = (t: number, side: number): P => {
    const [px, py] = spine(t);
    const tx = (1 - t) * (p1[0] - o.x) + t * (p2[0] - p1[0]);
    const ty = (1 - t) * (p1[1] - o.y) + t * (p2[1] - p1[1]);
    const d = Math.hypot(tx, ty) || 1;
    const w = (wide(t) * o.w * tilt * side) / 2;
    const b = back && t < 0.3 ? back * (1 - t / 0.3) ** 1.5 * Math.min(1, Math.abs(side) * 1.6) : 0;
    return [px - (ty / d) * w - (tx / d) * b, py + (tx / d) * w - (ty / d) * b];
  };
  const edge = (side: number): P[] =>
    Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N;
      let k = 1;
      if (teeth && t > 0.08 && t < 0.98) k -= bite * (1 - ((t * teeth) % 1)) * 0.9;
      if (slits && t > 0.16 && t < 0.86) {
        const u = ((t - 0.16) / 0.7) * 5;
        const near = Math.abs((u % 1) - 0.5);
        k -= slits * 0.72 * clamp((0.17 - near) / 0.06);
      }
      return at(t, side * k);
    });
  // The half that faces the light is the upper one.
  const upper = dx >= 0 ? -1 : 1;
  const sides = [edge(upper), edge(-upper)];
  const mid = Array.from({ length: 15 }, (_, i) => spine(i / 14));
  const trace = (e: P[], close: P[]) => {
    c.moveTo(...e[0]!);
    for (const p of e) c.lineTo(...p);
    for (const p of [...close].reverse()) c.lineTo(...p);
    c.closePath();
  };
  const gaps = (side: number) => {
    const n = o.holes ?? 0;
    for (let i = 0; i < n; i++) {
      const t = 0.24 + (i / Math.max(1, n)) * 0.52;
      const [hx, hy] = at(t, side * 0.24);
      c.moveTo(hx + len * 0.05, hy);
      c.ellipse(hx, hy, len * 0.042, len * 0.02 * (0.4 + tilt * 0.6), o.a + side * 0.7, 0, TAU);
    }
  };

  if (o.shadow !== 0) {
    c.save();
    c.translate(len * 0.02 + 1.5, len * 0.035 + 2.5);
    c.fillStyle = `rgba(12,28,14,${o.shadow ?? 0.13})`;
    c.beginPath();
    trace(sides[0]!, sides[1]!);
    c.fill();
    c.restore();
  }
  const half = (e: P[], side: number, colour: string) => {
    const g = c.createLinearGradient(o.x, o.y, p2[0], p2[1]);
    g.addColorStop(0, lit(colour, -0.12));
    g.addColorStop(0.45, colour);
    const tip = o.tip ?? 0;
    if (tip > 0.02) {
      const from = clamp(0.97 - tip * 0.5, 0.46, 0.97);
      g.addColorStop(from, mix(colour, "#c9a24a", 0.5));
      g.addColorStop(Math.min(1, from + 0.05), "#8d6231");
      g.addColorStop(1, "#6e4a25");
    } else g.addColorStop(1, lit(colour, 0.08));
    c.fillStyle = g;
    c.beginPath();
    trace(e, mid);
    gaps(side);
    c.fill("evenodd");
  };
  half(sides[0]!, upper, o.light);
  half(sides[1]!, -upper, o.dark);

  if (o.paint || o.gloss) {
    c.save();
    c.beginPath();
    trace(sides[0]!, sides[1]!);
    gaps(1);
    gaps(-1);
    c.clip("evenodd");
    o.paint?.(c, at);
    if (o.gloss) {
      const a = at(0.2, upper * 0.5);
      const b = at(0.75, upper * 0.45);
      const m = at(0.45, upper * 0.62);
      c.strokeStyle = `rgba(255,255,240,${o.gloss})`;
      c.lineWidth = o.w * tilt * 0.13;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(...a);
      c.quadraticCurveTo(...m, ...b);
      c.stroke();
    }
    c.restore();
  }
  if (o.vein) {
    c.strokeStyle = o.vein;
    c.lineCap = "round";
    c.lineWidth = Math.max(0.5, o.w * tilt * 0.045);
    c.beginPath();
    c.moveTo(...mid[0]!);
    for (const p of mid.slice(0, 14)) c.lineTo(...p);
    c.stroke();
    const n = o.veins ?? 0;
    c.lineWidth = Math.max(0.35, o.w * tilt * 0.02);
    c.globalAlpha *= 0.75;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const t = 0.08 + (i / n) * 0.72;
      for (const s of [1, -1]) {
        c.moveTo(...spine(t));
        const q = at(t + 0.05, s * 0.45);
        c.quadraticCurveTo(...q, ...at(Math.min(0.97, t + 0.15), s * 0.84));
      }
    }
    c.stroke();
    c.globalAlpha /= 0.75;
  }
  if (o.rim) {
    c.strokeStyle = o.rim;
    c.lineWidth = Math.max(0.5, o.w * 0.025);
    c.beginPath();
    trace(sides[0]!, sides[1]!);
    c.stroke();
  }
  return { mid: spine(0.55), tip: p2 };
}

/** A ring of petals. */
export function petals(c: Ctx, x: number, y: number, n: number, len: number, w: number, light: string, dark: string, o: { squash?: number; turn?: number; shape?: Shape; vein?: string; jag?: () => number; bend?: number; veins?: number } = {}) {
  const { squash = 1, turn = 0, shape = "lance" } = o;
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU;
    const j = o.jag ? o.jag() : 0.5;
    leaf(c, { x: Math.cos(a) * len * 0.12, y: Math.sin(a) * len * 0.12, a: a + (j - 0.5) * 0.24, len: len * (0.88 + j * 0.2), w, shape, light: lit(light, (j - 0.5) * 0.16), dark: lit(dark, (j - 0.5) * 0.16), vein: o.vein, veins: o.veins, shadow: 0.1, bend: o.bend });
  }
  c.restore();
}
