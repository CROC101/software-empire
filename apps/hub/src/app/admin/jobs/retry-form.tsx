"use client";

import { useActionState, type ReactNode } from "react";
import { Toast } from "../toast";
import { retry, type RetryState } from "./actions";

type Action = (state: RetryState, form: FormData) => Promise<RetryState>;

/** One form round the list: each failed run's button posts run=<id>. `action` swaps the job. */
export function RetryForm({ action = retry, children }: { action?: Action; children: ReactNode }) {
  const [state, act, pending] = useActionState<RetryState, FormData>(action, null);
  return (
    <form action={act} aria-busy={pending}>
      {children}
      <Toast state={state} />
    </form>
  );
}
