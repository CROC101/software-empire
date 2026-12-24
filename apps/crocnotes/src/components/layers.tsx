/** Everything laid on the pages, front first: pick, restack and lock without hunting on the paper. */
import { ChevronDown, ChevronUp, Layers as LayersIcon, Lock, LockOpen } from "lucide-react";
import { Button } from "@empire/ui";
import { place, reorder, type Item } from "@/lib/items";
import { tr } from "@/lib/lang";
import { Dialog } from "./controls";
import { NAMES } from "./items";

export function LayerList({
  items,
  picked,
  onPick,
  onItems,
}: {
  items: Item[];
  picked: string;
  onPick: (id: string) => void;
  onItems: (items: Item[]) => void;
}) {
  const icon = (label: string, child: React.ReactNode, run: () => void) => (
    <Button size="sm" variant="ghost" aria-label={label} title={label} onClick={run}>
      {child}
    </Button>
  );
  const pages = [...new Set(items.map((item) => item.page))].sort((a, b) => a - b);
  return (
    <Dialog label={tr("เลเยอร์", "Layers")} icon={<LayersIcon size={16} aria-hidden />}>
      {!items.length && <p className="gn-note">{tr("ยังไม่มีชิ้นงาน", "Nothing placed yet")}</p>}
      {pages.map((page) => (
        <section key={page}>
          <h3>{tr(`หน้า ${page + 1}`, `Page ${page + 1}`)}</h3>
          <ul className="gn-layers">
            {items
              .filter((item) => item.page === page)
              .reverse()
              .map((item) => {
                const words = item.text.split("\n")[0]?.slice(0, 24) ?? "";
                const name = words ? `${NAMES[item.kind]}: ${words}` : NAMES[item.kind];
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={item.id === picked}
                      onClick={() => {
                        onPick(item.id);
                      }}
                    >
                      {name}
                    </button>
                    {icon(tr("ขึ้นหน้า", "Forward"), <ChevronUp size={16} aria-hidden />, () => {
                      onItems(reorder(items, item.id, 1));
                    })}
                    {icon(tr("ลงหลัง", "Back"), <ChevronDown size={16} aria-hidden />, () => {
                      onItems(reorder(items, item.id, -1));
                    })}
                    {icon(
                      item.locked ? tr("ปลดล็อก", "Unlock") : tr("ล็อก", "Lock"),
                      item.locked ? (
                        <Lock size={16} aria-hidden />
                      ) : (
                        <LockOpen size={16} aria-hidden />
                      ),
                      () => {
                        onItems(place(items, { ...item, locked: !item.locked }));
                      },
                    )}
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </Dialog>
  );
}
