export const studios: Record<string, string> = {
  "/generate": "Cinema Studio",
  "/anime-studio": "Anime Studio",
  "/editing-room": "Editing Room",
  "/musical-cards": "Musical Cards",
  "/shorts-studio": "Shorts Studio",
  "/content-factory": "Content Factory",
  "/short-drama": "Short Drama",
  "/faceless-studio": "Faceless Studio",
  "/playable": "Playables",
  "/marketing-studio": "Marketing Studio",
  "/ads-studio": "Ads Studio",
  "/property-studio": "Property Studio",
};
export const productionPaths: string[] = Object.keys(studios);
export function productionPathFor(model: string): string | undefined {
  const normalized = model.trim().toLowerCase();
  if (normalized === "playable") return "/playable";
  if (normalized === "cinema studio 4.0") return "/generate";
  return productionPaths.find((path) => studios[path].toLowerCase() === normalized);
}
export type Preset = [id: number, title: string, category: string];
type Gallery = {
  subtitle: string;
  action: string;
  mode: "Image" | "Video";
  options: Record<string, string[]>;
  examples: Preset[];
};
const campaigns: Preset[] = [
  [295, "Show the reaction", "UGC"],
  [4, "Bottle in sunlight", "Product Showcase"],
  [5, "Summer eyewear", "Brand and Fashion"],
  [166, "Pop art reveal", "Motion"],
  [6, "Studio lookbook", "Brand and Fashion"],
  [160, "Fresh IV", "Product Showcase"],
  [289, "After hours", "UGC"],
  [171, "Stop motion", "Motion"],
  [116, "Candy colors", "Motion"],
  [169, "Candlelight", "UGC"],
];
export const galleries: Record<string, Gallery> = {
  "/musical-cards": {
    subtitle: "Pick an occasion and personalize a cartoon greeting.",
    action: "Create a card",
    mode: "Image",
    options: {
      Tone: ["Playful", "Sentimental", "Absurd"],
      Format: ["Portrait", "Square", "Landscape"],
    },
    examples: [
      [270, "A love letter", "Holidays"],
      [148, "Dinner for two", "Life events"],
      [124, "Surprise party", "Roast"],
      [116, "A very sweet day", "Birthday"],
      [176, "The flying fish", "Any day"],
      [183, "Rise and shine", "Right now"],
      [171, "Special delivery", "Birthday"],
      [150, "Thinking of you", "Any day"],
    ],
  },
  "/shorts-studio": {
    subtitle: "Choose a format and make your own short with a character, a voice and a story.",
    action: "Start generating",
    mode: "Video",
    options: { Length: ["15 sec", "30 sec", "60 sec"], Captions: ["On", "Off"] },
    examples: [
      [122, "Still in a crowd", "Cinematic"],
      [124, "Double take", "Community"],
      [126, "Match day", "Bosona"],
      [132, "New year", "Community"],
      [295, "First impressions", "Reviews"],
      [318, "Night shift", "Talking Head"],
      [304, "Eye contact", "Collage"],
      [320, "Doorstep", "Talking Head"],
      [128, "Ink lines", "Collage"],
      [111, "Red light", "Cinematic"],
      [285, "Team chat", "Reviews"],
      [53, "On your marks", "Bosona"],
    ],
  },
  "/content-factory": {
    subtitle: "Create a series of vertical videos from a topic or visual reference.",
    action: "Generate here",
    mode: "Video",
    options: {
      Duration: ["30 sec", "15 sec", "60 sec"],
      Episodes: ["1 episode", "3 episodes", "5 episodes"],
    },
    examples: [
      [202, "The great race", "Sport"],
      [204, "Last frontier", "Adventure"],
      [122, "Invisible stranger", "Stories"],
      [197, "Night train", "Travel"],
      [98, "The errand", "Stories"],
      [95, "Puppet strings", "Art"],
      [106, "A modern romance", "Anime"],
      [104, "Storm at sea", "Adventure"],
      [126, "Match point", "Sport"],
      [124, "Mirror image", "Comedy"],
    ],
  },
  "/faceless-studio": {
    subtitle: "Set your topic, pick the visual language and prepare your first episode.",
    action: "Next",
    mode: "Video",
    options: {
      Audience: ["General", "Teens", "Family"],
      Style: ["Illustrated", "Documentary", "3D cartoon"],
    },
    examples: [
      [264, "The night forest", "Storytelling"],
      [274, "A city built on time", "History"],
      [176, "Can fish fly?", "Kids"],
      [150, "How do plants grow?", "Education"],
      [171, "The office after midnight", "Storytelling"],
      [287, "The day everything changed", "History"],
      [116, "A world of color", "Kids"],
      [237, "The science of light", "Education"],
    ],
  },
  "/marketing-studio": {
    subtitle: "From one product shot to a complete image and video campaign.",
    action: "Create campaign",
    mode: "Video",
    options: {
      Platform: ["Instagram", "TikTok", "Facebook", "YouTube"],
      Objective: ["Awareness", "Sales", "Engagement"],
    },
    examples: campaigns,
  },
  "/ads-studio": {
    subtitle:
      "Start with a product and create a still, short video or drama for your next campaign.",
    action: "Start generating",
    mode: "Image",
    options: {
      Format: ["Static ad", "Video", "Short drama"],
      Placement: ["Feed", "Reels", "Stories"],
    },
    examples: [...campaigns.slice(1), campaigns[0]],
  },
};
export const cinemaFrames: Preset[] = [
  [80, "The pursuit", "Action"],
  [237, "First light", "Urban"],
  [83, "The arrival", "Sci-fi"],
  [191, "Red eclipse", "Fantasy"],
  [318, "After midnight", "Anamorphic"],
  [320, "An unexpected guest", "Drama"],
  [7, "At street level", "Documentary"],
  [285, "The pitch", "Comedy"],
];
export const dramaFrames: Preset[] = [
  [268, "Three", "Suspense"],
  [266, "Laced", "Drama"],
  [262, "Counter Service", "Drama"],
  [291, "Postcards to nobody", "Romance"],
  [287, "Salt Coast", "History"],
  [301, "After the interview", "Mystery"],
];
