import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KINDS, SPECIES } from "./game/species";
import { frame, world } from "./test/world";

/** Opens the game at an address, as a fresh page would. */
async function show(path = "/", home = false) {
  cleanup();
  vi.resetModules();
  world(home);
  history.replaceState(null, "", path);
  const copy = await import("./game/copy");
  const { pick } = copy.settle();
  const { default: App } = await import("./App");
  render(<App pick={pick} moved={path.includes("moved")} />);
  run(0.2);
}
const run = (seconds: number) => act(() => { for (let i = 0; i < seconds * 20; i++) frame(); });
const button = (name: string) => screen.getAllByRole("button").find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").startsWith(name));
const press = (name: string) => {
  const b = button(name);
  if (!b) throw new Error(`No button "${name}" among: ${screen.getAllByRole("button").map((x) => x.getAttribute("aria-label") ?? x.textContent).join(" | ")}`);
  fireEvent.click(b);
};
const adopt = (kind = "Sunflower", go = "Sow it") => {
  press(kind);
  press("Choose this one");
  press("Next");
  press(go);
  run(0.5);
};
const saved = () => JSON.parse(Object.entries(localStorage).find(([k]) => k === "plants-tab" || k.startsWith("plants-copy-"))![1] as string);
const change = (f: (g: ReturnType<typeof saved>) => void) => {
  cleanup();
  const key = Object.keys(localStorage).find((k) => k === "plants-tab" || k.startsWith("plants-copy-"))!;
  const g = JSON.parse(localStorage.getItem(key)!);
  f(g);
  g.seen = Date.now();
  localStorage.setItem(key, JSON.stringify(g));
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("choosing", () => {
  it("offers ten plants, then varieties, pots and a name", async () => {
    await show();
    for (const k of KINDS) expect(button(SPECIES[k].label)).toBeTruthy();
    press("Venus flytrap");
    press("Choose this one");
    press("Red Dragon");
    press("Next");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Chomp" } });
    press("Bring it home");
    run(1);
    expect(saved()).toMatchObject({ kind: "flytrap", adopted: true, plants: [{ name: "Chomp", v: 1 }] });
    expect(button("Water")).toBeTruthy();
    expect(button("Sow it")).toBeUndefined();
  });
  it("comes back to the same plant after a reload", async () => {
    await show();
    adopt("Basil");
    const { name } = saved().plants[0];
    await show();
    expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    expect(button("Choose this one")).toBeUndefined();
  });
});

describe("caring", () => {
  it("waters while the button is held, and says when it's right", async () => {
    await show();
    adopt("Tomato");
    change((g) => (g.plants[0].water = 30));
    await show();
    press("Water");
    const hold = button("Hold to water")!;
    fireEvent.pointerDown(hold);
    run(1.8);
    fireEvent.pointerUp(hold);
    expect(screen.getByText(/Just right/)).toBeTruthy();
    run(3);
    expect(button("Feed")).toBeTruthy();
  });
  it("warns when it's too much", async () => {
    await show();
    adopt("Cactus", "Bring it home");
    press("Water");
    fireEvent.pointerDown(button("Hold to water")!);
    run(3);
    fireEvent.pointerUp(button("Hold to water")!);
    expect(screen.getByText(/too much/)).toBeTruthy();
  });
  it("feeds, moves, turns and repots", async () => {
    await show();
    adopt("Swiss cheese plant", "Bring it home");
    press("Feed");
    press("Bit of burger");
    expect(screen.getByText(/burgers/)).toBeTruthy();
    press("Light");
    press("Shady shelf");
    expect(saved().plants[0].spot).toBe("shade");
    press("Light");
    press("Give it a quarter turn");
    press("Repot");
    press("Repot it");
    expect(button("Check-up")).toBeTruthy();
  });
  it("tidies until there is nothing left", async () => {
    await show();
    adopt("Tomato");
    change((g) => Object.assign(g.plants[0], { grow: 60, dead: 2, bugs: 20, shoots: 1, dust: 0, stake: true }));
    await show();
    press("Tidy");
    for (let i = 0; i < 8 && button("Do the next one"); i++) {
      press("Do the next one");
      run(4);
    }
    expect(saved().plants[0]).toMatchObject({ dead: 0, shoots: 0 });
    expect(button("Water")).toBeTruthy();
  });
  it("shows what is wrong and how to fix it", async () => {
    await show();
    adopt("Moth orchid", "Bring it home");
    change((g) => Object.assign(g.plants[0], { rot: 50, water: 90 }));
    await show();
    press("Check-up");
    expect(screen.getByText(/Roots that can't breathe rot/)).toBeTruthy();
    press("Diary");
    press("Album");
    press("New plant");
    expect(screen.getByText(/Grow one from/)).toBeTruthy();
  });
  it("skips to the next morning", async () => {
    await show();
    adopt("Sunflower");
    const was = saved().clock;
    press("Next day");
    run(2);
    expect(Math.floor(saved().clock)).toBe(Math.floor(was) + 1);
  });
});

describe("the end, and starting again", () => {
  it("says why gently and offers another go", async () => {
    await show();
    adopt("Cactus", "Bring it home");
    change((g) => Object.assign(g.plants[0], { health: 0.01, rot: 95, water: 100 }));
    await show();
    run(2);
    expect(screen.getByText(/has died/)).toBeTruthy();
    expect(screen.getByText(/roots rotted/)).toBeTruthy();
    press("Try again");
    press("Start with this one");
    run(1);
    expect(saved().plants[0].alive).toBe(true);
    expect(saved().past).toHaveLength(1);
  });
  it("sows the seeds of an annual that lived its whole year", async () => {
    await show();
    adopt("Sunflower");
    change((g) => Object.assign(g.plants[0], { grow: 100, old: 60, health: 90, water: 60, bloom: 0, wait: 9 }));
    await show();
    run(2);
    expect(screen.getByText(/lived a whole life/)).toBeTruthy();
    press("Sow its seeds");
    run(1);
    expect(saved().plants[0]).toMatchObject({ gen: 2, alive: true });
  });
  it("asks twice before starting over", async () => {
    await show();
    adopt("Basil");
    press("Check-up");
    press("New plant");
    press("Close");
    fireEvent.click(screen.getAllByRole("button").find((b) => /rules|help|how|info/i.test(b.getAttribute("aria-label") ?? ""))!);
    press("Start over");
    press("Yes, start over");
    press("Yes, delete everything");
    run(0.5);
    expect(button("Choose this one")).toBeTruthy();
    expect(saved().adopted).toBe(false);
  });
});

describe("playing", () => {
  it("plays all four games to the end", { timeout: 20_000 }, async () => {
    await show();
    adopt("Sunflower");
    for (const id of ["Catch the rain", "Bug squad", "Busy bee"]) {
      press("Play");
      press(id);
      run(95);
      expect(button("Again")).toBeTruthy();
      press("Done");
    }
    press("Play");
    press("Plant doctor");
    for (let i = 0; i < 5; i++) {
      const pick = screen.getAllByRole("button").filter((b) => !/Stop|rules|sound|mute|about|help|coins/i.test(`${b.getAttribute("aria-label")} ${b.textContent}`));
      fireEvent.click(pick.at(-1)!);
      press(button("Right! Next") ? "Right! Next" : "Next");
      run(0.2);
    }
    expect(button("Again")).toBeTruthy();
  });
  it("buys things", async () => {
    await show();
    adopt("Sunflower");
    change((g) => (g.coins = 200));
    await show();
    press("Shop");
    press("White");
    press("Things");
    press("Water globe");
    expect(saved().out).toContain("globe");
    expect(saved().coins).toBeLessThan(200);
  });
});

describe("one plant per home screen icon", () => {
  it("keeps two icons apart", async () => {
    await show("/plant/1/?plant=cactus", true);
    press("Choose this one");
    press("Next");
    press("Bring it home");
    run(1);
    await show("/plant/2/?plant=tomato", true);
    expect(button("Choose this one")).toBeTruthy();
    press("Choose this one");
    press("Next");
    press("Sow it");
    run(1);
    expect(JSON.parse(localStorage.getItem("plants-copy-1")!).kind).toBe("cactus");
    expect(JSON.parse(localStorage.getItem("plants-copy-2")!).kind).toBe("tomato");
    await show("/plant/1/", true);
    expect(button("Choose this one")).toBeUndefined();
  });
});
