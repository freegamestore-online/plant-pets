/**
 * Playing without a connection.
 *
 * The service worker made at build time keeps the whole game on the device and answers every
 * /plant/N/ address from there. This file covers the edges: it says when that copy is complete,
 * keeps the lettering too, and moves an open game on to a new version without losing the plant.
 */
const sw = () => (typeof navigator !== "undefined" && "serviceWorker" in navigator ? navigator.serviceWorker : null);

let ready = false;
const hear = new Set<() => void>();
export const offlineReady = () => ready;
export const onOffline = (f: () => void) => {
  hear.add(f);
  return () => void hear.delete(f);
};

/** The first visit loads its lettering before the worker is there to keep it, so ask once more. */
function keepLetters() {
  for (const e of performance.getEntriesByType("resource") as PerformanceResourceTiming[]) {
    if (new URL(e.name).origin === location.origin) continue;
    if (e.initiatorType === "link") void fetch(e.name, { mode: "no-cors" }).catch(() => undefined);
    else if (e.initiatorType === "css") void fetch(e.name).catch(() => undefined);
  }
}

/** Call once at the start. `home` is true when it was opened from the home screen. */
export function goOffline(home: boolean, reload = () => location.reload()) {
  const s = sw();
  if (!s) return;
  const began = Date.now();
  let had = !!s.controller; // false on a first visit, when there is no older version to replace
  let stale = false;
  let touched = false;
  addEventListener("pointerdown", () => (touched = true), { once: true });
  s.addEventListener("controllerchange", () => {
    if (!had) {
      had = true;
      keepLetters();
      return;
    }
    // A newer version has arrived. Swap at once if nobody has started, or else when it's put down.
    stale = true;
    if (!touched && Date.now() - began < 8000) reload();
  });
  document.addEventListener("visibilitychange", () => {
    if (stale) return reload();
    if (document.visibilityState === "visible" && navigator.onLine) void s.getRegistration().then((r) => r?.update()).catch(() => undefined);
  });
  void s.ready.then(() => {
    ready = true;
    for (const f of hear) f();
  });
  // Asks the phone not to clear the plant away when it runs short of space.
  if (home) void navigator.storage?.persist?.().catch(() => undefined);
}
