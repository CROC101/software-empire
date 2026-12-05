import Image from "next/image";

/**
 * Maejo University's seal, cut from its logo on th.wikipedia.org (Mju_logo_main-resize.svg).
 * The seal belongs to the university; it is shown only beside the university's name in the
 * education entries to say where the owner studies, never as a crocwork mark.
 */
export function SchoolSeal({ className = "size-6" }: { className?: string }) {
  return (
    <Image
      src="/logos/maejo-seal.webp"
      alt=""
      aria-hidden
      width={99}
      height={99}
      className={`${className} shrink-0 rounded-full`}
    />
  );
}
