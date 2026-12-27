import { vi } from "vitest";

/** A pretend phone for the tests: a canvas that swallows drawing, frames on demand and a home screen. */
const pen = (): unknown =>
  new Proxy({} as Record<string | symbol, unknown>, {
    get: (o, k) => (k in o ? o[k] : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "measureText" ? () => ({ width: 10 }) : k === "getTransform" ? () => new DOMMatrix() : () => undefined),
    set: (o, k, v) => ((o[k] = v), true),
  });

let frames: FrameRequestCallback[] = [];
let at = 0;
export function frame(ms = 50) {
  at += ms;
  const now = frames;
  frames = [];
  for (const f of now) f(at);
}

class Matrix {
  a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
  multiply() { return this; }
  translate() { return this; }
  scale() { return this; }
  rotate() { return this; }
  inverse() { return this; }
  transformPoint(p: { x: number; y: number }) { return p; }
}

export function world(home = false) {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => (frames = []));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("Path2D", class { constructor() { return pen() as object; } });
  vi.stubGlobal("DOMMatrix", Matrix);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: home && q.includes("standalone"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  HTMLCanvasElement.prototype.getContext = pen as never;
}
