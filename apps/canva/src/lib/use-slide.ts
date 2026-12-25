import { useLayoutEffect, useRef } from "react";
import { calm } from "./handoff";

/// ของในรายการเลื่อนไปที่ใหม่แทนการกระโดด (FLIP) เมื่อลำดับเปลี่ยน ลบ หรือเพิ่ม
///
/// ลูกที่เทียบกันมี data-slide="<id>" · วัดด้วย offset จึงไม่สับสนเมื่อรายการถูกเลื่อนดู
export function useSlide<T extends HTMLElement>(order: unknown) {
  const list = useRef<T>(null);
  const places = useRef(new Map<string, [x: number, y: number]>());

  useLayoutEffect(() => {
    const before = places.current;

    places.current = new Map();

    for (const item of list.current?.querySelectorAll<HTMLElement>("[data-slide]") ?? []) {
      const id = item.dataset.slide ?? "";
      const at: [number, number] = [item.offsetLeft, item.offsetTop];
      const was = before.get(id);

      places.current.set(id, at);

      if (before.size === 0 || calm()) continue;
      if (was && was[0] === at[0] && was[1] === at[1]) continue;

      item.animate(
        was
          ? [
              { transform: `translate(${was[0] - at[0]}px, ${was[1] - at[1]}px)` },
              { transform: "none" },
            ]
          : [
              { opacity: 0, transform: "translateY(10px)" },
              { opacity: 1, transform: "none" },
            ],
        { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    }
  }, [order]);

  return list;
}
