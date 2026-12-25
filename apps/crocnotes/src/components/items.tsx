/** Putting shapes, notes and pictures on a page and changing them. */
import { Button } from "@empire/ui";
import { useState, type PointerEvent } from "react";
import { tr } from "@/lib/lang";
import {
  align,
  DATA,
  type FRAMES,
  group,
  isOpen,
  MAX_DATA,
  MAX_ITEMS,
  MAX_NOTE,
  MAX_PICTURES,
  newItem,
  outline,
  paste,
  place,
  reorder,
  resize,
  restyle,
  SHAPES,
  snap,
  type Align,
  type Item,
  type Kind,
} from "@/lib/items";
import type { CHARTS, FILTERS } from "@/lib/blocks";
import { collage, layout, layoutNames, recolour, theme, THEMES } from "@/lib/templates";
import { loadBrand, saveBrand } from "@/lib/brand";
import type { EFFECTS, FONTS } from "@/lib/title";
import { FileButton } from "./controls";
import { chartText, csv, decode, tableText } from "@/lib/csv";
import type { MenuItem } from "./desk";
import { PictureTools } from "./picture";
import { SignaturePad } from "./signature";
import { shrink } from "./look";

type Size = { width: number; height: number };

export const NAMES: Record<Kind, string> = {
  title: tr("หัวข้อ", "Headline"),
  rect: tr("สี่เหลี่ยม", "Rectangle"),
  round: tr("สี่เหลี่ยมมน", "Rounded"),
  ellipse: tr("วงกลม", "Circle"),
  triangle: tr("สามเหลี่ยม", "Triangle"),
  diamond: tr("ข้าวหลามตัด", "Diamond"),
  pentagon: tr("ห้าเหลี่ยม", "Pentagon"),
  hexagon: tr("หกเหลี่ยม", "Hexagon"),
  star: tr("ดาว", "Star"),
  heart: tr("หัวใจ", "Heart"),
  bubble: tr("กล่องคำพูด", "Speech bubble"),
  line: tr("เส้นตรง", "Line"),
  arrow: tr("ลูกศร", "Arrow"),
  elbow: tr("เส้นหักศอก", "Elbow line"),
  curve: tr("เส้นโค้ง", "Curved line"),
  note: tr("กระดาษโน้ต", "Sticky note"),
  image: tr("รูปภาพ", "Picture"),
  table: tr("ตาราง", "Table"),
  chart: tr("กราฟ", "Chart"),
  calendar: tr("ปฏิทิน", "Calendar"),
  qr: tr("คิวอาร์โค้ด", "QR code"),
};
const EFFECT_NAMES: Record<(typeof EFFECTS)[number], string> = {
  plain: tr("ธรรมดา", "Plain"),
  shadow: tr("มีเงา", "Shadow"),
  outline: tr("ตัวโปร่ง", "Outline"),
  neon: tr("นีออน", "Neon"),
  gradient: tr("ไล่สี", "Gradient"),
  arch: tr("โค้งขึ้น", "Arch"),
  dip: tr("โค้งลง", "Dip"),
  circle: tr("วงกลม", "Circle"),
};
const FONT_NAMES: Record<(typeof FONTS)[number], string> = {
  sans: tr("ทันสมัย", "Sans"),
  serif: tr("มีเชิง", "Serif"),
  mono: tr("พิมพ์ดีด", "Mono"),
  cursive: tr("ตัวเขียน", "Script"),
  poster: tr("โปสเตอร์", "Poster"),
};
const CHART_NAMES: Record<(typeof CHARTS)[number], string> = {
  column: tr("แท่งตั้ง", "Column"),
  bar: tr("แท่งนอน", "Bar"),
  line: tr("เส้น", "Line"),
  area: tr("พื้นที่", "Area"),
  pie: tr("วงกลม", "Pie"),
  donut: tr("โดนัท", "Donut"),
  ring: tr("วงแหวน %", "Progress ring"),
};
const FILTER_NAMES: Record<(typeof FILTERS)[number], string> = {
  mono: tr("ขาวดำ", "Mono"),
  sepia: tr("ซีเปีย", "Sepia"),
  bright: tr("สว่าง", "Bright"),
  soft: tr("นุ่ม", "Soft"),
  contrast: tr("คมเข้ม", "Contrast"),
  vivid: tr("สีสด", "Vivid"),
};
const FRAME_NAMES: Record<(typeof FRAMES)[number], string> = {
  rect: tr("ตัดให้เต็มกรอบ", "Fill the box"),
  round: tr("มุมมน", "Rounded"),
  ellipse: tr("วงกลม", "Circle"),
  diamond: tr("ข้าวหลามตัด", "Diamond"),
  hexagon: tr("หกเหลี่ยม", "Hexagon"),
  star: tr("ดาว", "Star"),
  heart: tr("หัวใจ", "Heart"),
  polaroid: tr("โพลารอยด์", "Polaroid"),
};
const HINTS: Partial<Record<Kind, string>> = {
  title: tr("ข้อความหัวข้อ", "Headline words"),
  table: tr("ตาราง: หนึ่งบรรทัดต่อแถว คั่นช่องด้วย |", "One row per line, cells split by |"),
  chart: tr("ข้อมูล: บรรทัดละ ชื่อ,ตัวเลข", "One per line: name,number"),
  qr: tr("ลิงก์หรือข้อความในคิวอาร์", "Link or words in the code"),
};
const ALIGNS: [Align, string][] = [
  ["left", tr("ชิดซ้าย", "Left")],
  ["centre", tr("กลางแนวนอน", "Centre")],
  ["right", tr("ชิดขวา", "Right")],
  ["top", tr("ชิดบน", "Top")],
  ["middle", tr("กลางแนวตั้ง", "Middle")],
  ["bottom", tr("ชิดล่าง", "Bottom")],
];

