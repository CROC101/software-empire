export const categories = [
  ["camera-motion", "Professional", "Plan a camera move or try another angle."],
  ["enhance-style", "Enhance & Style", "Change the light, wardrobe and finish."],
  ["face-identity", "Face & Identity", "Set the direction for your next portrait."],
  ["video-editing", "Video Editing", "Frame the action and design the cut."],
  ["ads-products", "Ads & Products", "Take your product from the shelf to the big screen."],
  ["games-characters", "Games & Characters", "Build a new world around your character."],
  ["extras", "Extras", "Try a different format."],
  ["trending-templates", "Trending Templates", "Explore popular looks and visual ideas."],
] as const;

// Stable slugs from the public Apps directory. Numeric covers use the bundled demo collection.
const lists: [string, string, number, string?][][] = [
  [
    [
      "virality-predictor",
      "Virality Predictor",
      126,
      "Check the length and framing of a clip before publishing.",
    ],
    ["expand-image", "Expand image", 83, "Choose a wider frame and position your image inside it."],
    ["angles", "Angles 2.0", 7, "Move the camera around a single subject."],
    ["shots", "Shots", 144, "Explore a grid of shot sizes from one still."],
    ["transitions", "Transitions", 272, "Choose how to move between scenes."],
    ["whats-next", "What’s Next?", 210],
    ["zooms", "Zooms", 304],
    ["behind-the-scenes", "Behind the Scenes", 285],
    [
      "color-grading",
      "Color grading",
      237,
      "Upload a photo, try a color grade and compare the result before downloading your PNG.",
    ],
  ],
  [
    ["skin-enhancer", "Skin Enhancer", 268],
    ["ai-stylist", "AI Stylist", 297],
    ["relight", "Relight", 191, "Place a light source, then adjust its color and intensity."],
    ["outfit-swap", "Outfit Swap", 6],
    ["style-snap", "Style Snap", 295],
    ["vending-machine", "Outfit Vending", 224],
    ["glitter-sticker", "Glitter Sticker", 116],
    ["outfit-shot", "Outfit Shot", 181],
  ],
  [
    ["face-swap", "Face Swap", 5],
    ["ai-headshot-generator", "Headshot Generator", 320],
    ["character-swap", "Character Swap 2.0", 128],
    ["swap-cast", "Swap Cast", 318],
    ["video-face-swap", "Video Face Swap", 289],
    ["commercial-faces", "Commercial Faces", 253],
  ],
  [
    ["clipcut", "ClipCut", 122],
    ["urban-cuts", "Urban Cuts", 239],
    ["video-background-remover", "Video Background Remover", 53],
    ["breakdown", "Breakdown", 173],
    ["japanese-show", "Japanese Show", 124],
    ["sticker-matchcut", "Sticker Match Cut", 230],
  ],
  [
    ["link-to-video-ad", "Click to Ad", 26],
    ["billboard", "Billboard Ad", 237],
    ["bullet-time-scene", "Bullet Time Scene", 80],
    ["truck-ad", "Truck Ad", 67],
    ["bullet-time-white", "Bullet Time White", 144],
    ["asmr-add-on", "ASMR Add-On", 7],
    ["asmr-classic", "ASMR Classic", 4],
    ["poster", "Poster", 99],
    ["chameleon", "Chameleon", 160],
    ["asmr-host", "ASMR Host", 320],
    ["packshot", "Packshot", 27],
    ["macroshot-scene", "Macro Scene", 51],
    ["magic-button", "Magic Button", 272],
    ["giant-product", "Giant Product", 83],
    ["kick-ad", "Kick Ad", 126],
    ["graffiti-ad", "Graffiti Ad", 163],
    ["bullet-time-splash", "Bullet Time Splash", 226],
    ["fridge-ad", "Fridge Ad", 148],
    ["volcano-ad", "Volcano Ad", 96],
    ["macroshot-product", "Macroshot Product", 295],
  ],
  [
    ["game-dump", "Game Dump", 82],
    ["nano-strike", "Nano Strike", 283],
    ["nano-theft", "Nano Theft", 80],
    ["simlife", "Simlife", 124],
    ["plushies", "Plushies", 116],
    ["3d-render", "3D Render", 108],
    ["3d-figure", "3D Figure", 136],
    ["pixel-game", "Pixel Game", 104],
    ["brick-cube", "Brick Cube", 171],
    ["sketch-to-real", "Sketch-to-Real", 228],
  ],
  [
    ["meme-generator", "AI Meme Generator", 94],
    ["image-background-remover", "Background Remover", 9],
    ["surrounded-by-animals", "Micro-Beasts", 116],
    ["signboard", "Signboard", 214],
    ["paint-app", "Paint App", 230],
  ],
  [
    ["this-is-fine", "On Fire", 262],
    ["skibidi", "Skibidi", 124],
    ["mukbang", "Mukbang", 232],
    ["cloud-surf", "Cloud Surf", 226],
    ["idol", "Idol", 295],
    ["yes-kiss", "Yes Kiss", 270],
    ["latex", "Latex", 191],
    ["j-magazine", "J-Magazine", 90],
    ["roller-coaster", "Roller Coaster", 67],
    ["60s-cafe", "60s Cafe", 122],
    ["victory-card", "Victory Card", 185],
    ["sand-worm", "Sand Worm", 108],
    ["j-poster", "J-Poster", 101],
    ["mascot", "Mascot", 31],
    ["storm-creature", "Storm Creature", 81],
    ["burning-sunset", "Burning Sunset", 210],
    ["comic-book", "Comic Book", 91],
    ["melting-doodle", "Melting Doodle", 166],
    ["giallo-horror", "Giallo Horror", 93],
    ["renaissance", "Renaissance", 100],
    ["rapgod", "Rap God", 318],
  ],
];
export type ToolEntry = {
  path: string;
  title: string;
  cover: number;
  description: string;
  section: number;
  video: boolean;
};
export const apps: ToolEntry[] = lists.flatMap((list, section) =>
  list.map(([slug, title, cover, description]) => ({
    path: "/apps/" + slug,
    title,
    cover,
    description: description || categories[section][2],
    section,
    video:
      section === 3 ||
      section === 4 ||
      ["swap-cast", "transitions", "video-face-swap", "virality-predictor", "clipcut"].includes(slug),
  })),
);
const effectInfo: [string, number, string][] = [
  ["floating-fall", 83, "Float in suspended motion as the camera tracks your descent."],
  ["studio-slide", 144, "Slide across the studio floor with a low tracking shot."],
  ["eyes-in", 304, "Move from a tight portrait into the reflection in one eye."],
  ["wild-ride", 67, "Chase the subject from the passenger seat."],
  ["smash-and-grab", 80, "Cut through flying fragments at high speed."],
  ["incline", 214, "Tilt the horizon as your subject holds still."],
  ["high-flip", 130, "Follow a high jump with a full camera rotation."],
  ["street-colossus", 237, "Frame a towering figure between buildings."],
  ["cutout", 230, "Separate each object into a layer of paper."],
  ["selfception", 173, "Pull back through a series of nested portraits."],
  ["act-natural", 285, "Stage an offbeat candid moment."],
  ["world-morphing", 210, "Let the scenery shift between two worlds."],
  ["lacewalker", 134, "Balance a character on a single suspended thread."],
  ["burning-man", 96, "Reveal a silhouette through billowing flames."],
  ["melting", 166, "Melt the frame into streaks of liquid color."],
  ["boarding-pass", 291, "Cross continents in a single camera move."],
  ["monster-dab", 108, "Strike a pose with an oversized creature."],
  ["lidar", 156, "Scan the scene into a luminous cloud of points."],
  ["architecture-wave", 239, "Send a ripple through the city skyline."],
  ["clones", 6, "Repeat one pose across the frame."],
  ["scrapbook-collage", 163, "Compose torn-paper textures and printed scraps."],
  ["stop-world", 53, "Stop the action while the camera drifts past."],
  ["agamemnon", 111, "Build a grand entrance with bronze and fire."],
  ["earth-zoom-exported", 65, "Rise from ground level to an orbital wide shot."],
  ["fallen-angel", 270, "Stage a slow descent through a shaft of light."],
  ["bullet-time", 126, "Orbit a moment captured in midair."],
  ["comic", 91, "Freeze the scene into panels of ink and halftone."],
  ["cyclope", 191, "Center a single eye under a sharp beam of light."],
  ["infinite-clones", 224, "Stretch a repeating cast into the distance."],
  ["frozen-in-motion", 7, "Hold a gesture while the environment moves."],
  ["vanish", 132, "Leave an empty frame and a fading trail."],
  ["particles", 116, "Break the image into floating particles."],
  ["mighty-fighter-exported", 220, "Push toward a fighter in a dramatic stance."],
  ["windows", 51, "Open a portal into another image."],
  ["canvas", 228, "Build the scene with broad strokes of paint."],
  ["pigeons", 226, "Scatter a flock across the foreground."],
  ["fairytale-castle-exported", 103, "Frame a distant castle through the mist."],
  ["tracking", 272, "Lock onto the subject through a moving street."],
  ["superstar", 295, "Fill a portrait with bursts of flash photography."],
  ["pearl-earring", 100, "Turn toward a soft light in a painted portrait."],
  ["lsd", 160, "Bend the frame into shifting bands of color."],
  ["skatedog", 218, "Track a tiny skater from pavement level."],
  ["blue-depth-exported", 55, "Sink slowly into a cool underwater scene."],
  ["palette", 79, "Build a scene around a single selected hue."],
  ["moonwalk-exported", 181, "Glide backward in one uninterrupted take."],
];
export const effects: ToolEntry[] = effectInfo.map(([slug, cover, description]) => ({
  path: "/effects/examples/" + slug,
  title:
    slug === "lidar"
      ? "Lidar transition"
      : slug === "lsd"
        ? "LSD"
        : slug.charAt(0).toUpperCase() +
          slug.slice(1).replace("-exported", "").replaceAll("-", " "),
  cover,
  description,
  section: -1,
  video: true,
}));
export const effectUse = (entry: ToolEntry) => entry.path.replace("/examples/", "/use/");
const editors: Record<string, string> = {
  "Edit Image": "/layers",
  Layers: "/layers",
  "Echo ID": "/character",
  "Echo ID Character": "/character",
  Character: "/character",
  "AI Influencer": "/ai-influencer-studio",
  Upscale: "/upscale",
  "Echo Moodboard": "/moodboard",
  Moodboard: "/moodboard",
  "Edit Video": "/ai/video/edit",
  Reframe: "/ai/video/reframe",
  Apps: "/apps",
  Effects: "/effects/use",
  "Visual Effects": "/effects",
};
export const toolPaths: string[] = [
  ...new Set([
    ...Object.values(editors),
    ...categories.map(([slug]) => "/apps/" + slug),
    ...apps.map((a) => a.path),
    ...effects.flatMap((e) => [e.path, effectUse(e)]),
  ]),
];
export function toolPathFor(model: string): string | undefined {
  return Object.hasOwn(editors, model)
    ? editors[model]
    : [...apps, ...effects].find((e) => e.title.toLowerCase() === model.toLowerCase())?.path;
}
