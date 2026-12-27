/** What happens to a plant from day to day. No drawing and no buttons in here. */
import { saveKey } from "./copy";
import { clamp, dice } from "./pen";
import type { Look } from "./plants";
import { type Feed, FEEDS, type Kind, PESTS, type Pest, SEASONS, SOILS, type Soil, SPECIES, SPOTS, type Spot } from "./species";
import { STAGES } from "./stages";

export const PLAY_DAY = 240_000; // a plant's day while you play, in ms
export const REAL_DAY = 86_400_000; // and while the game is closed
export const SEASON_DAYS = 10;
export const MOST = 3; // plants of one kind side by side

export interface Plant {
  id: number;
  seed: number;
  v: number; // variety
  name: string;
  gen: number; // 2 for a seed of the first one, and so on
  age: number;
  grow: number;
  water: number;
  food: number;
  health: number;
  rot: number;
  crisp: number;
  salt: number;
  scorch: number;
  chill: number;
  thin: number;
  lean: number;
  side: 1 | -1;
  dust: number;
  dead: number;
  shoots: number;
  bugs: number;
  pest: Pest;
  roots: number;
  size: number; // of its pot, 0 to 3
  pot: string;
  soil: Soil;
  spot: Spot;
  bloom: number;
  held: number; // days in full flower
  spent: number;
  wait: number; // days until it can flower again
  met: boolean; // a bee or a brush has been
  fruits: number[];
  picked: number;
  stake: boolean;
  fed: number; // days since its last meal
  old: number; // days since it was full grown
  done: string[]; // diary
  alive: boolean;
  ended: boolean; // lived its whole life, as annuals do
  cause: string;
}
export interface Past {
  name: string;
  kind: Kind;
  v: number;
  seed: number;
  days: number;
  gen: number;
  ended: boolean;
  grow: number;
}
export interface Game {
  v: 1;
  kind: Kind;
  adopted: boolean;
  coins: number;
  clock: number;
  seen: number;
  next: number;
  plants: Plant[];
  at: number;
  owned: string[];
  out: string[]; // things on show
  wall: string;
  ladybirds: number;
  seeds: number;
  tip: number;
  best: Record<string, number>;
  past: Past[];
}

export const potFor = (kind: Kind) => (kind === "bonsai" ? "tray" : kind === "orchid" ? "clear" : "clay");
export const newPlant = (kind: Kind, v: number, name: string, id: number, o: Partial<Plant> = {}): Plant => {
  const sp = SPECIES[kind];
  return {
    id, v, name, seed: 11 + id * 37 + v * 5, gen: 1, age: 0, grow: sp.start, water: (sp.band[0] + sp.band[1]) / 2, food: 62, health: 88, rot: 0, crisp: 0, salt: 0, scorch: 0, chill: 0, thin: 0, lean: 0, side: 1, dust: 4, dead: 0, shoots: 0, bugs: 0, pest: sp.pests[0]!, roots: sp.start ? 38 : 4, size: 0, pot: potFor(kind), soil: sp.soil, spot: sp.light.sun >= 1 ? "sun" : "bright", bloom: 0, held: 0, spent: 0, wait: 0, met: false, fruits: [], picked: 0, stake: false, fed: 3, old: 0, done: [], alive: true, ended: false, cause: "", ...o,
  };
};
export const fresh = (kind: Kind = "sunflower", old?: Game): Game => ({
  v: 1, kind, adopted: false, coins: old?.coins ?? 20, clock: 0.32, seen: Date.now(), next: 2, plants: [newPlant(kind, 0, "", 1)], at: 0, owned: old?.owned ?? [], out: old?.out ?? [], wall: old?.wall ?? "cream", ladybirds: old?.ladybirds ?? 1, seeds: 0, tip: old?.tip ?? 0, best: old?.best ?? {}, past: old?.past ?? [],
});

export const now = (g: Game) => g.plants[g.at] ?? g.plants[0]!;
export const season = (g: Game) => Math.floor(g.clock / SEASON_DAYS) % 4;
export const seasonName = (g: Game) => SEASONS[season(g)]!;
export const hour = (g: Game) => (g.clock % 1) * 24;
export const lamp = (g: Game) => g.out.includes("lamp");
/** How good its light is today, from 0 to 1. */
export function light(g: Game, p: Plant) {
  const base = SPECIES[g.kind].light[p.spot] * [1, 1, 0.92, 0.8][season(g)]!;
  return clamp(Math.max(base, lamp(g) ? 0.72 : 0) * (1 - (p.dust / 100) * 0.25));
}
export const seedling = (g: Game, p: Plant) => SPECIES[g.kind].start === 0 && p.grow < 10;
const near = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