const asDataUrl = (file: File) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => {
      done(reader.result as string);
    };
    reader.onerror = fail;
    reader.readAsDataURL(file);
  });

/** What was last copied. Kept outside React so that it travels between documents. */
let copied: Item | null = null;
let styled: Item | null = null;

/** `hot` is the key that goes with Ctrl (or Cmd) on a focused item. */
type ItemAction = MenuItem & { hot?: string };

/** What a right click on an item offers, as in a design canvas. */
export function itemMenu(
  item: Item,
  items: Item[],
  size: Size,
  onItems: (items: Item[], undoText?: string) => void,
): ItemAction[] {
  const change = (next: Item[]) => {
    if (next !== items) onItems(next);
  };
  return [
    {
      label: tr("คัดลอก · Ctrl+C", "Copy · Ctrl+C"),
      hot: "c",
      run: () => {
        copied = item;
      },
    },
    {
      label: tr("คัดลอกสไตล์ · Ctrl+Alt+C", "Copy style · Ctrl+Alt+C"),
      hot: "alt+c",
      run: () => {
        styled = item;
      },
    },
    {
      label: tr("วาง · Ctrl+V", "Paste · Ctrl+V"),
      hot: "v",
      disabled: !copied,
      run: () => {
        if (copied) change(paste(items, copied, item.page));
      },
    },
    {
      label: tr("วางสไตล์ · Ctrl+Alt+V", "Paste style · Ctrl+Alt+V"),
      hot: "alt+v",
      disabled: !styled || item.locked,
      run: () => {
        if (styled) change(restyle(items, item.id, styled));
      },
    },
    {
      label: tr("ทำสำเนา · Ctrl+D", "Duplicate · Ctrl+D"),
      hot: "d",
      run: () => {
        change(paste(items, item, item.page));
      },
    },
    {
      label: tr("ลบ · Delete", "Delete · Delete"),
      disabled: item.locked,
      run: () => {
        onItems(
          items.filter((i) => i !== item),
          tr("ลบแล้ว", "Deleted"),
        );
      },
    },
    { label: tr("ขึ้นหน้า", "Forward"), run: () => change(reorder(items, item.id, 1)) },
    { label: tr("ลงหลัง", "Back"), run: () => change(reorder(items, item.id, -1)) },
    { label: tr("หน้าสุด", "To front"), run: () => change(reorder(items, item.id, 1, true)) },
    { label: tr("หลังสุด", "To back"), run: () => change(reorder(items, item.id, -1, true)) },
    ...ALIGNS.map(([to, label]) => ({
      label: tr(`จัด${label}`, `Align: ${label.toLowerCase()}`),
      disabled: item.locked,
      run: () => change(place(items, align(item, to, size))),
    })),
    {
      label: item.locked ? tr("ปลดล็อก", "Unlock") : tr("ล็อก", "Lock"),
      run: () => change(place(items, { ...item, locked: !item.locked })),
    },
  ];
}

