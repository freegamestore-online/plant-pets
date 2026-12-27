/**
 * One plant per home screen copy.
 *
 * Copy N lives at /plant/N/ and saves under its own key, with its own manifest id, so phones that
 * share storage between copies (Android) keep the plants apart, as iPhones do by themselves.
 * Where the browser says when a copy is installed, the plant in the tab moves out with it and the
 * tab is free for a new one. Elsewhere the tab keeps its own plant and each add gets a new id.
 */
import type { Kind } from "./species";

const SLOTS = 20; // manifests made at build time, see vite.config.ts
const TAKEN = "plants-taken";
const TAB = "plants-tab-copy";
const TITLE = 'meta[name="apple-mobile-web-app-title"]';

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    // Private windows can refuse. The plant lives until the tab closes.
  }
};
const taken = (): number[] => {
  try {
    const list: unknown = JSON.parse(read(TAKEN) ?? "[]");
    return Array.isArray(list) ? list.filter((n): n is number => typeof n === "number") : [];
  } catch {
    return [];
  }
};
const take = (n: number) => {
  const all = taken();
  if (!all.includes(n)) write(TAKEN, JSON.stringify([...all, n]));
};
const keyOf = (n: number) => `plants-copy-${n}`;
const nextFree = () => {
  const all = taken();
  let n = 1;
  while (all.includes(n) || read(keyOf(n))) n += 1;
  return n;
};
const has = (q: string) => typeof matchMedia === "function" && matchMedia(`(display-mode: ${q})`).matches;

let slot = 0; // 0 is the tab's own plant where the browser can't tell us about installs
let offer = 1;
let home = false;
let tells = false;
let shown: Kind | null = null;

export const saveKey = () => (slot ? keyOf(slot) : "plants-tab");
/** True when it was opened from the home screen. */
export const atHome = () => home || has("standalone");
/** True where a new plant can start as soon as this one is on the home screen. */
export const movesOut = () => tells;

/** Works out which copy this is. Call once, before the plant is loaded. */
export function settle(): { pick: Kind | null } {
  const at = Number(/^\/plant\/(\d+)\//.exec(location.pathname)?.[1] ?? 0);
  const pick = new URLSearchParams(location.search).get("plant") as Kind | null;
  home = has("standalone") || has("fullscreen") || has("minimal-ui") || (navigator as { standalone?: boolean }).standalone === true;
  tells = "onappinstalled" in window;
  if (home) {
    slot = at || 1;
    take(slot);
  } else if (at && read(keyOf(at))) {
    slot = at; // a link straight to one plant
  } else if (tells) {
    const mine = Number(read(TAB) ?? 0);
    slot = mine && !taken().includes(mine) ? mine : nextFree();
    write(TAB, String(slot));
    history.replaceState(null, "", `/plant/${slot}/`);
  } else {
    slot = 0;
    history.replaceState(null, "", "/");
  }
  offer = slot || 1 + (Number(read(TAB) ?? 0) % SLOTS);
  return { pick };
}

/** Points the page's icon, name and install details at this copy and this plant. */
export function dressPage(kind: Kind | null, label = "Plant Pets") {
  shown = kind;
  const n = ((offer - 1) % SLOTS) + 1;
  const link = (rel: string, href: string) => {
    let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (!el) {
      el = document.createElement("link");
      el.rel = rel;
      document.head.append(el);
    }
    if (el.getAttribute("href") !== href) el.setAttribute("href", href);
  };
  link("manifest", `/copies/${n}${kind ? `-${kind}` : ""}.webmanifest`);
  link("apple-touch-icon", kind ? `/${kind}-192.png` : "/icon-192.png");
  document.querySelector(TITLE)?.setAttribute("content", label);
}

/** Tells the page when this tab's plant has moved to the home screen, or changed in another window. */
export function watch(onMoved: () => void, onChanged: () => void) {
  const installed = () => {
    if (home) return;
    take(slot);
    try {
      localStorage.removeItem(TAB);
    } catch {
      // Nothing to forget.
    }
    // On a computer the tab itself becomes the installed window. Then the plant is still here.
    setTimeout(() => (atHome() ? (home = true) : onMoved()), 1500);
  };
  const other = (e: StorageEvent) => {
    if (e.key === saveKey()) onChanged();
  };
  // An iPhone can't say that a copy was added, so every visit offers a fresh id.
  const turn = () => {
    if (home || tells || document.hidden) return;
    offer = (offer % SLOTS) + 1;
    write(TAB, String(offer));
    dressPage(shown, document.querySelector(TITLE)?.getAttribute("content") ?? "Plant Pets");
  };
  if (!home && !tells) write(TAB, String(offer));
  window.addEventListener("appinstalled", installed);
  window.addEventListener("storage", other);
  document.addEventListener("visibilitychange", turn);
  return () => {
    window.removeEventListener("appinstalled", installed);
    window.removeEventListener("storage", other);
    document.removeEventListener("visibilitychange", turn);
  };
}