/** One small step of time, dt in days. */
export function step(g: Game, p: Plant, dt: number, rnd: () => number, away = false) {
  if (!p.alive) return;
  const sp = SPECIES[g.kind];
  const s = season(g);
  const cold = s === 3;
  const [lo, hi] = sp.band;
  const sun = light(g, p);
  p.age += dt;
  p.fed += dt;

  // Water: warm sun, big leaves and a full pot all use it faster.
  const size = 0.42 + 0.58 * near(p.grow, 0, 80);
  const run = { multi: 1, gritty: 1.2, bark: 1.3, bog: 0.95, bonsai: 1.1 }[p.soil] / { multi: 1, gritty: 1.2, bark: 1.3, bog: 0.95, bonsai: 1.1 }[sp.soil];
  const use = sp.thirst * size * [0.9, 1.1, 0.8, sp.rest][s]! * { sun: 1.1, bright: 1, shade: 0.72 }[p.spot] * (1 + Math.max(0, p.roots - 70) / 120) * run;
  p.water = clamp(p.water - use * dt, 0, 100);
  if (away && g.out.includes("globe") && p.water < lo + 4) p.water = lo + 4;

  const wet = hi > 90 ? 0 : near(p.water, hi + 5, 100); // bog plants can't have too much
  const dry = 1 - near(p.water, 0, lo * 0.6);
  const slow = clamp(sp.thirst / 40, 0.22, 0.8); // tough plants take longer to suffer
  if (wet > 0) p.rot += dt * 26 * wet * (p.soil === sp.soil || sp.okSoil.includes(p.soil) ? 1 : 1.8);
  else p.rot -= dt * 6;
  p.crisp += dry > 0.05 ? dt * 20 * dry * slow : -dt * 5;

  // Light.
  const dim = near(0.5 - sun, 0, 0.5);
  p.thin += dim > 0.05 && !seedling(g, p) ? dt * 13 * dim : -dt * 5;
  p.lean = clamp(p.lean + p.side * dt * (0.045 + dim * 0.09) * (g.kind === "cactus" ? 0.4 : 1), -1, 1);
  p.scorch += sp.burns && p.spot === "sun" && s < 2 ? dt * (s === 1 ? 24 : 11) : -dt * 4;
  p.chill += sp.cold && cold && p.spot === "sun" ? dt * 9 : -dt * 9;

  // Food.
  const busy = [1, 1, 0.7, sp.annual ? 0.7 : 0.3][s]!;
  p.food -= sp.hunger * dt * (0.5 + size * 0.5) * busy;
  if (p.food > 90) p.salt += dt * 7;
  if (g.kind === "flytrap" && p.soil !== "bog") p.salt += dt * 10;
  p.salt -= dt * 3;

  // Pests like plants that are dusty, thin or full of dead leaves.
  if (p.bugs > 0) p.bugs += dt * 10 * (cold ? 0.5 : 1);
  else if (!seedling(g, p) && rnd() < dt * (g.kind === "cactus" ? 0.4 : 1) * (0.045 + p.dead * 0.012 + p.dust / 1800 + p.thin / 1500)) {
    p.bugs = 14;
    p.pest = sp.pests[Math.floor(rnd() * sp.pests.length)]!;
  }
  p.dust += dt * 2.4;

  for (const k of ["rot", "crisp", "thin", "scorch", "chill", "food", "salt", "bugs", "dust"] as const) p[k] = clamp(p[k], 0, 100);

  const stress =
    (dry > 0.05 ? 22 * dry * slow : 0) + Math.max(0, p.rot - 32) * 0.36 + (p.food < 4 ? 3 : 0) + (sun < 0.3 && !seedling(g, p) ? 4 : 0) +
    (p.scorch > 50 ? 5 : 0) + (p.chill > 45 ? 6 : 0) + Math.max(0, p.bugs - 40) * 0.16 + (p.salt > 25 ? 3 + p.salt * 0.1 : 0) + (p.roots >= 100 ? 1 : 0);
  p.health = clamp(p.health + dt * (stress < 1.5 ? 15 : -stress), 0, 100);

  // Growth needs all of it at once.
  const well = (1 - dry) * (1 - wet * 0.7) * (0.45 + 0.55 * near(p.food, 0, 25)) * near(p.health, 10, 60) * (p.roots >= 100 ? 0.3 : 1);
  const pace = (100 / sp.days) * (seedling(g, p) ? 0.9 * (p.water > 20 ? 1 : 0.1) : sun * well * [1.05, 1.1, 0.8, sp.annual ? 0.75 : 0.35][s]!);
  const was = p.grow;
  p.grow = clamp(p.grow + pace * dt, 0, 100);
  p.roots = clamp(p.roots + (dt * 100 * (0.3 + 0.7 * well) * busy) / (sp.roots * [1, 1.6, 2.4, 3.6][p.size]!), 0, 100);
  if (p.grow >= 96) p.old += dt;

  // Old leaves die on every plant, and faster on an unhappy one.
  if (!seedling(g, p) && rnd() < dt * (0.16 + (p.crisp + p.rot + p.scorch) / 170 + (p.food < 12 ? 0.3 : 0))) p.dead = Math.min(5, p.dead + 1);
  if (sp.shoot && !["orchid", "flytrap"].includes(g.kind) && p.grow > { tomato: 34, strawberry: 56, basil: 30, spider: 58, bonsai: 30 }[g.kind as "tomato"]! && rnd() < dt * 0.42 * well * busy) p.shoots = Math.min(4, p.shoots + 1);

  flower(g, p, dt, rnd, sun, was);
  if (p.health <= 0) lose(g, p);
  else if (sp.annual && p.old > sp.annual && !p.fruits.some((f) => f < 1.4)) finish(g, p);
}

