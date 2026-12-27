/** The ten plants, their varieties and the numbers their care runs on. */
export type Kind = "sunflower" | "tomato" | "strawberry" | "basil" | "cactus" | "orchid" | "monstera" | "flytrap" | "spider" | "bonsai";
export type Spot = "sun" | "bright" | "shade";
export type Soil = "multi" | "gritty" | "bark" | "bog" | "bonsai";
export type Feed = "general" | "tomato" | "cactus" | "orchid" | "bonsai" | "fly" | "compost" | "fizzy" | "burger";
export type Pest = "greenfly" | "whitefly" | "mealybug" | "slug" | "mite";
export type Verdict = "best" | "fine" | "bad";

export interface Variety {
  name: string;
  about: string;
  dot: [string, string]; // two colours for its button
}

export interface Species {
  label: string; // Sunflower
  one: string; // sunflower, as in "your sunflower"
  about: string;
  level: "Easy" | "Medium" | "Tricky";
  start: number; // how grown it is on the first day, 0 is a seed
  startAs: string;
  days: number; // days of good care from seed to full size
  thirst: number; // how much of its water it uses in a warm day
  band: [number, number]; // where its water should be
  rest: number; // how much of that thirst is left in winter
  light: Record<Spot, number>; // how well it grows in each spot
  burns: boolean; // direct summer sun scorches it
  cold: boolean; // cold glass on a winter night hurts it
  hunger: number; // food used in a day of growing
  soil: Soil;
  okSoil: Soil[];
  feeds: Partial<Record<Feed, Verdict>>;
  feedDays: string;
  rain: boolean; // needs rainwater
  prop: null | { at: number; name: string };
  roots: number; // how fast it fills a pot, in days
  pests: Pest[];
  annual: number; // days it lives once grown, 0 for years
  flowerAt: number; // grown this much before it flowers, 200 for never
  flowerIn: number[]; // seasons, 0 is spring
  fruit: string; // what you pick
  shoot: null | { name: string; act: string; why: string }; // what the scissors are for
  young: null | { act: string; how: string; at: number }; // how to make a new one
  names: string[];
  safe: boolean; // safe for cats and dogs
  varieties: Variety[];
}

export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"] as const;
export const SPOTS: Record<Spot, { name: string; about: string }> = {
  sun: { name: "Sunny window", about: "Direct sun for most of the day" },
  bright: { name: "Bright, out of the sun", about: "By the window, behind a thin curtain" },
  shade: { name: "Shady shelf", about: "Across the room from the window" },
};
export const SOILS: Record<Soil, { name: string; about: string }> = {
  multi: { name: "Potting compost", about: "Rich, and it holds water well" },
  gritty: { name: "Cactus mix", about: "Compost with grit, so water runs through" },
  bark: { name: "Orchid bark", about: "Chunks of bark with air between them" },
  bog: { name: "Flytrap mix", about: "Shops call it carnivorous plant mix. No food in it" },
  bonsai: { name: "Bonsai mix", about: "Small grains that drain but stay damp" },
};
export const FEEDS: Record<Feed, { name: string; about: string }> = {
  general: { name: "All-round feed", about: "For leaves and roots" },
  tomato: { name: "Tomato feed", about: "High in potassium, for flowers and fruit" },
  cactus: { name: "Cactus feed", about: "Low in nitrogen, for slow growers" },
  orchid: { name: "Orchid feed", about: "Very weak, for roots in bark" },
  bonsai: { name: "Bonsai feed", about: "Small and often" },
  fly: { name: "A fly", about: "Lunch, for a very few plants" },
  compost: { name: "Garden compost", about: "Old peelings and leaves, rotted down" },
  fizzy: { name: "Fizzy drink", about: "Is that plant food?" },
  burger: { name: "Bit of burger", about: "Would a plant like that?" },
};
export const PESTS: Record<Pest, { name: string; about: string }> = {
  greenfly: { name: "greenfly", about: "Tiny green insects that suck sap from soft new shoots. Wipe or wash them off, or let ladybirds eat them." },
  whitefly: { name: "whitefly", about: "Tiny white insects under the leaves that fly up when you touch the plant. Wipe them off." },
  mealybug: { name: "mealybugs", about: "Slow insects that look like bits of white fluff. Wipe them off with a damp cotton bud." },
  slug: { name: "slugs", about: "They come at night and eat holes in soft leaves. Pick them off by torchlight." },
  mite: { name: "red spider mites", about: "Almost too small to see. They speckle the leaves and spin fine webs in dry air. Rinse the leaves." },
};

