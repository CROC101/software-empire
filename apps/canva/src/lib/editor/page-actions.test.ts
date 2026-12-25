import { beforeEach, describe, expect, it } from "vitest";
import { useActionToasts } from "./action-toast";
import { removePages } from "./page-actions";
import { useEditor } from "./store";
import { blankDocument } from "./types";

const s = useEditor.getState;
const toast = () => useActionToasts.getState().toasts[0];

describe("ลบหน้าโดยไม่ถาม", () => {
  beforeEach(() => {
    s().load(
      {
        designId: "d1",
        title: "งานทดสอบ",
        designType: "presentation",
        width: 1920,
        height: 1080,
        access: "OWNER",
        linkAccess: "NONE",
      },
      blankDocument(),
    );
    s().addPage();
    s().addPage();
  });

  it("หน้าที่เปิดอยู่ยังเป็นหน้าเดิม และปุ่มเลิกทำผูกกับงานหลังลบ", () => {
    s().setPageIndex(2);

    const [first, , open] = s().doc.pages;

    removePages([0]);
    expect(s().doc.pages[s().pageIndex].id).toBe(open.id);
    expect(toast().undoOf).toBe(s().doc);

    s().undo();
    expect(s().doc.pages[0].id).toBe(first.id);
    expect(toast().undoOf).not.toBe(s().doc);
  });

  it("ลบหน้าที่เปิดอยู่แล้วไปหน้าถัดไป · ลบทุกหน้าไม่ได้", () => {
    s().setPageIndex(1);

    const last = s().doc.pages[2];

    removePages([1]);
    expect(s().doc.pages[s().pageIndex].id).toBe(last.id);

    removePages([0, 1]);
    expect(s().doc.pages).toHaveLength(2);
    expect(toast().muted).toBe(true);
  });
});
