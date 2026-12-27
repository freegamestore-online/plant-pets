/** Pots and the soil in them. (0, 0) is the middle of the soil, just as in plants.ts. */
import { type Ctx, clamp, dice, dot, lerp, line, lit, mix, TAU } from "./pen";
import type { Kind, Soil } from "./species";

export interface Pot {
  id: string;
  name: string;
  cost: number;
  base: string;
  trim: string;
}
export const POTS: Pot[] = [
  { id: "clay", name: "Clay", cost: 0, base: "#c4704a", trim: "#d98a62" },
  { id: "tray", name: "Bonsai tray", cost: 0, base: "#3f5d73", trim: "#547a94" },
  { id: "clear", name: "Clear", cost: 0, base: "#c9dde0", trim: "#e4f1f2" },
  { id: "white", name: "White", cost: 15, base: "#eceae3", trim: "#fbfaf6" },
  { id: "drip", name: "Blue peaks", cost: 20, base: "#e6d8c0", trim: "#2f6f9f" },
  { id: "dots", name: "Dots", cost: 20, base: "#e9a23b", trim: "#fff3d6" },
  { id: "stripe", name: "Stripes", cost: 25, base: "#f3ead9", trim: "#3f8f7a" },
  { id: "tin", name: "Tin can", cost: 25, base: "#aeb6ba", trim: "#d3dadd" },
  { id: "face", name: "Sleepy face", cost: 30, base: "#f0b7a4", trim: "#f8cdbf" },
  { id: "cat", name: "Cat", cost: 35, base: "#5b5a66", trim: "#76757f" },
  { id: "stone", name: "Speckled", cost: 40, base: "#d8d2c6", trim: "#e8e3d9" },
  { id: "gold", name: "Gold rim", cost: 60, base: "#2f4a41", trim: "#d9a93f" },
];
export const potOf = (id: string) => POTS.find((p) => p.id === id) ?? POTS[0]!;
/** Each size up is a little wider, as in a shop: 9, 12, 15 and 20 cm. */
export const POT_CM = [9, 12, 15, 20];
export const potScale = (size: number) => [0.8, 0.92, 1.04, 1.17][size] ?? 1;
export const potHeight = (kind: Kind, size: number) => (kind === "bonsai" ? 36 : 82) * potScale(size);

const SOIL: Record<Soil, [string, string]> = { multi: ["#4b3324", "#7d5f47"], gritty: ["#6e5a45", "#a8937a"], bark: ["#6a4127", "#9c6f4b"], bog: ["#5d5a34", "#8c8a5c"], bonsai: ["#8a5a3a", "#bb8c68"] };

