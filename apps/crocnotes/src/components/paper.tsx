import { MAX_PAGE_NOTE, type PageNote } from "@/lib/doc";
import type { Cursor, Peer } from "@/lib/room";
import { tr } from "../lib/lang";
import { Button } from "@empire/ui";
import {
  Download,
  Eraser,
  FilePlus,
  Highlighter,
  Lasso,
  PenLine,
  Printer,
  Shapes,
  Trash2,
  Type,
} from "lucide-react";
import { caught, dragged, frame, shift, tidy } from "@/lib/shape";
import { clampZoom, ContextMenu, useFreeView, ZOOM, type MenuItem } from "./desk";
import {
  memo,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useRef,
} from "react";
import { boxSheets, liftLine, withBoxes } from "@/lib/compose";
import {
  BOX_WIDTH,
  MAX_BOX_TEXT,
  MAX_BOXES,
  MAX_PAGES,
  type Box,
  type Doc,
  MAX_COMMENT,
  MAX_COMMENTS,
  type Comment,
} from "@/lib/doc";
import { place, withItems, type Item } from "@/lib/items";
import { INKS, MARKERS, millimetres, pageOf, a4, write, type Spot, type Hand } from "@/lib/ink";
import { fileName } from "@/lib/name";
import {
  download,
  erase,
  FELT,
  PEN_SIZES,
  strokeSvg,
  toPng,
  withStrokes,
  type Stroke,
} from "@/lib/pen";
import { exportSvg, FORMATS, type Format } from "@/lib/export";
import { Formats } from "./formats";
import { INK_NAMES, MARKER_NAMES, NIB_NAMES } from "@/lib/words";
import { Choice, Dialog, type Message } from "./controls";
import { Ink } from "./ink";
import { Present } from "./present";
import { AddItems, ItemBar, ItemHandles, Layouts, itemMenu, pasteMenu } from "./items";
import { PageManager } from "./page-manager";
import { LayerList } from "./layers";
import type { Layers } from "@/lib/arrange";

const MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-8, 0],
  ArrowRight: [8, 0],
  ArrowUp: [0, -8],
  ArrowDown: [0, 8],
};

/** The markup comes from write(): letters are paths from a fixed list, never the text itself. */
const ready = (field: HTMLTextAreaElement | null) => {
  field?.focus({ preventScroll: true });
};
const boxed = ([x, y, width, height]: number[]) => ({ x, y, width, height });

const Page = memo(function Page({ svg }: { svg: string }) {
  return <div aria-hidden className="gn-page" dangerouslySetInnerHTML={{ __html: svg }} />;
});