const HOLD: Partial<Record<Kind, number>> = { sunflower: 5, tomato: 3, strawberry: 3, basil: 6, cactus: 3, orchid: 16, flytrap: 4, spider: 5 };
const REST: Partial<Record<Kind, number>> = { tomato: 2, strawberry: 3, basil: 6, cactus: 24, orchid: 14, flytrap: 26, spider: 12 };
function flower(g: Game, p: Plant, dt: number, rnd: () => number, sun: number, was: number) {
  const sp = SPECIES[g.kind];
  p.wait = Math.max(0, p.wait - dt);
  const ready = p.grow >= sp.flowerAt && p.wait === 0 && p.health > 42 && sun > 0.45;
  if (p.bloom > 0 || (ready && was > 0 && sp.flowerIn.includes(season(g)))) {
    if (p.bloom < 1) p.bloom = Math.min(1, p.bloom + dt / (g.kind === "orchid" ? 5 : 2.6));
    else p.held += dt;
    if (p.held > HOLD[g.kind]! || p.spent > 0) {
      if ((g.kind === "tomato" || g.kind === "strawberry") && p.spent === 0) {
        // Flowers that a bee or a brush has visited turn into fruit.
        const n = 2 + (p.met ? 2 : 0) + (p.food > 25 ? 1 : 0) + (p.shoots < 2 ? 1 : 0);
        p.fruits = [...p.fruits.filter((f) => f < 1.4), ...Array.from({ length: n }, () => 0.02 + rnd() * 0.16)].slice(0, 6);
        rest(g, p);
      } else p.spent = Math.min(1, p.spent + dt / 3);
    }
  }
  p.fruits = p.fruits.map((f) => f + dt * 0.19 * (0.4 + sun * 0.6)).filter((f) => f < 3);
}
const rest = (g: Game, p: Plant) => Object.assign(p, { bloom: 0, held: 0, spent: 0, met: false, wait: REST[g.kind] ?? 8 });

