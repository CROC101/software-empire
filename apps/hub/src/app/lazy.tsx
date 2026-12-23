"use client";

import { lazy, type ComponentType } from "react";

/*
 * The heavy parts of the sections below the hero, each in its own chunk. A server component that
 * renders a client component puts its module in the page's first JS even when the section around it
 * is a deferred `Stage` box, so a phone parsed and ran every carousel, chart and shader on load.
 * Through here a part's code loads when its section first goes live (Stage does that in a
 * transition, so the server's HTML or the empty box stays until the chunk has arrived).
 * Import @empire/ui parts by file: `import("@empire/ui")` would run the whole barrel.
 */
// a function, not the lazy itself: a server component hands the client a module export that Flight
// already wraps in a lazy, and React cannot resolve a lazy to another lazy (error #306)
const part = <P extends object>(load: () => Promise<ComponentType<P>>) => {
  const Lazy = lazy(() => load().then((c) => ({ default: c })));
  return function Part(props: P) {
    return <Lazy {...props} />;
  };
};

export const StringTieFooter = part(() =>
  import("@empire/ui/components/string-tie-footer").then((m) => m.StringTieFooter),
);
export const WaterRippleCarousel = part(() =>
  import("@empire/ui/components/water-ripple-carousel").then((m) => m.WaterRippleCarousel),
);
export const PolaroidLineCarousel = part(() =>
  import("@empire/ui/components/polaroid-line-carousel").then((m) => m.PolaroidLineCarousel),
);
export const LaptopPreview = part(() =>
  import("@empire/ui/components/laptop-preview").then((m) => m.LaptopPreview),
);
export const IconFolder = part(() =>
  import("@empire/ui/components/icon-folder").then((m) => m.IconFolder),
);
export const MeshGhost = part(() =>
  import("@empire/ui/components/mesh-ghost").then((m) => m.MeshGhost),
);
export const MeshMascot = part(() =>
  import("@empire/ui/components/mesh-ghost").then((m) => m.MeshMascot),
);
export const PerspectiveTunnel = part(() =>
  import("@empire/ui/components/perspective-tunnel").then((m) => m.PerspectiveTunnel),
);
export const SplitFlapText = part(() =>
  import("@empire/ui/components/split-flap-text").then((m) => m.SplitFlapText),
);
export const GlassBucket = part(() =>
  import("@empire/ui/components/glass-bucket").then((m) => m.GlassBucket),
);
export const BlueprintReveal = part(() =>
  import("@empire/ui/components/blueprint-reveal").then((m) => m.BlueprintReveal),
);
export const TidelineCta = part(() =>
  import("@empire/ui/components/tideline-cta").then((m) => m.TidelineCta),
);
export const CurvedLens = part(() =>
  import("@empire/ui/components/curved-lens").then((m) => m.CurvedLens),
);

export const Haggle = part(() => import("./haggle").then((m) => m.Haggle));
export const PrintedScreen = part(() => import("./printed-screen").then((m) => m.PrintedScreen));
export const ActivitySkyline = part(() =>
  import("./activity-skyline").then((m) => m.ActivitySkyline),
);
export const RhythmRing = part(() => import("./rhythm-ring").then((m) => m.RhythmRing));
export const WhereSection = part(() => import("./where-section").then((m) => m.WhereSection));
export const CodebaseHexes = part(() => import("./codebase-hexes").then((m) => m.CodebaseHexes));
export const PocketSection = part(() => import("./pocket-section").then((m) => m.PocketSection));
export const SignOff = part(() => import("./sign-off").then((m) => m.SignOff));
export const Wardrobe = part(() => import("./wardrobe").then((m) => m.Wardrobe));
export const CrocLab = part(() => import("./croc-lab").then((m) => m.CrocLab));
export const FloatingMarket = part(() => import("./floating-market").then((m) => m.FloatingMarket));
export const HiddenWork = part(() => import("./hidden-work").then((m) => m.HiddenWork));
export const StackCard = part(() => import("./stack-card").then((m) => m.StackCard));
