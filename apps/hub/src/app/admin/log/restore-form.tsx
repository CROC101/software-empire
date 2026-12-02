"use client";

import { useActionState, type ReactNode } from "react";
import { Toast } from "../toast";
import { restore, type RestoreState } from "./actions";

/** One form round the whole list: each row's restore button posts row="source:id". */
export function RestoreForm({ children }: { children: ReactNode }) {
  const [state, act, pending] = useActionState<RestoreState, FormData>(restore, null);
  return (
    <form action={act} aria-busy={pending}>
      {children}
      <Toast state={state} />
    </form>
  );
}
