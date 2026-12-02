"use client";

import { useId, useRef, useState, type ReactNode } from "react";

const WORD = "DELETE";

/**
 * A submit button that asks first in a native <dialog>. `typed` makes the big ones need DELETE
 * typed in. Confirming submits the same form with this button's name and value; `ask={false}`
 * submits straight away (e.g. an app switch that is not turning the app off).
 */
export function ConfirmButton({
  name,
  value,
  title,
  body,
  typed = false,
  ask = true,
  disabled,
  className,
  children,
}: {
  name?: string;
  value?: string;
  title: string;
  body: string;
  typed?: boolean;
  ask?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [word, setWord] = useState("");
  const ready = !typed || word === WORD;

  return (
    <>
      <button
        ref={button}
        type="submit"
        name={name}
        value={value}
        disabled={disabled}
        onClick={(e) => {
          if (!ask) return;
          e.preventDefault();
          setWord("");
          dialog.current?.showModal();
        }}
        className={className}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-b`}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border bg-background p-5 text-left text-foreground shadow-xl backdrop:bg-black/50"
      >
        <h2 id={`${id}-t`} className="text-lg font-black">
          {title}
        </h2>
        <p id={`${id}-b`} className="mt-2 whitespace-normal text-sm text-muted-foreground">
          {body}
        </p>
        {typed && (
          <label className="mt-4 grid gap-1 text-sm">
            <span>
              พิมพ์ <b className="font-mono">{WORD}</b> เพื่อยืนยัน
            </span>
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="rounded-xl border bg-background px-3 py-2 font-mono text-base"
            />
          </label>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="min-h-11 rounded-xl border px-4 text-sm font-semibold hover:bg-accent"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              dialog.current?.close();
              const b = button.current;
              b?.form?.requestSubmit(b);
            }}
            className="min-h-11 rounded-xl bg-destructive px-4 text-sm font-bold text-destructive-foreground disabled:opacity-50"
          >
            ยืนยัน
          </button>
        </div>
      </dialog>
    </>
  );
}
