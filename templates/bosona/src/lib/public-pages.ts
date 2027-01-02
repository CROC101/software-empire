export const changelog = "/creator-hub/changelog";
export const months = [
  "December",
  "November",
  "October",
  "September",
  "August",
  "July",
  "June",
  "May",
  "April",
  "March",
  "February",
  "January",
];
export const monthPaths = months.map(
  (_, i) => changelog + "/2026-" + String(12 - i).padStart(2, "0"),
);
export const landingPages: Record<string, string> = {
  "/ai-image": "AI Image Generator",
  "/ai-video": "AI Video Generator",
  "/about": "About Bosona",
  "/talent-contest": "Create in public",
  "/faceless-studio-intro": "Faceless Video Generator",
  "/blog/faceless-youtube-videos-faceless-studio": "Faceless YouTube videos",
};
export const publicPages: Record<string, string> = {
  ...landingPages,
  [changelog]: "What's new",
  ...Object.fromEntries(monthPaths.map((path, i) => [path, months[i] + " 2026 updates"])),
};
