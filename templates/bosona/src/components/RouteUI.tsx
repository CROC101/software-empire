"use client";
import { link } from "@/lib/base";
import { useEffect, useState, type ReactNode } from "react";
import type { Open, Create } from "@/lib/content";
import type { StudioAsset } from "@/lib/studio";
import type { Item, PanelName } from "./Panel";
export type ProductProps = {
  path: string;
  url: string;
  go: (url: string, prompt?: string) => void;
  open: Open;
  create: Create;
  prompt: string;
  favorite: (id: number, title?: string) => void;
  favoriteIds: number[];
  likes: Item[];
  assets: StudioAsset[];
  removeAsset: (i: number) => void;
  show: (p: PanelName | null) => void;
  start: () => void;
};

type Props = ProductProps;
type LinkProps = {
  href: string;
  go: Props["go"];
  children: ReactNode;
  className?: string;
  current?: boolean;
};

export function Jump({ href, go, children, className, current }: LinkProps) {
  return (
    <a
      href={link(href)}
      className={className}
      aria-current={current ? "page" : undefined}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        go(href);
      }}
    >
      {children}
    </a>
  );
}
export function useRemember<T>(key: string, initial: T) {
  const [value, set] = useState(initial);
  useEffect(() => {
    try {
      const v = localStorage.getItem("hf-demo-" + key);
      if (v !== null) set(JSON.parse(v));
    } catch {}
  }, [key]);
  function save(v: T) {
    set(v);
    try {
      localStorage.setItem("hf-demo-" + key, JSON.stringify(v));
    } catch {}
  }
  return [value, save] as const;
}
