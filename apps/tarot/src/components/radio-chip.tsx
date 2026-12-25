import type { ComponentProps } from "react";

/** One choice of a few, as a chip; a disabled group keeps only its chosen chip drawn. */
export function RadioChip({ children, ...input }: ComponentProps<"input">) {
  return (
    <label className="relative">
      <input {...input} type="radio" className="peer sr-only" />
      <span className="flex h-10 cursor-pointer items-center rounded-full border border-border bg-card px-4 text-sm transition-colors duration-200 peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background hover:border-foreground/40 peer-disabled:not-peer-checked:cursor-not-allowed peer-disabled:not-peer-checked:border-transparent peer-disabled:not-peer-checked:bg-transparent peer-disabled:not-peer-checked:text-muted-foreground">
        {children}
      </span>
    </label>
  );
}
