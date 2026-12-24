import { Copy } from "lucide-react";
import { tr } from "../lib/lang";
import { Button, buttonVariants, cn } from "@empire/ui";
import { useId, useRef, useState, type ReactNode } from "react";

/** One choice out of a few, as native radio buttons that look like a segmented control. */
export function Choice<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: readonly { value: T; label: ReactNode; color?: string }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="gn-choice">
      <legend>{legend}</legend>
      <div>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={option.value === value}
              onChange={() => {
                onChange(option.value);
              }}
            />
            {option.color && <i style={{ background: option.color }} />}
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function FileButton({
  accept,
  onFile,
  children,
}: {
  accept: string;
  onFile: (file: File) => void;
  children: ReactNode;
}) {
  return (
    <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gn-file")}>
      {children}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

export function CopyButton({
  text,
  done = tr("คัดลอกแล้ว", "Copied"),
  children,
}: {
  text: () => string | Promise<string>;
  done?: string;
  children: string;
}) {
  const [status, setStatus] = useState("");
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          Promise.resolve(text())
            .then((value) => navigator.clipboard.writeText(value))
            .then(
              () => {
                setStatus(done);
              },
              () => {
                setStatus(
                  tr(
                    "คัดลอกไม่ได้ เบราว์เซอร์ไม่อนุญาต",
                    "Couldn't copy. The browser didn't allow it",
                  ),
                );
              },
            );
        }}
      >
        <Copy size={16} aria-hidden />
        {children}
      </Button>
      <span role="status" className="gn-note">
        {status}
      </span>
    </>
  );
}

export type Message = { text: string; undo?: () => void };

export function Notice({ message, onClose }: { message: Message | null; onClose: () => void }) {
  return (
    <div role="status">
      {message && (
        <p className="gn-notice">
          {message.text}
          {message.undo && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                message.undo?.();
                onClose();
              }}
            >
              {tr("ย้อนกลับ", "Back")}
            </Button>
          )}
        </p>
      )}
    </div>
  );
}

/** A button that opens a window over the page. The browser keeps the focus inside it. */
export function Dialog({
  label,
  icon,
  title = label,
  onOpen,
  onClose,
  children,
}: {
  label: string;
  icon?: ReactNode;
  title?: string;
  onOpen?: () => void;
  onClose?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          onOpen?.();
          ref.current?.showModal();
        }}
      >
        {icon}
        {label}
      </Button>
      <dialog ref={ref} className="gn-dialog" aria-label={title} onClose={onClose}>
        <h2>{title}</h2>
        {children}
        <form method="dialog">
          <Button size="sm" type="submit" variant="ghost">
            {tr("ปิด", "Close")}
          </Button>
        </form>
      </dialog>
    </>
  );
}
