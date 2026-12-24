import { useEffect } from "react";
import { Snow } from "@empire/ui";
import type { Settings } from "@/lib/settings";

/** Puts the chosen colours, background and motion on the page, and lets it snow. */
export function Look({ settings, photo }: { settings: Settings; photo: string }) {
  const { skin, backdrop, motion, snow, stroke } = settings;
  useEffect(() => {
    const root = document.documentElement;
    Object.assign(root.dataset, { skin, backdrop, motion, stroke: stroke ? "on" : "off" });
    root.style.setProperty("--gn-photo", photo ? `url("${photo}")` : "none");
  }, [skin, backdrop, motion, stroke, photo]);
  return snow && motion !== "off" ? <Snow count={motion === "less" ? 12 : 34} /> : null;
}

/** A chosen picture, shrunk so it fits in browser storage. */
export async function shrink(file: File, max = 1600, type = "image/jpeg") {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL(type, 0.8);
}
