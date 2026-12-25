import { api } from "../backend/api";
import type { Template, TemplateSummary } from "../types";
import { notifyAction, notifyUndo } from "./action-toast";
import { fitTemplate } from "./fit-template";
import { pushRecent } from "./recent";
import { useEditor } from "./store";
import { normalizeDocument } from "./types";

/// การเปลี่ยนงานครั้งใหญ่ที่เรียกจากหลายที่ (แถบหน้า เมนูคลิกขวา คีย์ลัด แผง)
/// ทำทันทีแล้ววางปุ่มเลิกทำไว้ให้ ไม่ถามก่อน

export type RecentTemplate = Pick<
  TemplateSummary,
  "id" | "title" | "thumbnail" | "width" | "height" | "designType"
>;

export function removePages(indexes: number[]) {
  const { doc, deletePages } = useEditor.getState();

  if (indexes.length === 0) return;
  if (indexes.length >= doc.pages.length)
    return notifyAction("ต้องเหลืออย่างน้อย 1 หน้า", null, true);

  deletePages(indexes);
  notifyUndo(
    indexes.length === 1 ? `ลบหน้า ${indexes[0] + 1} แล้ว` : `ลบ ${indexes.length} หน้าแล้ว`,
  );
}

/// วางเทมเพลตแทนงานทั้งหมด ย่อขยายให้พอดีขนาดของงานนี้
export async function applyTemplate(id: string) {
  const full = await api.get<Template>(`/templates/${id}`);
  const state = useEditor.getState();
  const { title, thumbnail, width, height, designType } = full;

  state.replaceDocument(
    fitTemplate(
      normalizeDocument(full.document),
      { width, height },
      { width: state.width, height: state.height },
    ),
  );
  pushRecent<RecentTemplate>("templates", { id, title, thumbnail, width, height, designType });
  notifyUndo(`วางเทมเพลต “${title}” แล้ว`);
}