/** The gentlest true reason. */
function lose(g: Game, p: Plant) {
  const [lo] = SPECIES[g.kind].band;
  const why: [number, string][] = [
    [p.rot, "The soil stayed wet for too long, so the roots rotted."],
    [p.water < lo * 0.5 ? 60 + (lo - p.water) : 0, "It went without water for too long."],
    [p.bugs * 0.9, `Too many ${PESTS[p.pest].name} drank its sap.`],
    [p.salt, g.kind === "flytrap" ? "Plant food, rich soil or tap water harmed its roots." : "Too much plant food burned its roots."],
    [p.chill * 0.8, "It stood too close to a cold winter window."],
    [p.scorch * 0.8, "The hot sun burned its leaves."],
    [p.thin * 0.7, "It didn't get enough light to make its food."],
  ];
  p.cause = why.sort((a, b) => b[0] - a[0])[0]![1];
  p.alive = false;
  remember(g, p);
}
function finish(g: Game, p: Plant) {
  p.alive = false;
  p.ended = true;
  g.seeds += 1;
  remember(g, p);
}
const remember = (g: Game, p: Plant) => {
  g.past = [{ name: p.name, kind: g.kind, v: p.v, seed: p.seed, days: Math.max(1, Math.round(p.age)), gen: p.gen, ended: p.ended, grow: p.grow }, ...g.past].slice(0, 40);
};

/** Moves the whole windowsill on by `days`, in small steps. */
export function live(g: Game, days: number, rnd: () => number = Math.random, away = false) {
  if (!g.adopted) return;
  let left = Math.min(days, 90);
  while (left > 0) {
    const dt = Math.min(left, away ? 0.1 : 0.05);
    g.clock += dt;
    for (const p of g.plants) step(g, p, dt, rnd, away);
    left -= dt;
  }
}
/** Diary pages reached since the last look. Each is worth a few coins. */
export function milestones(g: Game, p: Plant) {
  const got = STAGES[g.kind].filter((m) => p.alive && !p.done.includes(m.id) && m.when(p));
  for (const m of got) {
    p.done.push(m.id);
    g.coins += 5;
  }
  return got;
}

// ---------------------------------------------------------------- care
export type Said = { ok: boolean; text: string };
const yes = (text: string): Said => ({ ok: true, text });
const no = (text: string): Said => ({ ok: false, text });

export function pour(g: Game, p: Plant, amount: number, rain: boolean) {
  p.water = clamp(p.water + amount, 0, 100);
  if (SPECIES[g.kind].rain && !rain) p.salt = clamp(p.salt + amount * (g.kind === "flytrap" ? 0.7 : 0.2), 0, 100);
}
/** What to say when the can goes down. */
export function poured(g: Game, p: Plant, before: number, rain: boolean): Said {
  const sp = SPECIES[g.kind];
  const [lo, hi] = sp.band;
  if (sp.rain && !rain && g.kind === "flytrap") return no("Tap water has minerals in it that harm a flytrap. Use rainwater.");
  if (before > hi) return no("The soil was wet already. Roots need air too, so wait until it dries.");
  if (p.water > hi + 5) return no("That's too much. The spare water is sitting round the roots.");
  if (p.water < lo) return no("Only the top is damp. Water a little more.");
  if (p.water - before < 3) return yes("It had enough. Checking first is good care.");
  g.coins += before < lo + 12 ? 3 : 1;
  return yes(g.kind === "flytrap" ? "Lovely. It likes to stand in a little water." : "Just right. The water has reached the roots.");
}

