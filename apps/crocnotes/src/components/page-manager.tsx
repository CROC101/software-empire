/** Every page at a glance: move, copy and remove. */
import { ChevronLeft, ChevronRight, Copy, LayoutGrid, Trash2 } from "lucide-react";
import { Button } from "@empire/ui";
import { useState } from "react";
import { arrange, type Layers } from "@/lib/arrange";
import { MAX_PAGES } from "@/lib/doc";
import { tr } from "@/lib/lang";
import { Dialog } from "./controls";

export function PageManager({
  layers,
  count,
  composed,
  onArrange,
}: {
  layers: Layers;
  count: number;
  composed: (page: number) => string;
  onArrange: (next: Layers & { pages: number }, undoText: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const all = Array.from({ length: count }, (_, i) => i);
  const act = (
    label: string,
    icon: React.ReactNode,
    order: number[],
    done: string,
    off = false,
  ) => {
    const next = off ? null : arrange(layers, order);
    return (
      <Button
        size="sm"
        variant="ghost"
        aria-label={label}
        title={label}
        disabled={!next}
        onClick={() => {
          if (next) onArrange(next, done);
        }}
      >
        {icon}
      </Button>
    );
  };
  const swap = (a: number, b: number) => all.map((p) => (p === a ? b : p === b ? a : p));
  return (
    <Dialog
      label={tr("ทุกหน้า", "All pages")}
      icon={<LayoutGrid size={16} aria-hidden />}
      onOpen={() => {
        setOpen(true);
      }}
      onClose={() => {
        setOpen(false);
      }}
    >
      <p className="gn-note">
        {tr(
          "ย้าย ทำสำเนา และลบ มีผลกับชิ้นงาน กล่องข้อความ และเส้นปากกา ส่วนตัวหนังสือที่พิมพ์ยังไหลต่อกันตามเดิม",
          "Moving, copying and removing take shapes, boxes and pen lines along. Typed text keeps flowing as before.",
        )}
      </p>
      {open && (
        <div className="gn-thumbs">
          {all.map((page) => {
            const name = tr(`หน้า ${page + 1}`, `Page ${page + 1}`);
            return (
              <figure key={page} aria-label={name}>
                {/* built from checked data only */}
                <div dangerouslySetInnerHTML={{ __html: composed(page) }} />
                <figcaption>{name}</figcaption>
                {act(
                  tr(`ย้าย${name}ไปก่อน`, `Move ${name} earlier`),
                  <ChevronLeft size={16} aria-hidden />,
                  swap(page, page - 1),
                  tr("ย้ายหน้าแล้ว", "Page moved"),
                  page === 0,
                )}
                {act(
                  tr(`ย้าย${name}ไปหลัง`, `Move ${name} later`),
                  <ChevronRight size={16} aria-hidden />,
                  swap(page, page + 1),
                  tr("ย้ายหน้าแล้ว", "Page moved"),
                  page === count - 1,
                )}
                {act(
                  tr(`ทำสำเนา${name}`, `Duplicate ${name}`),
                  <Copy size={16} aria-hidden />,
                  all.flatMap((p) => (p === page ? [p, p] : [p])),
                  tr("ทำสำเนาหน้าแล้ว", "Page duplicated"),
                  count >= MAX_PAGES,
                )}
                {act(
                  tr(`ลบ${name}`, `Delete ${name}`),
                  <Trash2 size={16} aria-hidden />,
                  all.filter((p) => p !== page),
                  tr("ลบหน้าแล้ว", "Page removed"),
                  count === 1,
                )}
              </figure>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}
