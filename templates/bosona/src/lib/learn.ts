export const helpRoot = "/creator-hub/help-center";
export const questions: Record<string, string[]> = {
  "getting-started": [
    "what-is-bosona",
    "create-an-account-and-sign-in",
    "whats-in-my-bosona-account",
    "how-do-i-create-my-first-generation",
    "how-do-i-write-a-good-prompt",
    "bosona-community-on-discord",
    "official-bosona-platforms",
    "how-do-i-use-the-bosona-mobile-website",
  ],
  plans: [
    "how-do-bosona-plans-work",
    "how-do-i-upgrade-or-downgrade-my-plan",
    "when-does-my-subscription-renew",
    "can-i-switch-between-monthly-and-annual-billing",
    "how-do-promo-prices-work",
    "what-are-exclusive-offers",
    "what-does-the-free-plan-include",
  ],
  credits: [
    "how-credits-work",
    "what-uses-my-credits",
    "top-up-credits-expire",
    "what-are-unlimited-models-and-which-plans-include-them",
    "watermark-and-how-to-remove",
    "how-does-auto-refill-work",
    "how-credit-packs-work",
    "how-promo-codes-work",
  ],
  billing: [
    "how-does-billing-work",
    "what-should-i-do-if-my-payment-failed",
    "how-do-i-download-my-invoice-or-receipt",
    "how-do-i-add-a-vat-or-tax-id-to-my-invoices",
  ],
  refunds: [
    "how-do-i-cancel-my-subscription",
    "how-do-i-request-a-refund",
    "why-didnt-i-receive-a-refund-after-canceling-my-subscription",
    "can-i-get-a-refund-for-a-subscription-i-never-used",
    "how-do-i-get-a-refund-for-an-accidental-charge",
    "can-i-get-a-partial-refund-for-unused-annual-time",
  ],
  integrations: [
    "what-is-bosona-mcp",
    "how-do-i-connect-bosona-to-ai-agent",
    "external-integrations-bosona",
    "how-do-i-access-bosona-via-cli",
    "what-is-the-bosona-api",
    "how-do-i-use-katana",
  ],
  troubleshooting: [
    "generation-is-stuck-or-failed",
    "bosona-site-wont-load",
    "content-flagged-as-nsfw",
    "my-generation-blocked-for-copyright-or-ip",
    "how-do-i-report-a-bug-or-submit-a-feature-request",
  ],
  tools: [
    "which-bosona-tool-should-i-use",
    "how-do-i-use-cinema-studio",
    "how-do-i-use-mirage",
    "how-do-i-use-marketing-studio-to-create-video-ads",
    "how-do-i-use-control-room",
    "what-are-bosona-apps",
    "how-do-i-use-canvas",
    "how-do-i-use-ai-influencer",
    "how-do-i-use-upscale",
    "how-do-i-use-otherworld",
    "how-do-i-use-mangaka",
    "how-do-i-use-short-drama",
    "how-do-i-use-editing-room",
    "how-do-i-use-ads-studio",
    "how-do-i-use-shorts-studio",
    "how-do-i-use-faceless-studio",
    "how-do-i-use-intone",
    "how-do-i-use-anime-studio",
  ],
  "ai-models": [
    "which-ai-model-should-i-use",
    "how-do-i-use-lipsync-voiceover-and-aspect-ratios",
    "how-do-i-use-echo-to-generate-images",
    "how-do-i-create-and-use-a-echo-id-character",
    "how-do-i-use-echo-cinema",
    "how-do-i-use-driftline",
    "how-do-i-use-comet",
    "how-do-i-use-tiny-mango",
    "how-do-i-use-storyboard",
    "how-do-i-use-dop",
    "how-do-i-use-orrin-2",
    "how-do-i-use-tidal",
    "how-do-i-use-quill",
    "how-do-i-use-lyra",
  ],
  account: [
    "how-do-i-recover-access-to-my-account",
    "how-do-i-permanently-delete-my-account",
    "how-do-i-submit-a-gdpr-ccpa-or-privacy-request",
    "who-owns-my-generations-and-can-i-use-them-commercially",
  ],
  business: [
    "how-do-i-submit-a-dmca-notice-or-legal-inquiry",
    "team-and-business-bosona",
    "how-do-i-join-a-partnership-or-creator-program",
  ],
  community: [
    "what-is-bosona-community",
    "how-do-i-set-up-my-profile",
    "how-do-projects-work",
    "how-do-achievements-work",
    "how-do-contests-work",
  ],
};
export const course = "/academy/courses/ai-creation";
export const lessons: [string, string, number, string, string][] = [
  [
    "introduction",
    "Welcome to AI Creation",
    11,
    "Choose a subject you know well. Describe what changes between the first frame of a short film and the last. Keep your brief to two sentences.",
    "/ai/image",
  ],
  [
    "your-first-video",
    "Your first video",
    80,
    "Start with a car at a red light. Give it a single action, then choose one movement for the camera. Compare two versions by changing only that movement.",
    "/ai/video",
  ],
  [
    "second-brain",
    "Second brain",
    17,
    "Ask the assistant for three shots that tell one simple story. Write the time of day, wardrobe and weather once, then keep these details in every shot.",
    "/control-room",
  ],
  [
    "product-images-and-ads",
    "Product images and ads",
    4,
    "Frame a single product against an uncluttered background. Reserve space beside it for a headline. Change the light from soft to hard and compare the shapes of the reflections.",
    "/ads-studio",
  ],
  [
    "create-and-edit-assets",
    "Create and edit assets",
    5,
    "Start with a portrait and imagine one change to the background. Use the editing controls to isolate that change and check the edges of the subject.",
    "/layers",
  ],
  [
    "shot-sizes-and-prompting",
    "Shot sizes and prompting",
    318,
    "Describe a person waiting for a train. Make one very wide composition and one close detail. Choose the one that conveys impatience with fewer details.",
    "/ai/image",
  ],
  [
    "direct-your-own-scene",
    "Direct your own scene",
    83,
    "Sketch an opening, a turn and a final image. Keep your subject moving in the same direction from shot to shot. Try the project view to organize your sequence.",
    "/generate",
  ],
  [
    "course-field-guide",
    "Course field guide",
    181,
    "Review your saved takes. Name each one by framing and action, then collect your three strongest images as a reference board.",
    "/library",
  ],
];
export const stories: [string, string, number, string, string][] = [
  [
    "bosona-overrun-live-to-anime",
    "From live action to anime with Overrun",
    257,
    "Editorials",
    "Start with a clear silhouette. Compare the original gesture against the stylized take before adding fast cuts.",
  ],
  [
    "orrin-2-5-on-bosona",
    "A director’s guide to ORRIN 2.5",
    108,
    "Editorials",
    "Plan the start frame, the movement and the landing. A single camera instruction gives you a clean baseline for each variation.",
  ],
  [
    "driftline-2-6-on-bosona",
    "Direct a sequence with Driftline 2.6",
    191,
    "Editorials",
    "Use a wide shot to establish the room. Follow with a close detail and finish on the reaction. Keep one visual cue in all three shots.",
  ],
  [
    "how-to-master-ai-filmmaking",
    "Build your first short film",
    11,
    "Guides",
    "Make the first and final images before filling in the middle. They give each scene a clear purpose.",
  ],
  [
    "why-ai-video-credits-run-out",
    "Plan a generation budget",
    320,
    "Guides",
    "Make a shot list before generating. Set a limit on alternate takes, and reserve part of the budget for edits to your final selection.",
  ],
  [
    "ai-video-look-real-2026",
    "Make motion feel natural",
    7,
    "Guides",
    "Give moving objects weight. A runner leans into a turn and slows before stopping. Describe these transitions along with the movement.",
  ],
  [
    "tiny-mango-3-prompt-guide",
    "Direct an image with Tiny Mango 3",
    116,
    "Guides",
    "Choose your frame first. Specify a single subject, what it is doing and the strongest source of light. Test one new detail at a time.",
  ],
  [
    "how-to-make-product-photos-with-ai",
    "Light a product for the camera",
    4,
    "Guides",
    "Pick a backdrop that contrasts with the edge of the product. Add a large reflection for glossy surfaces and side lighting for fine textures.",
  ],
  [
    "video-ads-small-business-ai",
    "Plan a product spot in three shots",
    26,
    "Guides",
    "Open on the need, show the product in use and end with the result. Leave room for a short line of type.",
  ],
];
export const guideNames = [
  "sound-effects",
  "tokyo-night",
  "east-reach",
  "browser-game",
  "visual-workflow",
  "character-design",
  "code-to-video",
  "orrin-2-5",
];
export const learnPaths = [
  "/academy",
  course,
  ...lessons.map((l) => course + "/" + l[0]),
  "/guides",
  ...guideNames.map((n) => "/guides/" + n),
  "/blog",
  "/blog/guides",
  "/blog/editorials",
  ...stories.map((a) => "/blog/" + a[0]),
  "/creator-hub",
  helpRoot,
  ...Object.entries(questions).flatMap(([topic, items]) => [
    helpRoot + "/" + topic,
    ...items.map((i) => helpRoot + "/" + topic + "/" + i),
  ]),
];
export const sentence = (slug: string) => {
  const words = slug
    .replace(/-/g, " ")
    .replace(/\b(ai|id|mcp|cli|api|vat|dmca|ccpa|gdpr|nsfw|ip)\b/g, (x) => x.toUpperCase())
    .replace(
      /\b(i|bosona|echo|mirage|driftline|comet|nano|banana|quill|orrin|tidal|discord|lyra|cinema|studio|control-room)\b/g,
      (w) => w[0].toUpperCase() + w.slice(1),
    )
    .replace("whats", "what’s")
    .replace("didnt", "didn’t")
    .replace("wont", "won’t");
  return (
    words[0].toUpperCase() +
    words.slice(1) +
    (/^(how do|what |what’s|which |can i|why |when |who )/i.test(words) ? "?" : "")
  );
};