export function paintPot(c: Ctx, o: { kind: Kind; style: string; size: number; soil: Soil; water: number; roots: number; crust: number; saucer?: boolean; name?: string }) {
  const p = potOf(o.style);
  const tray = o.kind === "bonsai";
  const s = potScale(o.size);
  const h = potHeight(o.kind, o.size);
  const top = (tray ? 74 : 50) * s;
  const low = (tray ? 62 : 35) * s;
  const lid = tray ? 7 * s : 17 * s; // depth of the rim band
  const ry = top * 0.17;
  const glass = o.style === "clear";
  const side = (hx: number, y: number) => lerp(top * 0.93, low, y / h) * hx;

  // Shadow and saucer.
  dot(c, 8, h + 2, low * 1.5, "rgba(40,28,20,.16)", 9 * s);
  if (!tray) {
    const wet = o.saucer && o.water > 0.5;
    dot(c, 0, h, low * 1.42, lit(glass ? "#b9ced1" : mix(p.base, "#8d7a66", 0.2), -0.12), 9.5 * s);
    dot(c, 0, h - 3, low * 1.42, lit(glass ? "#d3e4e6" : p.base, 0.12), 9 * s);
    dot(c, 0, h - 3, low * 1.28, wet ? "#9cc9d6" : lit(p.base, -0.1), 7.4 * s);
    if (wet) dot(c, -low * 0.7, h - 4, low * 0.25, "rgba(255,255,255,.6)", 1.6);
  } else {
    for (const x of [-0.78, 0.62]) {
      c.fillStyle = lit(p.base, -0.3);
      c.beginPath();
      c.roundRect(low * x, h - 3, 14 * s, 8, 3);
      c.fill();
    }
  }

  // The body.
  const body = () => {
    c.beginPath();
    c.moveTo(-side(1, 0), 0);
    if (tray) {
      c.bezierCurveTo(-top * 0.97, h * 0.7, -low * 1.02, h, -low * 0.86, h);
      c.lineTo(low * 0.86, h);
      c.bezierCurveTo(low * 1.02, h, top * 0.97, h * 0.7, side(1, 0), 0);
    } else {
      c.lineTo(-low, h - 5 * s);
      c.quadraticCurveTo(-low * 0.98, h, -low * 0.86, h + 1);
      c.quadraticCurveTo(0, h + 7 * s, low * 0.86, h + 1);
      c.quadraticCurveTo(low * 0.98, h, low, h - 5 * s);
      c.lineTo(side(1, 0), 0);
    }
    c.closePath();
  };
  const round = (col: string, a = 1) => {
    const g = c.createLinearGradient(-top, 0, top, 0);
    g.addColorStop(0, lit(col, -0.1));
    g.addColorStop(0.28, lit(col, 0.2));
    g.addColorStop(0.6, col);
    g.addColorStop(1, lit(col, -0.34));
    c.globalAlpha = a;
    return g;
  };
  const [wetC, dryC] = SOIL[o.soil];
  const earth = mix(dryC, wetC, clamp(o.water * 1.7));
  const rr = dice(o.size * 7 + 5);

  c.save();
  body();
  c.fillStyle = round(p.base);
  c.fill();
  c.clip();
  if (glass) {
    c.fillStyle = earth;
    c.fillRect(-top, 6 * s, top * 2, h);
    for (let i = 0; i < 46; i++) {
      const y = 10 * s + rr() * (h - 14 * s);
      dot(c, (rr() - 0.5) * 2 * side(1, y), y, 3 + rr() * 6, lit(earth, (rr() - 0.5) * 0.4), 2 + rr() * 3, rr() * 3);
    }
    const n = Math.round(clamp(o.roots) * 9);
    for (let i = 0; i < n; i++) {
      const x = (i / 9 - 0.45) * 2 * low;
      line(c, [[x * 0.5, 6], [x * 0.9, h * 0.35], [x + (rr() - 0.5) * 16, h * 0.65], [x * 0.9 + (rr() - 0.5) * 20, h * 0.93]], 3.4, o.water > 0.45 ? "#8fb27a" : "#c8d0c4");
    }
    const g = c.createLinearGradient(-top, 0, top, 0);
    g.addColorStop(0, "rgba(255,255,255,.35)");
    g.addColorStop(0.2, "rgba(255,255,255,.55)");
    g.addColorStop(0.32, "rgba(255,255,255,.05)");
    g.addColorStop(1, "rgba(30,50,55,.3)");
    c.fillStyle = g;
    c.fillRect(-top, 0, top * 2, h + 10);
  }
  if (o.style === "clay" && !tray) for (let i = 0; i < 14; i++) dot(c, (rr() - 0.5) * top * 2, lid + rr() * h, 5 + rr() * 9, `rgba(255,236,216,${0.03 + rr() * 0.07})`, 3 + rr() * 5);
  if (o.style === "drip") {
    c.fillStyle = round(p.trim);
    c.beginPath();
    c.moveTo(-top * 1.1, -4);
    for (let i = 0; i <= 10; i++) c.lineTo(-top + (i / 10) * top * 2, h * (0.34 + [0, 0.22, 0.05, 0.3, 0.1, 0.02, 0.26, 0.08, 0.32, 0.06, 0.12][i]!));
    c.lineTo(top * 1.1, -4);
    c.fill();
  }
  if (o.style === "dots") for (let y = 0; y < 5; y++) for (let x = -4; x < 5; x++) dot(c, (x + (y % 2) * 0.5) * 19 * s, (0.3 + y * 0.18) * h, 4 * s, p.trim);
  if (o.style === "stripe") for (let i = 0; i < 3; i++) {
    c.fillStyle = round(["#3f8f7a", "#e0884a", "#3f8f7a"][i]!);
    c.fillRect(-top, h * (0.34 + i * 0.2), top * 2, h * 0.1);
  }
  if (o.style === "tin") for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? "rgba(255,255,255,.28)" : "rgba(40,50,60,.13)";
    c.fillRect(-top, h * (0.28 + i * 0.09), top * 2, h * 0.045);
  }
  if (o.style === "stone") for (let i = 0; i < 70; i++) dot(c, (rr() - 0.5) * top * 2, rr() * h, 0.8 + rr() * 1.8, ["#8a8378", "#b56b4b", "#4f5a58"][i % 3]!);
  if (o.style === "face" || o.style === "cat") {
    const ink = o.style === "cat" ? "#f6e7b0" : "#7a3f36";
    const y = h * (tray ? 0.5 : 0.5);
    c.strokeStyle = ink;
    c.lineWidth = 2.3 * s;
    c.lineCap = "round";
    for (const d of [-1, 1]) {
      c.beginPath();
      c.arc(d * 15 * s, y, 5.5 * s, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
      if (o.style === "face") dot(c, d * 23 * s, y + 9 * s, 5 * s, "rgba(226,92,92,.4)", 3.4 * s);
      else for (const k of [-1, 1]) line(c, [[d * 17 * s, y + 11 * s + k * 1.5], [d * 30 * s, y + 10 * s + k * 5]], 1.1, ink);
    }
    if (o.style === "cat") dot(c, 0, y + 7 * s, 3 * s, "#eb9a9a", 2 * s);
    c.beginPath();
    c.arc(-3 * s, y + 9 * s, 3 * s, 0, Math.PI);
    c.arc(3 * s, y + 9 * s, 3 * s, Math.PI, 0, true);
    c.stroke();
  }
  c.restore();
  if (o.style === "cat" && !tray) for (const d of [-1, 1]) {
    c.fillStyle = lit(p.base, d < 0 ? 0.08 : -0.18);
    c.beginPath();
    c.moveTo(d * top * 0.98, 4 * s);
    c.lineTo(d * top * 0.94, -20 * s);
    c.lineTo(d * top * 0.5, -3 * s);
    c.fill();
  }

  // The rim, then the soil inside it.
  const rim = o.style === "gold" || o.style === "white" || o.style === "clay" || tray || glass ? p.trim : p.base;
  if (!glass) {
    c.fillStyle = "rgba(20,14,10,.2)";
    c.beginPath();
    c.ellipse(0, lid + 1.5, top * 0.93, ry * 0.8, 0, 0, Math.PI);
    c.lineTo(-top * 0.93, lid - 3);
    c.lineTo(top * 0.93, lid - 3);
    c.fill();
  }
  c.fillStyle = round(o.style === "drip" ? p.trim : rim, glass ? 0.55 : 1);
  c.beginPath();
  c.moveTo(-top, 0);
  c.lineTo(-top * 0.97, lid - 3 * s);
  c.quadraticCurveTo(0, lid + ry * 1.1, top * 0.97, lid - 3 * s);
  c.lineTo(top, 0);
  c.ellipse(0, 0, top, ry, 0, 0, Math.PI);
  c.fill();
  c.globalAlpha = 1;
  dot(c, 0, 0, top, lit(o.style === "drip" ? p.trim : rim, 0.24), ry);
  dot(c, 0, 1, top * 0.9, lit(earth, -0.45), ry * 0.84);
  dot(c, 0, 2.4, top * 0.89, earth, ry * 0.76);
  const bits = o.soil === "bark" ? 34 : 46;
  for (let i = 0; i < bits; i++) {
    const a = rr() * TAU;
    const z = Math.sqrt(rr());
    const x = Math.cos(a) * z * top * 0.82;
    const y = 2.4 + Math.sin(a) * z * ry * 0.6;
    const q = rr();
    if (o.soil === "bark") dot(c, x, y, 3.4 + q * 5, lit(earth, (q - 0.4) * 0.5), 2 + q * 1.8, q * 3);
    else if (o.soil === "gritty" || o.soil === "bonsai") dot(c, x, y, 1.3 + q * 1.9, i % 3 ? lit(earth, (q - 0.4) * 0.6) : o.soil === "gritty" ? "#d3cabb" : "#a5694a", 1 + q);
    else dot(c, x, y, 1 + q * 2.4, lit(earth, (q - 0.55) * 0.45), 0.8 + q * 1.1);
  }
  if (o.soil === "bog") for (let i = 0; i < 12; i++) dot(c, (rr() - 0.5) * top * 1.5, 2 + (rr() - 0.5) * ry, 4, "#86a24c", 2);
  if (o.crust > 0.25) for (let i = 0; i < 26 * o.crust; i++) dot(c, (rr() - 0.5) * top * 1.55, 2 + (rr() - 0.5) * ry * 1.1, 1.5 + rr() * 2, "rgba(255,255,250,.8)", 1.1);
  if (o.water > 0.86) dot(c, -top * 0.2, 3, top * 0.52, "rgba(170,205,225,.5)", ry * 0.4);
  if (o.roots > 0.9 && !tray) for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 11 * s;
    line(c, [[x, h - 1], [x + (rr() - 0.5) * 14, h + 5], [x + (rr() - 0.5) * 30, h + 7]], 1.8, "#efe5cf");
  }
}
