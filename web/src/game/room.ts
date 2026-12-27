/** The window your plant stands at, through the day and the year. */
import { type Ctx, clamp, dice, dot, ease, lerp, line, lit, mix, TAU } from "./pen";
import type { Spot } from "./species";

export const WALLS: Record<string, { name: string; cost: number; top: string; low: string }> = {
  cream: { name: "Cream", cost: 0, top: "#f3e7d2", low: "#ead9bd" },
  sage: { name: "Sage", cost: 25, top: "#cfdcc6", low: "#bccdb2" },
  sky: { name: "Sky", cost: 25, top: "#cfe2ea", low: "#b9d2de" },
  peach: { name: "Peach", cost: 25, top: "#f6d3bf", low: "#ecc0a8" },
  leaf: { name: "Leaves", cost: 45, top: "#dfe8d3", low: "#cfdcc0" },
  night: { name: "Midnight", cost: 45, top: "#48587a", low: "#3b4966" },
};
export interface Room {
  w: number;
  h: number;
  sill: number; // y where the pots stand
  spot: Spot;
  season: number;
  hour: number;
  wall: string;
  out: string[]; // things on show
}
/** How much daylight there is, from 0 to 1. */
export const day = (h: number) => ease(h, 5.2, 7.6) * (1 - ease(h, 18, 20.6));

const SKY: [string, string][] = [["#9fd3f0", "#e6f5f3"], ["#79c1f0", "#dff3f7"], ["#b3cfdd", "#f6e6cf"], ["#c3d3df", "#eef1f2"]];
const HILL = ["#8cc070", "#79b45c", "#c2a558", "#b9c4b6"];

