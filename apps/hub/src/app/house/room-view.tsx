import Image from "next/image";

/**
 * A room's close-up in the light of the page, for a box that sets the size (`position: relative`).
 * Both pictures are lazy, so the one the theme hides is never fetched.
 */
export function RoomView({ room, alt, sizes }: { room: string; alt: string; sizes: string }) {
  return (["day", "night"] as const).map((sky) => (
    <Image
      key={sky}
      src={`/house/${sky}-${room}.webp`}
      alt={alt}
      fill
      sizes={sizes}
      className={`object-cover ${sky === "day" ? "in-[.dark]:hidden" : "hidden in-[.dark]:block"}`}
    />
  ));
}