const WHY: Partial<Record<Kind, Partial<Record<Feed, string>>>> = {
  basil: { tomato: "Tomato feed makes basil flower, and then its leaves turn bitter." },
  cactus: { general: "That's too rich. It makes a cactus grow soft and floppy.", compost: "Garden compost stays wet and would rot a cactus." },
  orchid: { general: "That's too strong for bare orchid roots.", tomato: "That's too strong for bare orchid roots.", compost: "Orchid roots need air. Compost would smother them." },
  bonsai: { compost: "Garden compost would clog that tiny pot." },
};
export function feed(g: Game, p: Plant, f: Feed): Said {
  const sp = SPECIES[g.kind];
  const verdict = sp.feeds[f];
  if (f === "fizzy") return hurt(p, "Sugar feeds mould, not plants. Plants make their own sugar from sunlight.");
  if (f === "burger") return hurt(p, g.kind === "flytrap" ? "The salt and fat rot the trap. Flytraps only want insects." : "Plants can't eat burgers. It would only bring flies and mould.");
  if (f === "fly" && g.kind !== "flytrap") return no(`${p.name} can't catch flies! It makes food from light, and takes minerals from the soil.`);
  if (seedling(g, p)) return no("A seed brings its own packed lunch. Feed it when it has real leaves.");
  if (g.kind === "flytrap" && f !== "fly") {
    p.salt = clamp(p.salt + 38, 0, 100);
    return no("Never give a flytrap plant food. Its roots come from poor bogs and it burns them.");
  }
  if (verdict === undefined || verdict === "bad") {
    p.salt = clamp(p.salt + 16, 0, 100);
    if (f === "tomato" && g.kind === "basil") p.food = clamp(p.food + 20, 0, 100);
    return no(WHY[g.kind]?.[f] ?? `${FEEDS[f].name} isn't right for ${sp.label.toLowerCase()} roots.`);
  }
  if (season(g) === 3 && !sp.annual && g.kind !== "flytrap") return no("It's resting for the winter. Start feeding again in spring.");
  if (p.food > 72) {
    p.food = clamp(p.food + 22, 0, 100);
    return no(g.kind === "flytrap" ? "It's still busy with its last fly. One every few weeks is plenty." : "It isn't hungry yet. Too much food burns the roots.");
  }
  p.food = clamp(p.food + (verdict === "best" ? 42 : 28), 0, 84);
  p.fed = 0;
  g.coins += verdict === "best" ? 3 : 2;
  if (g.kind === "flytrap") p.picked += 1;
  if (g.kind === "flytrap") return yes("Snap! It takes about a week to digest a fly.");
  return yes(verdict === "best" ? `${FEEDS[f].name} is just what it needs.` : `${FEEDS[f].name} is fine. ${FEEDS[(Object.keys(sp.feeds) as Feed[]).find((k) => sp.feeds[k] === "best")!].name} suits it even better.`);
}
function hurt(p: Plant, text: string) {
  p.salt = clamp(p.salt + 14, 0, 100);
  p.bugs = Math.max(p.bugs, 10);
  return no(text);
}

export function place(g: Game, p: Plant, to: Spot): Said {
  p.spot = to;
  const sp = SPECIES[g.kind];
  const l = sp.light[to];
  if (to === "sun" && sp.burns) return no("Lots of light, but hot summer sun through glass can burn its leaves.");
  if (to === "sun" && sp.cold && season(g) === 3) return no("Bright, but the glass is icy on winter nights.");
  return l >= 0.9 ? yes("Perfect light. It can make plenty of food here.") : l >= 0.45 ? yes("That's all right here, but it would grow faster in better light.") : no("It's dim here. It will stretch and go thin looking for light.");
}
export function turn(p: Plant): Said {
  p.side = p.side === 1 ? -1 : 1;
  const helped = p.lean * p.side < -0.12;
  return yes(helped ? "Good. Now the other side gets the light, and it will straighten up." : "A quarter turn each week keeps it growing straight.");
}

export function repot(g: Game, p: Plant, soil: Soil, bigger: boolean): Said {
  const sp = SPECIES[g.kind];
  const wasFull = p.roots > 78;
  const rotten = p.rot > 25;
  p.soil = soil;
  if (bigger) p.size = Math.min(3, p.size + 1);
  p.roots = clamp(p.roots * (bigger ? 0.5 : g.kind === "bonsai" ? 0.62 : 0.82), 3, 100);
  p.rot = clamp(p.rot - 45, 0, 100);
  p.salt = clamp(p.salt - 45, 0, 100);
  p.food = clamp(p.food + (soil === "multi" ? 18 : 6), 0, 84);
  p.water = clamp(p.water, sp.band[0] * 0.8, (sp.band[0] + sp.band[1]) / 2 + 6);
  if (soil !== sp.soil && !sp.okSoil.includes(soil)) {
    const why: Record<Soil, string> = { multi: "This compost holds a lot of water, and that isn't what these roots are used to.", gritty: "Water runs straight through this, so it will dry out fast.", bark: "Bark is very open, so it will dry out fast.", bog: "There's no food in this at all.", bonsai: "This drains fast, so it will need watering more often." };
    return no(`${why[soil]} ${SOILS[sp.soil].name} suits it best.`);
  }
  if (bigger && !wasFull) p.rot = clamp(p.rot + 8, 0, 100);
  if (bigger && !wasFull && !rotten) return no("The pot wasn't full of roots yet. Soil with no roots in it stays wet, so go up one size at a time.");
  g.coins += 4;
  if (rotten) return yes("You cut away the brown, mushy roots and gave it clean soil. Keep it on the dry side now.");
  return yes(g.kind === "bonsai" ? "You combed out the roots and trimmed a third of them. That keeps the tree small." : "Fresh soil and room for new roots.");
}

