/** The diary: what to expect from each plant, in order, and how long the real thing takes. */
import type { Plant } from "./sim";
import type { Kind } from "./species";

export interface Mark {
  id: string;
  title: string;
  real: string;
  when: (p: Plant) => boolean;
}
const at = (id: string, grow: number, title: string, real: string): Mark => ({ id, title, real, when: (p) => p.grow >= grow });
const bloom = (title: string, real: string): Mark => ({ id: "bloom", title, real, when: (p) => p.bloom > 0.75 });
const pick = (title: string, real: string): Mark => ({ id: "pick", title, real, when: (p) => p.picked > 0 });

export const STAGES: Record<Kind, Mark[]> = {
  sunflower: [
    at("up", 3, "It's up!", "A real seed comes up in one to two weeks."),
    at("true", 11, "First true leaves", "They look different from the two seed leaves. About 3 weeks."),
    at("tall", 50, "Racing upwards", "In warm weather you can almost watch it grow."),
    at("bud", 74, "A green bud", "Young buds turn to follow the sun through the day."),
    bloom("In flower", "About 11 to 15 weeks after sowing."),
    pick("Seeds saved", "The head is ready when its back turns yellow-brown."),
  ],
  tomato: [
    at("up", 3, "It's up!", "Usually within two weeks, somewhere warm."),
    at("true", 11, "First true leaves", "Rub one gently. It already smells of tomato."),
    at("tall", 40, "Time for a cane", "Tie it in as it climbs."),
    bloom("Yellow flowers", "Tap them, or let bees in, to spread the pollen."),
    { id: "fruit", title: "Green tomatoes", real: "Start tomato feed when they begin to swell.", when: (p) => p.fruits.length > 0 },
    pick("First ripe tomato", "About 3 to 4 months after sowing."),
  ],
  strawberry: [
    at("leaf", 34, "New leaves in threes", "They unfold like little fans in spring."),
    at("bush", 50, "A bushy plant", "The crown sits just at the top of the soil, never under it."),
    bloom("White or pink flowers", "In spring. A dark middle means that frost got it."),
    { id: "fruit", title: "Green berries", real: "They start behind the petals.", when: (p) => p.fruits.length > 0 },
    pick("First ripe strawberry", "Red all over. They don't ripen after picking."),
    { id: "run", title: "A runner", real: "Mostly after the fruit, in summer.", when: (p) => p.shoots > 0 },
  ],
  basil: [
    at("up", 3, "It's up!", "One to two weeks on a warm windowsill."),
    at("true", 11, "First true leaves", "Now each plant needs some space."),
    pick("First picking", "Pinch the tips when it's about as tall as your hand."),
    at("bush", 70, "A proper bush", "Six to eight weeks after sowing."),
    bloom("Flowering", "Bees love it, but the leaves taste weaker."),
  ],
  cactus: [
    at("new", 40, "New spines on top", "Fresh growth is brighter. Look in spring."),
    at("mid", 55, "Twice the size", "Real cacti may take several years to do this."),
    bloom("In flower!", "After a cool, dry winter and lots of light. Some kinds wait for many years."),
    at("pup", 70, "A baby at the side", "It's called an offset."),
    at("big", 95, "A grand old cactus", "Many live longer than people do."),
  ],
  orchid: [
    at("leaf", 42, "A new leaf", "One or two a year is normal."),
    at("root", 52, "Silver roots", "Silver means dry and green means just watered."),
    bloom("In flower", "The flowers can last two to three months or more."),
    { id: "again", title: "The stem is cut", real: "Cut above the second joint and it may flower again.", when: (p) => p.done.includes("bloom") && p.bloom === 0 && p.shoots === 0 },
    at("big", 92, "Full grown", "A happy one can flower every year for years."),
  ],
  monstera: [
    at("leaf", 34, "A new leaf unrolls", "It starts as a tight, pale green tube."),
    at("split", 48, "The first split leaf", "Real plants need two or three years, and good light."),
    { id: "pole", title: "Climbing its pole", real: "In the forest it climbs up tree trunks.", when: (p) => p.stake },
    at("hole", 74, "Holes as well as splits", "They let light through to the leaves below."),
    at("big", 96, "A jungle giant", "Real leaves can grow wider than a dinner plate."),
  ],
  flytrap: [
    at("trap", 38, "A new trap opens", "Every leaf ends in a trap."),
    { id: "ate", title: "First catch", real: "Two touches in about 20 seconds and it shuts.", when: (p) => p.picked > 0 },
    at("red", 55, "Traps turn red inside", "Strong sun brings out the colour."),
    { id: "bloom", title: "A flower stalk", real: "It grows tall in spring, to keep bees away from the traps.", when: (p) => p.bloom > 0.3 },
    at("clump", 74, "A crowded clump", "Time to divide it, every few years."),
  ],
  spider: [
    at("leaf", 34, "Leaves start to arch", "It grows fast in spring and summer."),
    at("bush", 52, "A fountain of leaves", "About a year from a small baby."),
    bloom("Tiny white flowers", "They open on long, yellow stems."),
    { id: "baby", title: "The first baby", real: "From about a year old, when the pot is snug.", when: (p) => p.shoots > 0 && p.grow > 58 },
    at("big", 94, "A family tree", "One plant can make dozens of babies."),
  ],
  bonsai: [
    { id: "cut", title: "The first trim", real: "Cut long shoots back to the first pair of leaves.", when: (p) => p.done.includes("long") && p.shoots === 0 },
    { id: "long", title: "A long shoot", real: "Shoots appear all through spring and summer.", when: (p) => p.shoots > 0 },
    at("pads", 50, "Leaves form clouds", "Bonsai growers call them pads."),
    at("trunk", 72, "A thicker trunk", "This takes real trees many years."),
    at("old", 95, "It looks ancient", "Some real bonsai are hundreds of years old."),
  ],
};
