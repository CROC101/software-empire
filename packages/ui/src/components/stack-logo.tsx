import { STACK_LOGOS } from "../lib/stack-logos.data";
import { slugFor } from "../lib/stack-slug";

export type StackSlug = keyof typeof STACK_LOGOS;

/** the logo for a tool name as written in copy, or null when it has none */
export const stackSlug = (name: string): StackSlug | null => slugFor(name, STACK_LOGOS);

/**
 * The tool's real logo in its own colours (CC0/MIT marks from theSVG). Decorative: the name
 * beside it is the label. Renders nothing for a name with no logo, so callers can pass any label.
 */
export function StackLogo({
  name,
  className = "size-4",
  onDark = false,
}: {
  name: string;
  className?: string;
  /** the logo sits on a band that is dark in both themes: near-black marks always turn white */
  onDark?: boolean;
}) {
  const slug = stackSlug(name);
  if (!slug) return null;
  const logo = STACK_LOGOS[slug];
  return (
    <img
      src={logo.src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${className} shrink-0 object-contain${logo.mono ? (onDark ? " invert" : " em-logo-mono") : ""}`}
    />
  );
}
