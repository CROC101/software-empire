import { cn } from "@empire/ui";
import { X } from "lucide-react";
import { useId, type ReactNode, type Ref } from "react";

/** Every dialog in the app: a title, a close button, Esc and a tap outside. */
export function Sheet({
  ref,
  title,
  onClose,
  className,
  children,
}: {
  ref: Ref<HTMLDialogElement>;
  title: string;
  onClose?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className={cn(
        "tt-sheet m-auto outline-none max-h-[88dvh] w-[min(28rem,calc(100%-2rem))] overflow-y-auto overscroll-contain rounded-xl border bg-popover text-foreground max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:pb-[env(safe-area-inset-bottom)]",
        className,
      )}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={id} className="text-xl leading-snug font-semibold text-balance">
            {title}
          </h2>
          <form method="dialog">
            <button
              aria-label="ปิด"
              className="-mt-2 -mr-2 grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-[18px]" strokeWidth={1.5} aria-hidden />
            </button>
          </form>
        </div>
        {children}
      </div>
    </dialog>
  );
}
