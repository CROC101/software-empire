import { base } from "./base.ts";
import {
  primary,
  shortcuts,
  productPaths,
  humanize,
  posterLink,
  slug,
  modelSlugs,
  modelName,
} from "./directory.ts";
import { learnPaths, lessons, stories } from "./learn.ts";
import { productionPaths, productionPathFor, studios } from "./production.ts";
import { socialPaths, socialProjects, socialPathFor } from "./social.ts";
import { toolPaths, toolPathFor, apps, effects } from "./tools.ts";
import type { StudioMode } from "./studio";
import { publicPages } from "./public-pages.ts";
export const paths = [
  ...new Set([
    "/",
    ...productPaths,
    ...productionPaths,
    ...learnPaths,
    ...socialPaths,
    ...toolPaths,
  ]),
];
const screens = new Map<string, string>([
  ...Object.entries(publicPages),
  ...Object.entries({ ...primary, ...shortcuts }).map(
    ([name, path]) => [path, name] as [string, string],
  ),
  ...socialProjects.map((p) => [p.path, p.title] as [string, string]),
  ...Object.entries(studios),
  ...stories.map((a) => ["/blog/" + a[0], a[1]] as [string, string]),
  ...[...apps, ...effects].map((a) => [a.path, a.title] as [string, string]),
]);
export const clean = (path: string) => path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
// Static Next exports keep their RSC payload at /path/index.txt.
// Retain a trailing slash in browser history so back/forward resolves that file.
export function historyURL(url: string) {
  const path = clean(url);
  return base + (path === "/" ? path : path + "/") + url.slice(url.split(/[?#]/)[0].length);
}
export const routeLabel = (path: string) =>
  screens.get(path) || lessons.find((l) => path.endsWith("/" + l[0]))?.[1] || humanize(path);
export const routeGroup = (path: string) => {
  if (path === "/") return "Home";
  if (path === "/ai-image") return "Image";
  if (path === "/ai-video") return "Video";
  if (path === "/talent-contest") return "Contests";
  if (path === "/faceless-studio-intro") return "Studios";
  if (path.startsWith("/creator-hub/") || path.startsWith("/blog/")) return "Learn";
  if (path === "/community/contests" || path.startsWith("/contests/")) return "Contests";
  if (socialPaths.includes(path)) return "Community";
  if (productionPaths.includes(path)) return "Studios";
  if (learnPaths.includes(path)) return "Learn";
  if (path.startsWith("/ai/video") || path.startsWith("/effects")) return "Video";
  if (path === "/ai/image" || toolPaths.includes(path)) return "Image";
  if (path.startsWith("/audio")) return "Audio";
  if (path === "/mcp" || path.startsWith("/plugins")) return "MCP";
  if (path.startsWith("/control-room") || path.startsWith("/gpu")) return "Agentic";
  if (path.startsWith("/arena")) return "Arena";
  return "More";
};
export function screenFor(mode: StudioMode, model = "") {
  if (mode === "Agentic") return model === "GPU" ? "/gpu" : "/control-room";
  if (mode === "Studios")
    return productionPathFor(model) || (model === "Control Room" ? "/control-room" : "/generate");
  const editor = toolPathFor(model);
  if (
    editor &&
    [
      "Edit Image",
      "Edit Video",
      "Upscale",
      "AI Influencer",
      "Echo ID",
      "Reframe",
      "Echo Moodboard",
      "Relight",
    ].includes(model)
  )
    return editor;
  if (mode === "Audio") return "/audio" + (model ? "?tab=" + slug(model) : "");
  return primary[mode] + (model ? "?model=" + (modelSlugs[model] || slug(model)) : "");
}
export function sceneFor(url: string) {
  const path = clean(url);
  const mode =
    path === "/ai/image"
      ? "Image"
      : path === "/ai/video"
        ? "Video"
        : path === "/audio"
          ? "Audio"
          : null;
  if (!mode) return null;
  const q = new URLSearchParams(url.split("?")[1]);
  const code = q.get("model") || q.get("tab") || "";
  return { mode: mode as StudioMode, model: modelName(code) };
}
export function itemPath(id: number) {
  return posterLink[id] || socialPathFor(id);
}