/** The desk: the pages, the pen on top of them, and ways to take them out. */
export function Paper({
  doc,
  hand,
  under,
  onStrokes,
  onBoxes,
  onLift,
  onItems,
  onPages,
  onArrange,
  onComments,
  onNotes,
  onMessage,
  tools,
  view,
  file,
  history,
  peers,
  onPoint,
}: {
  peers?: Peer[] | undefined;
  onPoint?: ((cursor: Cursor | null) => void) | undefined;
  doc: Doc;
  tools?: ReactNode;
  view?: ReactNode;
  file?: ReactNode;
  hand: Hand | undefined;
  /** puts the person's own paper picture under a finished page */
  under: (svg: string) => string;
  onStrokes: (strokes: Stroke[], undoText?: string) => void;
  onBoxes: (boxes: Box[], undoText?: string) => void;
  onItems: (items: Item[], undoText?: string) => void;
  /** a typed line became a box: both change at once */
  onLift: (text: string, boxes: Box[]) => void;
  onPages: (pages: number) => void;
  onArrange: (next: Layers & { pages: number }, undoText: string) => void;
  onComments: (comments: Comment[], undoText?: string) => void;
  onNotes: (notes: PageNote[]) => void;
  history: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean };
  onMessage: (message: Message) => void;
}) {
  const [ribbon, setRibbon] = useState<"home" | "insert" | "view" | "file">("home");
  const [pen, setPen] = useState(false);
  const [color, setColor] = useState<keyof typeof INKS>("red");
  const [felt, setFelt] = useState<keyof typeof MARKERS>("yellow");
  const [tool, setTool] = useState<"pen" | "felt" | "rubber" | "shape" | "lasso">("pen");
  // the lines themselves: after an undo they are gone and so is the selection
  const [lassoed, setLassoed] = useState<Stroke[]>([]);
  const selected = lassoed.filter((stroke) => doc.strokes.includes(stroke));
  /** one stroke of the pen, whatever tool is in the hand */
  const draw = (page: number, d: string, press: number[]) => {
    if (tool === "rubber") {
      const left = erase(doc.strokes, page, d);
      if (left.length < doc.strokes.length) onStrokes(left);
      return;
    }
    if (tool === "lasso") {
      const by = selected[0]?.page === page ? dragged(selected, d) : null;
      if (!by) {
        setLassoed(caught(doc.strokes, page, d));
        return;
      }
      const moved = new Map(selected.map((s) => [s, { ...s, d: shift(s.d, ...by) }]));
      setLassoed([...moved.values()]);
      onStrokes(doc.strokes.map((s) => moved.get(s) ?? s));
      return;
    }
    const ink = tool === "felt" ? felt : color;
    // a highlighter is flat and a tidied shape is even: pen force does not change them
    const real = tool === "pen" && press.length ? { press } : {};
    const w = PEN_SIZES[nibSize];
    onStrokes([...doc.strokes, { page, ink, d: tool === "shape" ? tidy(d) : d, w, ...real }]);
  };
  const [nibSize, setNibSize] = useState<keyof typeof PEN_SIZES>("medium");
  const text = useDeferredValue(doc.text);
  const look = useDeferredValue(doc.look);
  const { pages, missing, spots } = useMemo(() => write(text, look, hand), [text, look, hand]);
  const sheets = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const field = document.activeElement;
    // side by side only: on a phone, scrolling would take the typing field off the screen
    if (!(field instanceof HTMLTextAreaElement) || field.id !== "gn-text") return;
    if (window.innerWidth < 960) return;
    const source = field.value.slice(0, field.selectionStart).split("\n").length - 1;
    const spot = spots.filter((s) => s.source <= source).at(-1);
    const paper = spot && sheets.current?.children[spot.page]?.querySelector(".gn-paper");
    if (!spot || !paper) return;
    const area = paper.getBoundingClientRect();
    const rows = spot.row + spot.rows + 1.2;
    const at =
      area.top + ((rows * look.size * look.leading) / 100) * (area.width / pageOf(look).width);
    if (at < window.innerHeight * 0.3 || at > window.innerHeight - 24)
      window.scrollBy(0, at - window.innerHeight * 0.6);
  }, [spots, look]);
  // a page with pen lines or boxes stays when the text gets shorter
  const count = Math.max(
    pages.length,
    doc.pages,
    ...doc.strokes.map((stroke) => stroke.page + 1),
    ...doc.boxes.map((box) => Math.min(MAX_PAGES, box.page + boxSheets(box, look, hand).length)),
    ...doc.items.map((item) => item.page + 1),
  );
  const empty = useMemo(() => write("", look).pages[0] ?? "", [look]);
  const size = pageOf(look);
  const [zoom, setZoom] = useState(100);
  const desk = useRef<HTMLElement>(null);
  const zoomBy = useCallback((factor: number) => {
    setZoom((now) => clampZoom(now * factor));
  }, []);
  useFreeView(desk, zoomBy);
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null);
  const closeMenu = useCallback(() => {
    setMenu(null);
  }, []);
  // thumbnails are only worth drawing while the export box is open
  const [previewing, setPreviewing] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [picked, setPicked] = useState("");
  const box = doc.boxes.find((b) => b.id === picked);
  const comment = doc.comments.find((c) => c.id === picked);
  const item = doc.items.find((i) => i.id === picked);
  const [adding, setAdding] = useState(false);
  const [target, setTarget] = useState(0);
  const [grid, setGrid] = useState(false);
  const targetPage = Math.min(target, count - 1);
  /** the page as it is taken out: text, boxes and pen lines */
  const composed = (page: number) =>
    under(
      withStrokes(
        withBoxes(
          withItems(
            pages[page] ?? empty,
            doc.items.filter((i) => i.page === page),
            look,
            hand,
          ),
          doc.boxes,
          look,
          hand,
          page,
        ),
        doc.strokes.filter((stroke) => stroke.page === page),
      ),
    );
  const move = (id: string, x: number, y: number) => {
    const inside = (n: number, max: number) => Math.round(Math.min(max - 24, Math.max(0, n)));
    onBoxes(
      doc.boxes.map((b) =>
        b.id === id ? { ...b, x: inside(x, size.width), y: inside(y, size.height) } : b,
      ),
    );
  };
  const pitch = Math.round((look.size * look.leading) / 100);
  const { left, right } = a4(look);
  const lift = (spot: Spot, dx: number, dy: number) => {
    // the drawing lags the typing: never cut a line the person has since changed
    if (text !== doc.text || doc.boxes.length >= MAX_BOXES) return;
    const made = liftLine(doc.text, spot, look, crypto.randomUUID());
    if (!made) return;
    const inside = (n: number, max: number) => Math.round(Math.min(max - 24, Math.max(0, n)));
    const { box: b } = made;
    setPicked(b.id);
    onLift(made.text, [
      ...doc.boxes,
      { ...b, x: inside(b.x + dx, size.width), y: inside(b.y + dy, size.height) },
    ]);
  };
  const drag = (e: PointerEvent<HTMLButtonElement>, done: (dx: number, dy: number) => void) => {
    if (e.button !== 0) return;
    const handle = e.currentTarget;
    const scale = size.width / (handle.parentElement?.getBoundingClientRect().width || size.width);
    const [fromX, fromY] = [e.clientX, e.clientY];
    handle.setPointerCapture(e.pointerId);
    // the handle follows the finger; the writing is moved once, on letting go
    handle.onpointermove = (at) => {
      handle.style.translate = `${at.clientX - fromX}px ${at.clientY - fromY}px`;
    };
    handle.onpointerup = handle.onpointercancel = (at) => {
      handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
      handle.style.translate = "";
      const [dx, dy] = [(at.clientX - fromX) * scale, (at.clientY - fromY) * scale];
      if (Math.abs(dx) + Math.abs(dy) > 3) done(dx, dy);
    };
  };

  return (
    <section ref={desk} className="gn-desk" aria-label={tr("กระดาษ", "Paper")}>
      <div className="gn-tools">
        <div className="gn-ribbon-top">
          <Choice
            legend={tr("เมนู", "Menu")}
            value={ribbon}
            options={[
              { value: "home", label: tr("หน้าแรก", "Home") },
              { value: "insert", label: tr("แทรก", "Insert") },
              { value: "view", label: tr("มุมมอง", "View") },
              { value: "file", label: tr("ไฟล์", "File") },
            ]}
            onChange={setRibbon}
          />
          {tools}
        </div>
        {ribbon === "home" && (
          <>
            <Button
              size="sm"
              variant={pen ? "default" : "outline"}
              aria-pressed={pen}
              onClick={() => {
                setPen(!pen);
                setPlacing(false);
              }}
            >
              <PenLine size={16} aria-hidden />
              {pen ? tr("ปิดปากกา", "Put pen away") : tr("เปิดปากกา", "Use pen")}
            </Button>
            {pen && (
              <>
                <Choice
                  legend={tr("เครื่องมือเขียน", "Writing tool")}
                  value={tool}
                  options={[
                    {
                      value: "pen",
                      label: (
                        <>
                          <PenLine size={16} aria-hidden /> {tr("ปากกา", "Pen")}
                        </>
                      ),
                    },
                    {
                      value: "felt",
                      label: (
                        <>
                          <Highlighter size={16} aria-hidden /> {tr("ไฮไลต์", "Highlighter")}
                        </>
                      ),
                    },
                    {
                      value: "rubber",
                      label: (
                        <>
                          <Eraser size={16} aria-hidden /> {tr("ยางลบ", "Eraser")}
                        </>
                      ),
                    },
                    {
                      value: "shape",
                      label: (
                        <>
                          <Shapes size={16} aria-hidden /> {tr("วาดเป็นรูปทรง", "Shape pen")}
                        </>
                      ),
                    },
                    {
                      value: "lasso",
                      label: (
                        <>
                          <Lasso size={16} aria-hidden /> {tr("เลือกเส้น", "Lasso")}
                        </>
                      ),
                    },
                  ]}
                  onChange={setTool}
                />
                {(tool === "pen" || tool === "shape") && (
                  <Choice
                    legend={tr("สีปากกา", "Pen colour")}
                    value={color}
                    options={INK_NAMES}
                    onChange={setColor}
                  />
                )}
                {tool === "felt" && (
                  <Choice
                    legend={tr("สีไฮไลต์", "Highlighter colour")}
                    value={felt}
                    options={MARKER_NAMES}
                    onChange={setFelt}
                  />
                )}
                {tool !== "rubber" && tool !== "lasso" && (
                  <Choice
                    legend={tr("ขนาดหัว", "Nib size")}
                    value={nibSize}
                    options={NIB_NAMES}
                    onChange={setNibSize}
                  />
                )}
                {tool === "lasso" && selected.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onStrokes(doc.strokes.filter((s) => !selected.includes(s)));
                    }}
                  >
                    <Trash2 size={16} aria-hidden />
                    {tr("ลบเส้นที่เลือก", "Delete selected")}
                  </Button>
                )}
              </>
            )}
            {doc.strokes.length > 0 && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onStrokes(doc.strokes.slice(0, -1));
                  }}
                >
                  {tr("ลบเส้นล่าสุด", "Remove last stroke")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onStrokes([], tr("ลบเส้นปากกาทั้งหมดแล้ว", "Removed all pen strokes"));
                  }}
                >
                  {tr("ลบเส้นทั้งหมด", "Remove all strokes")}
                </Button>
              </>
            )}
          </>
        )}
        {ribbon === "insert" && (
          <>
            <Button
              size="sm"
              variant={placing ? "default" : "outline"}
              aria-pressed={placing}
              disabled={doc.boxes.length >= MAX_BOXES}
              onClick={() => {
                setPlacing(!placing);
                setPen(false);
              }}
            >
              <Type size={16} aria-hidden />
              {tr("เพิ่มกล่องข้อความ", "Add text box")}
            </Button>
            <Button
              size="sm"
              variant={adding ? "default" : "outline"}
              aria-expanded={adding}
              onClick={() => {
                setAdding(!adding);
                setPen(false);
              }}
            >
              <Shapes size={16} aria-hidden />
              {tr("รูปทรง โน้ต รูปภาพ", "Shapes, notes, pictures")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={count >= MAX_PAGES}
              onClick={() => {
                onPages(count + 1);
              }}
            >
              <FilePlus size={16} aria-hidden />
              {tr("เพิ่มหน้า", "Add page")}
            </Button>
          </>
        )}
        {ribbon === "view" && (
          <>
            {view}
            <span className="gn-zoom">
              {tr("ซูม", "Zoom")}
              <input
                type="range"
                aria-label={tr("ซูม", "Zoom")}
                min={ZOOM.min}
                max={ZOOM.max}
                value={zoom}
                onChange={(e) => {
                  setZoom(Number(e.target.value));
                }}
              />
              <button
                type="button"
                title={tr("กลับเป็น 100%", "Back to 100%")}
                onClick={() => {
                  setZoom(100);
                }}
              >
                {zoom}%
              </button>
            </span>
            <PageManager
              layers={doc}
              count={count}
              composed={composed}
              onArrange={(next, undoText) => {
                setPicked("");
                onArrange(next, undoText);
              }}
            />
            <LayerList items={doc.items} picked={picked} onPick={setPicked} onItems={onItems} />
            <Present
              count={count}
              composed={composed}
              noteOf={(page) => doc.notes.find((n) => n.page === page)?.text ?? ""}
            />
          </>
        )}
        {ribbon === "file" && (
          <>
            {file}
            <Dialog
              label={tr("ส่งออก", "Export")}
              icon={<Download size={16} aria-hidden />}
              onOpen={() => {
                setPreviewing(true);
              }}
              onClose={() => {
                setPreviewing(false);
              }}
            >
              <Export
                previewing={previewing}
                count={count}
                composed={composed}
                text={[doc.text, ...doc.boxes.map((box) => box.text)].join("\n\n").trim()}
                size={size}
                onMessage={onMessage}
              />
            </Dialog>
            <Button
              size="sm"
              variant="outline"
              className="gn-print"
              onClick={() => {
                window.print();
              }}
            >
              <Printer size={16} aria-hidden />

              {tr("พิมพ์หรือเก็บเป็น PDF", "Print or save as PDF")}
            </Button>
          </>
        )}
        {comment && (
          <div className="gn-box-edit">
            <label>
              {tr("คอมเมนต์ (ไม่ติดไปตอนส่งออก)", "Comment (not exported)")}
              <textarea
                ref={ready}
                key={comment.id}
                value={comment.text}
                maxLength={MAX_COMMENT}
                onChange={(e) => {
                  onComments(
                    doc.comments.map((c) => (c === comment ? { ...c, text: e.target.value } : c)),
                  );
                }}
              />
            </label>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPicked("");
                onComments(
                  doc.comments.filter((c) => c !== comment),
                  tr("ลบคอมเมนต์แล้ว", "Deleted the comment"),
                );
              }}
            >
              {tr("ลบคอมเมนต์", "Delete comment")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPicked("");
              }}
            >
              {tr("เสร็จแล้ว", "Done")}
            </Button>
          </div>
        )}
        {box && (
          <div className="gn-box-edit">
            <label>
              {tr("ข้อความในกล่อง", "Text in the box")}
              <textarea
                // a new box is ready to type in, without pulling the view up to page one
                ref={ready}
                key={box.id}
                value={box.text}
                maxLength={MAX_BOX_TEXT}
                spellCheck={false}
                onChange={(e) => {
                  onBoxes(doc.boxes.map((b) => (b === box ? { ...b, text: e.target.value } : b)));
                }}
              />
            </label>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPicked("");
                onBoxes(
                  doc.boxes.filter((b) => b !== box),
                  tr("ลบกล่องข้อความแล้ว", "Deleted the text box"),
                );
              }}
            >
              {tr("ลบกล่อง", "Delete box")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPicked("");
              }}
            >
              {tr("เสร็จแล้ว", "Done")}
            </Button>
          </div>
        )}
      </div>
      {adding && (
        <div className="gn-box-edit">
          {count > 1 && (
            <label className="gn-zoom">
              {tr("ใส่ในหน้า", "Add to page")}
              <select
                value={targetPage}
                onChange={(e) => {
                  setTarget(Number(e.target.value));
                }}
              >
                {Array.from({ length: count }, (_, page) => (
                  <option key={page} value={page}>
                    {page + 1}
                  </option>
                ))}
              </select>
            </label>
          )}
          <AddItems
            page={targetPage}
            size={size}
            items={doc.items}
            onAdd={(next) => {
              setPicked(next.id);
              setPen(false);
              onItems([...doc.items, next]);
            }}
            onFail={(text) => {
              onMessage({ text });
            }}
          />
          <Layouts page={targetPage} size={size} items={doc.items} onItems={onItems} />
          <label className="gn-check">
            <input
              type="checkbox"
              checked={grid}
              onChange={(e) => {
                setGrid(e.target.checked);
              }}
            />
            {tr("เส้นตารางช่วยจัด", "Guide grid")}
          </label>
        </div>
      )}
      <style>{printing(millimetres(look))}</style>
      {missing.length > 0 && (
        <p role="status" className="gn-note">
          {tr(
            "ยังเขียนตัวนี้ไม่ได้ จึงข้ามไป:",
            "These letters can't be written yet, so they were skipped:",
          )}{" "}
          {missing.slice(0, 20).join(" ")}
        </p>
      )}
      <div className="gn-sheets" ref={sheets}>
        {Array.from({ length: count }, (_, page) => {
          const svg = pages[page] ?? empty;
          const strokes = doc.strokes.filter((stroke) => stroke.page === page);
          const boxes = doc.boxes.filter((b) => b.page === page);
          const label = tr(`หน้า ${page + 1}`, `Page ${page + 1}`);
          return (
            <article
              key={page}
              className="gn-sheet"
              aria-label={label}
              onContextMenu={(e) => {
                e.preventDefault();
                const paper = e.currentTarget.querySelector(".gn-paper")?.getBoundingClientRect();
                const spot = paper && {
                  x: Math.round(Math.max(0, (e.clientX - paper.left) * (size.width / paper.width))),
                  y: Math.round(Math.max(0, (e.clientY - paper.top) * (size.width / paper.width))),
                };
                setMenu({
                  x: e.clientX,
                  y: e.clientY,
                  items: [
                    {
                      label: tr("เพิ่มกล่องข้อความตรงนี้", "Add a text box here"),
                      disabled: !spot || doc.boxes.length >= MAX_BOXES,
                      run: () => {
                        if (!spot) return;
                        const id = crypto.randomUUID();
                        onBoxes([...doc.boxes, { id, page, ...spot, text: "" }]);
                        setPicked(id);
                      },
                    },
                    {
                      label: tr("เพิ่มหน้า", "Add page"),
                      disabled: count >= MAX_PAGES,
                      run: () => {
                        onPages(count + 1);
                      },
                    },
                    {
                      label: tr("ใส่คอมเมนต์ตรงนี้", "Comment here"),
                      disabled: !spot || doc.comments.length >= MAX_COMMENTS,
                      run: () => {
                        if (!spot) return;
                        const id = crypto.randomUUID();
                        onComments([...doc.comments, { id, page, ...spot, text: "" }]);
                        setPicked(id);
                      },
                    },
                    pasteMenu(doc.items, page, spot, onItems),
                    { label: tr("เลิกทำ", "Undo"), disabled: !history.canUndo, run: history.undo },
                    { label: tr("ทำซ้ำ", "Redo"), disabled: !history.canRedo, run: history.redo },
                  ],
                });
              }}
              style={{
                width: `${(size.width * zoom) / 100}px`,
                maxWidth: zoom > 100 ? "none" : "100%",
              }}
            >
              <div
                className="gn-paper"
                data-grid={grid || undefined}
                onPointerMove={
                  onPoint &&
                  ((e) => {
                    const area = e.currentTarget.getBoundingClientRect();
                    const scale = size.width / area.width;
                    onPoint({
                      page,
                      x: Math.round((e.clientX - area.left) * scale),
                      y: Math.round((e.clientY - area.top) * scale),
                    });
                  })
                }
                onPointerLeave={
                  onPoint &&
                  (() => {
                    onPoint(null);
                  })
                }
                style={{
                  aspectRatio: `${size.width} / ${size.height}`,
                  backgroundSize: `${2400 / size.width}% ${2400 / size.height}%`,
                }}
              >
                {peers?.map(
                  ({ id, name, cursor }) =>
                    cursor?.page === page && (
                      <span
                        key={id}
                        aria-hidden
                        className="gn-peer"
                        style={{
                          left: `${(cursor.x / size.width) * 100}%`,
                          top: `${(cursor.y / size.height) * 100}%`,
                        }}
                      >
                        <b>{name}</b>
                      </span>
                    ),
                )}
                {doc.comments
                  .filter((c) => c.page === page)
                  .map((c, n) => (
                    <button
                      key={c.id}
                      type="button"
                      className="gn-comment"
                      aria-pressed={c.id === picked}
                      aria-label={`${tr("คอมเมนต์", "Comment")} ${n + 1}: ${c.text}`}
                      title={c.text}
                      style={{
                        left: `${(c.x / size.width) * 100}%`,
                        top: `${(c.y / size.height) * 100}%`,
                      }}
                      onClick={() => {
                        setPicked(c.id);
                      }}
                    >
                      {n + 1}
                    </button>
                  ))}
                <Page
                  svg={under(
                    withBoxes(
                      withItems(
                        svg,
                        doc.items.filter((i) => i.page === page),
                        look,
                        hand,
                      ),
                      doc.boxes,
                      look,
                      hand,
                      page,
                    ),
                  )}
                />
                <Ink
                  box={[0, 0, size.width, size.height]}
                  step={1.5}
                  width={
                    tool === "rubber"
                      ? 18
                      : tool === "lasso"
                        ? 2
                        : PEN_SIZES[nibSize] * (tool === "felt" ? FELT : 1)
                  }
                  color={
                    tool === "rubber"
                      ? "#8886"
                      : tool === "lasso"
                        ? "#2563eb99"
                        : tool === "felt"
                          ? `${MARKERS[felt]}73`
                          : INKS[color]
                  }
                  label={
                    pen
                      ? tr(
                          `${label} เขียนด้วยปากกาได้`,
                          `${label}, you can write on it with the pen`,
                        )
                      : tr(
                          `${label} ลายมือของข้อความที่พิมพ์`,
                          `${label}, handwriting of the typed text`,
                        )
                  }
                  className="gn-pen"
                  onLine={
                    pen
                      ? (d, press) => {
                          draw(page, d, press);
                        }
                      : undefined
                  }
                >
                  {/* strokeSvg builds from checked data only: see toStrokes */}
                  <g dangerouslySetInnerHTML={{ __html: strokes.map(strokeSvg).join("") }} />
                  {pen && tool === "lasso" && selected[0]?.page === page && (
                    <rect
                      {...boxed(frame(selected))}
                      fill="none"
                      stroke="#2563eb"
                      strokeDasharray="6 4"
                    />
                  )}
                </Ink>
                {grid && <Ruler width={size.width} height={size.height} />}
                {placing && (
                  <button
                    type="button"
                    className="gn-place"
                    aria-label={tr(`วางกล่องบน${label}`, `Place the box on ${label}`)}
                    onClick={(e) => {
                      const area = e.currentTarget.getBoundingClientRect();
                      // the keyboard has no place of its own: the middle of the page
                      const [x, y] = e.detail
                        ? [
                            ((e.clientX - area.left) / area.width) * size.width,
                            ((e.clientY - area.top) / area.height) * size.height,
                          ]
                        : [size.width / 3, size.height / 3];
                      const id = crypto.randomUUID();
                      setPlacing(false);
                      setPicked(id);
                      onBoxes([
                        ...doc.boxes,
                        { id, page, x: Math.round(x), y: Math.round(y), text: "" },
                      ]);
                    }}
                  />
                )}
                {!pen &&
                  !placing &&
                  spots
                    .filter((spot) => spot.page === page)
                    .map((spot) => (
                      <button
                        key={spot.source}
                        type="button"
                        className="gn-box gn-line"
                        aria-label={tr(
                          `บรรทัดที่ ${spot.source + 1} ลากหรือกดลูกศรเพื่อย้าย`,
                          `Line ${spot.source + 1}. Drag or use arrow keys to move`,
                        )}
                        aria-pressed={picked === `line-${spot.source}`}
                        style={{
                          left: `${(left / size.width) * 100}%`,
                          top: `${(((spot.row + 1.2) * pitch) / size.height) * 100}%`,
                          width: `${((size.width - left - right) / size.width) * 100}%`,
                          height: `${((spot.rows * pitch) / size.height) * 100}%`,
                        }}
                        onClick={() => {
                          setPicked(`line-${spot.source}`);
                        }}
                        onPointerDown={(e) => {
                          drag(e, (dx, dy) => {
                            lift(spot, dx, dy);
                          });
                        }}
                        onKeyDown={(e) => {
                          const step = MOVES[e.key];
                          if (!step) return;
                          e.preventDefault();
                          lift(spot, ...step);
                        }}
                      />
                    ))}
                {!pen && !placing && (
                  <ItemHandles
                    items={doc.items.filter((i) => i.page === page)}
                    size={size}
                    grid={grid}
                    picked={picked}
                    onPick={setPicked}
                    actions={(it) => itemMenu(it, doc.items, size, onItems)}
                    onMenu={(it, x, y) => {
                      setMenu({ x, y, items: itemMenu(it, doc.items, size, onItems) });
                    }}
                    onItem={(next) => {
                      onItems(place(doc.items, next));
                    }}
                    onRemove={(gone) => {
                      setPicked("");
                      onItems(
                        doc.items.filter((i) => i !== gone),
                        tr("ลบแล้ว", "Deleted"),
                      );
                    }}
                  />
                )}
                {!pen &&
                  !placing &&
                  boxes.map((b, i) => (
                    <button
                      key={b.id}
                      type="button"
                      className="gn-box"
                      aria-label={tr(
                        `กล่องข้อความ ${i + 1} ของ${label} ลากหรือกดลูกศรเพื่อย้าย`,
                        `Text box ${i + 1} on ${label}. Drag or use arrow keys to move`,
                      )}
                      aria-pressed={b.id === picked}
                      style={{
                        left: `${(b.x / size.width) * 100}%`,
                        top: `${(b.y / size.height) * 100}%`,
                        width: `${((b.w ?? BOX_WIDTH) / size.width) * 100}%`,
                      }}
                      onClick={() => {
                        setPicked(b.id);
                      }}
                      onPointerDown={(e) => {
                        drag(e, (dx, dy) => {
                          move(b.id, b.x + dx, b.y + dy);
                        });
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setPicked(b.id);
                        setMenu({
                          x: e.clientX,
                          y: e.clientY,
                          items: [
                            {
                              label: tr("ทำสำเนากล่อง", "Duplicate box"),
                              disabled: doc.boxes.length >= MAX_BOXES,
                              run: () => {
                                const copy = { ...b, id: crypto.randomUUID(), y: b.y + 24 };
                                onBoxes([...doc.boxes, copy]);
                                setPicked(copy.id);
                              },
                            },
                            {
                              label: tr("ลบกล่อง", "Delete box"),
                              run: () => {
                                setPicked("");
                                onBoxes(
                                  doc.boxes.filter((other) => other !== b),
                                  tr("ลบกล่องข้อความแล้ว", "Deleted the text box"),
                                );
                              },
                            },
                          ],
                        });
                      }}
                      onKeyDown={(e) => {
                        const step = MOVES[e.key];
                        if (!step) return;
                        e.preventDefault();
                        move(b.id, b.x + step[0], b.y + step[1]);
                      }}
                    />
                  ))}
              </div>
              <footer>
                <span>
                  {label} {tr("จาก", "of")} {count}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={tr(`เก็บ${label}เป็น PNG`, `Save ${label} as PNG`)}
                  onClick={() => {
                    toPng(composed(page), size).then(
                      (blob) => {
                        download(blob, `${fileName(doc.text)}-${page + 1}.png`);
                      },
                      () => {
                        onMessage({
                          text: tr(
                            "ทำไฟล์ PNG ไม่สำเร็จ ลองเก็บเป็น SVG แทน",
                            "Couldn't make the PNG. Try saving as SVG",
                          ),
                        });
                      },
                    );
                  }}
                >
                  PNG
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={tr(`เก็บ${label}เป็น SVG`, `Save ${label} as SVG`)}
                  onClick={() => {
                    download(
                      new Blob([composed(page)], { type: "image/svg+xml" }),
                      `${fileName(doc.text)}-${page + 1}.svg`,
                    );
                  }}
                >
                  SVG
                </Button>
              </footer>
              <details className="gn-page-note">
                <summary>{tr(`โน้ตหน้า ${page + 1}`, `Page ${page + 1} notes`)}</summary>
                <textarea
                  aria-label={tr(`โน้ตหน้า ${page + 1}`, `Page ${page + 1} notes`)}
                  maxLength={MAX_PAGE_NOTE}
                  rows={3}
                  value={doc.notes.find((n) => n.page === page)?.text ?? ""}
                  onChange={(e) => {
                    const text = e.target.value;
                    const id = doc.notes.find((n) => n.page === page)?.id ?? crypto.randomUUID();
                    onNotes([
                      ...doc.notes.filter((n) => n.page !== page),
                      ...(text ? [{ id, page, text }] : []),
                    ]);
                  }}
                />
              </details>
            </article>
          );
        })}
      </div>
      {item && (
        <ItemBar
          item={item}
          items={doc.items}
          size={size}
          onItems={onItems}
          onClose={() => {
            setPicked("");
          }}
        />
      )}
      {menu && <ContextMenu at={menu} items={menu.items} onClose={closeMenu} />}
    </section>
  );
}