export const SPECIES: Record<Kind, Species> = {
  sunflower: {
    label: "Sunflower", one: "sunflower", about: "From one seed to a giant flower in a single summer.", level: "Easy",
    start: 0, startAs: "a seed", days: 15, thirst: 30, band: [40, 80], rest: 0.7,
    light: { sun: 1, bright: 0.5, shade: 0.15 }, burns: false, cold: true, hunger: 9,
    soil: "multi", okSoil: [], feeds: { tomato: "best", general: "fine", compost: "fine" }, feedDays: "every week or two once buds show", rain: false,
    prop: { at: 45, name: "Bamboo cane" }, roots: 9, pests: ["slug", "greenfly"], annual: 13, flowerAt: 82, flowerIn: [0, 1, 2, 3], fruit: "seed head",
    shoot: null, young: null,
    names: ["Sunny", "Goldie", "Ray", "Tall Paul", "Daisy", "Soleil"], safe: true,
    varieties: [
      { name: "Giant Yellow", about: "The classic. A real one can pass 3 metres.", dot: ["#f6b91c", "#5a3418"] },
      { name: "Teddy Bear", about: "Short and as fluffy as a pompom.", dot: ["#f8c22a", "#e09b16"] },
      { name: "Velvet Queen", about: "Dark, coppery red petals.", dot: ["#8e2f1b", "#2f1a12"] },
      { name: "Italian White", about: "Cream petals round a dark middle.", dot: ["#f7ecc2", "#3a2417"] },
    ],
  },
  tomato: {
    label: "Tomato", one: "tomato plant", about: "Sow it, tie it up, and pick your own lunch.", level: "Medium",
    start: 0, startAs: "a seed", days: 16, thirst: 32, band: [45, 82], rest: 0.7,
    light: { sun: 1, bright: 0.5, shade: 0.12 }, burns: false, cold: true, hunger: 11,
    soil: "multi", okSoil: [], feeds: { tomato: "best", general: "fine", compost: "fine" }, feedDays: "every 10 to 14 days once fruit forms", rain: false,
    prop: { at: 38, name: "Cane and string" }, roots: 8, pests: ["whitefly", "greenfly"], annual: 18, flowerAt: 58, flowerIn: [0, 1, 2, 3], fruit: "tomato",
    shoot: { name: "side shoot", act: "Pinch out", why: "Side shoots take the energy that fruit needs, so tall tomatoes have them pinched out." }, young: null,
    names: ["Tommy", "Ruby", "Cherry", "Rosso", "Pip", "Salsa"], safe: false,
    varieties: [
      { name: "Gardener's Delight", about: "Sweet red cherry tomatoes.", dot: ["#e23b2a", "#b3231a"] },
      { name: "Sungold", about: "Small, orange and very sweet.", dot: ["#f7982a", "#e0741a"] },
      { name: "Black Cherry", about: "Dark purple-brown fruit.", dot: ["#6b2a34", "#43202a"] },
      { name: "Moneymaker", about: "Round red tomatoes, good for sandwiches.", dot: ["#d8352a", "#f05a3c"] },
    ],
  },
  strawberry: {
    label: "Strawberry", one: "strawberry plant", about: "White flowers, red fruit, and babies on strings.", level: "Easy",
    start: 24, startAs: "a small plant", days: 16, thirst: 26, band: [42, 78], rest: 0.4,
    light: { sun: 1, bright: 0.7, shade: 0.2 }, burns: false, cold: false, hunger: 8,
    soil: "multi", okSoil: [], feeds: { tomato: "best", general: "fine", compost: "fine" }, feedDays: "every two weeks from spring", rain: false,
    prop: null, roots: 14, pests: ["slug", "greenfly"], annual: 0, flowerAt: 55, flowerIn: [0, 1], fruit: "strawberry",
    shoot: { name: "runner", act: "Snip", why: "Runners are long stems with baby plants. They use energy, so snip them unless you want new plants." },
    young: { act: "Pot up a runner", how: "Press the baby plant into its own pot, wait for roots, then cut the string.", at: 60 },
    names: ["Berry", "Scarlet", "Jam", "Poppet", "Rosie", "Fraise"], safe: true,
    varieties: [
      { name: "Cambridge Favourite", about: "The one many gardens grow.", dot: ["#dd2f33", "#b51f2a"] },
      { name: "Mara des Bois", about: "Small, dark and full of scent.", dot: ["#a51c32", "#7d1428"] },
      { name: "Pineberry", about: "White fruit with red seeds.", dot: ["#f8e9e2", "#d8433f"] },
      { name: "Toscana", about: "Bright pink flowers.", dot: ["#e2447f", "#d42a35"] },
    ],
  },
  basil: {
    label: "Basil", one: "basil plant", about: "A kitchen herb that likes to be picked.", level: "Medium",
    start: 0, startAs: "a pinch of seeds", days: 11, thirst: 28, band: [42, 76], rest: 0.75,
    light: { sun: 1, bright: 0.65, shade: 0.15 }, burns: false, cold: true, hunger: 8,
    soil: "multi", okSoil: [], feeds: { general: "best", compost: "fine", tomato: "bad" }, feedDays: "every couple of weeks in summer", rain: false,
    prop: null, roots: 9, pests: ["greenfly", "slug"], annual: 22, flowerAt: 88, flowerIn: [0, 1, 2, 3], fruit: "",
    shoot: { name: "leafy tip", act: "Pick", why: "Pick the tip and two new ones grow below it, so the plant gets bushier." },
    young: { act: "Root a cutting", how: "Stand a snipped tip in a glass of water for a week or two, then pot it.", at: 50 },
    names: ["Pesto", "Basil", "Minty", "Leafy", "Genova", "Herbie"], safe: true,
    varieties: [
      { name: "Sweet Genovese", about: "Big soft leaves, for pesto and pizza.", dot: ["#5fae3c", "#3f8a2e"] },
      { name: "Dark Opal", about: "Purple leaves.", dot: ["#5c2a52", "#3e1c3a"] },
      { name: "Greek", about: "A tight ball of tiny leaves.", dot: ["#7cc24a", "#55992f"] },
      { name: "Thai", about: "Pointed leaves and purple stems.", dot: ["#4b9440", "#7a3a72"] },
    ],
  },
  cactus: {
    label: "Cactus", one: "cactus", about: "Tough, slow and full of surprises.", level: "Easy",
    start: 34, startAs: "a young cactus", days: 34, thirst: 9, band: [14, 52], rest: 0.25,
    light: { sun: 1, bright: 0.6, shade: 0.15 }, burns: false, cold: false, hunger: 3,
    soil: "gritty", okSoil: [], feeds: { cactus: "best", tomato: "fine", general: "bad", compost: "bad" }, feedDays: "once a month in spring and summer", rain: false,
    prop: null, roots: 30, pests: ["mealybug", "mite"], annual: 0, flowerAt: 62, flowerIn: [0, 1], fruit: "",
    shoot: null, young: { act: "Pot up an offset", how: "Ease off a little cactus from the side, let it dry for a few days, then pot it.", at: 70 },
    names: ["Spike", "Prickles", "Needles", "Cleo", "Dusty", "Ouch"], safe: true,
    varieties: [
      { name: "Golden Barrel", about: "A round ball with golden spines.", dot: ["#4f8a4a", "#eac65a"] },
      { name: "Bunny Ears", about: "Flat pads that look like ears.", dot: ["#6faa57", "#e8cf7e"] },
      { name: "Old Lady", about: "White hair and a crown of pink flowers.", dot: ["#e9ece2", "#e0508f"] },
      { name: "Bishop's Cap", about: "A star shape with hardly any spines.", dot: ["#8fa794", "#f2d44a"] },
    ],
  },
  orchid: {
    label: "Moth orchid", one: "orchid", about: "Flowers that can last for months.", level: "Tricky",
    start: 34, startAs: "a young plant", days: 24, thirst: 15, band: [28, 62], rest: 0.6,
    light: { sun: 0.45, bright: 1, shade: 0.35 }, burns: true, cold: true, hunger: 4,
    soil: "bark", okSoil: [], feeds: { orchid: "best", general: "bad", tomato: "bad", compost: "bad" }, feedDays: "weakly, every other watering while it grows", rain: true,
    prop: { at: 60, name: "Flower stake" }, roots: 26, pests: ["mealybug", "greenfly"], annual: 0, flowerAt: 58, flowerIn: [0, 1, 3], fruit: "",
    shoot: { name: "old flower stem", act: "Cut", why: "Cut above the second joint and a new flower stem may grow from it." },
    young: { act: "Pot up a keiki", how: "A keiki is a baby plant on the flower stem. Pot it once it has roots of its own.", at: 82 },
    names: ["Luna", "Silk", "Bella", "Moth", "Opal", "Orla"], safe: true,
    varieties: [
      { name: "Snow White", about: "Large, pure white flowers.", dot: ["#fbfaf5", "#f0c94c"] },
      { name: "Pink", about: "Magenta pink all over.", dot: ["#d667ab", "#a92c7f"] },
      { name: "Yellow", about: "Lemon with a red lip.", dot: ["#f2d95c", "#b8343c"] },
      { name: "Harlequin", about: "White with purple splashes.", dot: ["#f7eef5", "#83266c"] },
    ],
  },
  monstera: {
    label: "Swiss cheese plant", one: "Swiss cheese plant", about: "Giant leaves that grow their own holes.", level: "Easy",
    start: 26, startAs: "a small plant", days: 26, thirst: 17, band: [26, 66], rest: 0.5,
    light: { sun: 0.5, bright: 1, shade: 0.45 }, burns: true, cold: true, hunger: 5,
    soil: "multi", okSoil: ["bark"], feeds: { general: "best", compost: "fine", tomato: "fine" }, feedDays: "once a month in spring and summer", rain: false,
    prop: { at: 45, name: "Moss pole" }, roots: 18, pests: ["mealybug", "mite"], annual: 0, flowerAt: 200, flowerIn: [], fruit: "",
    shoot: null, young: { act: "Root a cutting", how: "Cut a stem below a joint with an air root, and stand it in water until it roots.", at: 62 },
    names: ["Monty", "Swiss", "Holey", "Jungle", "Figaro", "Leafa"], safe: false,
    varieties: [
      { name: "Classic", about: "Big, split, shiny green leaves.", dot: ["#2f7d43", "#1f5b32"] },
      { name: "Thai Constellation", about: "Green with cream stars.", dot: ["#3b8048", "#f1ecc9"] },
      { name: "Albo", about: "Leaves that are half white.", dot: ["#f6f6ec", "#2f7a42"] },
      { name: "Monkey Mask", about: "Thin leaves, more hole than leaf.", dot: ["#57a24a", "#37762f"] },
    ],
  },
  flytrap: {
    label: "Venus flytrap", one: "Venus flytrap", about: "It eats insects. Do not feed it plant food.", level: "Tricky",
    start: 30, startAs: "a small plant", days: 24, thirst: 26, band: [58, 97], rest: 0.4,
    light: { sun: 1, bright: 0.7, shade: 0.12 }, burns: false, cold: false, hunger: 2.4,
    soil: "bog", okSoil: [], feeds: { fly: "best", general: "bad", tomato: "bad", cactus: "bad", orchid: "bad", bonsai: "bad", compost: "bad" }, feedDays: "a few insects a year, no more", rain: true,
    prop: null, roots: 28, pests: ["greenfly", "mealybug"], annual: 0, flowerAt: 66, flowerIn: [0], fruit: "",
    shoot: { name: "flower stalk", act: "Snip", why: "Flowering tires a small flytrap out, so most growers snip the stalk while it is short." },
    young: { act: "Divide the clump", how: "In early spring, tip it out and gently pull apart crowns that have roots of their own.", at: 72 },
    names: ["Snap", "Chomp", "Vee", "Jaws", "Fang", "Nibbles"], safe: true,
    varieties: [
      { name: "Typical", about: "Green traps that blush red inside.", dot: ["#7cbf45", "#d8494a"] },
      { name: "Red Dragon", about: "Dark red all over.", dot: ["#8a2230", "#5e1722"] },
      { name: "Big Mouth", about: "A small plant with large traps.", dot: ["#8ccb4e", "#e4564e"] },
      { name: "Dentate", about: "Short teeth, like a shark.", dot: ["#69ad3e", "#c93f4d"] },
    ],
  },
  spider: {
    label: "Spider plant", one: "spider plant", about: "Nearly unkillable, and it dangles its babies.", level: "Easy",
    start: 24, startAs: "a baby plant", days: 18, thirst: 24, band: [30, 72], rest: 0.45,
    light: { sun: 0.6, bright: 1, shade: 0.5 }, burns: true, cold: true, hunger: 4,
    soil: "multi", okSoil: [], feeds: { general: "best", compost: "fine", tomato: "fine" }, feedDays: "every other month in spring and summer", rain: false,
    prop: null, roots: 13, pests: ["greenfly", "mite"], annual: 0, flowerAt: 60, flowerIn: [0, 1, 2], fruit: "",
    shoot: { name: "baby", act: "Snip off", why: "Too many babies tire the parent. Snip some off, and pot the ones you want to keep." },
    young: { act: "Pot up a baby", how: "Choose one with little roots, press it into damp compost, and cut the stem.", at: 58 },
    names: ["Webster", "Legs", "Charlie", "Stripe", "Dangles", "Itsy"], safe: true,
    varieties: [
      { name: "Vittatum", about: "A cream stripe down the middle.", dot: ["#f3f0cf", "#4d9a45"] },
      { name: "Variegatum", about: "Green in the middle with cream edges.", dot: ["#4d9a45", "#f3f0cf"] },
      { name: "Bonnie", about: "Curly leaves.", dot: ["#8cc665", "#f3f0cf"] },
      { name: "Plain Green", about: "The wild kind, no stripes.", dot: ["#4f9c44", "#347a34"] },
    ],
  },
  bonsai: {
    label: "Bonsai", one: "bonsai", about: "A real tree, kept small by you.", level: "Tricky",
    start: 36, startAs: "a young tree", days: 36, thirst: 25, band: [40, 74], rest: 0.6,
    light: { sun: 0.6, bright: 1, shade: 0.25 }, burns: true, cold: true, hunger: 7,
    soil: "bonsai", okSoil: [], feeds: { bonsai: "best", general: "fine", compost: "bad" }, feedDays: "a little every week or two while it grows", rain: false,
    prop: null, roots: 26, pests: ["mite", "greenfly"], annual: 0, flowerAt: 200, flowerIn: [], fruit: "",
    shoot: { name: "long shoot", act: "Trim", why: "Cut long shoots back to the first pair of leaves. That keeps the tree small and its shape neat." }, young: { act: "Root a cutting", how: "Push a trimmed shoot into damp mix, cover it with a clear bag, and wait a few weeks.", at: 80 },
    names: ["Acorn", "Twig", "Willow", "Moss", "Old Oak", "Kiko"], safe: false,
    varieties: [
      { name: "Chinese Elm", about: "Tiny leaves and a curvy trunk. Good first tree.", dot: ["#5a9a3e", "#8a6a4c"] },
      { name: "Ficus", about: "Shiny leaves and thick roots.", dot: ["#2f7a3c", "#a3937e"] },
      { name: "Fukien Tea", about: "Dark leaves and small white flowers.", dot: ["#2c5f34", "#ffffff"] },
      { name: "Jade Tree", about: "Fat leaves that store water.", dot: ["#5fa85a", "#c0533a"] },
    ],
  },
};
export const KINDS = Object.keys(SPECIES) as Kind[];
/** "a sunflower", "an orchid" */
export const aOne = (k: Kind) => `${/^[aeio]/i.test(SPECIES[k].one) ? "an" : "a"} ${SPECIES[k].one}`;
