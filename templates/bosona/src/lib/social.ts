export type Work = [id: number, title: string, author: string, views: number];
export const projects: Work[] = [
  [150, "Riverside", "marlow.cuts", 11300],
  [153, "Night Shift", "reedframe", 4400],
  [156, "Blackout Map", "pixelferry", 563],
  [158, "Lamp on the Pier", "lampkeeper", 8300],
  [160, "Market Day", "osier_studio", 8000],
  [163, "Cloud Index", "softfocus.fm", 26200],
  [166, "Stripe, Stitch, Fold", "nightdesk", 34200],
  [169, "Not From This River", "kitework", 2000],
  [171, "Untitled Room", "tinharbour", 9200],
  [173, "Low Orbit", "slowpan", 11500],
  [176, "The House Has Teeth", "papertiger_films", 11200],
  [179, "Lights Off", "wharfside", 5000],
  [181, "River Delta", "nightdesk", 7200],
  [183, "First Light", "juno.renders", 7800],
  [185, "Two Yellow Eyes", "mothlight", 8700],
  [188, "Ember Hour", "kitework", 5700],
];
export const moreProjects: Work[] = [
  [260, "Harbour Gate", "oakandcel", 15600],
  [262, "Counter Service", "bluehour.co", 3900],
  [264, "Well, then.", "threequarter", 102],
  [266, "Laced", "dustjacket", 4900],
  [268, "Take Nine", "foldout", 4700],
  [270, "Quiet Water", "wharfside", 8100],
  [272, "Ring Road", "halftide", 6500],
  [274, "Knock Twice", "northlight_vfx", 4100],
  [276, "Gilded", "gaffertape", 8500],
  [278, "Which One Is Me?", "quietreel", 17500],
  [283, "Mile Zero", "wharfside", 2000],
  [285, "Slow Shutter", "samplefolk", 1900],
  [287, "Salt Coast", "coppercloud", 63900],
  [289, "Second Helping", "longtake", 6800],
  [291, "Postcards to Nobody", "inkwell.motion", 7100],
  [293, "Two Screens", "sundial_works", 4900],
  [295, "Basement Sound System", "hinterframe", 7400],
  [297, "Echo’s Lookbook", "bosona.echo", 8800],
  [299, "Patient Lantern", "cardboardmoon", 3400],
  [301, "After the Interview", "tidepool.fx", 7300],
];
export const films: Work[] = [
  [144, "Paper Boat", "secondunit", 2200],
  [147, "Borrowed Sun", "looseleaf_films", 1200],
  [148, "Dinner Rush", "kitework", 13100],
];
export const cinema = [
  "Last Lamp Lit",
  "Dark Harbour",
  "Threadfall",
  "Good Crocodile",
  "Under the Pier",
  "Two Windows",
  "North Bank, South Bank",
  "Last Ferry",
  "Passport Queue",
  "Dust Season",
  "Lantern Bay",
  "Cold Breath",
  "Night Ferry",
  "The Switch",
  "Canal Street Kids",
];
const animated = [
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
const originalPaths: Record<number, string> = {
  193: "/original-series/tidewall/episode-1",
  204: "/original-series/lantern-bay/episode-1",
  206: "/original-series/night-ferry/episode-1",
  208: "/original-series/canal-street-kids/full-film",
};
export const communityTabs = [
  ["Home", "/community"],
  ["Projects", "/community/projects"],
  ["Contests", "/community/contests"],
  ["Creators", "/community/creators"],
  ["Originals", "/community/originals"],
  ["Blogs", "/community/blogs"],
  ["Shots", "/community/generations"],
] as const;
export const programs = [
  {
    path: "/grants",
    id: 191,
    title: "Bosona Grants",
    highlight: "Sample grant",
    label: "Generation credits",
    text: "Bring a new film to life with production credits. Start with a project, then build a pitch around your strongest sequence.",
  },
  {
    path: "/creator-partnership-program",
    id: 318,
    title: "Creator Partnership Program",
    highlight: "Create together",
    label: "Creator partnerships",
    text: "Develop a portfolio and connect with collaborators. Explore a selection of films, then outline your next project.",
  },
  {
    path: "/talents-intro",
    id: 295,
    title: "Bosona Talent",
    highlight: "Build a world",
    label: "Talent development",
    text: "Develop a new series with a clear point of view. Introduce the lead character and show a scene from their world.",
  },
];
type Contest = [slug: string, title: string, id: number, prize: string, brief: string];
export const contests: Contest[] = [
  [
    "animation-contest",
    "Animation Contest",
    75,
    "Sample prize",
    "Direct an animated short. Open with a decision that changes the life of your character.",
  ],
  [
    "tidewall",
    "Tidewall",
    193,
    "Sample prize",
    "Build a world for the next match and introduce its challenger in a self-contained episode.",
  ],
  [
    "runtime-sakuga",
    "Runtime Sakuga",
    158,
    "Sample prize",
    "Design an action sequence with a clear silhouette, striking timing and expressive movement.",
  ],
  [
    "arena",
    "Prompt Battle",
    237,
    "Sample prize",
    "Choreograph one unbroken camera movement through a busy street.",
  ],
  [
    "runtime-contest",
    "Runtime Hackathon",
    171,
    "Sample prize",
    "Build a playful visual tool around one everyday task.",
  ],
  [
    "talent-contest",
    "Talent Contest",
    285,
    "Sample prize",
    "Tell a story set in one room using only a handful of characters.",
  ],
  [
    "bosona-global-film-festival",
    "Bosona Festival",
    83,
    "Sample prize",
    "Show your audience a familiar place through new eyes.",
  ],
  [
    "make-your-action-scene",
    "Make Your Action Scene",
    80,
    "Sample prize",
    "Establish the path of a chase before cutting to the action.",
  ],
  [
    "wcc-stroke-of-midnight",
    "Stroke of Midnight",
    270,
    "Sample credits",
    "Show how a place changes in the moments before the clock strikes twelve.",
  ],
  [
    "wcc-special-lantern-bay",
    "Lantern Bay",
    204,
    "Sample credits",
    "Follow the wind as it moves across the landscape.",
  ],
  [
    "wcc-close-enough",
    "Close Enough",
    181,
    "Sample credits",
    "Stage a scene where two characters narrowly miss one another.",
  ],
  [
    "wcc-before-they-meet",
    "Before They Meet",
    169,
    "Sample credits",
    "Build two parallel sequences that lead to the same doorway.",
  ],
];
export const activeContests = ["animation-contest", "tidewall", "wcc-stroke-of-midnight"];
export const genres = [
  "Cinematic",
  "Animatic",
  "Anime",
  "2D cartoon",
  "3D animation",
  "Stop motion",
];
function genreFor(id: number) {
  if ((id >= 90 && id <= 107) || [83, 158, 173, 183, 200, 201, 204].includes(id)) return genres[2];
  if ([147, 150, 160, 176, 185].includes(id)) return genres[3];
  if ([148, 171, 274].includes(id)) return genres[4];
  if ([278, 197, 163].includes(id)) return genres[5];
  if ([179, 156, 188, 270].includes(id)) return genres[1];
  return genres[0];
}
const independent: Work[] = [...moreProjects, ...projects, ...films];
const library: Work[] = [
  [83, "Last Lamp Lit", "bosona.studio", 25100],
  [193, "Tidewall", "bosona.studio", 67300],
  ...cinema.map((title, i): Work => [194 + i, title, "bosona.studio", 0]),
  ...animated.map((title, i): Work => [90 + i, title, "bosona.studio", 0]),
];
const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
export const socialProjects = [...independent, ...library].map(([id, title, author, views]) => ({
  id,
  title,
  author,
  views,
  genre: genreFor(id),
  path:
    originalPaths[id] ??
    (id >= 194 && id <= 208
      ? "/original-series/" + slug(title) + "/full-film"
      : "/community/projects/" + slug(title)),
}));
export const profiles = [...new Set(socialProjects.map((p) => p.author))];
export const socialPaths: string[] = [
  ...communityTabs.map((t) => t[1]),
  ...programs.map((p) => p.path),
  ...contests.map((c) => "/contests/" + c[0]),
  ...socialProjects.map((p) => p.path),
  ...profiles.map((user) => "/@" + user),
];
export function socialPathFor(id: number): string | undefined {
  const mapped = id === 55 ? 83 : id === 69 ? 101 : id;
  return socialProjects.find((p) => p.id === mapped)?.path;
}
