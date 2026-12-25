import { useCallback } from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "react-router";

/// แผ่นที่หยิบขึ้นมา: ภาพเดียวกันเดินทางจากโต๊ะไปเป็นหน้ากระดาษในตัวแก้ไข
export interface HeldSheet {
  src: string | null;
  width: number;
  height: number;
}

let held: HeldSheet | null = null;
let destination = "";
let origin: HTMLElement | null = null;
let journey: Promise<unknown> = Promise.resolve();

/// แผ่นที่กำลังเดินทางมาหน้านี้ (เปิดจากลิงก์ตรงหรือปุ่มย้อนกลับ = ไม่มี)
export const heldSheet = () => (destination === window.location.pathname ? held : null);

/// จบเมื่อแผ่นวางลงแล้ว: หน้าปลายทางรอก่อนสลับโครงร่างเป็นของจริง ภาพจึงไม่กระตุกกลางทาง
export const landed = () => journey;

/// โหลดตัวแก้ไขล่วงหน้าตั้งแต่ผู้ใช้ชี้แผ่นงาน
export const loadEditor = () => import("@/components/editor/editor-screen");

export const calm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.dataset.motion === "reduce";

export function pickUp(from: Element | null, sheet: HeldSheet) {
  held = sheet;
  origin = from?.querySelector<HTMLElement>(".cv-paper, .cv-glyph") ?? null;
}

/// เปลี่ยนหน้าจอโดยให้แผ่นที่ถืออยู่เคลื่อนไปที่ใหม่ (เบราว์เซอร์ทำไม่ได้หรือผู้ใช้ขอลดการเคลื่อนไหว = เปลี่ยนทันที)
export function morph(update: () => unknown) {
  if (!("startViewTransition" in document) || calm()) {
    void update();

    return;
  }

  const from = origin;

  if (from) from.style.viewTransitionName = "cv-sheet";

  const transition = document.startViewTransition(async () => {
    if (from) from.style.viewTransitionName = "";
    await update();
  });

  origin = null;
  // แท็บที่ถูกซ่อนหรือการกดซ้ำทำให้เบราว์เซอร์ข้ามภาพเคลื่อนไหว ไม่ใช่ความผิดพลาดของงาน
  transition.ready.catch(() => undefined);
  journey = transition.finished.catch(() => undefined);
}

/// จัดแผ่นบนผนังใหม่: แผ่นที่ยังอยู่เลื่อนไปที่ใหม่ แผ่นที่ไม่ตรงจางออก
export function rearrange(update: () => void) {
  if (!("startViewTransition" in document) || calm()) {
    update();

    return;
  }

  const name = (on: boolean) => {
    for (const item of document.querySelectorAll<HTMLElement>("main [data-sheet]"))
      item.style.viewTransitionName = on ? `sheet-${item.dataset.sheet}` : "";
  };

  name(true);

  const transition = document.startViewTransition(() => {
    flushSync(update);
    name(true);
  });

  transition.ready.catch(() => undefined);
  void transition.finished.catch(() => undefined).then(() => name(false));
}

/// ไปหน้าใหม่พร้อมแผ่นที่ถืออยู่
export function useTravel() {
  const navigate = useNavigate();

  return useCallback(
    (href: string) => {
      destination = href;
      morph(() => navigate(href, { flushSync: true }));
    },
    [navigate],
  );
}
