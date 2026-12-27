import { beforeEach, describe, expect, it } from "vitest";
import { GUIDES, TOPICS } from "./guides";
import { dice } from "./pen";
import * as S from "./sim";
import { type Feed, KINDS, type Kind, SPECIES, type Spot } from "./species";
import { STAGES } from "./stages";

const start = (kind: Kind) => {
  const g = S.fresh(kind);
  g.adopted = true;
  return { g, p: S.now(g), sp: SPECIES[kind] };
};
const bestFeed = (kind: Kind) => (Object.keys(SPECIES[kind].feeds) as Feed[]).find((f) => SPECIES[kind].feeds[f] === "best")!;
/** What a careful gardener does each morning. */
function tend(g: S.Game, p: S.Plant) {
  const sp = SPECIES[g.kind];
  const spots = (Object.keys(sp.light) as Spot[]).filter((x) => x !== "sun" || !(sp.burns || (sp.cold && S.season(g) === 3)));
  p.spot = spots.sort((a, b) => sp.light[b] - sp.light[a])[0]!;
  if (p.water < sp.band[0] + 6) while (p.water < sp.band[1] - 3) S.pour(g, p, 1, true);
  if (p.food < 30 && !S.seedling(g, p)) S.feed(g, p, bestFeed(g.kind));
  if (p.roots > 88) S.repot(g, p, sp.soil, g.kind !== "bonsai" && p.size < 3);
  if (S.needsStake(g, p)) S.support(g, p);
  for (let i = 0; i < 30; i++) {
    const j = S.jobs(g, p);
    const next = (["bug", "dead", "brush", "pick", "spent", "dust", "shoot"] as S.Job[]).find((k) => j[k] > 0 && !(k === "shoot" && (g.kind === "flytrap" || g.kind === "strawberry" || g.kind === "spider")));
    if (!next) break;
    S.doJob(g, p, next);
  }
}

beforeEach(() => localStorage.clear());

describe.each(KINDS)("%s", (kind) => {
  it("thrives with good care, and fills its diary", () => {
    for (const seed of [1, 2, 3]) {
      const { g, p } = start(kind);
      const r = dice(seed);
      for (let d = 0; d < 60 && p.alive; d++) {
        tend(g, p);
        S.live(g, 1, r);
        S.milestones(g, p);
        if (p.alive) expect(p.health).toBeGreaterThan(60);
      }
      expect(p.alive || p.ended).toBe(true);
      expect(p.grow).toBe(100);
      expect(p.done.length).toBeGreaterThanOrEqual(STAGES[kind].length - 1);
    }
  });
  it("lasts at least five days alone, then dies without care, and says why", () => {
    const { g, p } = start(kind);
    const r = dice(4);
    S.live(g, 5, r, true);
    expect(p.alive).toBe(true);
    S.live(g, 85, r, true);
    expect(p.alive).toBe(false);
    expect(p.ended).toBe(false);
    expect(p.cause).toMatch(/\.$/);
    expect(g.past).toHaveLength(1);
  });
  it("comes back when the care does", () => {
    const { g, p } = start(kind);
    const r = dice(8);
    S.live(g, 5, r, true);
    const low = p.health;
    for (let d = 0; d < 10; d++) {
      tend(g, p);
      S.live(g, 1, r);
    }
    expect(p.alive).toBe(true);
    expect(p.health).toBeGreaterThanOrEqual(Math.min(low, 90));
    expect(p.health).toBeGreaterThan(80);
  });
  it("has four varieties and a full guide", () => {
    expect(new Set(SPECIES[kind].varieties.map((v) => v.name)).size).toBe(4);
    for (const t of TOPICS) expect(GUIDES[kind][t.id].length).toBeGreaterThan(0);
    expect(GUIDES[kind].safety.length).toBeGreaterThan(20);
  });
});

describe("care", () => {
  it("drowns a cactus that is watered every day", () => {
    const { g, p } = start("cactus");
    for (let d = 0; d < 20 && p.alive; d++) {
      S.pour(g, p, 40, false);
      S.live(g, 1, dice(d));
    }
    expect(p.alive).toBe(false);
    expect(p.cause).toContain("wet");
  });
  it("saves an overwatered plant with fresh soil and a rest", () => {
    const { g, p } = start("monstera");
    S.pour(g, p, 100, false);
    S.live(g, 3, dice(1));
    expect(S.troubles(g, p)[0]!.id).toBe("rot");
    S.repot(g, p, "multi", false);
    S.live(g, 6, dice(2));
    expect(p.alive).toBe(true);
    expect(S.troubles(g, p).some((t) => t.id === "rot")).toBe(false);
  });
  it("only helps with the right food", () => {
    const { g, p } = start("sunflower");
    p.grow = 40;
    p.food = 30;
    expect(S.feed(g, p, "burger").ok).toBe(false);
    expect(S.feed(g, p, "fizzy").ok).toBe(false);
    expect(S.feed(g, p, "fly").ok).toBe(false);
    expect(p.food).toBe(30);
    expect(S.feed(g, p, bestFeed("sunflower")).ok).toBe(true);
    expect(p.food).toBeGreaterThan(60);
  });
  it("wants rainwater and flies for a flytrap", () => {
    const { g, p } = start("flytrap");
    p.food = 40;
    S.pour(g, p, 20, false);
    expect(S.poured(g, p, 40, false).text).toContain("rainwater");
    expect(S.feed(g, p, "general").ok).toBe(false);
    expect(S.feed(g, p, "fly").ok).toBe(true);
  });
  it("makes new plants, but never more than three", () => {
    const { g, p } = start("spider");
    Object.assign(p, { grow: 90, health: 90, shoots: 4 });
    expect(S.make(g, p, "Two")!.gen).toBe(2);
    expect(S.make(g, p, "Three")).not.toBeNull();
    expect(S.make(g, p, "Four")).toBeNull();
    expect(g.plants).toHaveLength(3);
  });
});

describe("saving", () => {
  it("keeps the plant, and lets real days go by while the game is closed", () => {
    const { g, p } = start("tomato");
    p.name = "Tommy";
    S.save(g);
    const same = S.load();
    expect(S.now(same.g).name).toBe("Tommy");
    const later = S.load(Date.now() + 3 * S.REAL_DAY);
    expect(later.away).toBeCloseTo(3, 1);
    expect(S.now(later.g).age).toBeCloseTo(3, 1);
    expect(S.now(later.g).water).toBeLessThan(p.water);
  });
  it("starts again after a broken save", () => {
    localStorage.setItem("plants-tab", "{oops");
    expect(S.load().g.adopted).toBe(false);
  });
});
