import "server-only";
import { resolveCms, type CmsPage, type CmsRow } from "@empire/core/cms";
import type { requireAdmin } from "../guard";
import { byChapter, chapterAt, CHAPTERS } from "@/lib/chapters";
import { when } from "../changes";
import { withDraft } from "../draft";
import type { FieldView, SectionCardProps } from "../editor";
import type { Release } from "./release-panel";

type Admin = Awaited<ReturnType<typeof requireAdmin>>;

/**
 * One page as the editors show it: live rows with the draft on top, the draft's changes in words,
 * the last 10 releases, and a card per section (fixed ones first). Used by /admin/content and
 * /admin/live.
 */
export async function loadPage(supabase: Admin, current: CmsPage) {
  const cms = supabase.schema("cms");
  const [live, draft, history] = await Promise.all([
    cms.from("entries").select("key, kind, value").eq("app", current.app).eq("page", current.page),
    cms.from("drafts").select("key, kind, value").eq("app", current.app).eq("page", current.page),
    cms
      .from("releases")
      .select("id, kind, rollback_of, at")
      .eq("app", current.app)
      .eq("page", current.page)
      .order("id", { ascending: false })
      .limit(10),
  ]);
  const drafts = draft.data ?? [];
  const content = resolveCms(current, withDraft(live.data ?? [], drafts) as CmsRow[]);
  const sectionOf = new Map(current.sections.map((s) => [s.key, s]));
  const pending = drafts.map(({ key, kind }) => {
    const [section = "", name = ""] = key.split(".");
    const def = sectionOf.get(section);
    if (kind === "section") return `${def?.label ?? section}: ลำดับหรือการแสดง`;
    return `${def?.label ?? section}: ${def?.fields?.[name]?.label ?? name}`;
  });
  const releases: Release[] = (history.data ?? []).map((r) => ({
    id: r.id,
    kind: r.kind as Release["kind"],
    rollbackOf: r.rollback_of,
    at: when.format(new Date(r.at)),
  }));
  // the page shows its chapters one after the other, so a section moves only inside its own
  const movable = byChapter(
    current,
    content.sections().filter((s) => sectionOf.get(s.key)?.movable !== false),
  );
  const chapter = (at: number) => chapterAt(current, movable[at]?.key);
  const fixed = content.sections().filter((s) => sectionOf.get(s.key)?.movable === false);

  const valueOf = (path: string, kind: string) =>
    kind === "text"
      ? content.text(path)
      : kind === "number"
        ? content.number(path)
        : kind === "image"
          ? content.image(path)
          : content.link(path);

  const cards: SectionCardProps[] = [...fixed, ...movable].flatMap((s, i) => {
    const def = sectionOf.get(s.key);
    if (!def) return [];
    const fields: FieldView[] = Object.entries(def.fields ?? {}).map(([name, field]) => ({
      name,
      field,
      value: valueOf(`${s.key}.${name}`, field.kind),
    }));
    const at = i - fixed.length;
    const place = CHAPTERS[chapter(at)]?.short;
    return [
      {
        app: current.app,
        page: current.page,
        section: s.key,
        label: place ? `${place}: ${def.label}` : def.label,
        movable: def.movable !== false,
        visible: s.visible,
        first: at <= 0 || chapter(at - 1) !== chapter(at),
        last: at === movable.length - 1 || chapter(at + 1) !== chapter(at),
        fields,
      },
    ];
  });

  // what visitors see now; /admin/live finds these words on the framed page
  const published = resolveCms(current, (live.data ?? []) as CmsRow[]);
  return { pending, releases, cards, published };
}
