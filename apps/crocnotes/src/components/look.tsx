import { useEffect } from "react";
import { Snow } from "@empire/ui";
import type { Settings } from "@/lib/settings";

/** Puts the chosen colours, background and motion on the page, and lets it snow. */
export function Look({ settings, photo }: { settings: Settings; photo: string }) {
  const { skin, backdrop, motion, snow, stroke } = settings;
  useEffect(() => {
    const root = document.documentElement;
    Object.assign(root.dataset, { skin, backdrop, motion, stroke: stroke ? "on" : "off" });
  }, [skin, backdrop, motion, stroke]);
  // a real element: a CSS custom property drops a data URL over 2 MB, and iOS ignores a fixed background
  return (
    <>
      {backdrop === "photo" && photo && <img className="gn-backdrop" src={photo} alt="" />}
      {snow && motion !== "off" && <Snow count={motion === "less" ? 12 : 34} />}
    </>
  );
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
