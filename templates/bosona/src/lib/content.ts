import { base } from "./base.ts";
import type { StudioMode } from "./studio";
export type Create = (mode: StudioMode, model?: string, prompt?: string) => void;
export type Open = (id: number, title: string) => void;
export const news: { title: string; frames: number[]; mode?: StudioMode; model?: string }[] = [
  {
    title: "Anime Studio: Build your anime",
    frames: [49, 23, 210, 128],
    mode: "Studios",
    model: "Anime Studio",
  },
  { title: "Animation Contest: short films", frames: [51, 191, 75, 270] },
  {
    title: "Overrun: Any video, epic anime",
    frames: [53, 257, 304, 220],
    mode: "Video",
    model: "Overrun",
  },
  { title: "Last Lamp Lit. New anime original.", frames: [55, 83] },
  { title: "Tidewall Contest", frames: [57, 193] },
  { title: "Ripple Sound in MCP", frames: [59, 79], mode: "Audio", model: "Sound Effects" },
  { title: "Bosona x Parley-ADA", frames: [61, 46] },
  { title: "Bosona x Sage 5 for Social Ads", frames: [63, 26] },
  { title: "Introducing Driftline 2.6", frames: [65, 191], mode: "Video", model: "Driftline 2.6" },
  { title: "Lyra Video 2", frames: [67, 258], mode: "Video", model: "Lyra 2" },
  { title: "Threadfall: New anime originals", frames: [69, 158] },
];
export const features: {
  name: string;
  description: string;
  badge?: string;
  icon: string;
  mode?: StudioMode;
  art: number;
}[] = [
  {
    name: "Driftline 2.6",
    description: "Cinematic videos up to 30 seconds",
    badge: "New",
    icon: "74.png",
    mode: "Video",
    art: 65,
  },
  {
    name: "Lyra 2",
    description: "A video model for quick drafts",
    badge: "New",
    icon: "lyra.svg",
    mode: "Video",
    art: 67,
  },
  {
    name: "Tiny Mango 3",
    description: "The flagship image model",
    badge: "New",
    icon: "mango.svg",
    mode: "Image",
    art: 3,
  },
  {
    name: "Comet 4.5",
    description: "Comet's latest video model",
    badge: "New",
    icon: "comet.svg",
    mode: "Video",
    art: 259,
  },
  {
    name: "Bosona MCP for Sage",
    description: "Generate images and videos in Sage",
    icon: "sage.svg",
    art: 63,
  },
  {
    name: "Happy Tidal",
    description: "Videos up to 45 seconds",
    badge: "4K",
    icon: "tidal.svg",
    mode: "Video",
    art: 237,
  },
];
export const blogs = [
  {
    id: 79,
    title: "Introducing Bosona Sound Effects With Ripple Sound",
    text: "Start with one sound that places the viewer in the scene. A metal claw might need a mechanical hum, a short scrape and the echo of an empty hangar. Write these cues separately so you can change their timing without losing the ambience.",
    mode: "Audio",
  },
  {
    id: 80,
    title: "How we made a CGI car chase with AI and Bosona",
    text: "Pick a signature detail for the chase car and repeat it in every shot. Cut from a low tracking shot to a tight wheel insert, then use a wide angle to show where the cars are headed. Keep the direction of travel consistent across cuts.",
    mode: "Video",
  },
  {
    id: 81,
    title: "How we made a CGI fight scene with Bosona in 4 Days",
    text: "Block the scene in three stills. Show the distance between the fighters, the instant of impact and the aftermath. Use each still as the start of a short shot and let the debris settle before cutting away.",
    mode: "Video",
  },
  {
    id: 82,
    title: "How to build a browser game with Sage 5",
    text: "Begin with one player action. Establish the camera angle, build a short sequence of player poses on a plain background, and keep the environment on a separate layer. Test the movement before adding details.",
    mode: "Agentic",
  },
  {
    id: 114,
    title: "Building a visual workflow with Bosona MCP",
    text: "Organize the brief into subject, light, camera and motion. Work on the composition in a still first. Save a version of the prompt with each change so you can go back to the best frame.",
    mode: "Agentic",
  },
  {
    id: 116,
    title: "Design a character with Tiny Mango 3",
    text: "Give the character a recognizable outline, one dominant color and one material detail. Render a front view and a side view under the same light to check that the proportions hold.",
    mode: "Image",
  },
  {
    id: 118,
    title: "From code to video with Bosona",
    text: "Split your idea into a shot list. Describe what changes between the first and last frames of each shot and use a short, direct camera instruction. Start with the most important movement.",
    mode: "Video",
  },
  {
    id: 119,
    title: "The creative guide to ORRIN 2.5",
    text: "Use a wide frame to give fast movement space. A locked camera makes a sudden gesture feel sharper, while a slow push helps draw attention to small details. Test one motion at a time.",
    mode: "Video",
  },
] as const;
export const films: [number, string, string, string][] = [
  [
    83,
    "Last Lamp Lit",
    "24.1K",
    "The harbour lamps go out one by one. The keeper rows out to the last light still burning and finds somebody waiting beside it.",
  ],
  [
    106,
    "North Bank, South Bank",
    "5.6K",
    "The river splits the town, and nobody crosses after dark. Two ferry pilots have one night to swap sides.",
  ],
  [
    69,
    "Threadfall",
    "115.2K",
    "A tailor follows one loose thread through the whole town and learns what it was holding up.",
  ],
  [
    104,
    "Hold the Rope",
    "621",
    "The crew counts waves to stay awake. The seventh one never arrives.",
  ],
];
export const posters = [
  "The City Without Lamps",
  "Oath",
  "House of Teeth",
  "Veil",
  "Worst Invitation",
  "White Powder",
  "Day Off",
  "The Weight of Clouds",
  "The Errand",
  "Overtime",
  "The Portrait Upstairs",
  "Threadfall",
  "Small Planet",
  "Night at the Jetty",
  "Hold the Rope",
  "Red Lantern Street",
  "North Bank, South Bank",
  "Last Ferry",
];
export const menus: Record<string, [string, number][]> = {
  Image: [
    ["Create Image", 3],
    ["Edit Image", 4],
    ["Echo ID", 5],
    ["AI Influencer", 6],
    ["Upscale", 295],
    ["Echo Moodboard", 285],
    ["Relight", 191],
    ["Apps", 34],
  ],
  Video: [
    ["Create Video", 7],
    ["Edit Video", 9],
    ["Cinema Studio", 11],
    ["Mirage", 13],
    ["Reframe", 318],
    ["Effects", 210],
    ["Anime Studio", 23],
    ["Editing Room", 29],
  ],
  Audio: [
    ["Text to Speech", 14],
    ["Voice Changer", 15],
    ["Translate", 16],
  ],
  MCP: [
    ["Bosona MCP", 63],
    ["Sound Effects", 79],
    ["MCP Guides", 46],
    ["Workbench Photodesk", 4],
    ["Workbench Motiondesk", 237],
    ["Workbench Cutdesk", 7],
    ["Gradedesk", 239],
    ["Draftboard", 5],
    ["Blender", 136],
    ["Blockworld", 31],
  ],
  Agentic: [
    ["Control Room", 17],
    ["Skills", 43],
    ["Agentic Apps", 34],
    ["Games", 82],
    ["Short Drama", 18],
    ["GPU", 19],
    ["Shorts Studio", 20],
  ],
  Studios: [
    ["Cinema Studio", 11],
    ["Anime Studio", 23],
    ["Short Drama", 24],
    ["Shorts Studio", 25],
    ["Ads Studio", 26],
    ["Marketing Studio", 27],
    ["Musical Cards", 28],
    ["Editing Room", 29],
    ["Property Studio", 30],
    ["Content Factory", 31],
    ["Faceless Studio", 32],
    ["Playables", 136],
  ],
  Community: [
    ["Creators", 33],
    ["Shots", 34],
    ["Projects", 35],
    ["Originals", 193],
    ["Contests", 75],
    ["Grants", 318],
    ["Blogs", 44],
  ],
  Contests: [
    ["Animation Contest", 75],
    ["Weekly Challenge", 270],
    ["Tidewall Contest", 193],
    ["Runtime Sakuga", 158],
  ],
  Arena: [
    ["Arena", 36],
    ["Video Test", 37],
    ["Image Test", 39],
    ["LLM Test", 40],
  ],
  Learn: [
    ["Academy", 42],
    ["Creators Hub", 43],
    ["Blog", 44],
    ["What's new", 252],
  ],
  More: [
    ["Team Plan", 45],
    ["API", 46],
    ["Enterprise", 47],
    ["Visual Effects", 222],
    ["Apps", 34],
    ["Library", 35],
    ["All routes", 36],
    ["Arena", 36],
  ],
};
export const samples = [320, 285, 318, 181, 83, 191, 49, 80, 7, 5, 79, 116, 210, 295, 268, 289].map(
  (id) => base + "/art/" + id + ".webp",
);
export const searchItems = [
  ...features.map((x) => ({ id: x.art, title: x.name, mode: x.mode })),
  ...news.map((x) => ({ id: x.frames[0], title: x.title, mode: x.mode, model: x.model })),
  ...blogs,
  ...films.map(([id, title]) => ({ id, title })),
  ...posters.map((title, i) => ({ title, id: i + 90 })),
] as { id: number; title: string; mode?: StudioMode; model?: string }[];
