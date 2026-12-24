import { Button, buttonVariants, cn } from "@empire/ui";
import { useId, useState } from "react";

/** One choice out of a few, as native radio buttons that look like a segmented control. */
export function Choice<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: readonly { value: T; label: string; color?: string }[];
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
  children: string;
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
  done = "คัดลอกแล้ว",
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
                setStatus("คัดลอกไม่ได้ เบราว์เซอร์ไม่อนุญาต");
              },
            );
        }}
      >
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
              ย้อนกลับ
            </Button>
          )}
        </p>
      )}
    </div>
  );
}