/** Which pages to take, and as what. */
/** Prints on paper of the same size, whatever the zoom on screen. */
const printing = ({ width, height }: { width: number; height: number }) =>
  `@media print {
    @page { size: ${width}mm ${height}mm; margin: 0; }
    .gn-sheets { overflow: visible; }
    .gn-sheet { width: 100% !important; max-width: none !important; }
    /* a hair under the sheet, so rounding never pushes out an empty page */
    .gn-paper { height: ${height - 0.1}mm; }
  }`;

function Export({
  previewing,
  count,
  composed,
  text,
  size,
  onMessage,
}: {
  previewing: boolean;
  count: number;
  composed: (page: number) => string;
  text: string;
  size: { width: number; height: number };
  onMessage: (message: Message) => void;
}) {
  const [format, setFormat] = useState<Format>("pdf");
  const [skipped, setSkipped] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const chosen = Array.from({ length: count }, (_, page) => page).filter(
    (page) => !skipped.includes(page),
  );

  async function save() {
    setBusy(true);
    try {
      if (format === "txt" || format === "md")
        download(
          new Blob([text], { type: "text/plain;charset=utf-8" }),
          `${fileName(text)}.${format}`,
        );
      else await exportSvg(chosen.map(composed), size, format, fileName(text));
    } catch {
      onMessage({
        text: tr(
          "ทำไฟล์ไม่สำเร็จ ลองเลือกให้น้อยหน้าลง",
          "Couldn't make the file. Try selecting fewer pages",
        ),
      });
    }
    setBusy(false);
  }

  return (
    <>
      <Formats value={format} choices={FORMATS} onChange={setFormat} />
      <fieldset className="gn-thumbs">
        <legend>
          {tr("ตัวอย่างก่อนส่งออก", "Preview")} · {chosen.length}/{count} {tr("หน้า", "pages")}
        </legend>
        {Array.from({ length: count }, (_, page) => (
          <label key={page}>
            {previewing && <Page svg={composed(page)} />}
            <span className="gn-check">
              <input
                type="checkbox"
                checked={!skipped.includes(page)}
                onChange={(e) => {
                  setSkipped(
                    e.target.checked ? skipped.filter((n) => n !== page) : [...skipped, page],
                  );
                }}
              />
              {tr("หน้า", "Page")} {page + 1}
            </span>
          </label>
        ))}
      </fieldset>
      <Button size="sm" disabled={busy || !chosen.length} onClick={() => void save()}>
        {busy ? tr("กำลังทำไฟล์", "Making the file") : tr("ดาวน์โหลด", "Download")}
      </Button>
    </>
  );
}

/** Marks every 20 units of the page along the top and left edges, numbered every 100. */
function Ruler({ width, height }: { width: number; height: number }) {
  const marks = (length: number) =>
    Array.from({ length: Math.ceil(length / 20) }, (_, i) => i * 20);
  return (
    <svg className="gn-ruler" viewBox={`0 0 ${width} ${height}`} aria-hidden>
      {marks(width).map((x) => (
        <path key={x} d={`M${x} 0V${x % 100 ? 6 : 12}`} />
      ))}
      {marks(height).map((y) => (
        <path key={y} d={`M0 ${y}H${y % 100 ? 6 : 12}`} />
      ))}
      {marks(width)
        .filter((x) => x && !(x % 100))
        .map((x) => (
          <text key={x} x={x + 2} y={22}>
            {x}
          </text>
        ))}
      {marks(height)
        .filter((y) => y && !(y % 100))
        .map((y) => (
          <text key={y} x={14} y={y + 4}>
            {y}
          </text>
        ))}
    </svg>
  );
}