export type Job = "dead" | "bug" | "shoot" | "spent" | "dust" | "pick" | "brush";
/** Everything the hands can do right now, and how much of it. */
export function jobs(g: Game, p: Plant): Record<Job, number> {
  return {
    dead: p.dead,
    bug: p.bugs > 0 ? Math.ceil(clamp(p.bugs / 16, 1, 6)) : 0,
    shoot: g.kind === "flytrap" ? (p.bloom > 0.04 ? 1 : 0) : p.shoots,
    spent: p.spent > 0.6 && g.kind !== "sunflower" && g.kind !== "flytrap" ? 1 : 0,
    dust: p.dust > 34 && !seedling(g, p) ? 3 : 0,
    pick: p.fruits.filter((f) => f >= 0.92).length + (g.kind === "sunflower" && p.spent > 0.9 && !p.picked ? 1 : 0),
    brush: p.bloom > 0.7 && p.spent === 0 && !p.met && (g.kind === "tomato" || g.kind === "strawberry") ? 1 : 0,
  };
}
export function doJob(g: Game, p: Plant, job: Job, nth = 0): Said {
  const sp = SPECIES[g.kind];
  g.coins += 1;
  switch (job) {
    case "dead":
      p.dead = Math.max(0, p.dead - 1);
      return yes("Snip. Dead leaves invite pests and mould.");
    case "bug":
      p.bugs = p.bugs <= 20 ? 0 : p.bugs - 17;
      return yes(p.bugs ? "Got one. Keep going!" : `All the ${PESTS[p.pest].name} are gone.`);
    case "shoot":
      if (g.kind === "flytrap") rest(g, p);
      else p.shoots = Math.max(0, p.shoots - 1);
      if (g.kind === "orchid") p.wait = Math.min(p.wait, 6);
      if (g.kind === "basil") {
        p.picked += 1;
        g.coins += 1;
        if (p.bloom < 0.4) p.wait = Math.max(p.wait, 4);
      }
      return yes(sp.shoot!.why);
    case "spent":
      if (g.kind === "orchid") p.shoots = 1;
      rest(g, p);
      return yes(g.kind === "orchid" ? "The old flowers are off. Now cut the stem above its second joint." : "Old flowers off, so it can save its strength.");
    case "dust":
      p.dust = Math.max(0, p.dust - 34);
      return yes("Dust blocks the light, like a dirty window.");
    case "pick": {
      if (g.kind === "sunflower") {
        p.picked = 1;
        g.coins += 9;
        return yes("Seeds for you, and some for the birds.");
      }
      const ripe = p.fruits.map((f, i) => [f, i] as const).filter(([f]) => f >= 0.92);
      const at = ripe[Math.min(nth, ripe.length - 1)];
      if (at) p.fruits.splice(at[1], 1);
      p.picked += 1;
      g.coins += 4;
      return yes(`You grew that ${sp.fruit}! Picking helps the plant make more.`);
    }
    case "brush":
      p.met = true;
      return yes("You carried pollen from flower to flower, just as a bee does.");
  }
}

export const needsStake = (g: Game, p: Plant) => !p.stake && !!SPECIES[g.kind].prop && p.grow >= SPECIES[g.kind].prop!.at;
export function support(g: Game, p: Plant): Said {
  p.stake = true;
  p.lean *= 0.3;
  g.coins += 2;
  return yes(`${SPECIES[g.kind].prop!.name} in. Tie it loosely, in a figure of eight, so the stem can thicken.`);
}
/** Whether a new plant can be made from this one, and if not, why. */
export function canMake(g: Game, p: Plant): Said {
  const sp = SPECIES[g.kind];
  if (g.plants.length >= MOST) return no("Three is as many as fits in this window.");
  if (!sp.young) return g.seeds > 0 ? yes("You have seeds to sow.") : no("Let a flower go to seed first.");
  if (p.grow < sp.young.at) return no("It isn't big enough yet.");
  if (p.health < 55) return no("Get this one well first.");
  if ((g.kind === "strawberry" || g.kind === "spider") && !p.shoots) return no(`Wait for a ${sp.shoot!.name} to grow.`);
  return yes(sp.young.how);
}
export function make(g: Game, p: Plant, name: string) {
  const sp = SPECIES[g.kind];
  if (!canMake(g, p).ok) return null;
  if (!sp.young) g.seeds -= 1;
  if (g.kind === "strawberry" || g.kind === "spider") p.shoots -= 1;
  p.health = clamp(p.health - 4, 5, 100);
  const kid = newPlant(g.kind, p.v, name, g.next++, { gen: p.gen + 1, spot: p.spot, grow: sp.young ? 12 : 0, roots: 6 });
  g.plants.push(kid);
  g.coins += 6;
  return kid;
}