export function paintRoom(c: Ctx, o: Room) {
  const { w, h, sill } = o;
  const d = day(o.hour);
  const wall = WALLS[o.wall] ?? WALLS.cream!;
  const shade = o.spot === "shade";
  const g = c.createLinearGradient(0, 0, 0, sill);
  g.addColorStop(0, wall.top);
  g.addColorStop(1, wall.low);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const r = dice(9);
  if (o.wall === "leaf") for (let i = 0; i < (w * sill) / 2600; i++) {
    const [x, y, a] = [r() * w, r() * sill, r() * TAU];
    for (const k of [-0.5, 0, 0.5]) dot(c, x + Math.cos(a + k) * 9, y + Math.sin(a + k) * 9, 8, "#b3c79c", 3, a + k);
  }
  if (o.wall === "night") for (let i = 0; i < (w * sill) / 1500; i++) dot(c, r() * w, r() * sill, 0.8 + r() * 1.3, "#f1e3a8");

  // The window. On the shady shelf it is across the room.
  const wide = w > h * 1.15;
  const W = shade ? Math.min(w * 0.3, h * 0.36) : Math.min(w * (wide ? 0.7 : 0.88), h * 1.25);
  const x0 = shade ? w * 0.05 : (w - W) / 2;
  const y0 = shade ? sill * 0.2 : Math.max(8, sill * 0.07);
  const y1 = shade ? sill * 0.62 : sill - 12;
  c.save();
  c.beginPath();
  c.rect(x0, y0, W, y1 - y0);
  c.clip();
  view(c, o, x0, y0, W, y1 - y0, d);
  c.restore();
  const paint = o.wall === "night" ? "#dfe3ea" : "#fffdf8";
  const f = shade ? 5 : 9;
  const bar = (x: number, y: number, bw: number, bh: number) => {
    c.fillStyle = "rgba(70,50,30,.18)";
    c.fillRect(x + 1.5, y + 2, bw, bh);
    c.fillStyle = paint;
    c.fillRect(x, y, bw, bh);
  };
  bar(x0 + W / 2 - f * 0.3, y0, f * 0.6, y1 - y0);
  bar(x0, y0 + (y1 - y0) * 0.36, W, f * 0.55);
  bar(x0 - f, y0 - f, W + f * 2, f);
  bar(x0 - f, y0, f, y1 - y0);
  bar(x0 + W, y0, f, y1 - y0);
  if (shade) bar(x0 - f * 2, y1, W + f * 4, f * 1.4);

  if (o.spot === "bright") {
    // A thin curtain that lets light through and stops the burn.
    c.save();
    c.beginPath();
    c.rect(x0 - f, y0 - f, W + f * 2, y1 - y0 + f);
    c.clip();
    c.fillStyle = "rgba(255,253,246,.56)";
    c.fillRect(x0 - f, y0, W + f * 2, y1 - y0);
    const n = 15;
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) / n) * W;
      const fold = c.createLinearGradient(x - W / n / 2, 0, x + W / n / 2, 0);
      fold.addColorStop(0, "rgba(190,176,150,.2)");
      fold.addColorStop(0.5, "rgba(255,255,255,.34)");
      fold.addColorStop(1, "rgba(190,176,150,.2)");
      c.fillStyle = fold;
      c.fillRect(x - W / n / 2, y0, W / n, y1 - y0);
    }
    c.restore();
    line(c, [[x0 - f * 2, y0 - 4], [x0 + W + f * 2, y0 - 4]], 4, "#b98f5a");
  } else if (!shade) {
    for (const s of [-1, 1]) {
      const cx = s < 0 ? x0 - f : x0 + W + f;
      const cw = Math.min(W * 0.13, 46);
      c.fillStyle = "#e9b9a0";
      c.beginPath();
      c.moveTo(cx - s * -4, y0 - 6);
      c.lineTo(cx - s * cw, y0 - 6);
      c.quadraticCurveTo(cx - s * cw * 0.9, sill * 0.5, cx - s * cw * 0.3, sill * 0.64);
      c.quadraticCurveTo(cx - s * cw * 0.7, sill * 0.8, cx - s * cw * 0.75, y1);
      c.lineTo(cx - s * -4, y1);
      c.fill();
      for (let i = 1; i < 4; i++) line(c, [[cx - s * cw * 0.25 * i, y0 - 6], [cx - s * cw * 0.1 * i, sill * 0.62]], 1.4, "rgba(150,80,60,.22)");
    }
    line(c, [[x0 - f * 2.4, y0 - 6], [x0 + W + f * 2.4, y0 - 6]], 4, "#b98f5a");
  }
  if (shade) shelf(c, w, sill, r);

  // The sill or shelf the pots stand on.
  const lip = Math.max(16, (h - sill) * 0.3);
  const front = sill + (h - sill) * 0.62;
  const wood = c.createLinearGradient(0, sill - 16, 0, front);
  wood.addColorStop(0, "#d3a873");
  wood.addColorStop(1, "#e3bd89");
  c.fillStyle = wood;
  c.fillRect(0, sill - 16, w, h);
  for (let i = 0; i < 9; i++) line(c, [[r() * w * 0.4, sill - 12 + r() * (front - sill)], [w * (0.5 + r() * 0.5), sill - 12 + r() * (front - sill)]], 1, "rgba(130,85,45,.14)");
  c.fillStyle = "#b98955";
  c.fillRect(0, front, w, h - front);
  c.fillStyle = "rgba(255,240,215,.45)";
  c.fillRect(0, front, w, 2.5);
  c.fillStyle = "rgba(60,35,15,.12)";
  c.fillRect(0, front + lip, w, h);

  // Sunshine across everything.
  if (o.spot === "sun" && d > 0.1) {
    c.save();
    c.globalCompositeOperation = "soft-light";
    const low = o.season === 3 ? 0.55 : 0.85;
    for (let i = 0; i < 2; i++) {
      const sx = x0 + W * (0.12 + i * 0.5);
      const slant = W * lerp(0.45, -0.2, clamp((o.hour - 6) / 13));
      const b = c.createLinearGradient(sx, y0, sx + slant, h);
      b.addColorStop(0, `rgba(255,240,170,${0.95 * d * low})`);
      b.addColorStop(1, `rgba(255,226,140,${0.35 * d * low})`);
      c.fillStyle = b;
      c.beginPath();
      c.moveTo(sx, y0);
      c.lineTo(sx + W * 0.34, y0);
      c.lineTo(sx + W * 0.42 + slant, h);
      c.lineTo(sx - W * 0.08 + slant, h);
      c.fill();
    }
    c.restore();
  }
}
/** Laid over the plants too, so that evening and shade fall on everything. */
export function paintDusk(c: Ctx, o: Room) {
  const d = day(o.hour);
  const lit1 = o.out.includes("lamp") || o.out.includes("lights");
  const night = (1 - d) * (lit1 ? 0.4 : 0.55);
  if (night > 0.02) {
    c.fillStyle = `rgba(26,34,72,${night})`;
    c.fillRect(0, 0, o.w, o.h);
  }
  const gold = ease(o.hour, 16, 18.4) * (1 - ease(o.hour, 18.8, 20));
  if (gold > 0.02) {
    c.fillStyle = `rgba(255,150,70,${gold * 0.14})`;
    c.fillRect(0, 0, o.w, o.h);
  }
  if (o.spot === "shade") {
    const g = c.createLinearGradient(0, 0, o.w, 0);
    g.addColorStop(0, "rgba(40,44,70,.06)");
    g.addColorStop(1, "rgba(40,44,70,.3)");
    c.fillStyle = g;
    c.fillRect(0, 0, o.w, o.h);
  }
}

