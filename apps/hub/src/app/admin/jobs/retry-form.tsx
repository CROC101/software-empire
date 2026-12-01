"use client";

import { useActionState, type ReactNode } from "react";
import { Toast } from "../toast";
import { retry, type RetryState } from "./actions";

/** One form round the list: each failed run's button posts run=<id>. */
export function RetryForm({ children }: { children: ReactNode }) {
  const [state, act, pending] = useActionState<RetryState, FormData>(retry, null);
  return (
    <form action={act} aria-busy={pending}>
      {children}
      <Toast state={state} />
    </form>
  );
}
