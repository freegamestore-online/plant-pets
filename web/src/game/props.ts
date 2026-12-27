/** The small moving things: tools, insects and visitors. Each is drawn round (0, 0). */
import { type Ctx, clamp, dot, line, lit, type P, TAU } from "./pen";
import type { Pest } from "./species";

const at = (c: Ctx, x: number, y: number, size: number, turn: number, f: () => void) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(size, size);
  f();
  c.restore();
};

/** A watering can. Its spout ends near (-46, -6). */
export function paintCan(c: Ctx, x: number, y: number, tilt: number, size = 1, rain = false) {
  const body = rain ? "#4f86b5" : "#3f8f7a";
  at(c, x, y, size, -tilt, () => {
    line(c, [[-14, 12], [-34, 0], [-46, -10]], 7, lit(body, -0.1));
    dot(c, -47, -11, 8, lit(body, 0.15), 4, -0.85);
    c.strokeStyle = lit(body, -0.15);
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(20, 2, 15, 18, 0, -1.4, 1.5);
    c.stroke();
    c.fillStyle = body;
    c.beginPath();
    c.moveTo(-17, -12);
    c.lineTo(19, -12);
    c.lineTo(23, 24);
    c.lineTo(-21, 24);
    c.closePath();
    c.fill();
    dot(c, 1, 24, 22, lit(body, -0.12), 5);
    dot(c, 1, -12, 18, lit(body, 0.25), 4.5);
    dot(c, 1, -12, 14, "#24473f", 3);
    c.fillStyle = "rgba(255,255,255,.25)";
    c.fillRect(-12, -5, 5, 24);
    if (rain) paintDrop(c, 5, 8, 7, "#dff0fb");
  });
}
export function paintDrop(c: Ctx, x: number, y: number, r: number, fill = "#5fb2e2") {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x, y - r * 1.7);
  c.bezierCurveTo(x + r * 0.5, y - r * 0.8, x + r, y - r * 0.2, x + r, y + r * 0.25);
  c.arc(x, y + r * 0.25, r, 0, Math.PI);
  c.bezierCurveTo(x - r, y - r * 0.2, x - r * 0.5, y - r * 0.8, x, y - r * 1.7);
  c.fill();
  dot(c, x - r * 0.35, y + r * 0.2, r * 0.22, "rgba(255,255,255,.75)", r * 0.35);
}