function view(c: Ctx, o: Room, x: number, y: number, W: number, H: number, d: number) {
  const s = o.season;
  const r = dice(31);
  const dusk = clamp(1 - Math.abs(o.hour - 18.6) / 1.7) + clamp(1 - Math.abs(o.hour - 6.4) / 1.3) * 0.7;
  const top = mix(mix("#1c2650", SKY[s]![0], d), "#c583a0", dusk * 0.45);
  const low = mix(mix("#33406e", SKY[s]![1], d), "#ffc08a", dusk * 0.75);
  const g = c.createLinearGradient(0, y, 0, y + H * 0.8);
  g.addColorStop(0, top);
  g.addColorStop(1, low);
  c.fillStyle = g;
  c.fillRect(x, y, W, H);
  if (d < 0.4) for (let i = 0; i < 34; i++) dot(c, x + r() * W, y + r() * H * 0.6, 0.6 + r(), `rgba(255,250,220,${(0.4 - d) * 2})`);
  const day01 = (o.hour - 5.5) / 14;
  if (day01 > 0 && day01 < 1) {
    const sx = x + W * (0.08 + day01 * 0.84);
    const sy = y + H * (0.62 - Math.sin(day01 * Math.PI) * (s === 3 ? 0.3 : 0.5));
    const glow = c.createRadialGradient(sx, sy, 2, sx, sy, W * 0.22);
    glow.addColorStop(0, "rgba(255,246,190,.95)");
    glow.addColorStop(0.18, "rgba(255,240,170,.55)");
    glow.addColorStop(1, "rgba(255,240,170,0)");
    c.fillStyle = glow;
    c.fillRect(x, y, W, H);
  } else {
    const mx = x + W * 0.72;
    dot(c, mx, y + H * 0.2, W * 0.045, "#f7f0cf");
    dot(c, mx + W * 0.018, y + H * 0.19, W * 0.04, top);
  }
  const cloud = `rgba(255,255,255,${0.2 + d * 0.55})`;
  for (const [cx, cy, k] of [[0.22, 0.2, 1], [0.7, 0.3, 0.75], [0.5, 0.1, 0.6]] as const) for (const [ox, oy, q] of [[0, 0, 1], [-0.9, 0.25, 0.7], [0.95, 0.2, 0.75], [0.4, -0.35, 0.7]] as const) dot(c, x + W * (cx + ox * 0.055 * k), y + H * cy + oy * W * 0.05 * k, W * 0.06 * k * q, cloud, W * 0.036 * k * q);
  const land = (col: string) => mix("#1d2c3c", mix(col, "#f0a977", dusk * 0.25), 0.3 + d * 0.7);
  const hill = (base: number, amp: number, k: number, col: string) => {
    c.fillStyle = land(col);
    c.beginPath();
    c.moveTo(x, y + H);
    for (let i = 0; i <= 24; i++) c.lineTo(x + (i / 24) * W, y + H * (base + Math.sin(i * 0.3 * k + k * 2) * amp));
    c.lineTo(x + W, y + H);
    c.fill();
  };
  hill(0.6, 0.045, 1, mix(HILL[s]!, SKY[s]![1], 0.45));
  hill(0.69, 0.03, 1.7, mix(HILL[s]!, SKY[s]![1], 0.15));
  // A tree that keeps the year.
  const tx = x + W * 0.17;
  const ty = y + H * 0.8;
  const T = Math.min(W, H) * 0.3;
  line(c, [[tx, ty], [tx, ty - T * 0.7]], T * 0.09, land("#7a5a42"));
  for (const [dx, dy] of [[-0.3, -0.95], [0.3, -1], [0.05, -1.15], [-0.17, -0.75], [0.22, -0.72]] as const) line(c, [[tx, ty - T * 0.45], [tx + dx * T, ty + dy * T]], T * 0.035, land("#7a5a42"));
  if (s < 3) {
    const cols = [["#8ccb6a", "#f6c6d6"], ["#5fa84e", "#7cc05f"], ["#e08a3a", "#d9b03f"]][s]!;
    for (let i = 0; i < 44; i++) {
      const a = r() * TAU;
      const z = Math.sqrt(r());
      dot(c, tx + Math.cos(a) * z * T * 0.5, ty - T * 0.95 + Math.sin(a) * z * T * 0.4, T * (0.07 + r() * 0.05), land(cols[r() < (s ? 0.45 : 0.4) ? 1 : 0]!));
    }
  }
  hill(0.81, 0.014, 2.3, HILL[s]!);
  if (s < 2) for (let i = 0; i < 22; i++) dot(c, x + r() * W, y + H * (0.86 + r() * 0.12), 1.5 + r() * 1.6, land(["#fff", "#f6d558", "#ee8fa8"][i % 3]!));
  if (s === 3) {
    c.fillStyle = "rgba(255,255,255,.35)";
    for (const [fx, fy] of [[0, 0], [W, 0], [0, H], [W, H]] as const) dot(c, x + fx, y + fy, W * 0.16, "rgba(255,255,255,.34)", H * 0.12);
  }
}

