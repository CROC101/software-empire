import type { Scene } from "./show";

/**
 * Real cats, cut out and dressed for the party. The photographs are from Unsplash, under its free licence
 * (unsplash.com/photos/...): beg 2XokO_Xs0Gw, boxer slvc2JXOmHk, grump AGehl6k8xVo, jacket yJozLVBxNA0,
 * laugh x170FVylLLg, look rwg, peek SDbVALods, shades yMSecCHsIBc, shock Tn8DLxwuDMA, stand sR0cTmQHPug,
 * tongue O_UbPKaz6no, tux 6qDN30JLwHU, walk p6yH8VmGqxo, wall W6b7xDGpg, wave ZCHj_2lJP00.
 */
export const LOOKS = {
  beg: "A kitten on its hind legs, paws together, wearing a big bow.",
  boxer: "A kitten throwing a punch.",
  grump: "A fluffy grey cat laughing under a gold crown.",
  jacket: "A very serious orange cat in a track jacket and a leopard party hat.",
  laugh: "A cat in a party hat, singing at the top of its lungs.",
  look: "A kitten in a party hat, looking up.",
  peek: "Half an orange cat, peeking in.",
  shades: "A grey cat in round sunglasses and a silver chain.",
  shock: "A white cat with a 2027 headband and its mouth wide open.",
  stand: "An orange cat standing up with a heart balloon.",
  tongue: "A grey kitten licking its nose.",
  tux: "A black and white cat with a bow tie.",
  walk: "A round orange cat on a walk, with a bow on its tail.",
  wall: "A white and black cat, looking round the corner.",
  wave: "A kitten with one paw in the air.",
};
export type Name = keyof typeof LOOKS;

/** its middle in % of the width, then its height and how high it stands, both in % of the shorter side */
export type Spot = [x: number, size: number, up?: number];

export type Guest = {
  who: Name;
  /** on a screen wider than high, and on a phone held upright. Without one it does not come there. */
  wide?: Spot;
  tall?: Spot;
  /** one line for each time the thing to do in this scene has been done. The last one stays. */
  say?: string[];
  from?: number;
  till?: number;
  /** leans in from here instead of standing at x */
  edge?: "left" | "right" | "page";
  does?: "bop" | "sway" | "punch" | "fly" | "parade";
  late?: number;
};

const MONTHS: [Name, string][] = [
  ["boxer", "me first! me first!"],
  ["tux", "new year, new tie."],
  ["beg", "no flowers. only me."],
  ["shades", "very cool. 3% battery."],
  ["shock", "WATER guns??"],
  ["laugh", "LALALALAAAA"],
  ["walk", "my plan: walk. nap. walk."],
  ["look", "ooooh."],
  ["grump", "hehehehehe"],
  ["peek", "is it gone?"],
  ["jacket", "this IS my costume."],
  ["stand", "I saved you a seat. I sat on it."],
  ["tongue", "tasty year. 10/10."],
];

export const GUESTS: Record<Scene, Guest[]> = {
  call: [
    {
      who: "peek",
      edge: "left",
      wide: [0, 40, 20],
      tall: [0, 36, 8],
      say: ["psst. pick up.", ""],
      late: 1.4,
    },
    {
      who: "jacket",
      wide: [82, 42],
      tall: [84, 42],
      say: ["security. is there a problem?", ""],
      from: 1,
    },
    {
      who: "shock",
      wide: [22, 42],
      tall: [32, 40],
      say: ["you pressed DECLINE?!", ""],
      from: 2,
      does: "bop",
    },
    { who: "beg", wide: [66, 36], tall: [64, 34], say: ["pleeeease.", ""], from: 3, does: "sway" },
    { who: "laugh", wide: [44, 28], tall: [46, 40], say: ["ANSWERRRRR"], from: 4, does: "bop" },
  ],
  old: [
    {
      who: "tux",
      wide: [8, 30],
      tall: [13, 30],
      say: ["I dressed up for this.", "careful...", "my EARS."],
      does: "sway",
    },
    {
      who: "boxer",
      edge: "right",
      wide: [0, 32, 14],
      tall: [0, 27, 14],
      say: ["hold my milk.", "almost!", "one more!"],
      does: "punch",
      late: 0.9,
    },
  ],
  new: [
    { who: "stand", wide: [18, 46], tall: [22, 46], does: "fly", say: ["wheeeee"], late: 1 },
    { who: "stand", wide: [58, 30], tall: [56, 32], does: "fly", late: 8 },
    { who: "stand", wide: [84, 38], tall: [82, 40], does: "fly", late: 14 },
    {
      who: "shades",
      edge: "left",
      wide: [0, 32],
      tall: [0, 28],
      say: ["day 4. already in a hat."],
      late: 0.8,
    },
    {
      who: "walk",
      wide: [50, 22],
      tall: [50, 25],
      does: "parade",
      say: ["resolution: more walks"],
      late: 2,
    },
  ],
  draw: [
    {
      who: "grump",
      wide: [10, 34],
      tall: [17, 34],
      say: [
        "I'm the judge. impress me.",
        "7/10. needs more glitter.",
        "9/10. is that me?",
        "10/10. I'm not crying.",
        "11/10. fridge door. now.",
      ],
      does: "bop",
    },
  ],
  wishes: MONTHS.map(([who, line], i) => ({
    who,
    say: [line],
    from: i,
    till: i,
    wide: [12, 40],
    tall: [23, 46],
    edge: who === "peek" || who === "shades" || who === "boxer" ? "left" : undefined,
    does: i % 2 ? "sway" : "bop",
  })),
  letter: [{ who: "wall", edge: "page", wide: [0, 52, -3], say: ["read it out loud."], late: 1.6 }],
  lantern: [
    {
      who: "look",
      wide: [14, 36],
      tall: [19, 36],
      say: ["what are you writing?", "bye bye, wish."],
      does: "sway",
    },
  ],
  end: [
    { who: "shades", edge: "left", wide: [0, 32], late: 0.9 },
    { who: "tux", wide: [22, 29], does: "sway", late: 0.7 },
    { who: "grump", wide: [31, 27], tall: [13, 31], does: "bop", late: 0.6 },
    { who: "laugh", wide: [41, 32], tall: [33, 36], does: "bop", late: 0.4 },
    { who: "wave", wide: [51, 31], tall: [53, 36], say: ["call me, ok?"], does: "sway", late: 0.2 },
    { who: "beg", wide: [60, 27], tall: [71, 30], does: "sway", late: 0.5 },
    { who: "jacket", wide: [68, 31], tall: [88, 35], late: 0.8 },
    { who: "stand", wide: [77, 42], does: "bop", late: 1 },
  ],
};