const eyes = (c: Ctx, x: number, y: number, gap: number, r: number) => {
  for (const s of [-1, 1]) {
    dot(c, x + s * gap, y, r, "#221d1b");
    dot(c, x + s * gap - r * 0.3, y - r * 0.35, r * 0.35, "#fff");
  }
};
const legs = (c: Ctx, n: number, w: number, h: number, colour: string, t: number) => {
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) line(c, [[s * w * 0.6, -h * 0.4 + (i / Math.max(1, n - 1)) * h * 0.9], [s * w * 1.35, -h * 0.45 + (i / Math.max(1, n - 1)) * h * 1.1 + Math.sin(t * 9 + i * 2) * 0.8]], 1.3, colour);
};
export function paintPest(c: Ctx, pest: Pest, x: number, y: number, size: number, t: number) {
  at(c, x, y, size, Math.sin(t * 1.3 + x) * 0.3, () => {
    if (pest === "greenfly") {
      legs(c, 3, 5, 9, "#5b7d2c", t);
      dot(c, 0, 1.5, 5.6, "#a6cf52", 7);
      dot(c, -1.6, -1, 1.7, "#cfe88c", 2.6);
      line(c, [[-2, -7], [-4, -12]], 1, "#5b7d2c");
      line(c, [[2, -7], [4, -12]], 1, "#5b7d2c");
      eyes(c, 0, -4, 2.3, 1.5);
    } else if (pest === "whitefly") {
      const f = Math.sin(t * 16) * 0.16;
      dot(c, -4.4, 1, 6.6, "#ffffff", 3.7, 1 + f);
      dot(c, 4.4, 1, 6.6, "#f3f3f0", 3.7, -1 - f);
      dot(c, 0, 0, 2.7, "#e8c95a", 6.4);
      eyes(c, 0, -4.4, 1.8, 1.3);
    } else if (pest === "mealybug") {
      for (let i = 0; i < 9; i++) dot(c, Math.cos((i / 9) * TAU) * 5.4, Math.sin((i / 9) * TAU) * 6.4, 2.9, "#f7f6f1");
      dot(c, 0, 0, 5.6, "#eceae2", 6.9);
      for (const k of [-3, 0, 3]) line(c, [[-3.6, k], [3.6, k]], 0.9, "#cfcabd");
      eyes(c, 0, -5, 2, 1.3);
    } else if (pest === "slug") {
      c.fillStyle = "#a98458";
      c.beginPath();
      c.moveTo(-13, 5);
      c.bezierCurveTo(-8, -2, 0, -7, 8, -4);
      c.bezierCurveTo(13, -2, 13, 5, 10, 5);
      c.closePath();
      c.fill();
      dot(c, 1, -1.5, 5.5, "#8d6b43", 3.2, -0.15);
      line(c, [[9, -3], [10, -9]], 1.4, "#a98458");
      line(c, [[6, -4], [6, -10]], 1.4, "#a98458");
      dot(c, 10, -9.6, 1.6, "#221d1b");
      dot(c, 6, -10.6, 1.6, "#221d1b");
    } else {
      legs(c, 4, 4.6, 8, "#8b2f1f", t);
      dot(c, 0, 0, 5.2, "#d2502f", 6);
      dot(c, -1.4, -1.6, 1.5, "#f08a66", 2);
      eyes(c, 0, -3.4, 2, 1.3);
    }
  });
}
export function paintBee(c: Ctx, x: number, y: number, size: number, t: number, left = false) {
  at(c, x, y, size, 0, () => {
    if (left) c.scale(-1, 1);
    const f = Math.sin(t * 60) * 0.35;
    dot(c, -3, -9, 6, "rgba(225,240,250,.85)", 9, -0.5 + f);
    dot(c, 4, -9, 6, "rgba(240,248,252,.9)", 9, 0.4 - f);
    dot(c, 0, 0, 12, "#f2b632", 8.4);
    c.save();
    c.beginPath();
    c.ellipse(0, 0, 12, 8.4, 0, 0, TAU);
    c.clip();
    c.fillStyle = "#3a2a1a";
    c.fillRect(-7, -9, 4, 18);
    c.fillRect(0, -9, 4, 18);
    c.restore();
    line(c, [[-12, 0], [-15, 1]], 2, "#3a2a1a");
    dot(c, 8, -1.8, 1.7, "#221d1b");
    dot(c, 7.5, -2.4, 0.6, "#fff");
    line(c, [[9, -7], [12, -11]], 1.2, "#3a2a1a");
  });
}
export function paintButterfly(c: Ctx, x: number, y: number, size: number, t: number) {
  at(c, x, y, size, Math.sin(t * 1.5) * 0.25, () => {
    const f = 0.35 + Math.abs(Math.sin(t * 7)) * 0.65;
    for (const s of [-1, 1]) {
      dot(c, s * 9 * f, -5, 9 * f, "#e8743a", 10, s * 0.4);
      dot(c, s * 7 * f, 6, 6.5 * f, "#f2a24c", 7, -s * 0.4);
      dot(c, s * 11 * f, -7, 2.6 * f, "#fff2d2", 3);
    }
    dot(c, 0, 0, 1.8, "#3a2a1a", 9);
    line(c, [[0, -8], [-4, -14]], 1, "#3a2a1a");
    line(c, [[0, -8], [4, -14]], 1, "#3a2a1a");
  });
}
export function paintLadybird(c: Ctx, x: number, y: number, size: number, turn = 0) {
  at(c, x, y, size, turn, () => {
    dot(c, 0, -7, 5, "#221d1b", 4);
    dot(c, -2, -8.4, 1.1, "#fff");
    dot(c, 2, -8.4, 1.1, "#fff");
    dot(c, 0, 0, 8.6, "#d63a2c", 8);
    line(c, [[0, -7], [0, 8]], 1.4, "#221d1b");
    for (const [a, b] of [[-4, -2], [4, -2], [-3.6, 3.4], [3.6, 3.4]] as P[]) dot(c, a, b, 1.7, "#221d1b");
    dot(c, -3.4, -4.4, 1.6, "rgba(255,255,255,.4)", 1.1);
  });
}
export function paintFly(c: Ctx, x: number, y: number, size: number, t: number) {
  at(c, x, y, size, 0, () => {
    const f = Math.sin(t * 50) * 0.3;
    dot(c, -5, -4, 6, "rgba(215,225,230,.85)", 3, 0.6 + f);
    dot(c, 5, -4, 6, "rgba(215,225,230,.85)", 3, -0.6 - f);
    dot(c, 0, 0, 4, "#3b4048", 6);
    dot(c, -2.4, -5, 2.2, "#a33d32");
    dot(c, 2.4, -5, 2.2, "#a33d32");
  });
}
/** A cat's face and one busy paw, coming up from behind the sill. `up` is 0 to 1. */
export function paintCat(c: Ctx, x: number, y: number, size: number, t: number, up: number) {
  at(c, x, y + (1 - up) * 70 * size, size, 0, () => {
    const fur = "#e39a4e";
    for (const s of [-1, 1]) {
      c.fillStyle = fur;
      c.beginPath();
      c.moveTo(s * 9, -22);
      c.lineTo(s * 25, -39);
      c.lineTo(s * 27, -10);
      c.closePath();
      c.fill();
      c.fillStyle = "#f3b9a6";
      c.beginPath();
      c.moveTo(s * 14, -22);
      c.lineTo(s * 22, -32);
      c.lineTo(s * 24, -15);
      c.closePath();
      c.fill();
    }
    dot(c, 0, 0, 29, fur, 25);
    for (const k of [-7, 0, 7]) line(c, [[k, -24], [k * 0.8, -15]], 3, "#c27a33");
    dot(c, 0, 9, 14, "#fbeedd", 10);
    for (const s of [-1, 1]) {
      dot(c, s * 11, -3, 6.4, "#cfe08a", 7);
      dot(c, s * 11, -3, 2.8, "#221d1b", 6);
      dot(c, s * 11 - 1.5, -5.5, 1.4, "#fff");
      line(c, [[s * 15, 8], [s * 33, 5]], 1, "#fff8ee");
      line(c, [[s * 15, 11], [s * 33, 13]], 1, "#fff8ee");
    }
    dot(c, 0, 4.5, 3.4, "#d9746c", 2.4);
    line(c, [[-5, 11], [0, 8], [5, 11]], 1.6, "#8a5a3a");
    const dig = Math.sin(t * 9) * 7;
    line(c, [[-22, 28], [-40, 14 + dig]], 15, fur);
    dot(c, -43, 11 + dig, 9.5, "#fbeedd", 8);
  });
}
/** A pointing hand, for people who poke the traps. */
export function paintHand(c: Ctx, x: number, y: number, size: number) {
  at(c, x, y, size, 0, () => {
    line(c, [[60, 26], [34, 14]], 26, "#4f77b5");
    dot(c, 24, 9, 17, "#c98f66", 14, 0.3);
    line(c, [[18, 3], [-6, -3]], 9, "#c98f66");
    line(c, [[-6, -3], [-9, -4]], 7, "#e9b896");
    for (const k of [0, 1, 2]) line(c, [[16 + k * 2, 11 + k * 5], [8 + k * 3, 12 + k * 5]], 7.5, "#bb8159");
  });
}
/** A ring that shows where to tap. */
export function paintSpot(c: Ctx, x: number, y: number, t: number, colour: string, glyph: "cut" | "wipe" | "pick" | "brush" | "none") {
  const r = 17 + Math.sin(t * 5) * 1.6;
  dot(c, x, y, r + 3, "rgba(255,255,255,.55)");
  c.strokeStyle = colour;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  if (glyph === "none") return;
  const [gx, gy] = [x + 17, y - 17];
  dot(c, gx, gy, 11.5, colour);
  const w = "#ffffff";
  if (glyph === "cut") {
    line(c, [[gx - 5, gy - 6], [gx + 3, gy + 3]], 2, w);
    line(c, [[gx + 5, gy - 6], [gx - 3, gy + 3]], 2, w);
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(gx + s * 4, gy + 5, 2.3, 0, TAU);
      c.lineWidth = 1.8;
      c.strokeStyle = w;
      c.stroke();
    }
  } else if (glyph === "wipe") for (const k of [-3.5, 0, 3.5]) line(c, [[gx - 5, gy + k + 1], [gx, gy + k - 1.5], [gx + 5, gy + k + 1]], 1.9, w);
  else if (glyph === "pick") {
    line(c, [[gx, gy - 6], [gx, gy + 4]], 2.2, w);
    line(c, [[gx - 4, gy], [gx, gy + 5], [gx + 4, gy]], 2.2, w);
  } else {
    line(c, [[gx + 5, gy - 5], [gx - 1, gy + 1]], 2, w);
    line(c, [[gx - 2, gy + 2], [gx - 5, gy + 5]], 4, w);
  }
}
/** Tells how wet the soil is. Green is where it should be. */
export function paintGauge(c: Ctx, x: number, y: number, h: number, value: number, band: [number, number]) {
  const w = 20;
  const yOf = (v: number) => y + h - (clamp(v, 0, 100) / 100) * h;
  c.fillStyle = "rgba(255,255,255,.92)";
  c.beginPath();
  c.roundRect(x - 6, y - 8, w + 12, h + 16, 14);
  c.fill();
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, 9);
  c.clip();
  c.fillStyle = "#e8cfa6";
  c.fillRect(x, y, w, h);
  c.fillStyle = "#8fb7de";
  c.fillRect(x, y, w, yOf(band[1]) - y);
  c.fillStyle = "#57ad55";
  c.fillRect(x, yOf(band[1]), w, yOf(band[0]) - yOf(band[1]));
  c.restore();
  const v = yOf(value);
  c.fillStyle = "#26301f";
  c.beginPath();
  c.moveTo(x - 1, v);
  c.lineTo(x - 13, v - 8);
  c.lineTo(x - 13, v + 8);
  c.closePath();
  c.fill();
  line(c, [[x, v], [x + w, v]], 3, "#26301f");
}