/** Books and a clock, for the wall away from the window. */
function shelf(c: Ctx, w: number, sill: number, r: () => number) {
  const x = w * 0.5;
  const y = sill * 0.34;
  const W = w * 0.44;
  c.fillStyle = "#b98955";
  c.fillRect(x, y, W, 7);
  c.fillStyle = "rgba(60,35,15,.16)";
  c.fillRect(x, y + 7, W, 5);
  let bx = x + 8;
  const cols = ["#c65b4a", "#e2a93f", "#4f8a86", "#54678f", "#a9688f", "#7d9b58"];
  for (let i = 0; bx < x + W - 40; i++) {
    const bw = 7 + r() * 8;
    const bh = sill * (0.1 + r() * 0.06);
    c.fillStyle = cols[i % cols.length]!;
    c.fillRect(bx, y - bh, bw, bh);
    c.fillStyle = lit(cols[i % cols.length]!, 0.35);
    c.fillRect(bx + 1.5, y - bh * 0.8, bw - 3, 2);
    bx += bw + 1;
  }
  dot(c, x + W - 20, y - 15, 14, "#f8f3e6");
  line(c, [[x + W - 20, y - 15], [x + W - 20, y - 24]], 2, "#5a4a3c");
  line(c, [[x + W - 20, y - 15], [x + W - 14, y - 12]], 2, "#5a4a3c");
}