/** "Paste here" for a right click on the paper itself. */
export function pasteMenu(
  items: Item[],
  page: number,
  spot: { x: number; y: number } | undefined,
  onItems: (items: Item[]) => void,
): MenuItem {
  return {
    label: tr("วางตรงนี้", "Paste here"),
    disabled: !copied || !spot,
    run: () => {
      if (copied && spot) onItems(paste(items, copied, page, spot.x, spot.y));
    },
  };
}

/** The things that can be added. New ones go on `page`. */
export function AddItems({
  page,
  size,
  items,
  onAdd,
  onFail,
}: {
  page: number;
  size: Size;
  items: Item[];
  onAdd: (item: Item) => void;
  onFail: (text: string) => void;
}) {
  const full = items.length >= MAX_ITEMS;
  /** each new thing lands a little further on, so that none hides another */
  const put = (item: Item) => {
    const step = (items.filter((i) => i.page === page).length % 8) * 24;
    onAdd({ ...item, x: item.x + step, y: item.y + step });
  };
  async function picture(file: File) {
    try {
      // a GIF is kept as it is, or it would stop moving
      const src =
        file.type === "image/gif" ? await asDataUrl(file) : await shrink(file, 900, "image/webp");
      const used = items.reduce((sum, item) => sum + item.src.length, 0);
      if (used + src.length > MAX_PICTURES) {
        onFail(tr("รูปในเอกสารนี้เต็มแล้ว", "This document has no room for more pictures"));
        return;
      }
      const image = new Image();
      image.src = src;
      await image.decode();
      const scale = Math.min(1, 360 / Math.max(image.width, image.height));
      put(
        newItem("image", page, size, {
          src,
          w: Math.round(image.width * scale),
          h: Math.round(image.height * scale),
        }),
      );
    } catch {
      onFail(
        tr("เปิดไฟล์นี้ไม่ได้ ลองเป็น JPG หรือ PNG", "Can't open this file. Try a JPG or PNG"),
      );
    }
  }
  return (
    <div className="gn-add" role="group" aria-label={tr("ของที่เพิ่มได้", "Things to add")}>
      {SHAPES.map((kind) => (
        <button
          key={kind}
          type="button"
          title={NAMES[kind]}
          aria-label={tr(`เพิ่ม${NAMES[kind]}`, `Add ${NAMES[kind]}`)}
          disabled={full}
          onClick={() => {
            put(newItem(kind, page, size));
          }}
        >
          <svg viewBox="-3 -3 38 30" aria-hidden>
            <path d={outline(kind, 32, 24)} />
          </svg>
        </button>
      ))}
      {(["note", ...DATA] as const).map((kind) => (
        <Button
          key={kind}
          size="sm"
          variant="outline"
          disabled={full}
          onClick={() => {
            put(newItem(kind, page, size));
          }}
        >
          {NAMES[kind]}
        </Button>
      ))}
      {!full && (
        <FileButton accept="image/*" onFile={(file) => void picture(file)}>
          {NAMES.image}
        </FileButton>
      )}
      {!full && (
        <SignaturePad
          onUse={({ src, w, h }) => {
            const used = items.reduce((sum, item) => sum + item.src.length, 0);
            if (used + src.length > MAX_PICTURES) {
              onFail(tr("รูปในเอกสารนี้เต็มแล้ว", "This document has no room for more pictures"));
              return;
            }
            const scale = Math.min(1, 240 / w);
            put(
              newItem("image", page, size, {
                src,
                w: Math.round(w * scale),
                h: Math.round(h * scale),
              }),
            );
          }}
        />
      )}
    </div>
  );
}

