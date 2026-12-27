import { StackLogo } from "@empire/ui";

// shortcut: StackLogo takes these three for black marks, but two are drawn in colour and one in white;
// remove when packages/ui/tools/stack-logos.mjs reads the colour from the drawing
const MARK: Record<string, string> = {
  motion: "invert-0!",
  youtube: "invert-0!",
  shadcn: "in-[.dark]:invert-0!",
};

/** The logo of a tool in its own colours, by day and by night. */
export function ToolLogo({ name, className = "size-4" }: { name: string; className?: string }) {
  const mark = MARK[name.toLowerCase().split(" ")[0] ?? ""];
  return (
    <StackLogo
      name={name}
      onDark={mark !== undefined}
      className={mark ? `${className} ${mark}` : className}
    />
  );
}