/** Another of the same kind, bought at its starting size. */
export function add(g: Game, v: number, name: string) {
  if (g.plants.length >= MOST) return null;
  const p = newPlant(g.kind, v, name, g.next++, { pot: now(g).pot });
  g.plants.push(p);
  return p;
}
/** A fresh start in the same place, after one has died or finished its year. */
export function again(g: Game, p: Plant, v: number, name: string, seed: boolean) {
  if (seed && g.seeds > 0) g.seeds -= 1;
  const kid = newPlant(g.kind, v, name, g.next++, { pot: p.pot, spot: p.spot, gen: seed ? p.gen + 1 : 1 });
  g.plants.splice(g.plants.indexOf(p), 1, kid);
  g.at = g.plants.indexOf(kid);
  return kid;
}

// ---------------------------------------------------------------- how it is
export interface Trouble {
  id: string;
  bad: number; // 0 to 100
  sign: string; // what you can see
  cause: string;
  fix: string;
}
export function troubles(g: Game, p: Plant): Trouble[] {
  const sp = SPECIES[g.kind];
  const [lo, hi] = sp.band;
  const list: Trouble[] = [];
  const add = (id: string, bad: number, sign: string, cause: string, fix: string) => bad > 0 && list.push({ id, bad: Math.min(100, bad), sign, cause, fix });
  const soft = g.kind === "cactus" ? "The sides are wrinkled and sunken" : g.kind === "flytrap" ? "The traps are limp" : "The leaves are drooping";
  if (p.water < lo) add("dry", 45 + (1 - p.water / lo) * 55, `${soft} and the pot feels light`, "It's thirsty.", "Water until the pointer is in the green.");
  if (p.rot > 22) add("rot", 30 + p.rot * 0.7, g.kind === "cactus" ? "It's going soft and yellow at the bottom" : "Leaves are yellow, though the soil is wet", "Too much water. Roots that can't breathe rot.", p.water > hi ? "Stop watering and let the soil dry. If it gets worse, repot into fresh soil." : "Water less often, or repot into fresh soil.");
  else if (p.water > hi + 5) add("wet", 34, "Water is sitting in the soil", "It's had too much to drink.", "Don't water again until the pointer drops into the green.");
  if (p.bugs > 0) add("bugs", 35 + p.bugs * 0.6, p.pest === "slug" ? "There are ragged holes in the leaves" : "Something small is moving on the leaves", `It has ${PESTS[p.pest].name}.`, `${PESTS[p.pest].about} Tap Tidy.`);
  if (p.scorch > 18) add("scorch", 25 + p.scorch * 0.5, "There are bleached, papery patches", "Hot sun through the glass burned it.", "Move it out of direct sun. Burnt patches stay, but new leaves will be fine.");
  if (p.chill > 25) add("chill", 25 + p.chill * 0.6, "Leaves by the window look dark and limp", "It's too cold by the glass at night.", "Move it away from the window until spring.");
  if (p.thin > 22) add("thin", 20 + p.thin * 0.5, "The stems are long, pale and thin", "It's stretching to find more light.", "Move it somewhere brighter.");
  if (p.salt > 25) add("salt", 25 + p.salt * 0.6, "The tips are brown and there's a white crust on the soil", g.kind === "flytrap" ? "Plant food, rich soil or tap water is harming it." : "It's had too much plant food.", g.kind === "flytrap" ? "Use rainwater only, and repot it in flytrap mix." : "Stop feeding for a while, or repot into fresh soil.");
  if (p.food < 22) add("hungry", 20 + (22 - p.food), g.kind === "flytrap" ? "It's growing slowly" : "The leaves are pale and new ones are small", "It's hungry.", g.kind === "flytrap" ? "Give it one fly." : "Feed it, but only while it's growing.");
  if (p.roots > 90) add("full", 28, "Roots are poking out of the bottom", "It's grown too big for its pot.", "Repot it one size up.");
  if (p.soil !== sp.soil && !sp.okSoil.includes(p.soil)) add("soil", 24, "It isn't growing well in this soil", `${SOILS[p.soil].name} doesn't suit it.`, `Repot it in ${SOILS[sp.soil].name.toLowerCase()}.`);
  if (needsStake(g, p)) add("stake", 22, "It's getting tall and wobbly", "Its stem needs support.", `Add a ${sp.prop!.name.toLowerCase()} from the Repot button.`);
  if (Math.abs(p.lean) > 0.42) add("lean", 18, "It's leaning to one side", "It's growing towards the window.", "Turn it, from the Light button.");
  if (p.dust > 45 && !seedling(g, p)) add("dust", 14, "The leaves are dull", "Dust is blocking the light.", "Wipe the leaves with Tidy.");
  if (p.dead > 1) add("dead", 12, "Some old leaves have gone brown", "That's normal for the lowest leaves.", "Snip them off with Tidy.");
  return list.sort((a, b) => b.bad - a.bad);
}
/** One line it shows by itself when something needs a look. */
export const plea = (g: Game, p: Plant) => troubles(g, p).find((t) => t.bad >= 22)?.sign ?? "";
export const stageOf = (g: Game, p: Plant) => [...STAGES[g.kind]].reverse().find((m) => p.done.includes(m.id));