/** Bought things that stand about. `t` is seconds, for the ones that twinkle. */
export function paintDecor(c: Ctx, o: Room, t: number) {
  const { w, sill, out } = o;
  const k = clamp(o.h / 460, 0.7, 1.25);
  const night = 1 - day(o.hour);
  if (out.includes("lights")) {
    const pts = Array.from({ length: 15 }, (_, i) => [(i / 14) * w, 10 + Math.sin(((i % 5) / 5) * Math.PI) * 15] as [number, number]);
    line(c, pts, 1.4, "#5c6b52");
    pts.forEach(([x, y], i) => {
      const on = 0.65 + Math.sin(t * 2 + i * 1.7) * 0.35;
      if (night > 0.2) dot(c, x, y + 4, 11, `rgba(255,214,120,${0.3 * on * night})`);
      dot(c, x, y + 4, 3.4, mix("#e6c47a", "#fff2b8", on), 4.4);
    });
  }
  if (out.includes("lamp")) {
    const x = w * 0.5;
    line(c, [[x, 0], [x, 12 * k]], 3, "#59636b");
    c.fillStyle = "#59636b";
    c.beginPath();
    c.roundRect(x - 62 * k, 10 * k, 124 * k, 9 * k, 4);
    c.fill();
    c.fillStyle = "#fff6ff";
    c.fillRect(x - 56 * k, 18 * k, 112 * k, 3);
    const g = c.createLinearGradient(0, 20 * k, 0, sill);
    g.addColorStop(0, "rgba(255,238,250,.42)");
    g.addColorStop(1, "rgba(255,238,250,0)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - 56 * k, 20 * k);
    c.lineTo(x + 56 * k, 20 * k);
    c.lineTo(x + 130 * k, sill);
    c.lineTo(x - 130 * k, sill);
    c.fill();
  }
  if (out.includes("gnome")) {
    c.save();
    c.translate(w - 30 * k, sill + 22 * k);
    c.scale(k, k);
    dot(c, 2, 1, 17, "rgba(40,28,20,.18)", 4);
    dot(c, 0, -13, 13, "#4f7fae", 14);
    dot(c, 0, -29, 9, "#f3c9a8");
    dot(c, 0, -20, 9, "#fbf8f0", 12);
    c.fillStyle = "#d2463c";
    c.beginPath();
    c.moveTo(-11, -32);
    c.quadraticCurveTo(-2, -48, 5, -63);
    c.quadraticCurveTo(9, -44, 11, -32);
    c.fill();
    dot(c, 0, -28, 2.6, "#e8a184");
    dot(c, -4, -31, 1.2, "#3a2a20");
    dot(c, 4, -31, 1.2, "#3a2a20");
    c.restore();
  }
  if (out.includes("frog")) {
    c.save();
    c.translate(28 * k, sill + 24 * k);
    c.scale(k, k);
    dot(c, 2, 1, 18, "rgba(40,28,20,.18)", 4);
    dot(c, -12, -4, 8, "#5f9d4a", 5);
    dot(c, 12, -4, 8, "#5f9d4a", 5);
    dot(c, 0, -11, 14, "#74b557", 12);
    for (const d of [-1, 1]) {
      dot(c, d * 7, -22, 5, "#74b557");
      dot(c, d * 7, -23, 2.6, "#fff");
      dot(c, d * 7, -23, 1.4, "#222");
    }
    c.strokeStyle = "#3d6d31";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, -15, 7, 0.2, Math.PI - 0.2);
    c.stroke();
    c.restore();
  }
}
