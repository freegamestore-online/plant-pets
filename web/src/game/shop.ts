/** What the shop sells, besides pots and wallpaper. */
export interface Thing { id: string; name: string; cost: number; about: string }
export const THINGS: Thing[] = [
  { id: "globe", name: "Water globe", cost: 60, about: "Stops the soil drying right out while you're away." },
  { id: "lamp", name: "Grow lamp", cost: 80, about: "Good light in any spot, even in winter." },
  { id: "ladybird", name: "Ladybirds", cost: 15, about: "Let them out on a plant with pests." },
  { id: "lights", name: "Fairy lights", cost: 40, about: "Pretty at night." },
  { id: "gnome", name: "Gnome", cost: 35, about: "He just stands there." },
  { id: "frog", name: "Frog", cost: 30, about: "Made of china, so he won't hop." },
];
