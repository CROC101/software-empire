"use client";

import { useEffect, useRef } from "react";
import { at, EYES } from "@/lib/house";
import { useIdle } from "@/lib/use-idle";

/**
 * The eyes of the house. While somebody stands in front of it the pupils follow the pointer, and the
 * lids close now and then. The opening film moves the same parts with CSS alone (house.css).
 */
export function HouseEyes({ awake }: { awake: boolean }) {
  const eyes = useRef<HTMLSpanElement>(null);
  // never while the film runs
  const idle = useIdle({ wait: !awake });

  useEffect(() => {
    const el = eyes.current;
    if (!awake || !idle || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(
        () => {
          el.dataset.shut = "";
          timer = window.setTimeout(() => {
            delete el.dataset.shut;
            wait();
          }, 130);
        },
        5000 + Math.random() * 4000,
      );
    };
    wait();

    const look = (e: PointerEvent) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      const side = (e.clientX - left - width * 0.439) / (window.innerWidth / 2);
      const down = (e.clientY - top - height * 0.094) / window.innerHeight;
      el.style.setProperty("--side", String(Math.max(-1, Math.min(1, side))));
      el.style.setProperty("--down", String(Math.max(0, Math.min(1, down))));
    };
    if (matchMedia("(hover: hover) and (pointer: fine)").matches)
      window.addEventListener("pointermove", look, { passive: true });

    return () => {
      clearTimeout(timer);
      delete el.dataset.shut;
      window.removeEventListener("pointermove", look);
    };
  }, [awake, idle]);

  return (
    <span ref={eyes} className="house-eyes">
      {EYES.map((box) => (
        <span key={box[0]} className="house-eye" style={at(box)}>
          <span className="house-pupil" />
          <span className="house-lid" />
          <span className="house-lid" />
        </span>
      ))}
    </span>
  );
}