/** Handles over the items of one page: drag to move, the corner to resize, arrow keys too. */
export function ItemHandles({
  items,
  size,
  picked,
  onPick,
  onItem,
  onRemove,
  actions,
  onMenu,
  grid,
}: {
  items: Item[];
  size: Size;
  picked: string;
  onPick: (id: string) => void;
  onItem: (item: Item) => void;
  onRemove: (item: Item) => void;
  actions: (item: Item) => ItemAction[];
  onMenu: (item: Item, x: number, y: number) => void;
  grid: boolean;
}) {
  const drag = (e: PointerEvent<HTMLElement>, item: Item, corner: boolean) => {
    e.stopPropagation();
    onPick(item.id);
    if (item.locked) return;
    const handle = e.currentTarget;
    const frame = handle.closest(".gn-paper")?.getBoundingClientRect();
    const scale = size.width / (frame?.width || size.width);
    const box = (corner ? handle.parentElement : handle) as HTMLElement;
    const [fromX, fromY] = [e.clientX, e.clientY];
    const moved = (at: globalThis.PointerEvent): Item => {
      const [dx, dy] = [(at.clientX - fromX) * scale, (at.clientY - fromY) * scale];
      if (!corner) {
        const next = { ...item, x: item.x + dx, y: item.y + dy };
        if (!grid) return snap(next, size);
        return { ...next, x: Math.round(next.x / 24) * 24, y: Math.round(next.y / 24) * 24 };
      }
      // the corner is pulled along the item's own axes, however it is turned
      const a = (item.turn * Math.PI) / 180;
      const w = item.w + dx * Math.cos(a) + dy * Math.sin(a);
      const h = item.h + dy * Math.cos(a) - dx * Math.sin(a);
      // a picture keeps its shape
      return resize(item, w, item.kind === "image" ? (w * item.h) / item.w : h);
    };
    const show = (next: Item) => {
      box.style.left = `${(next.x / size.width) * 100}%`;
      box.style.top = `${(next.y / size.height) * 100}%`;
      box.style.width = `${(next.w / size.width) * 100}%`;
      box.style.height = `${(next.h / size.height) * 100}%`;
    };
    handle.setPointerCapture(e.pointerId);
    handle.onpointermove = (at) => {
      show(moved(at));
    };
    handle.onpointerup = handle.onpointercancel = (at) => {
      handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
      const next = at.type === "pointerup" ? moved(at) : item;
      show(next);
      if (Math.abs(at.clientX - fromX) + Math.abs(at.clientY - fromY) > 3) onItem(next);
    };
  };

  return items.map((item, i) => (
    <div
      key={item.id}
      role="button"
      tabIndex={0}
      className="gn-item"
      aria-label={tr(
        `${NAMES[item.kind]} ชิ้นที่ ${i + 1} ลากหรือกดลูกศรเพื่อย้าย กด Delete เพื่อลบ`,
        `${NAMES[item.kind]} ${i + 1}. Drag or use arrow keys to move, Delete to remove`,
      )}
      aria-pressed={item.id === picked}
      style={{
        left: `${(item.x / size.width) * 100}%`,
        top: `${(item.y / size.height) * 100}%`,
        width: `${(item.w / size.width) * 100}%`,
        height: `${(item.h / size.height) * 100}%`,
        rotate: `${item.turn}deg`,
      }}
      onPointerDown={(e) => {
        if (e.button === 0) drag(e, item, false);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onPick(item.id);
        onMenu(item, e.clientX, e.clientY);
      }}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey) {
          // by place on the keyboard, so that a Thai layout works too
          const hot = `${e.altKey ? "alt+" : ""}${e.code.replace("Key", "").toLowerCase()}`;
          const action = actions(item).find((a) => a.hot === hot);
          if (!action) return;
          e.preventDefault();
          if (!action.disabled) action.run();
          return;
        }
        const step = e.shiftKey ? 1 : 8;
        const move = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        }[e.key];
        if (e.key === "Enter" || e.key === " ") onPick(item.id);
        else if (e.key === "Delete" && !item.locked) onRemove(item);
        else if (move && !item.locked) {
          onItem({ ...item, x: item.x + (move[0] ?? 0), y: item.y + (move[1] ?? 0) });
        } else return;
        e.preventDefault();
      }}
    >
      {item.id === picked && !item.locked && (
        <span
          aria-hidden
          className="gn-corner"
          onPointerDown={(e) => {
            drag(e, item, true);
          }}
        />
      )}
    </div>
  ));
}

