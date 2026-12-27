/** How to look after the real plant. Facts checked against the sources at the bottom. */
import type { Kind } from "./species";

export type Topic = "water" | "light" | "food" | "pot" | "grow" | "help";
export const TOPICS: { id: Topic; label: string }[] = [
  { id: "water", label: "Water" },
  { id: "light", label: "Light" },
  { id: "food", label: "Food" },
  { id: "pot", label: "Pot" },
  { id: "grow", label: "Grow" },
  { id: "help", label: "Help" },
];
export type Guide = Record<Topic, string[]> & { never: string; safety: string };

export const GUIDES: Record<Kind, Guide> = {
  sunflower: {
    water: ["Keep the soil damp, not soggy. Push a finger in to check.", "In a pot, it may need water every day when it's hot.", "Water the soil, not the leaves."],
    light: ["It needs full sun, for most of the day.", "Choose a spot sheltered from strong wind.", "Young plants turn to follow the sun."],
    food: ["Good compost feeds it for the first weeks.", "Once you see buds, give tomato feed every week or two."],
    pot: ["Sow one seed about 1 cm deep in a small pot.", "Move it to a bigger pot when roots fill the first one.", "Tall kinds need a cane. Tie the stem loosely."],
    grow: ["Sow in spring. It flowers in late summer, about 11 to 15 weeks later.", "Giant kinds pass 3 metres. Teddy Bear stays under 1 metre.", "It lives for one summer. Save the seeds and sow them next spring."],
    help: ["Slugs love the seedlings. Pick them off in the evening.", "Drooping at midday but fine by evening? That's just the heat.", "When the head droops and browns, it isn't ill. It's making seeds."],
    never: "let a young plant dry right out.", safety: "Safe for cats and dogs. The hairy leaves can make some skin itch.",
  },
  tomato: {
    water: ["Little and often. Keep the soil evenly damp.", "Going from dry to soaked makes the fruit split.", "In hot weather, water every day."],
    light: ["It needs warmth and full sun.", "Don't put it outside until the frosts are over."],
    food: ["When the first tiny fruits appear, start tomato feed.", "Then feed every 10 to 14 days."],
    pot: ["Start in a small pot, and end in one 30 to 45 cm wide.", "Tie the stem to a cane as it grows.", "Tall kinds: pinch out the side shoots that grow between leaf and stem."],
    grow: ["Seeds come up within about two weeks, somewhere warm.", "Tap the open flowers, so the pollen falls and fruit can form.", "Pick when the colour is full, from the middle of summer."],
    help: ["Black patch under the fruit? It has been watered unevenly.", "Clouds of tiny white insects are whitefly.", "Yellow lowest leaves are normal. Take them off."],
    never: "eat the leaves or stems. Only the ripe fruit is food.", safety: "The leaves, stems and green fruit are poisonous to cats, dogs and horses.",
  },
  strawberry: {
    water: ["Keep it damp while it flowers and fruits.", "Water in the morning, under the leaves.", "Keep the middle of the plant and the fruit dry, or they rot."],
    light: ["Full sun makes the sweetest fruit.", "It will put up with a little shade."],
    food: ["Feed about every two weeks from spring.", "Change to tomato feed when flower buds show."],
    pot: ["Plant it with its crown level with the top of the soil. Buried crowns rot.", "Pots and hanging baskets are fine.", "Start again with new plants after about four years."],
    grow: ["It flowers in spring and fruits in early summer.", "Indoors, brush a soft paintbrush from flower to flower.", "Runners are baby plants. Pin one into a pot, and cut the string when it has roots."],
    help: ["Slugs and birds want the fruit too. Cover it with a net.", "Cut off old, brown leaves.", "Fruit doesn't ripen after picking, so wait until it's coloured all over."],
    never: "bury the crown.", safety: "Safe for cats and dogs.",
  },
  basil: {
    water: ["Water in the morning, so it isn't cold and wet at night.", "Water the soil, not the leaves.", "Dry soil makes it flower too early."],
    light: ["A warm, sunny windowsill is best.", "It hates cold. Keep it off icy window glass."],
    food: ["All-round feed every couple of weeks in summer is plenty.", "Skip tomato feed. That pushes it to flower."],
    pot: ["Sow a few seeds thinly and give each plant some space.", "Shop pots are crowded. Split one into three or four pots."],
    grow: ["It takes six to eight weeks from seed to first picking.", "Pinch out the tips, just above a pair of leaves. Two new shoots grow there.", "Snip off flower stems to keep the leaves tasty, or leave some for the bees."],
    help: ["Seedlings falling over? They're too wet.", "Check soft tips for greenfly.", "Black, limp leaves mean that it got cold."],
    never: "leave it in the cold. Frost kills it in one night.", safety: "Safe for cats and dogs. Wash the leaves before you eat them.",
  },
  cactus: {
    water: ["In spring and summer, water well once the top of the soil is dry.", "In winter, give just enough to stop it shrivelling.", "Too much water is what kills most of them."],
    light: ["Give it the sunniest sill you have.", "After a dark winter, move it into strong sun bit by bit."],
    food: ["Cactus feed or tomato feed, once a month in spring and summer.", "Nothing in winter."],
    pot: ["Use gritty cactus mix, so that water runs through.", "Move it up one size when roots fill the pot, in spring.", "Hold it with folded newspaper, not with your fingers."],
    grow: ["It grows slowly. A real one may add a few centimetres in a year.", "A cool, dry winter rest helps it to flower in spring.", "Some kinds make babies at the side that you can pot."],
    help: ["Soft and yellow at the bottom means rot. Stop watering.", "Wrinkled sides mean that it's thirsty.", "White fluff in the creases may be mealybugs."],
    never: "stand it in water.", safety: "Not poisonous to most pets, but the spines hurt. Keep it out of reach.",
  },
  orchid: {
    water: ["About once a week while it grows, and less in winter.", "Use rainwater if you can, not too cold.", "Let it drain. Roots that sit in water rot.", "Silver roots are dry. Green roots have just had a drink."],
    light: ["Bright light, but no direct sun in summer.", "A window that gets morning sun is good."],
    food: ["Weak orchid feed, while it's growing.", "Too much burns the roots."],
    pot: ["Use orchid bark, never ordinary compost.", "A clear pot lets light reach the roots.", "Give it fresh bark about every two years."],
    grow: ["The flowers can last two or three months.", "When they fade, cut the stem above the second joint. It may flower again.", "A few cooler weeks can start a new flower stem."],
    help: ["Limp leaves can mean too dry or too wet, so look at the roots.", "Roots that climb out of the pot are normal. Leave them.", "Buds that drop often mean a cold draught or a sudden move."],
    never: "plant it in potting compost.", safety: "Safe for cats and dogs.",
  },
  monstera: {
    water: ["Let the soil get nearly dry, then water well.", "Water less in winter.", "Yellow leaves often mean too much water."],
    light: ["Bright light, away from direct sun.", "It lives in a darker room, but makes fewer holes."],
    food: ["All-round feed once a month, from spring to early autumn."],
    pot: ["Repot every few years, in spring.", "Give it a moss pole. In the wild it climbs trees.", "Tuck the long air roots into the pole or the soil."],
    grow: ["Baby leaves are whole. Splits and holes come after two or three years.", "It likes a warm room, 18 to 25 degrees.", "Wipe the big leaves with a damp cloth."],
    help: ["Brown, papery patches are sunburn.", "No holes in the new leaves? It needs more light.", "White fluff may be mealybugs."],
    never: "chew it, or let a baby or a pet chew it.", safety: "Poisonous to people, cats and dogs. The sap stings, so wear gloves to cut it.",
  },
  flytrap: {
    water: ["Only rainwater. Tap water slowly kills it.", "In spring and summer, stand the pot in about 1 cm of water.", "In winter, keep it just damp."],
    light: ["It needs lots of sun. The traps turn red in strong light.", "In winter it wants a cool, bright place."],
    food: ["It makes its food from light, like any plant.", "A few insects a year are enough. It can go for months without any.", "Never give it plant food."],
    pot: ["Use carnivorous plant mix, with no plant food in it.", "Repot in early spring, every couple of years."],
    grow: ["Two touches on the tiny hairs, and the trap shuts.", "In winter it dies back and looks almost dead. It returns in spring.", "Snip the flower stalk while it's short, to save its strength."],
    help: ["Each trap works only a few times and then goes black. Cut it off.", "Traps that don't close may be old, cold or tired.", "Look for greenfly on curled new leaves."],
    never: "poke the traps for fun. Each snap uses a lot of energy.", safety: "Safe for cats and dogs, and for fingers.",
  },
  spider: {
    water: ["Keep it lightly damp in spring and summer.", "Water less in winter, and tip away what's left in the saucer.", "Rainwater helps if the tips go brown."],
    light: ["Bright light, out of the hot sun.", "It copes with shade, but its stripes fade."],
    food: ["All-round feed every other month, in spring and summer."],
    pot: ["Repot every year or two. Its thick white roots fill a pot fast.", "A snug pot helps it to make babies."],
    grow: ["Babies come from about a year old, on long stems.", "Pot a baby when it has little roots of its own.", "One plant can give you enough for all your friends."],
    help: ["Brown tips? Too dry, too much food, or hard tap water.", "Pale and floppy? Too dark or too wet.", "Snip brown tips off with clean scissors."],
    never: "leave it standing in water.", safety: "Safe for cats and dogs, though cats love to chew it.",
  },
  bonsai: {
    water: ["Check it every day. The tiny pot dries out fast.", "Water when the top just starts to dry, until it runs out of the holes.", "Never let it dry right out."],
    light: ["Lots of light, but out of hot, direct sun.", "Turn it now and then, so that every side grows."],
    food: ["A little bonsai feed every week or two while it grows.", "Stop, or feed less, in winter."],
    pot: ["Use bonsai mix. It drains but stays damp.", "Every two to five years, in early spring, trim up to a third of the roots.", "Then put it back in the same pot. That's how it stays small."],
    grow: ["It's a normal tree, kept small by pruning.", "When a shoot is 2 to 3 cm long, cut it back to the first pair of leaves.", "Indoor kinds like it warm, above 15 degrees."],
    help: ["Leaves dropping? Check the water first, then the light.", "Long gaps between the leaves mean too little light.", "Fine webs mean red spider mites. Mist the leaves."],
    never: "treat it like a toy that needs nothing. It's a living tree.", safety: "Chinese elm is safe for pets. Ficus and jade are poisonous to cats and dogs.",
  },
};
export const SOURCES = "the Royal Horticultural Society, BBC Gardeners' World and the ASPCA";