/** Turns the numbers into something to paint. */
export function lookOf(g: Pick<Game, "kind">, p: Plant): Look {
  const [lo] = SPECIES[g.kind].band;
  const wither = p.alive ? 0 : 1;
  const r = (v: number, n = 20) => Math.round(v * n) / n;
  return {
    kind: g.kind, v: p.v, seed: p.seed, g: r(p.grow / 100, 200),
    wilt: r(Math.max(clamp((lo - p.water) / (lo * 0.8)), clamp((p.rot - 45) / 70), clamp((p.chill - 40) / 90), wither * 0.95)),
    yellow: r(Math.max(clamp((p.rot - 15) / 70), wither * (p.ended ? 0.7 : 0.5))), pale: r(clamp((26 - p.food) / 26) * (g.kind === "flytrap" ? 0.4 : 1)), crisp: r(Math.max(clamp((Math.max(p.crisp, p.salt - 10) - 8) / 80), wither * 0.9)), scorch: r(clamp((p.scorch - 10) / 70)), thin: r(p.thin / 100), lean: r(p.lean),
    dead: p.dead + (wither ? 5 : 0), shoots: p.shoots, bloom: r(p.bloom), spent: r(Math.max(p.spent, wither * 0.9)), fruits: p.fruits.map((f) => r(Math.min(1, f))), dust: r(p.dust / 100, 10), stake: p.stake, shut: g.kind === "flytrap" && p.fed < 1.2 ? 1 : 0, wild: r(p.shoots / 4),
  };
}
export const spotName = (p: Plant) => SPOTS[p.spot].name;

// ---------------------------------------------------------------- saving
export function load(at = Date.now()): { g: Game; away: number } {
  try {
    const raw = localStorage.getItem(saveKey());
    const g = raw ? (JSON.parse(raw) as Game) : null;
    if (g?.v === 1 && g.kind in SPECIES && g.plants?.length) {
      const base = fresh(g.kind);
      const full: Game = { ...base, ...g, plants: g.plants.map((p) => ({ ...newPlant(g.kind, p.v, p.name, p.id), ...p })) };
      const away = full.adopted ? Math.max(0, at - full.seen) / REAL_DAY : 0;
      if (away > 0) live(full, away, dice(Math.floor(full.clock * 1000) + 3), true);
      full.seen = at;
      return { g: full, away };
    }
  } catch {
    // A broken save starts again.
  }
  return { g: fresh(), away: 0 };
}
export function save(g: Game) {
  g.seen = Date.now();
  try {
    localStorage.setItem(saveKey(), JSON.stringify(g));
  } catch {
    // Private windows can refuse. The plant lives until the tab closes.
  }
}