/** Everything that can be changed on the chosen item. */
export function ItemBar({
  item,
  items,
  size,
  onItems,
  onClose,
}: {
  item: Item;
  items: Item[];
  size: Size;
  onItems: (items: Item[], undoText?: string) => void;
  onClose: () => void;
}) {
  const [brand, setBrand] = useState(loadBrand);
  const set = (parts: Partial<Item>) => {
    onItems(place(items, { ...item, ...parts }));
  };
  const act = (label: string, run: () => void, off = false) => (
    <Button size="sm" variant="outline" disabled={off} onClick={run}>
      {label}
    </Button>
  );
  const slide = (label: string, key: "turn" | "solid" | "weight", min: number, max: number) => (
    <label className="gn-slide">
      {label}
      <input
        type="range"
        min={min}
        max={max}
        value={item[key]}
        disabled={item.locked}
        onChange={(e) => {
          set({ [key]: Number(e.target.value) });
        }}
      />
    </label>
  );
  const colour = (label: string, key: "fill" | "line") => (
    <span className="gn-colour">
      <label>
        {label}
        <input
          type="color"
          value={item[key] || "#ffffff"}
          disabled={item.locked}
          onChange={(e) => {
            set({ [key]: e.target.value });
          }}
        />
      </label>
      {act(tr(`ไม่มี${label}`, `No ${label.toLowerCase()}`), () => set({ [key]: "" }), !item[key])}
      {brand.map((c) => (
        <button
          key={c}
          type="button"
          className="gn-swatch-pick"
          style={{ background: c }}
          aria-label={tr(`ใช้${label} ${c}`, `${label}: ${c}`)}
          disabled={item.locked}
          onClick={() => {
            set({ [key]: c });
          }}
        />
      ))}
      {act(
        tr("จำสีนี้", "Keep colour"),
        () => {
          setBrand(saveBrand([...brand, item[key]]));
        },
        !item[key] || brand.includes(item[key]),
      )}
    </span>
  );
  const pick = (
    label: string,
    key: "style" | "frame",
    names: Record<string, string>,
    none?: string,
  ) => (
    <label className="gn-slide">
      {label}
      <select
        value={item[key]}
        disabled={item.locked}
        onChange={(e) => {
          const value = e.target.value;
          // words round a circle need a square box
          set({ [key]: value, ...(value === "circle" && { h: item.w }) });
        }}
      >
        {none && <option value="">{none}</option>}
        {Object.entries(names).map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="gn-box-edit gn-item-bar" role="group" aria-label={NAMES[item.kind]}>
      {item.kind === "note" && (
        <label>
          {tr("ข้อความบนโน้ต", "Words on the note")}
          <textarea
            key={item.id}
            value={item.text}
            maxLength={MAX_NOTE}
            spellCheck={false}
            readOnly={item.locked}
            onChange={(e) => {
              set({ text: e.target.value });
            }}
          />
        </label>
      )}
      {HINTS[item.kind] && (
        <label>
          {HINTS[item.kind]}
          <textarea
            key={item.id}
            value={item.text}
            maxLength={MAX_DATA}
            spellCheck={false}
            readOnly={item.locked}
            onChange={(e) => {
              set({ text: e.target.value });
            }}
          />
        </label>
      )}
      {(item.kind === "table" || item.kind === "chart") && !item.locked && (
        <FileButton
          accept=".csv,.tsv,.txt,text/csv"
          onFile={(file) => {
            const to = item.kind === "table" ? tableText : chartText;
            void file.arrayBuffer().then((bytes) => {
              const text = to(csv(decode(bytes))).slice(0, MAX_DATA);
              // nothing usable in the file: keep what is typed
              if (text) set({ text });
            });
          }}
        >
          {tr("นำเข้า CSV (12 แถวแรก)", "Import CSV (first 12 rows)")}
        </FileButton>
      )}
      {item.kind === "calendar" && (
        <label className="gn-slide">
          {tr("เดือน", "Month")}
          <input
            type="month"
            value={item.text}
            disabled={item.locked}
            onChange={(e) => {
              set({ text: e.target.value });
            }}
          />
        </label>
      )}
      {item.kind === "title" && (
        <>
          {pick(tr("ลูกเล่นตัวอักษร", "Word effect"), "style", EFFECT_NAMES)}
          {pick(tr("ฟอนต์", "Font"), "frame", FONT_NAMES)}
        </>
      )}
      {item.kind === "chart" && pick(tr("แบบกราฟ", "Chart type"), "style", CHART_NAMES)}
      {item.kind === "image" && (
        <>
          {pick(tr("ฟิลเตอร์", "Filter"), "style", FILTER_NAMES, tr("ไม่มี", "None"))}
          {pick(tr("กรอบ", "Frame"), "frame", FRAME_NAMES, tr("ไม่มี", "None"))}
          <PictureTools key={item.id} item={item} items={items} onItems={onItems} />
        </>
      )}
      {item.kind === "image" && (
        <>
          {colour(tr("สีขอบรูป", "Picture border"), "line")}
          {slide(tr("ความหนาขอบ", "Border width"), "weight", 0, 40)}
        </>
      )}
      {item.kind !== "image" && (
        <>
          {!isOpen(item.kind) && colour(tr("สีพื้น", "Fill"), "fill")}
          {colour(tr("สีเส้น", "Line"), "line")}
          {slide(tr("ความหนาเส้น", "Line width"), "weight", 0, 40)}
          {brand.length > 0 && (
            <>
              {act(tr("ใช้สีของฉันทั้งหน้า", "My colours on this page"), () =>
                onItems(
                  recolour(items, item.page, brand, "#1f2933"),
                  tr("เปลี่ยนสีแล้ว", "Recoloured"),
                ),
              )}
              {act(tr("ลืมสีที่จำไว้", "Forget my colours"), () => {
                setBrand(saveBrand([]));
              })}
            </>
          )}
        </>
      )}
      {act(
        item.shadow ? tr("เอาเงาออก", "Remove shadow") : tr("ใส่เงา", "Add shadow"),
        () => set({ shadow: !item.shadow }),
        item.locked,
      )}
      {slide(tr("หมุน", "Turn"), "turn", 0, 359)}
      {slide(tr("ความทึบ", "Opacity"), "solid", 10, 100)}
      {act(tr("ขึ้นหน้า", "Forward"), () => onItems(reorder(items, item.id, 1)))}
      {act(tr("ลงหลัง", "Back"), () => onItems(reorder(items, item.id, -1)))}
      {act(tr("หน้าสุด", "To front"), () => onItems(reorder(items, item.id, 1, true)))}
      {act(tr("หลังสุด", "To back"), () => onItems(reorder(items, item.id, -1, true)))}
      {ALIGNS.map(([to, label]) => (
        <Button
          key={to}
          size="sm"
          variant="ghost"
          disabled={item.locked}
          onClick={() => {
            set(align(item, to, size));
          }}
        >
          {label}
        </Button>
      ))}
      {act(
        tr("ทำสำเนา", "Duplicate"),
        () => {
          onItems(paste(items, item, item.page));
        },
        items.length >= MAX_ITEMS ||
          items.reduce((sum, i) => sum + i.src.length, item.src.length) > MAX_PICTURES,
      )}
      {item.kind !== "note" &&
        act(tr("กลับด้าน", "Flip"), () => set({ flip: !item.flip }), item.locked)}
      {item.group
        ? act(tr("แยกกลุ่ม", "Ungroup"), () => {
            onItems(items.map((i) => (i.group === item.group ? { ...i, group: "" } : i)));
          })
        : act(tr("จัดกลุ่มกับชิ้นที่ทับกัน", "Group with what it touches"), () => {
            onItems(group(items, item.id));
          })}
      {act(item.locked ? tr("ปลดล็อก", "Unlock") : tr("ล็อก", "Lock"), () => {
        set({ locked: !item.locked });
      })}
      {act(
        tr("ลบ", "Delete"),
        () => {
          onClose();
          onItems(
            items.filter((i) => i !== item),
            tr("ลบแล้ว", "Deleted"),
          );
        },
        item.locked,
      )}
      <Button size="sm" variant="ghost" onClick={onClose}>
        {tr("เสร็จแล้ว", "Done")}
      </Button>
    </div>
  );
}

/** Ready-made workshop pages, and one press to recolour what is on a page. */
export function Layouts({
  page,
  size,
  items,
  onItems,
}: {
  page: number;
  size: Size;
  items: Item[];
  onItems: (items: Item[], undoText?: string) => void;
}) {
  return (
    <>
      <div className="gn-add" role="group" aria-label={tr("เทมเพลตเวิร์กช็อป", "Workshop layouts")}>
        <span>{tr("เทมเพลต", "Layouts")}</span>
        {layoutNames.map(([key, name]) => (
          <Button
            key={key}
            size="sm"
            variant="outline"
            onClick={() => {
              const made = layout(key, page, size);
              if (items.length + made.length > MAX_ITEMS) return;
              onItems([...items, ...made], tr(`วาง${name}แล้ว`, `Added ${name}`));
            }}
            disabled={items.length + layout(key, page, size).length > MAX_ITEMS}
          >
            {name}
          </Button>
        ))}
        <Button
          size="sm"
          variant="outline"
          disabled={collage(items, page, size) === items}
          onClick={() => {
            onItems(collage(items, page, size), tr("จัดรูปแล้ว", "Pictures arranged"));
          }}
        >
          {tr("จัดรูปเป็นกริด", "Photo grid")}
        </Button>
      </div>
      <div className="gn-add" role="group" aria-label={tr("ชุดสีของหน้า", "Page colours")}>
        <span>{tr("ชุดสี", "Colours")}</span>
        {THEMES.map((set, i) => (
          <Button
            key={set.name}
            size="sm"
            variant="outline"
            disabled={!items.some((item) => item.page === page)}
            onClick={() => {
              onItems(theme(items, page, i), tr("เปลี่ยนสีแล้ว", "Recoloured"));
            }}
          >
            <span aria-hidden className="gn-swatch" style={{ background: set.fills[0] }} />
            <span aria-hidden className="gn-swatch" style={{ background: set.fills[1] }} />
            {set.name}
          </Button>
        ))}
      </div>
    </>
  );
}
